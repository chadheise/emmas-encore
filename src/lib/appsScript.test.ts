// Tests the sync logic in apps-script/Code.gs against an in-memory "sheet", without Google.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import vm from 'node:vm'
import { describe, expect, it } from 'vitest'
import type { Visit } from './types'
import { visit } from '../test/fixtures'

interface Row {
  rowNum: number
  id: string
  stamp: string
  fields: Record<string, unknown>
}
interface Plan {
  visits: Visit[]
  rowWrites: { rowNum: number; visit: Visit }[]
  appends: Visit[]
  deletes: number[]
}
interface Gs {
  COLUMNS: { key: string; header: string }[]
  headerMap(h: string[]): Record<string, number>
  readRow(values: unknown[], cols: Record<string, number>, env: Env, rowNum: number): Row
  visitToCells(v: Visit, cols: Record<string, number>, values: unknown[]): unknown[]
  syncCore(rows: Row[], known: Visit[], client: Visit[], env: Env): Plan
  parseRating(v: unknown): string
  parseDate(v: unknown, env: Env): string
}
interface Env {
  now: string
  newId(): string
  fmtDate(d: Date): string
}

const ctx = vm.createContext({})
vm.runInContext(readFileSync(resolve(process.cwd(), 'apps-script/Code.gs'), 'utf8') + '\n;this.COLUMNS = COLUMNS', ctx)
const gs = ctx as unknown as Gs
// Dates must come from the script's own realm for its `instanceof Date` checks, as they do in Apps Script.
const GsDate = vm.runInContext('Date', ctx) as DateConstructor

const HEADER = gs.COLUMNS.map((c) => c.header)
const cols = gs.headerMap(HEADER)
let ids = 0
const env = (now = '2026-06-01T12:00:00.000Z'): Env => ({
  now,
  newId: () => `new-${++ids}`,
  fmtDate: (d) => d.toISOString().slice(0, 10),
})

/** A fake Shows tab plus _sync snapshot, behaving like Code.gs's sync_. */
class FakeSheet {
  rows: unknown[][] = []
  known: Visit[] = []
  sync(client: Visit[], e = env()): Visit[] {
    // Sheets hands back dates as Date objects.
    const read = this.rows.map((values, i) => gs.readRow(values, cols, e, i + 2))
    const plan = gs.syncCore(read, this.known, client, e)
    for (const w of plan.rowWrites) gs.visitToCells(w.visit, cols, this.rows[w.rowNum - 2])
    for (const v of plan.appends)
      this.rows.push(
        gs.visitToCells(
          v,
          cols,
          HEADER.map(() => ''),
        ),
      )
    for (const r of [...plan.deletes].sort((a, b) => b - a)) this.rows.splice(r - 2, 1)
    this.rows = this.rows.map((r) => r.map((c, i) => (i === cols.date && typeof c === 'string' && c ? new GsDate(c + 'T00:00:00Z') : c)))
    this.known = JSON.parse(JSON.stringify(plan.visits))
    this.lastPlan = plan
    return plan.visits
  }
  lastPlan!: Plan
  cell(rowIdx: number, key: string, value: unknown, stamp?: string) {
    this.rows[rowIdx][cols[key]] = value
    if (stamp) this.rows[rowIdx][cols.updatedAt] = new GsDate(stamp)
  }
  get(rowIdx: number, key: string) {
    return this.rows[rowIdx][cols[key]]
  }
}

const live = (vs: Visit[]) => vs.filter((v) => !v.deleted)

