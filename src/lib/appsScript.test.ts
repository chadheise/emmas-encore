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
  presentColumns(cols: Record<string, number>): string[]
  newColumns(cols: Record<string, number>, synced: string[]): string[]
  settingsFromRows(rows: unknown[][]): Shared
  settingsToRows(s: Shared, existing?: unknown[][]): unknown[][]
  mergeSettings(sheet: Shared, app: Shared, changed: string[] | null): Shared
  LEGACY_KEYS: string[]
}
interface Shared {
  displayName?: string
  categories?: string[]
  goals?: Record<string, number>
}
interface Env {
  now: string
  newId(): string
  fmtDate(d: Date): string
  refill?: boolean
}

const ctx = vm.createContext({})
vm.runInContext(
  readFileSync(resolve(process.cwd(), 'apps-script/Code.gs'), 'utf8') + '\n;this.COLUMNS = COLUMNS; this.LEGACY_KEYS = LEGACY_KEYS',
  ctx,
)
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

/** A fake Shows tab plus _sync snapshot, behaving like Code.gs's sync_ (including filling in newly added columns). */
class FakeSheet {
  header: string[]
  cols: Record<string, number>
  rows: unknown[][] = []
  known: Visit[] = []
  synced: string[] | null = null
  constructor(header = HEADER) {
    this.header = header
    this.cols = gs.headerMap(header)
  }
  /** Adds columns at the end, empty, as ensureShows_ does when the script gains a column. */
  addColumns(headers: string[]) {
    this.header = [...this.header, ...headers]
    this.rows = this.rows.map((r) => [...r, ...headers.map(() => '')])
    this.cols = gs.headerMap(this.header)
  }
  sync(client: Visit[], e = env()): Visit[] {
    const cols = this.cols
    const fresh = this.known.length ? gs.newColumns(cols, this.synced ?? gs.LEGACY_KEYS) : []
    const readCols = { ...cols }
    for (const k of fresh) readCols[k] = -1
    e.refill = fresh.length > 0
    // Sheets hands back dates as Date objects.
    const read = this.rows.map((values, i) => gs.readRow(values, readCols, e, i + 2))
    const plan = gs.syncCore(read, this.known, client, e)
    for (const w of plan.rowWrites) gs.visitToCells(w.visit, cols, this.rows[w.rowNum - 2])
    for (const v of plan.appends)
      this.rows.push(
        gs.visitToCells(
          v,
          cols,
          this.header.map(() => ''),
        ),
      )
    for (const r of [...plan.deletes].sort((a, b) => b - a)) this.rows.splice(r - 2, 1)
    const dateCols = [cols.date, cols.closingDate]
    this.rows = this.rows.map((r) => r.map((c, i) => (dateCols.includes(i) && typeof c === 'string' && c ? new GsDate(c + 'T00:00:00Z') : c)))
    this.known = JSON.parse(JSON.stringify(plan.visits))
    this.synced = gs.presentColumns(cols)
    this.lastPlan = plan
    return plan.visits
  }
  lastPlan!: Plan
  cell(rowIdx: number, key: string, value: unknown, stamp?: string) {
    this.rows[rowIdx][this.cols[key]] = value
    if (stamp) this.rows[rowIdx][this.cols.updatedAt] = new GsDate(stamp)
  }
  get(rowIdx: number, key: string) {
    return this.rows[rowIdx][this.cols[key]]
  }
}

