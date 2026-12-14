import { describe, it, expect } from 'vitest'
import { LITE_DAYS, LITE_PLANS, liteRoutine, liteDays, ensureLiteRoutine, weekOf, markLiteDone, litePath, liteMinutes } from './lite-workout.js'
import { EXIDX } from '../exercises.js'

describe('PCT Lite workout', () => {
  it('is three days of exercises from the catalogue, the run day too', () => {
    expect(LITE_DAYS).toHaveLength(3)
    for (const d of LITE_DAYS) for (const [id] of d.ex) expect(EXIDX[id], id).toBeTruthy()
    expect(LITE_DAYS[2].running).toBe(true)
  })

  it('makes the run timed: a warm-up jog, ten 30 s fast runs with 30 s easy between, a walk', () => {
    const r = liteRoutine(LITE_DAYS[2])
    expect(r.ex.map(e => [e.mode, e.sets, e.sec, e.restSec])).toEqual([['time', 1, 300, 60], ['time', 10, 30, 30], ['time', 1, 300, 0]])
    expect(liteMinutes(LITE_DAYS[2])).toBe(20)
    expect(liteMinutes(LITE_DAYS[0])).toBe(15)
  })

  it('has a basic gym plan with the same three days, each exercise with a hint', () => {
    expect(LITE_PLANS.gym.map(d => d.id)).toEqual(['d1', 'd2', 'd3'])
    for (const plan of Object.values(LITE_PLANS)) for (const d of plan) for (const [id, , , , hint] of d.ex) {
      expect(EXIDX[id], id).toBeTruthy()
      expect(hint && hint.length > 10, id).toBe(true)
    }
    const s = { routines: [], police: { liteGym: true } }
    const id = ensureLiteRoutine(s, 'd1')
    expect(s.routines.find(r => r.id === id).name).toBe('Chest and arms')
    expect(s.police.liteRoutines['gym-d1']).toBe(id)
    expect(litePath(s.police, [], '2026-12-15')[0].name).toBe('Chest and arms')
  })

  it('makes every exercise a timed set that starts by itself, with no weight and no Set done', () => {
    const r = liteRoutine(LITE_DAYS[0])
    expect(r.name).toBe('Push and core')
    expect(r.ex[0]).toMatchObject({ id: '0662', mode: 'time', sets: 4, sec: 30, restSec: 30, weight: 0, autoHold: true })
    expect(r.ex[0].note).toMatch(/Hands under shoulders/)
    for (const d of LITE_DAYS) for (const e of liteRoutine(d).ex) expect(e.mode === 'time' && e.autoHold === true, e.id).toBe(true)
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
    expect(ensureLiteRoutine(s, 'd3')).toBeTruthy()
    expect(ensureLiteRoutine(s, 'nope')).toBe(null)
  })

  it('makes a routine from the older days again, and drops the old one', () => {
    const s = { routines: [{ id: 'old1', name: 'Push and core', ex: [] }], police: { liteRoutines: { d1: 'old1' } } }
    const id = ensureLiteRoutine(s, 'd1')
    expect(id).not.toBe('old1')
    expect(s.routines.map(r => r.id)).toEqual([id])
    expect(s.routines[0].ex[0].autoHold).toBe(true)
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
