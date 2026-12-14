// Chest first (BadgeFit): a new member's first day can be a gym day instead of the ten-minute run.
// One tap on the first-session stop puts "Chest, Shoulders & Abs" on today, ready to start, and
// the ten-minute run moves to tomorrow: today and tomorrow swap. When the plan already has chest
// tomorrow it is a plain swap; when tomorrow holds something else, that session and the ones after
// it move a day later (the on-shift rule, road.js pushBack), so nothing in the week is lost.
// The tap can be taken back the same day, and everything it changed goes back as it was.
// A mutator for useStore's update(s => ...), like install-plan.js.
import { effectiveRoutineIds } from '../history.js'
import { uid } from '../format.js'
import { routineFor, phaseOf } from './programme.js'
import { addDays, firstRun, pushBack } from './road.js'
import { runMinutes } from './runs.js'

/** The plan's chest day, or the one made for chest first, if it is still there. */
export function chestRoutineId(s) {
  const P = s?.police || {}
  const has = id => !!id && (s?.routines || []).some(r => r.id === id)
  if (has(P.keys?.chest)) return P.keys.chest
  if (has(P.chestFirst?.routine)) return P.chestFirst.routine
  return null
}

/** Whether chest first can be offered: brand new (nothing trained yet), and not already on today. */
export function canChestFirst(s, today) {
  if ((s?.workouts || []).length) return false
  return s?.police?.chestFirst?.on !== today
}

/** Whether today is the chest-first swap, still undoable (nothing trained yet). */
export const isChestFirst = (s, today) => !(s?.workouts || []).length && s?.police?.chestFirst?.on === today

/**
 * Today becomes the chest session and the ten-minute first run moves to tomorrow. Mutates `s`.
 * Returns true when something changed.
 */
export function chestFirstIn(s, today) {
  if (!canChestFirst(s, today)) return false
  s.routines = s.routines || []
  s.dayPlan = s.dayPlan || {}
  const P0 = s.police || {}
  const tomorrow = addDays(today, 1)
  // The chest day: the plan's own, else one made at the plan's first rep range.
  let chest = chestRoutineId(s)
  let made = null
  if (!chest) {
    const level = P0.level === 'intermediate' ? 'intermediate' : 'beginner'
    const r = routineFor('chest', level, phaseOf(level, 1).range, 1)
    chest = made = uid()
    s.routines = [...s.routines, { id: chest, ...r }]
  }
  // The run that was today's first session, as a small routine for tomorrow (run-routines.js).
  // Never onto the test day itself: then the run is simply left out.
  const run = tomorrow === P0.testDate ? null : firstRun(P0)
  let runRoutine = null
  if (run) {
    runRoutine = uid()
    const base = routineFor('easy', 'beginner', '12-15')
    s.routines = [...s.routines, { id: runRoutine, name: 'First run', emoji: 'figureRun', ex: base.ex.slice(0, 1).map(e => ({ ...e, min: runMinutes(run) })) }]
  }
  // What tomorrow held: chest (a plain swap), nothing, or another session (it moves a day later).
  const view = { ...s, week: s.week || {}, workouts: s.workouts || [] }
  const tomorrowIds = run ? effectiveRoutineIds(view, tomorrow, today) : []
  const moved = tomorrowIds.length && tomorrowIds[0] !== chest ? pushBack(view, tomorrow) || {} : {}
  const patch = { ...moved, [today]: chest, ...(runRoutine ? { [tomorrow]: runRoutine } : {}) }
  const prev = Object.fromEntries(Object.keys(patch).map(k => [k, k in s.dayPlan ? s.dayPlan[k] : null]))
  s.dayPlan = { ...s.dayPlan, ...patch }
  const P = { ...(s.police || {}) }
  if (runRoutine && run) {
    P.runRoutines = { ...(P.runRoutines || {}), [runRoutine]: run.id }
    P.runLen = { ...(P.runLen || {}), [tomorrow]: { id: P.runRoutines[runRoutine], v: runMinutes(run) } }
  }
  P.chestFirst = { on: today, prev, routine: made || P0.chestFirst?.routine || null, run: runRoutine, prevRunLen: P0.runLen?.[tomorrow] ?? null }
  s.police = P
  return true
}

/** Takes chest first back: today is the ten-minute first session again. Mutates `s`. */
export function undoChestFirstIn(s, today) {
  const P = { ...(s.police || {}) }
  const cf = P.chestFirst
  if (!cf || cf.on !== today) return false
  const plan = { ...(s.dayPlan || {}) }
  for (const [k, v] of Object.entries(cf.prev || {})) { if (v == null) delete plan[k]; else plan[k] = v }
  s.dayPlan = plan
  const tomorrow = addDays(today, 1)
  if (cf.run) {
    s.routines = (s.routines || []).filter(r => r.id !== cf.run)
    const rr = { ...(P.runRoutines || {}) }; delete rr[cf.run]; P.runRoutines = rr
  }
  const len = { ...(P.runLen || {}) }
  if (cf.prevRunLen == null) delete len[tomorrow]; else len[tomorrow] = cf.prevRunLen
  P.runLen = len
  // The chest routine made for it stays (a later tap uses it again), out of the way of the plan.
  P.chestFirst = { routine: cf.routine || null }
  s.police = P
  return true
}
