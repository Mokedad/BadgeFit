import { describe, it, expect } from 'vitest'
import { LITE_DAYS, liteRoutine, liteDays, ensureLiteRoutine } from './lite-workout.js'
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
