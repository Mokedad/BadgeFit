import { describe, expect, it } from 'vitest'
import { menuToday, menuWeek, runTiles, targetOf, topMuscles } from './menu-today.js'
import { installPlanIn } from './install-plan.js'
import { addDays } from './road.js'
import { dayInfo } from './day-info.js'
import { runById } from './runs.js'

const MON = '2026-12-07'
function member() {
  const s = { police: { name: 'Sam', age: 30 }, routines: [], week: {}, dayPlan: {}, workouts: [], bodyweight: [], exWeights: {} }
  installPlanIn(s, { level: 'beginner', date: '2027-02-27', today: MON, now: 1 })
  Object.assign(s.police, { start: MON, joined: MON })
  // Trained once, so the ten-minute first session is behind them.
  s.workouts.push({ id: 'w0', d: addDays(MON, -9), start: 0, end: 0, entries: [] })
  return s
}
const dayOf = (s, want) => Array.from({ length: 7 }, (_, i) => addDays(MON, i)).find(iso => dayInfo(s, iso).kind === want)
const lift = (w, r, n = 3, extra = {}) => ({ id: '0025', sets: Array.from({ length: n }, () => ({ w, r, done: false, ...extra })) })

describe('what an exercise asks for', () => {
  it('says the weight with sets and reps, or the reps when there is no weight', () => {
    expect(targetOf(lift(42.5, 12))).toEqual({ big: '42.5 kg', small: '3 × 12' })
    expect(targetOf(lift(95, 5), 'lb')).toEqual({ big: '95 lb', small: '3 × 5' })
    expect(targetOf(lift(0, 15, 1))).toEqual({ big: '15 reps', small: '1 set' })
  })
  it('says seconds for a hold, and leaves warm-ups out', () => {
    expect(targetOf({ id: 'x', sets: [{ mode: 'time', sec: 40 }, { mode: 'time', sec: 40 }] })).toEqual({ big: '40 s', small: '2 sets' })
    expect(targetOf({ id: '0025', sets: [{ w: 20, r: 10, warmup: true, phase: 'warmup' }, { w: 50, r: 8 }] })).toEqual({ big: '50 kg', small: '1 × 8' })
    expect(targetOf({ id: 'x', sets: [] })).toEqual({ big: '', small: '' })
  })
})

describe('the muscles named', () => {
  it('are the busiest first, and the ones that hardly work are left out', () => {
    expect(topMuscles({ chest: 9, triceps: 5, deltoids: 4, forearm: 1 })).toEqual(['Chest', 'Triceps', 'Shoulders'])
    expect(topMuscles({})).toEqual([])
  })
})

describe('a run in small figures', () => {
  it('is its blocks when it has them', () => {
    const t = runTiles(runById('vo2-30-30'), {})
    expect(t[1]).toEqual({ big: '10×', small: 'Sprint 30 s', kind: 'work' })
    expect(t).toHaveLength(3)
  })
  it('is the zone, the heart rate and last time’s pace for one even run', () => {
    const P = { age: 30, runLog: [{ run: 'easy-30', at: '2026-12-01', min: 30, km: 4.5 }] }
    expect(runTiles(runById('easy-30'), P)).toEqual([{ big: 'Zone 2', small: 'easy, can talk' }, { big: '143', small: 'top heart rate' }, { big: '6:40', small: 'per km last time' }])
    expect(runTiles(runById('easy-30'), {})).toHaveLength(1)
  })
})

describe('the session the menu opens on', () => {
  it('is today’s lifting, with its muscles, its exercises and three figures', () => {
    const s = member(), v = menuToday(s, dayOf(s, 'gym'))
    expect(v.state).toBe('gym')
    expect(v.moves.length).toBeGreaterThan(3)
    expect(v.moves[0].name).toBeTruthy()
    expect(v.figures.map(f => f.u)).toEqual(['min', 'exercises', 'sets'])
    expect(v.figures[1].v).toBe(v.moves.length)
    expect(Object.values(v.load).some(x => x > 0)).toBe(true)
    expect(v.about).toMatch(/[A-Z]/)
  })
  it('is today’s run on a run day', () => {
    const s = member(), v = menuToday(s, dayOf(s, 'run'))
    expect(v.state).toBe('run')
    expect(v.run.segments.length).toBeGreaterThan(0)
    expect(v.parts.length).toBeGreaterThan(0)
    expect(v.figures[0].u).toBe('min')
  })
  it('is a rest day with what comes next', () => {
    const s = member(), v = menuToday(s, addDays(MON, 6))
    expect(v).toMatchObject({ state: 'rest', title: 'Rest day', figures: [], moves: [] })
    expect(v.next.name).toBeTruthy()
  })
  it('is the first ten minutes for someone who has never trained here', () => {
    const s = member(); s.workouts = []
    expect(menuToday(s, MON)).toMatchObject({ state: 'first', about: 'Ten easy minutes. Your plan builds from here', figures: [{ v: 10, u: 'min' }] })
  })
  it('is what you did once today is done', () => {
    const s = member(), iso = dayOf(s, 'gym'), r = dayInfo(s, iso).gym[0]
    s.workouts.push({ id: 'w1', d: iso, start: 1e12, end: 1e12 + 42 * 60000, routineIds: [r.id], entries: [{ id: '0025', sets: [{ w: 50, r: 10, done: true }, { w: 50, r: 10, done: true }] }] })
    const v = menuToday(s, iso)
    expect(v).toMatchObject({ state: 'done', about: 'Done for today', moves: [] })
    expect(v.figures).toEqual([{ v: 42, u: 'min' }, { v: 2, u: 'sets' }, { v: '1,000', u: 'kg lifted' }])
  })
  it('is the workout under way before anything else', () => {
    const s = member()
    s.active = { name: 'Push day', entries: [{ id: '0025', sets: [{ w: 50, r: 8, done: true }, { w: 50, r: 8 }] }] }
    expect(menuToday(s, MON)).toMatchObject({ state: 'active', title: 'Push day', figures: [{ v: '1/2', u: 'sets done' }] })
  })
  it('copes with an almost empty profile', () => {
    expect(menuToday({ police: {} }, MON).state).toBe('first')
    expect(menuWeek({ police: {} }, MON)).toHaveLength(7)
  })
})

describe('the week on the menu', () => {
  it('is Monday to Sunday, today marked, a day trained done', () => {
    const s = member(), iso = dayOf(s, 'gym')
    s.workouts.push({ id: 'w1', d: iso, start: 1, end: 2, entries: [] })
    const w = menuWeek(s, addDays(MON, 6))
    expect(w.map(x => x.day).join('')).toBe('MTWTFSS')
    expect(w.map(x => x.n)).toEqual([7, 8, 9, 10, 11, 12, 13])
    expect(w.find(x => x.iso === iso).state).toBe('done')
    expect(w[6]).toMatchObject({ today: true, state: 'rest' })
    expect(w.some(x => x.state === 'missed')).toBe(true)
  })
  it('leaves the days before you joined out', () => {
    const s = member(); s.police.joined = addDays(MON, 2)
    expect(menuWeek(s, addDays(MON, 2)).slice(0, 3).map(x => x.state)[0]).toBe('off')
  })
})
