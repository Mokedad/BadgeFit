import { describe, it, expect } from 'vitest'
import { installPlanIn } from './install-plan.js'
import { roadStops, musterLine } from './road.js'
import { effectiveRoutineIds } from '../history.js'
import { runForRoutine } from './run-routines.js'
import { chestFirstIn, undoChestFirstIn, canChestFirst, isChestFirst, chestRoutineId } from './chest-first.js'

// A beginner on the plan who joined on Sunday 29 Nov 2026 (the plan starts Monday 30, chest day),
// testing on Sunday 20 Dec. And a guest with no plan at all.
const planned = () => {
  const s = { routines: [], programmes: [], police: {}, workouts: [], dayPlan: {} }
  installPlanIn(s, { level: 'beginner', date: '2026-12-20', today: '2026-11-29', now: Date.parse('2026-11-29T09:00:00Z') })
  s.police.joined = '2026-11-29'
  return s
}
const guest = () => ({ routines: [], police: { joined: '2026-12-13' }, workouts: [], dayPlan: {} })
const name = (s, id) => s.routines.find(r => r.id === id)?.name

describe('chest first', () => {
  it('puts a chest workout on a guest\'s first day and moves the ten-minute run to tomorrow', () => {
    const s = guest()
    const today = '2026-12-13', tomorrow = '2026-12-14'
    expect(roadStops(s, today)[0]).toMatchObject({ kind: 'first', state: 'today' })
    expect(chestFirstIn(s, today)).toBe(true)
    const [chest] = effectiveRoutineIds({ ...s, week: {} }, today, today)
    expect(name(s, chest)).toBe('Chest, Shoulders & Abs')
    expect(s.routines.find(r => r.id === chest).ex.length).toBeGreaterThan(5)
    const stops = roadStops(s, today)
    expect(stops[0]).toMatchObject({ iso: today, kind: 'gym', state: 'today', name: 'Chest, Shoulders & Abs' })
    const [runId] = effectiveRoutineIds({ ...s, week: {} }, tomorrow, today)
    const run = runForRoutine(s.police, runId, tomorrow)
    expect(run).toBeTruthy()
    expect(musterLine(s, today)).toBe('Chest today. The ten-minute run is tomorrow.')
    expect(isChestFirst(s, today)).toBe(true)
    expect(canChestFirst(s, today)).toBe(false)
  })

  it('is a plain swap when the plan has chest tomorrow', () => {
    const s = planned()
    const today = '2026-11-29', tomorrow = '2026-11-30'
    const chest = chestRoutineId(s)
    expect(effectiveRoutineIds(s, tomorrow, today)[0]).toBe(chest)
    const after = effectiveRoutineIds(s, '2026-12-01', today)
    chestFirstIn(s, today)
    expect(effectiveRoutineIds(s, today, today)).toEqual([chest])
    expect(name(s, effectiveRoutineIds(s, tomorrow, today)[0])).toBe('First run')
    // Nothing else in the week moved, and no second chest routine was made.
    expect(effectiveRoutineIds(s, '2026-12-01', today)).toEqual(after)
    expect(s.routines.filter(r => r.name === 'Chest, Shoulders & Abs')).toHaveLength(1)
    // Sunday before the plan starts is normally free: chest first still shows it.
    expect(roadStops(s, today)[0]).toMatchObject({ iso: today, kind: 'gym', state: 'today' })
  })

  it('moves tomorrow\'s other session a day later instead of losing it', () => {
    const s = planned()
    // Wednesday 2 Dec, still nothing trained: tomorrow (Thursday) is not chest.
    const today = '2026-12-02', tomorrow = '2026-12-03'
    const was = effectiveRoutineIds(s, tomorrow, today)[0]
    expect(was).toBeTruthy()
    expect(was).not.toBe(chestRoutineId(s))
    chestFirstIn(s, today)
    expect(effectiveRoutineIds(s, '2026-12-04', today)[0]).toBe(was)
  })

  it('goes back exactly as it was, and is gone once something is trained', () => {
    const s = guest()
    const today = '2026-12-13'
    const before = JSON.stringify({ dayPlan: s.dayPlan })
    chestFirstIn(s, today)
    expect(undoChestFirstIn(s, today)).toBe(true)
    expect(JSON.stringify({ dayPlan: s.dayPlan })).toBe(before)
    expect(s.routines.some(r => r.name === 'First run')).toBe(false)
    expect(roadStops(s, today)[0]).toMatchObject({ kind: 'first', state: 'today' })
    // A second tap uses the chest routine made the first time.
    chestFirstIn(s, today)
    expect(s.routines.filter(r => r.name === 'Chest, Shoulders & Abs')).toHaveLength(1)
    s.workouts.push({ id: 'w1', d: today, start: 1, end: 2, routineIds: [], entries: [] })
    expect(isChestFirst(s, today)).toBe(false)
    expect(canChestFirst(s, '2026-12-14')).toBe(false)
  })
})
