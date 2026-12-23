import { describe, it, expect } from 'vitest'
import { needsAfterTest, afterPatch, afterChoices, afterQuestion } from './after-test.js'

describe('after the date', () => {
  const P = { start: '2026-09-01', testDate: '2026-12-06', testName: 'PCT' }
  it('asks once the date has gone by, and only once for that date', () => {
    expect(needsAfterTest(P, '2026-12-06')).toBe(false)
    expect(needsAfterTest(P, '2026-12-07')).toBe(true)
    expect(needsAfterTest({ ...P, afterAsked: '2026-12-06' }, '2026-12-07')).toBe(false)
    expect(needsAfterTest({ start: '2026-09-01' }, '2026-12-07')).toBe(false)
  })
  it('asks about the Academy, or about a day the member named', () => {
    expect(afterQuestion(P)).toBe('Did you start the Academy?')
    expect(afterChoices(P).map(c => c.label)).toEqual(["I'm in", 'Not yet', 'Just training'])
    expect(afterQuestion({ testName: 'AFP test' })).toBe('How did your AFP test go?')
    expect(afterChoices({ testName: 'AFP test' })[0].label).toBe('I passed')
  })
  it('in: a fresh 12 weeks alongside it, no old countdown, and the day it started', () => {
    const p = afterPatch('passed', P, '2026-12-07')
    expect(p).toMatchObject({ testName: 'Academy', testDate: undefined, afterTest: 'passed', inAcademy: '2026-12-06', passedOn: '2026-12-06', afterAsked: '2026-12-06' })
    expect(p.start >= '2026-12-07').toBe(true)
  })
  it('a test of their own passed: the Academy is next, not started', () => {
    expect(afterPatch('passed', { ...P, testName: 'AFP test' }, '2026-12-07')).toMatchObject({ testName: 'Academy', afterTest: 'passed', passedOn: '2026-12-06' })
    expect(afterPatch('passed', { ...P, testName: 'AFP test' }, '2026-12-07').inAcademy).toBe(undefined)
  })
  it('not yet keeps the name; own training drops it', () => {
    expect('testName' in afterPatch('retest', P, '2026-12-07')).toBe(false)
    expect(afterPatch('own', P, '2026-12-07').testName).toBe(undefined)
  })
})
