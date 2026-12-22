import { describe, expect, it } from 'vitest'
import { heights, meView, planProgress, sparkPoints, weekBars } from './me.js'

const today = '2026-12-23' // a Wednesday
const S = {
  unit: 'kg', routines: [], week: {}, dayPlan: {},
  workouts: [{ d: '2026-12-21', name: 'Push' }, { d: '2026-12-21', name: 'Extra' }, { d: '2026-12-16', name: 'Legs' }],
  bodyweight: [{ d: '2026-12-08', w: 90 }, { d: '2026-12-20', w: 88.4 }],
  police: { level: 'beginner', start: '2026-12-07', testDate: '2027-02-06', runLog: [{ at: '2026-12-22', min: 30, km: 4.2 }, { at: '2026-12-15', min: 25 }] },
}

describe('me', () => {
  it('counts days trained and runs by week, the newest last', () => {
    const bars = weekBars(S, today, 3)
    expect(bars.map(b => b.mon)).toEqual(['2026-12-07', '2026-12-14', '2026-12-21'])
    expect(bars.map(b => b.sessions)).toEqual([0, 2, 2])
    expect(bars.at(-1)).toMatchObject({ runs: 1, min: 30, km: 4.2 })
  })

  it('scales bars to the busiest week, and leaves empty weeks empty', () => {
    expect(heights([0, 2, 4])).toEqual([0, 50, 100])
    expect(heights([0, 0])).toEqual([0, 0])
    expect(heights([1, 100])).toEqual([12, 100])
  })

  it('draws a line only when there are two weights to join', () => {
    expect(sparkPoints([90])).toBe('')
    expect(sparkPoints([90, 88], 100, 30)).toBe('0,2 100,28')
    expect(sparkPoints([90, 90], 100, 30)).toBe('0,28 100,28')
  })

  it('says where the plan is', () => {
    expect(planProgress({}, today)).toBe(null)
    const p = planProgress(S.police, today)
    expect(p.week).toBe(3)
    expect(p.label).toBe(`Week 3 of ${p.last}`)
    expect(p.pct).toBeGreaterThan(20)
    expect(p.pct).toBeLessThan(40)
  })

  it('puts it together, with no test date and nothing logged too', () => {
    const v = meView(S, today)
    expect(v.test).toEqual({ name: 'Test day', iso: '2027-02-06', days: 45 })
    expect(v.body).toMatchObject({ now: 88.4, change: -1.6, unit: 'kg' })
    expect(v.tested).toBe(false)
    const empty = meView({ police: {} }, today)
    expect(empty.test.days).toBe(null)
    expect(empty.body).toBe(null)
    expect(empty.sessions).toBe(0)
  })
})
