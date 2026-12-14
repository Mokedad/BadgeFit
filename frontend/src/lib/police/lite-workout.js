// PCT Lite's Workout tab: a small three-day plan, the same every week, with no gym needed. Day 1
// push and core (push-ups and the prone bridge), day 2 legs and agility (the jump and the Illinois
// run), day 3 a guided interval run (the beep test). The gym days run in BadgeFit's own workout
// screen (components/LeanWorkout.jsx) from a small routine made the first time, so they look and
// work exactly like a BadgeFit session; the run day is BadgeFit's guided run with Hayden. The day
// aimed at the biggest gap in your results is marked. Pure, apart from the routine mutator.
import { uid } from '../format.js'

// [catalogue id, sets, kind]: 'bw' reps (low, high), ['hold', seconds].
export const LITE_DAYS = [
  {
    id: 'd1', name: 'Push and core', icon: 'arm', tests: ['pushups', 'bridge'],
    ex: [['0662', 4, [8, 15]], ['0630', 3, [20, 30]], ['0463', 3, ['hold', 45]], ['0715', 2, ['hold', 30]]],
  },
  {
    id: 'd2', name: 'Legs and agility', icon: 'arrowUp', tests: ['jump', 'illinois'],
    ex: [['3948', 4, [12, 15]], ['0514', 4, [6, 8]], ['1160', 3, [8, 10]]],
  },
  { id: 'd3', name: 'Beep test run', icon: 'figureRun', tests: ['beep'], run: 'vo2-30-30' },
]

/** The routine rows for a gym day, in openGym's routine shape (programme.js gymExercise). */
export function liteRoutine(day) {
  const ex = (day?.ex || []).map(([id, sets, kind]) => kind[0] === 'hold'
    ? { id, mode: 'time', sets, sec: kind[1], prog: 'time', weight: 0 }
    : { id, sets, repsMin: kind[0], reps: kind[1], prog: 'double', weight: 0 })
  return { name: day.name, emoji: day.icon === 'arm' ? 'arm' : 'legs', ex }
}

/**
 * The three days for the Workout tab, from readiness() rows ([{ std, ev }]): each day with
 * `gap: true` on the one that trains the test furthest from its mark (none until a test is done).
 */
export function liteDays(rows) {
  const short = (rows || []).filter(r => r.ev && !r.ev.pass).sort((a, b) => a.ev.pct - b.ev.pct)[0]
  const gapId = short?.std?.id || null
  return LITE_DAYS.map(d => ({ ...d, gap: !!gapId && d.tests.includes(gapId) }))
}

/**
 * The routine id for a gym day, made the first time and remembered in police.liteRoutines
 * ({ dayId: routineId }). Made again if it was deleted. Mutates `s`; null for the run day.
 */
export function ensureLiteRoutine(s, dayId) {
  const day = LITE_DAYS.find(d => d.id === dayId)
  if (!day || day.run) return null
  const map = s.police?.liteRoutines || {}
  const have = map[dayId]
  if (have && (s.routines || []).some(r => r.id === have)) return have
  const id = uid()
  s.routines = [...(s.routines || []), { id, ...liteRoutine(day) }]
  s.police = { ...(s.police || {}), liteRoutines: { ...map, [dayId]: id } }
  return id
}

// The week's path (Ronald, 14 Dec 2026: like BadgeFit's "This week", three days only, then the PCT
// again to see the improvement). A day counts as done once it is started this week; the week runs
// Monday to Sunday. police.liteWeek = { week: 'YYYY-MM-DD' (that Monday), done: [dayId] }.
export function weekOf(iso) {
  const d = new Date(iso + 'T12:00:00')
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** The day ids done this week ([] once a new week starts). */
export const liteDone = (police, iso) => (police?.liteWeek?.week === weekOf(iso) ? police.liteWeek.done || [] : [])

/** The patch for police after starting a day: marks it done for this week. */
export function markLiteDone(police, dayId, iso) {
  const done = liteDone(police, iso)
  return { liteWeek: { week: weekOf(iso), done: done.includes(dayId) ? done : [...done, dayId] } }
}

/**
 * The path: each day as done, next (the first not done) or later, then the PCT retest, which is
 * "next" once all three days are done. `last` is how many tests were at the mark last time.
 */
export function litePath(police, rows, iso) {
  const done = liteDone(police, iso)
  const days = liteDays(rows)
  const nextId = days.find(d => !done.includes(d.id))?.id || 'pct'
  return [
    ...days.map(d => ({ ...d, state: done.includes(d.id) ? 'done' : d.id === nextId ? 'next' : 'later' })),
    { id: 'pct', state: nextId === 'pct' ? 'next' : 'later', last: (rows || []).filter(r => r.ev?.pass).length, tried: (rows || []).some(r => r.ev) },
  ]
}
