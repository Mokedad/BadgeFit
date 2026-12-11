import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { liteGame, gains, rankOf, weekStreak, challengeFor, XP, XP_PER_LEVEL } from './lite-game.js'
import { setLiteMode } from './standards.js'

const today = '2026-12-11' // a Friday
const push = (v, at) => ({ id: 'pushups', v, at })
const allPass = at => [['bridge', 90], ['jump', 30], ['pushups', 25], ['illinois', 20], ['beep', '7.1']].map(([id, v]) => ({ id, v, at }))

describe('PCT Lite game layer', () => {
  beforeAll(() => setLiteMode(true))
  afterAll(() => setLiteMode(false))

  it('starts at level 1 with nothing earned and asks for the first test', () => {
    const g = liteGame([], today)
    expect(g.xp).toBe(0)
    expect(g.level).toBe(1)
    expect(g.rank).toBe('Applicant')
    expect(g.streak).toBe(0)
    expect(g.earned).toBe(0)
    expect(g.mission).toMatchObject({ id: 'bridge', kind: 'try', text: 'Try the bridge test' })
  })

  it('gives XP for a result, more for a best and most for a first pass mark', () => {
    const g = liteGame([push(10, '2026-12-01'), push(20, '2026-12-08'), push(26, '2026-12-10')], today)
    // 50, then 50 + 25, then 50 + 25 + 100, and each day's challenge (log one, then beat the best)
    expect(g.xp).toBe(300 + 3 * XP.daily)
    expect(g.level).toBe(2)
    expect(g.into).toBe(120)
    expect(g.pbs).toBe(2)
    expect(g.badges.find(b => b.id === 'pass-pushups').earned).toBe(true)
    expect(g.badges.find(b => b.id === 'first-pb').earned).toBe(true)
  })

  it('counts result XP once per test per day', () => {
    expect(liteGame([push(10, today), push(12, today)], today).xp).toBe(75 + XP.daily)
  })

  it('replays by date, whatever order the results were saved in', () => {
    expect(liteGame([push(26, '2026-12-10'), push(10, '2026-12-01')], today).xp).toBe(225 + 2 * XP.daily)
  })

  it('reads lower-is-better tests the right way round', () => {
    const g = liteGame([{ id: 'illinois', v: 22, at: '2026-12-01' }, { id: 'illinois', v: 19.5, at: '2026-12-08' }], today)
    expect(g.xp).toBe(50 + 50 + 25 + 100 + 2 * XP.daily)
    expect(g.pbs).toBe(1)
  })

  it('ignores grip and unreadable results in Lite', () => {
    expect(liteGame([{ id: 'grip', v: { left: 40, right: 40 }, at: today }, push('', today)], today).xp).toBe(0)
  })

  it('names the rank by level, and Recruit ready only with every pass mark', () => {
    expect(rankOf(1)).toBe('Applicant')
    expect(rankOf(3)).toBe('Trainee')
    expect(rankOf(5)).toBe('Contender')
    expect(rankOf(12)).toBe('Contender')
    expect(rankOf(2, true)).toBe('Recruit ready')
    const g = liteGame(allPass('2026-12-10'), today)
    expect(g.xp).toBe(5 * 150 + XP.daily)
    expect(g.allPass).toBe(true)
    expect(g.rank).toBe('Recruit ready')
    expect(g.badges.find(b => b.id === 'all-pass').earned).toBe(true)
    expect(g.mission.kind).toBe('beat')
  })

  it('sends you at the test furthest from its pass mark once all are tried', () => {
    const r = allPass('2026-12-10').map(x => (x.id === 'pushups' ? { ...x, v: 8 } : x.id === 'bridge' ? { ...x, v: 80 } : x))
    expect(liteGame(r, today).mission).toMatchObject({ id: 'pushups', kind: 'pass', text: 'Reach the push-ups pass mark' })
  })

  it('counts weeks in a row with a test, kept alive through the current week', () => {
    expect(weekStreak([push(1, '2026-12-01'), push(1, '2026-12-09')], today)).toBe(2)
    expect(weekStreak([push(1, '2026-12-02')], today)).toBe(1) // last week still counts
    expect(weekStreak([push(1, '2026-11-20')], today)).toBe(0) // a gap ends it
    expect(weekStreak([push(1, '2026-11-17'), push(1, '2026-11-25'), push(1, '2026-12-03')], today)).toBe(3)
  })

  it('fills the level bar toward the next level', () => {
    const g = liteGame([push(10, today)], today)
    expect(g.into).toBe(90)
    expect(g.toNext).toBe(XP_PER_LEVEL - 90)
    expect(g.levelPct).toBe(30)
  })

  it('sums up what a save earned in one short line', () => {
    const before = [push(20, '2026-12-08')]
    const after = [...before, push(26, '2026-12-10')]
    const g = gains(before, after, today)
    expect(g.xp).toBe(215)
    expect(g.pbs).toBe(1)
    expect(g.badges).toEqual(['First best', 'Push-ups pass'])
    expect(g.line).toBe('+215 XP  ·  New best  ·  Level 2  ·  Badge: First best, Push-ups pass')
    expect(g.celebrate).toMatchObject({ kind: 'level', title: 'Level 2' })
    expect(gains(after, after, today).line).toBe('')
  })

  it('announces a rank change', () => {
    const before = allPass('2026-12-10').filter(x => x.id !== 'beep')
    const g = gains(before, allPass('2026-12-10'), today)
    expect(g.rankUp).toBe('Recruit ready')
    expect(g.line).toContain('Rank up: Recruit ready')
    expect(g.celebrate).toMatchObject({ kind: 'rank', title: 'Recruit ready' })
  })

  it('sets a weekly goal of three test days, with XP and a badge the first time', () => {
    const week = [push(10, '2026-12-07'), push(10, '2026-12-08')]
    const two = liteGame(week, today)
    expect(two.week).toMatchObject({ days: 2, goal: 3, met: false })
    const three = liteGame([...week, push(10, '2026-12-09')], today)
    expect(three.week).toMatchObject({ days: 3, met: true })
    expect(three.badges.find(b => b.id === 'full-week').earned).toBe(true)
    const g = gains(week, [...week, push(10, '2026-12-09')], today)
    expect(g.weekMet).toBe(true)
    expect(g.line).toContain('Weekly goal met')
    // A fourth day that week adds no more goal XP.
    const four = liteGame([...week, push(10, '2026-12-09'), push(10, '2026-12-10')], today)
    expect(four.xp - three.xp).toBe(XP.result)
  })

  it('asks for any test as the first daily challenge, then one best a day in turn', () => {
    expect(liteGame([], today).daily).toMatchObject({ kind: 'any', done: false })
    const tried = ['bridge', 'pushups']
    const a = challengeFor('2026-12-11', tried), b = challengeFor('2026-12-12', tried)
    expect(tried).toContain(a.id)
    expect(a.id === b.id).toBe(false)
    expect(a.text).toMatch(/^Beat your .* best today$/)
  })

  it('marks the daily challenge done when today beats the best from before today', () => {
    const before = [push(20, '2026-12-08')]
    expect(liteGame(before, today).daily).toMatchObject({ id: 'pushups', done: false, target: 20 })
    expect(liteGame([...before, push(20, today)], today).daily.done).toBe(false) // equal is not a beat
    const g = liteGame([...before, push(22, today)], today)
    expect(g.daily.done).toBe(true)
    expect(g.bests.pushups).toBe(22)
    const said = gains(before, [...before, push(22, today)], today)
    expect(said.daily).toBe(true)
    expect(said.celebrate).toMatchObject({ kind: 'pb', title: 'New best', sub: '+115 XP' })
    expect(said.line).toBe('+115 XP  ·  New best  ·  Daily challenge done  ·  Badge: First best')
  })
})
