import { describe, expect, it } from 'vitest'
import { visit } from '../test/fixtures'
import { milestones } from './milestones'

const get = (vs: ReturnType<typeof visit>[], id: string) => milestones(vs).find((m) => m.id === id)

describe('milestones', () => {
  it('unlocks on the show that reaches them, and shows progress otherwise', () => {
    const vs = Array.from({ length: 12 }, (_, i) => visit({ title: `Show ${i}`, date: `2026-01-${String(i + 1).padStart(2, '0')}` }))
    expect(get(vs, 'count-10')?.at?.title).toBe('Show 9')
    expect(get(vs, 'count-25')).toMatchObject({ at: null, progress: [12, 25] })
  })

  it('celebrates firsts, bargains and superfans', () => {
    const vs = [
      visit({ category: 'Opera', title: 'Carmen', date: '2025-01-01' }),
      visit({ tenPlus: true, rating: 10, pricePaid: 10, title: 'Hamilton', date: '2025-02-01' }),
      ...[1, 2, 3, 4].map((d) => visit({ category: 'Comedy', title: 'Bill Bailey', performer: 'Bill Bailey', date: `2026-0${d}-01` })),
    ]
    expect(get(vs, 'first-opera')?.at?.title).toBe('Carmen')
    expect(get(vs, 'bargain-ten-plus')?.at?.title).toBe('Hamilton')
    expect(get(vs, 'superfan:bill bailey')).toMatchObject({ title: 'Bill Bailey superfan', detail: 'Seen 4 times' })
    expect(get(vs, 'rewatch')?.at?.date).toBe('2026-02-01')
  })
})
