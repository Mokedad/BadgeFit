import { describe, it, expect } from 'vitest'
import { TEST_ORDER, testDaySummary, testDayLine, testDayResults, retestDue, GRIP_SELF, restsBefore, markOf, resultsText, resultTally } from './test-day.js'
import { evaluate, fmtResult, standardById } from './standards.js'

describe('test day', () => {
  it('runs bridge, jump, push-ups, agility, beep, then asks about grip', () => {
    expect(TEST_ORDER).toEqual(['bridge', 'jump', 'pushups', 'illinois', 'beep', 'grip'])
    expect(restsBefore('grip')).toBe(false)
    expect(restsBefore('beep')).toBe(true)
  })
  it('grip without a dynamometer: yes passes, not yet does not, and it reads as a self-check', () => {
    expect(evaluate('grip', GRIP_SELF.yes).pass).toBe(true)
    expect(evaluate('grip', GRIP_SELF.no).pass).toBe(false)
    expect(fmtResult('grip', GRIP_SELF.yes)).toBe('Self-check: strong enough')
    expect(fmtResult('grip', { left: 41, right: 39 })).toBe('L 41 / R 39 kg')
  })
  it('is due again a week after the last result', () => {
    const r = [{ id: 'beep', v: '6.2', at: '2026-11-20' }, { id: 'jump', v: 31, at: '2026-11-12' }]
    expect(retestDue(r, '2026-11-26')).toMatchObject({ days: 6, due: false, next: '2026-11-27' })
    expect(retestDue(r, '2026-11-27').due).toBe(true)
    expect(retestDue([], '2026-11-27')).toMatchObject({ last: null, due: false })
  })
  it('reads out passes and the biggest gap', () => {
    const v = { grip: { left: 40, right: 42 }, pushups: 20, bridge: 95, beep: '6.2' }
    const s = testDaySummary(v)
    expect(s).toMatchObject({ tested: 4, passed: 2, total: 6 })
    expect(['pushups', 'beep']).toContain(s.weakest.std.id)
    expect(testDayLine(s)).toMatch(/^2 of 4 passed\. Your biggest gap is/)
    expect(testDayLine(testDaySummary({}))).toMatch(/Nothing logged/)
  })
  it('saves only what was scored', () => {
    const r = testDayResults({ pushups: 30, beep: 'nope', jump: null }, '2026-11-09')
    expect(r).toEqual([{ id: 'pushups', v: 30, at: '2026-11-09' }])
  })
})

describe('test day results to pass on', () => {
  it('writes each mark the way a person would say it', () => {
    expect(markOf(standardById('bridge'))).toBe('90 s')
    expect(markOf(standardById('pushups'))).toBe('25 reps')
    expect(markOf(standardById('illinois'))).toBe('under 20 s')
    expect(markOf(standardById('beep'), '7.1')).toBe('level 7.1')
  })

  it('lists the tests done, each against its mark, with the count at the top', () => {
    const sum = testDaySummary({ bridge: 95, pushups: 20 })
    const text = resultsText(sum, '14 Dec 2026')
    expect(text.split('\n')).toEqual([
      'Fitness test practice, 14 Dec 2026',
      '1 of 2 at the mark',
      'Prone bridge: 95 s (mark 90 s) at the mark',
      'Push-ups: 20 reps (mark 25 reps) not yet',
    ])
  })
})

describe('the result tile', () => {
  const row = pass => ({ ev: pass == null ? null : { pass } })
  it('says so before any test, then a plain verdict with what is left', () => {
    expect(resultTally([row(), row()])).toMatchObject({ done: 0, passed: 0, total: 2, word: 'No tests yet' })
    expect(resultTally([row(true), row(false), row()])).toMatchObject({ done: 2, passed: 1, word: 'Not ready yet', more: '1 under, 1 to do' })
    expect(resultTally([row(true), row(true)])).toMatchObject({ ready: true, word: 'Ready' })
  })
})
