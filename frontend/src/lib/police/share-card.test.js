import { describe, it, expect } from 'vitest'
import { cardModel, wrapLines, liteCardModel } from './share-card.js'
import { readiness } from './standards.js'

describe('the BadgeFit share card', () => {
  it('says what the session was, how long, and the countdown', () => {
    const m = cardModel({ title: 'Hill repeats', minutes: 36.4, km: 4.26, daysToTest: 23, week: 2, weeks: 5 })
    expect(m.title).toBe('Hill repeats')
    expect(m.facts).toBe('36 min  ·  4.3 km')
    expect(m.count).toBe('23')
    expect(m.countLabel).toBe('days to my test')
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
    expect(cardModel({ daysToTest: 1 }).countLabel).toBe('day to my test')
    expect(cardModel({ daysToTest: 0, testName: 'PAT' }).countLabel).toBe('PAT today')
    expect(cardModel({ daysToTest: 0 }).countLabel).toBe('Test day today')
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
      { std: std('beep', 'Beep test', 'level'), latest: { v: { level: 7, shuttle: 5 } }, ev: { pass: true, pct: 100 } },
      { std: std('pushups', 'Push-ups', 'reps'), latest: { v: 14 }, ev: { pass: false, pct: 70 } },
      { std: std('illinois', 'Illinois agility', 's'), latest: null, ev: null },
    ],
  }
  it('is a teaser: the score, the name and where to try it', () => {
    const m = liteCardModel(ready)
    expect(m.head).toBe('PCT Lite')
    expect([m.score, m.total, m.pct]).toEqual(['1', '3', 64])
    expect(m.line).toMatch(/Can you beat it\?/)
    expect(m.cta).toBe('Try PCT Lite')
    expect(m.foot).toMatch(/badgefit/)
    expect(m.ready).toBe(true)
  })
  it('gives nothing else away: no test numbers, no price, nothing personal', () => {
    const words = JSON.stringify(liteCardModel(ready))
    expect(words).not.toMatch(/Push-ups|Beep|Agility|7\.5|\b14\b/)
    expect(words).not.toMatch(/\$|price|free|pass\b(?! marks)/i)
    expect(words).not.toMatch(/lat|lng|email|birth/i)
  })
  it('says so when every mark is reached', () => {
    expect(liteCardModel({ ...ready, passed: 3 }).line).toBe('Every pass mark. Can you match it?')
  })
  it('can carry the rank, and only the rank', () => {
    expect(liteCardModel(ready).rank).toBe(null)
    expect(liteCardModel(ready, 'Trainee').rank).toBe('Trainee')
    expect(JSON.stringify(liteCardModel(ready, 'Recruit ready'))).not.toMatch(/XP|Level|\$|price/)
  })
  it('is not ready before any test', () => {
    expect(liteCardModel(readiness([])).ready).toBe(false)
  })
})