describe('Google Sheet sync (apps-script/Code.gs)', () => {
  it('copies the app’s shows into the sheet, then has nothing more to do', () => {
    const sheet = new FakeSheet()
    const app = [
      visit({ id: 'a', title: 'Hamilton', rating: null, tenPlus: false, people: ['Sam', 'Jo'], pricePaid: 45.5, seat: '12', notes: 'wow' }),
      visit({ id: 'b', title: 'Six', date: null, year: 2024, seq: 3, rating: 10, tenPlus: true, favourite: true, time: null }),
    ]
    const out = sheet.sync(app)
    expect(sheet.rows).toHaveLength(2)
    expect(live(out)).toHaveLength(2)
    expect(sheet.get(0, 'rating')).toBe('10+') // sorted oldest first: Six (2024) then Hamilton
    expect(sheet.get(1, 'people')).toBe('Sam, Jo')

    sheet.sync(out)
    expect(sheet.lastPlan.rowWrites).toHaveLength(0)
    expect(sheet.lastPlan.appends).toHaveLength(0)
    expect(sheet.known.find((v) => v.id === 'a')).toEqual(app[0])
    expect(sheet.known.find((v) => v.id === 'b')).toEqual(app[1])
  })

  it('picks up a show edited in the sheet, using its “Last changed” time', () => {
    const sheet = new FakeSheet()
    let app = sheet.sync([visit({ id: 'a', rating: 6 })])
    sheet.cell(0, 'rating', '8½', '2026-05-30T10:00:00.000Z')
    sheet.cell(0, 'people', 'Ana; Bea ')
    app = sheet.sync(app)
    expect(app[0]).toMatchObject({ rating: 8.5, people: ['Ana', 'Bea'], updatedAt: '2026-05-30T10:00:00.000Z' })
  })

  it('lets the newer edit win when both sides changed a show', () => {
    const sheet = new FakeSheet()
    const [a] = sheet.sync([visit({ id: 'a', rating: 6 })])
    sheet.cell(0, 'rating', '7', '2026-05-30T10:00:00.000Z')
    const appEdit = { ...a, rating: 9, updatedAt: '2026-05-31T10:00:00.000Z' }
    expect(sheet.sync([appEdit])[0].rating).toBe(9)
    expect(sheet.get(0, 'rating')).toBe('9')

    sheet.cell(0, 'rating', '5', '2026-06-02T10:00:00.000Z')
    const olderAppEdit = { ...appEdit, rating: 4, updatedAt: '2026-06-01T10:00:00.000Z' }
    expect(sheet.sync([olderAppEdit])[0].rating).toBe(5)
  })

  it('turns a row deleted in the sheet into a delete in the app', () => {
    const sheet = new FakeSheet()
    const app = sheet.sync([visit({ id: 'a' }), visit({ id: 'b', title: 'Six' })])
    sheet.rows.splice(0, 1)
    const out = sheet.sync(app)
    expect(out.find((v) => v.id === 'a')!.deleted).toBe(true)
    expect(live(out).map((v) => v.id)).toEqual(['b'])
    // The delete is remembered, so another device that still has the show doesn't bring it back.
    expect(live(sheet.sync(app)).map((v) => v.id)).toEqual(['b'])
    expect(sheet.rows).toHaveLength(1)
  })

  it('removes a row when the show is deleted in the app', () => {
    const sheet = new FakeSheet()
    const [a, b] = sheet.sync([visit({ id: 'a', date: '2026-01-01' }), visit({ id: 'b', title: 'Six', date: '2026-02-01' })])
    sheet.sync([{ ...a, deleted: true, updatedAt: '2026-06-01T00:00:00.000Z' }, b])
    expect(sheet.rows).toHaveLength(1)
    expect(sheet.get(0, 'title')).toBe('Six')
  })

  it('adds rows typed into the sheet, and gives copied rows their own ID', () => {
    const sheet = new FakeSheet()
    sheet.sync([visit({ id: 'a', title: 'Hamlet' })])
    const typed = HEADER.map(() => '' as unknown)
    typed[cols.title] = 'Cats'
    typed[cols.date] = '14/03/2025'
    typed[cols.rating] = '7'
    typed[cols.category] = 'Theatre'
    sheet.rows.push(typed)
    sheet.rows.push([...sheet.rows[0]]) // a copied row, ID and all
    sheet.rows.push(HEADER.map(() => '')) // blank row
    const out = live(sheet.sync([]))
    expect(out).toHaveLength(3)
    expect(out.find((v) => v.title === 'Cats')).toMatchObject({ date: '2025-03-14', year: 2025, rating: 7 })
    expect(new Set(out.map((v) => v.id)).size).toBe(3)
    expect(sheet.get(1, 'id')).toMatch(/^new-/)
    expect(sheet.get(2, 'id')).toMatch(/^new-/)
    expect(sheet.get(0, 'id')).toBe('a')
  })

  it('shows plans as Coming up / Wishlist, and keeps fields the sheet has no column for', () => {
    const sheet = new FakeSheet()
    const plan = visit({ id: 'p', title: 'Oliver!', status: 'wishlist', rating: null, closingDate: '2027-01-10' })
    const seen = visit({
      id: 's',
      title: 'Hadestown',
      format: 'Musical',
      tags: ['cried'],
      ticketSource: 'Rush',
      subScores: { music: 9 },
      cast: 'Grace Hodgett Young',
    })
    let app = sheet.sync([plan, seen])
    const row = (id: string) => sheet.rows.findIndex((r) => r[cols.id] === id)
    expect(sheet.get(row('p'), 'status')).toBe('Wishlist')
    expect(sheet.get(row('s'), 'status')).toBe('Seen')
    expect(sheet.get(row('s'), 'tags')).toBe('cried')
    sheet.sync(app)
    expect(sheet.lastPlan.rowWrites).toHaveLength(0)

    sheet.cell(row('p'), 'status', 'Coming up', '2026-05-30T10:00:00.000Z')
    sheet.cell(row('s'), 'tags', 'cried, Tony winner', '2026-05-30T10:00:00.000Z')
    app = sheet.sync(app)
    expect(app.find((v) => v.id === 'p')).toMatchObject({ status: 'booked', closingDate: '2027-01-10' })
    expect(app.find((v) => v.id === 's')).toMatchObject({
      tags: ['cried', 'Tony winner'],
      subScores: { music: 9 },
      cast: 'Grace Hodgett Young',
      format: 'Musical',
      ticketSource: 'Rush',
    })
    expect(app.find((v) => v.id === 's')!.status).toBeUndefined()
  })

  it('reads ratings and dates the way people type them', () => {
    const e = env()
    expect(['10+', '11', '7½', '7,5', '8/10', '8.3', '0', 'meh', ''].map(gs.parseRating)).toEqual([
      '10+',
      '10+',
      '7.5',
      '7.5',
      '8',
      '8.5',
      '1',
      '',
      '',
    ])
    expect(['2026-3-4', '04/03/2026', '4.3.26', 'soon'].map((d) => gs.parseDate(d, e))).toEqual(['2026-03-04', '2026-03-04', '2026-03-04', ''])
  })
})
