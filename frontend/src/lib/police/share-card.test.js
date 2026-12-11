import { describe, it, expect } from 'vitest'
import { cardModel, wrapLines, liteCardModel } from './share-card.js'
import { readiness } from './standards.js'

describe('the BadgeFit share card', () => {
  it('says what the session was, how long, and the countdown', () => {
    const m = cardModel({ title: 'Hill repeats', minutes: 36.4, km: 4.26, daysToTest: 23, week: 2, weeks: 5 })
    expect(m.title).toBe('Hill repeats')
    expect(m.facts).toBe('36 min  ·  4.3 km')
    expect(m.count).toBe('23')
    expect(m.countLabel).toBe('days to my PCT')
    expect(m.week).toBe('Week 2 of 5')
  })
  it('leaves out what it does not know, and never a place', () => {
    const m = cardModel({ title: 'Squats & Push Power' })
    expect(m.facts).toBe('')
    expect(m.count).toBe(null)
    expect(m.week).toBe(null)
    expect(JSON.stringify(m)).not.toMatch(/lat|lng|route/i)
  })
  it('one day, and test day, read right', () => {
    expect(cardModel({ daysToTest: 1 }).countLabel).toBe('day to my PCT')
    expect(cardModel({ daysToTest: 0, testName: 'PAT' }).countLabel).toBe('PAT today')
    expect(cardModel({ daysToTest: -3 }).count).toBe(null)
  })
  it('wraps a long title to the width', () => {
    expect(wrapLines('Arms, Back, Shoulders & Abs', t => t.length * 10, 120)).toEqual(['Arms, Back,', 'Shoulders &', 'Abs'])
  })
})

describe('the PCT Lite results card', () => {
  const std = (id, name, unit) => ({ id, name, unit })
  const ready = {
    passed: 1, total: 3, pct: 64,
    rows: [
      { std: std('beep', 'Beep test (shuttle run)', 'level'), latest: { v: { level: 7, shuttle: 5 } }, ev: { pass: true, pct: 100 } },
      { std: std('pushups', 'Push-ups', 'reps'), latest: { v: 14 }, ev: { pass: false, pct: 70 } },
      { std: std('illinois', 'Illinois agility', 's'), latest: null, ev: null },
    ],
  }
  it('carries the score, each number and the ticks', () => {
    const m = liteCardModel(ready)
    expect(m.head).toBe('PCT Lite')
    expect([m.score, m.total, m.pct]).toEqual(['1', '3', 64])
    expect(m.line).toBe('1 of 3 pass marks reached')
    expect(m.rows.map(r => [r.name, r.pass, r.tried])).toEqual([['Beep', true, true], ['Push-ups', false, true], ['Agility', false, false]])
    expect(m.rows[1].value).toBe('14')
    expect(m.rows[2].value).toBe('–')
    expect(m.ready).toBe(true)
    expect(m.foot).toMatch(/badgefit/)
  })
  it('says so when every mark is reached', () => {
    expect(liteCardModel({ ...ready, passed: 3 }).line).toBe('Every pass mark reached')
  })
  it('is not ready before any test, and carries nothing personal', () => {
    const m = liteCardModel(readiness([]))
    expect(m.ready).toBe(false)
    expect(m.rows.every(r => r.value === '–')).toBe(true)
    expect(JSON.stringify(m)).not.toMatch(/lat|lng|email|birth/i)
  })
  it('adds the unit to timed and measured tests', () => {
    const m = liteCardModel({ passed: 0, total: 1, pct: 0, rows: [{ std: std('bridge', 'Bridge hold', 's'), latest: { v: 72 }, ev: { pass: false, pct: 80 } }] })
    expect(m.rows[0].value).toBe('72 s')
  })
})
