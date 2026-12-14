import { describe, it, expect } from 'vitest'
import { litePlan, LITE_EXERCISES, LITE_FIX } from './lite-plan.js'
import { readiness, setLiteMode } from './standards.js'

const at = '2026-12-10'

describe('PCT Lite results plan', () => {
  setLiteMode(true)

  it('asks for a test first when nothing is done', () => {
    const p = litePlan(readiness([]).rows)
    expect(p.kind).toBe('empty')
    expect(p.untried).toBe(5)
  })

  it('aims the starter week at the gaps, weakest first', () => {
    const results = [
      { id: 'pushups', v: 10, at }, // 40% of 25
      { id: 'bridge', v: 80, at }, // 89% of 90
      { id: 'jump', v: 35, at }, // pass
    ]
    const p = litePlan(readiness(results).rows)
    expect(p.kind).toBe('gaps')
    expect(p.gaps).toEqual(['pushups', 'bridge'])
    expect(p.untried).toBe(2)
    expect(p.exercises.slice(0, 2)).toEqual(['pushup', 'plank'])
    expect(p.exercises).toContain('kneepush')
    expect(p.exercises.length).toBeLessThanOrEqual(5)
  })

  it('keeps the marks once every test is passed', () => {
    const results = [
      { id: 'pushups', v: 30, at }, { id: 'bridge', v: 95, at }, { id: 'jump', v: 35, at },
      { id: 'illinois', v: 18.5, at }, { id: 'beep', v: '8.2', at },
    ]
    const p = litePlan(readiness(results).rows)
    expect(p.kind).toBe('keep')
    expect(p.exercises.length).toBeGreaterThan(0)
  })

  it('has a card for every exercise it can pick', () => {
    for (const ids of Object.values(LITE_FIX)) for (const id of ids) {
      expect(LITE_EXERCISES[id]?.cues.length).toBe(3)
    }
  })
})