/** The headings older versions of the script made: no columns for cast, part-scores and the rest. */
const LEGACY_HEADER = gs.COLUMNS.filter((c) => [...gs.LEGACY_KEYS, 'updatedAt', 'id'].includes(c.key)).map((c) => c.header)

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
    const sheet = new FakeSheet(LEGACY_HEADER)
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
    const row = (id: string) => sheet.rows.findIndex((r) => r[sheet.cols.id] === id)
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

  it('has a column for every detail of a show, and reads edits to them', () => {
    const sheet = new FakeSheet()
    const full = visit({
      id: 'f',
      title: 'Hadestown',
      status: 'wishlist',
      closingDate: '2027-01-10',
      origin: ['Revival', 'West End transfer'],
      cast: 'Grace Hodgett Young',
      understudy: true,
      recorded: true,
      runtime: 150,
      subScores: { music: 9, staging: 7.5 },
    })
    const comedy = visit({
      id: 'c',
      title: 'Phil Wang',
      category: 'Comedy',
      performer: 'Phil Wang',
      tour: 'Wang in There',
      support: 'Someone',
      wip: true,
      setlist: 'Bits',
    })
    let app = sheet.sync([full, comedy])
    const f = sheet.rows.findIndex((r) => r[sheet.cols.id] === 'f')
    expect(sheet.get(f, 'origin')).toBe('Revival, West End transfer')
    expect(sheet.get(f, 'subScores.music')).toBe(9)
    expect(sheet.get(f, 'subScores.story')).toBe('')
    expect(sheet.get(f, 'understudy')).toBe(true)
    expect(sheet.get(f, 'runtime')).toBe(150)
    sheet.sync(app)
    expect(sheet.lastPlan.rowWrites).toHaveLength(0)
    expect(sheet.known.find((v) => v.id === 'f')).toEqual(full)
    expect(sheet.known.find((v) => v.id === 'c')).toEqual(comedy)

    const at = '2026-05-30T10:00:00.000Z'
    sheet.cell(f, 'cast', 'Melanie La Barrie', at)
    sheet.cell(f, 'subScores.story', '8½')
    sheet.cell(f, 'subScores.music', '')
    sheet.cell(f, 'understudy', false)
    sheet.cell(f, 'runtime', '')
    sheet.cell(f, 'closingDate', '1/2/2027')
    app = sheet.sync(app)
    expect(app.find((v) => v.id === 'f')).toMatchObject({
      cast: 'Melanie La Barrie',
      subScores: { story: 8.5, staging: 7.5 },
      understudy: false,
      runtime: null,
      closingDate: '2027-02-01',
    })
    expect(app.find((v) => v.id === 'f')!.subScores).not.toHaveProperty('music')
  })

  it('fills in columns added to an existing sheet from the app, without losing anything', () => {
    const sheet = new FakeSheet(LEGACY_HEADER)
    const v = visit({ id: 'a', cast: 'Sharon D Clarke', subScores: { story: 9 }, runtime: 160 })
    let app = sheet.sync([v])
    expect(sheet.known[0]).toEqual(v)

    // The new script adds its columns, empty. They mustn't read as "she cleared them".
    sheet.addColumns(gs.COLUMNS.map((c) => c.header).filter((h) => !LEGACY_HEADER.includes(h)))
    app = sheet.sync(app)
    expect(app[0]).toEqual(v)
    expect(sheet.lastPlan.rowWrites).toHaveLength(1)
    expect(sheet.get(0, 'cast')).toBe('Sharon D Clarke')
    expect(sheet.get(0, 'subScores.story')).toBe(9)

    // From now on those columns count, and an edit there is picked up.
    sheet.sync(app)
    expect(sheet.lastPlan.rowWrites).toHaveLength(0)
    sheet.cell(0, 'cast', '', '2026-06-02T10:00:00.000Z')
    expect(sheet.sync(app)[0].cast).toBe('')
  })

  it('treats a column she deleted as unknown, not as emptied', () => {
    const sheet = new FakeSheet()
    const v = visit({ id: 'a', seat: 'K14', cast: 'Someone' })
    let app = sheet.sync([v])
    const header = sheet.header.filter((h) => h !== 'Seat' && h !== 'Cast')
    const keep = sheet.header.map((h, i) => (header.includes(h) ? i : -1)).filter((i) => i >= 0)
    sheet.header = header
    sheet.cols = gs.headerMap(header)
    sheet.rows = sheet.rows.map((r) => keep.map((i) => r[i]))
    app = sheet.sync(app)
    expect(app[0]).toMatchObject({ seat: 'K14', cast: 'Someone' })
    expect(sheet.lastPlan.rowWrites).toHaveLength(0)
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

describe('Settings tab (apps-script/Code.gs)', () => {
  const app: Shared = { displayName: 'Emma', categories: ['Theatre', 'Comedy', 'Immersive'], goals: { '2026': 60, '2025': 50 } }

  it('writes settings as readable rows and reads them back', () => {
    const rows = gs.settingsToRows(app, [['My note', 'keep me', '']])
    expect(rows.map((r) => [r[0], r[1]])).toEqual([
      ['Your name', 'Emma'],
      ['Categories', 'Theatre, Comedy, Immersive'],
      ['Goal for 2026', 60],
      ['Goal for 2025', 50],
      ['My note', 'keep me'],
    ])
    expect(gs.settingsFromRows(rows)).toEqual(app)
  })

  it('reads values the way people type them', () => {
    expect(
      gs.settingsFromRows([
        ['your name ', ' Em '],
        ['Categories', 'Theatre; Opera,'],
        ['Goal for 2027', '40'],
        ['Goal for 2028', ''],
      ]),
    ).toEqual({
      displayName: 'Em',
      categories: ['Theatre', 'Opera'],
      goals: { '2027': 40 },
    })
    // An emptied Categories cell doesn't wipe her categories.
    expect(gs.settingsFromRows([['Categories', '']])).not.toHaveProperty('categories')
  })

  it('takes the app’s changes, and the sheet’s value for everything else', () => {
    const sheet: Shared = { displayName: 'Emma B', categories: ['Theatre'], goals: { '2026': 70 } }
    expect(gs.mergeSettings(sheet, app, ['goals'])).toEqual({ displayName: 'Emma B', categories: ['Theatre'], goals: app.goals })
    expect(gs.mergeSettings(sheet, app, [])).toEqual(sheet)
    // A device syncing its settings for the first time defers to the sheet.
    expect(gs.mergeSettings(sheet, app, null)).toEqual(sheet)
    // A new Settings tab starts from the app.
    expect(gs.mergeSettings({}, app, null)).toEqual(app)
  })
})
