import { describe, it, expect } from 'vitest'
import { LITE_DAYS, liteRoutine, liteDays, ensureLiteRoutine, weekOf, markLiteDone, litePath } from './lite-workout.js'
import { EXIDX } from '../exercises.js'
import { runById } from './runs.js'

describe('PCT Lite workout', () => {
  it('is three days: two body-weight days from the catalogue and a guided run that exists', () => {
    expect(LITE_DAYS).toHaveLength(3)
    for (const d of LITE_DAYS.filter(x => !x.run)) for (const [id] of d.ex) expect(EXIDX[id], id).toBeTruthy()
    expect(runById(LITE_DAYS[2].run)).toBeTruthy()
  })

  it('makes holds timed and the rest reps, with no weight', () => {
    const r = liteRoutine(LITE_DAYS[0])
    expect(r.name).toBe('Push and core')
    expect(r.ex[0]).toMatchObject({ id: '0662', sets: 4, repsMin: 8, reps: 15, weight: 0 })
    expect(r.ex[2]).toMatchObject({ id: '0463', mode: 'time', sec: 45 })
  })

  it('marks the day that trains the test furthest from its mark', () => {
    expect(liteDays([]).some(d => d.gap)).toBe(false)
    const rows = [{ std: { id: 'pushups' }, ev: { pass: false, pct: 70 } }, { std: { id: 'beep' }, ev: { pass: false, pct: 40 } }, { std: { id: 'jump' }, ev: { pass: true, pct: 100 } }]
    expect(liteDays(rows).filter(d => d.gap).map(d => d.id)).toEqual(['d3'])
  })

  it('makes each day\'s routine once, and again if it was deleted', () => {
    const s = { routines: [], police: { lite: true } }
    const a = ensureLiteRoutine(s, 'd1')
    expect(ensureLiteRoutine(s, 'd1')).toBe(a)
    expect(s.routines).toHaveLength(1)
    s.routines = []
    const b = ensureLiteRoutine(s, 'd1')
    expect(b).not.toBe(a)
    expect(s.police.liteRoutines.d1).toBe(b)
    expect(ensureLiteRoutine(s, 'd3')).toBe(null)
  })
})

describe('PCT Lite week path', () => {
  it('starts each week on Monday', () => {
    expect(weekOf('2026-12-14')).toBe('2026-12-14')
    expect(weekOf('2026-12-20')).toBe('2026-12-14')
    expect(weekOf('2026-12-21')).toBe('2026-12-21')
  })

  it('walks the three days, then the PCT retest, and starts again next week', () => {
    let p = {}
    const at = (police, iso) => litePath(police, [], iso).map(x => x.id + ':' + x.state).join(' ')
    expect(at(p, '2026-12-15')).toBe('d1:next d2:later d3:later pct:later')
    p = { ...p, ...markLiteDone(p, 'd1', '2026-12-15') }
    p = { ...p, ...markLiteDone(p, 'd1', '2026-12-15') }
    expect(p.liteWeek.done).toEqual(['d1'])
    expect(at(p, '2026-12-16')).toBe('d1:done d2:next d3:later pct:later')
    p = { ...p, ...markLiteDone(p, 'd2', '2026-12-16') }
    p = { ...p, ...markLiteDone(p, 'd3', '2026-12-17') }
    expect(at(p, '2026-12-18')).toBe('d1:done d2:done d3:done pct:next')
    expect(at(p, '2026-12-21')).toBe('d1:next d2:later d3:later pct:later')
  })

  it('says how many tests were at the mark last time', () => {
    const rows = [{ std: { id: 'pushups' }, ev: { pass: true, pct: 100 } }, { std: { id: 'beep' }, ev: { pass: false, pct: 40 } }]
    expect(litePath({}, rows, '2026-12-15').at(-1)).toMatchObject({ id: 'pct', last: 1, tried: true })
  })
})
