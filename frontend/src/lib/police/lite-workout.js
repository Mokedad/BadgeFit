// PCT Lite's Workout tab: a small three-day plan, the same every week, at home or at the gym. Day 1
// push and core (push-ups and the prone bridge), day 2 legs and agility (the jump and the Illinois
// run), day 3 a run for the beep test. Every day, the run too, runs in BadgeFit's own workout
// screen from a small routine made the first time, so it looks and works exactly like a BadgeFit
// session (Ronald, 14 Dec 2026: the running "should be same ... like badgfit on exercise"). The
// day aimed at the biggest gap in your results is marked. Pure, apart from the routine mutator.
import { uid } from '../format.js'

// Every exercise is a timed set that starts by itself (Ronald, 14 Dec 2026: no "Set done", it
// "goes through that training session like a badgefit"): BadgeFit's own workout screen shows the
// drawing and a one-line hint, counts 3, 2, 1, runs the time, rests, and moves on, so a new member
// learns each exercise by doing it; a swipe goes to the next or last one. Two plans with the same
// three days: at home (no equipment) and a basic gym plan for someone new to weights.
// [catalogue id, sets, seconds, rest seconds, hint].
const HOME = [
  {
    id: 'd1', name: 'Push and core', icon: 'arm', tests: ['pushups', 'bridge'],
    ex: [
      ['0662', 4, 30, 30, 'Hands under shoulders, body in one line. Chest down to a fist from the floor, then press up. Drop to your knees when your form goes.'],
      ['0630', 3, 30, 30, 'Hands under shoulders. Drive one knee to your chest, then the other, quick and light.'],
      ['0463', 3, 45, 30, 'Forearms and toes, elbows under shoulders. Squeeze your glutes and hold one straight line.'],
      ['0715', 2, 30, 30, 'On one forearm, feet stacked, hips up in a straight line. Swap sides on the next set.'],
    ],
  },
  {
    id: 'd2', name: 'Legs and agility', icon: 'arrowUp', tests: ['jump', 'illinois'],
    ex: [
      ['3948', 4, 40, 30, 'Feet shoulder width. Sit back and down until your thighs are level, chest up, then stand tall.'],
      ['0514', 4, 20, 40, 'Squat, then jump straight up. Land softly on the balls of your feet and go again.'],
      ['1160', 3, 30, 40, 'Hands down, jump your feet back, jump them in, then jump up. Steady beats fast.'],
    ],
  },
  // The run: a 5 min warm-up jog, a minute to get set, ten 30 s fast runs with 30 s easy between, a 5 min walk.
  {
    id: 'd3', name: 'Beep test run', icon: 'figureRun', tests: ['beep'], running: true,
    ex: [
      ['0685', 1, 300, 60, 'Easy jog. You should be able to talk.'],
      ['3701', 10, 30, 30, 'Run fast for 30 seconds, then jog easy until the next one starts.'],
      ['3004', 1, 300, 0, 'Walk it off and let your breathing settle.'],
    ],
  },
]
// For someone new to the gym: dumbbells and two cables, 8 to 12 controlled reps in each timed set.
const GYM = [
  {
    id: 'd1', name: 'Chest and arms', icon: 'arm', tests: ['pushups', 'bridge'],
    ex: [
      ['0289', 3, 40, 60, 'Dumbbells over your chest. Lower to chest level, press up. 8 to 12 reps with a weight you could lift twice more.'],
      ['0405', 3, 40, 60, 'Sit tall, dumbbells at shoulder height. Press up without arching your back. 8 to 12 reps.'],
      ['0294', 3, 40, 45, 'Elbows by your sides. Curl up, lower slowly. 10 to 12 reps.'],
      ['0201', 3, 40, 45, 'Elbows tucked in. Push down until your arms are straight, come back up slowly. 10 to 12 reps.'],
      ['0463', 2, 45, 30, 'Forearms and toes, elbows under shoulders. Hold one straight line.'],
    ],
  },
  {
    id: 'd2', name: 'Legs and back', icon: 'arrowUp', tests: ['jump', 'illinois'],
    ex: [
      ['1760', 3, 40, 60, 'One dumbbell held at your chest. Squat until your thighs are level, then stand. 10 to 12 reps.'],
      ['1459', 3, 40, 60, 'Soft knees, flat back. Push your hips back, lower the dumbbells to mid shin, then stand. 10 reps.'],
      ['0336', 3, 40, 60, 'Step forward and lower your back knee towards the floor, push back up. Swap legs each rep.'],
      ['0861', 3, 40, 60, 'Sit tall. Pull the handle to your belly, squeeze your shoulder blades, return slowly. 10 to 12 reps.'],
    ],
  },
  {
    id: 'd3', name: 'Treadmill run', icon: 'figureRun', tests: ['beep'], running: true,
    ex: [
      ['0684', 1, 300, 60, 'Easy jog, about 8 km/h or what suits you. You should be able to talk.'],
      ['0684', 10, 30, 30, 'Speed up for 30 seconds, then back to a jog until the next one starts.'],
      ['3004', 1, 300, 0, 'Walk it off on a flat belt and let your breathing settle.'],
    ],
  },
]
export const LITE_PLANS = { home: HOME, gym: GYM }
export const LITE_DAYS = HOME
/** The plan's days: the gym plan when police.liteGym is on, else the home one. */
export const liteDaysOf = police => (police?.liteGym ? GYM : HOME)

/** Bumped when the days change, so a routine made from older days is made again. */
export const LITE_ROUTINE_V = 3

/** The routine rows for a day, in openGym's routine shape: timed sets that run by themselves. */
export function liteRoutine(day) {
  const ex = (day?.ex || []).map(([id, sets, sec, rest, hint]) => ({ id, mode: 'time', sets, sec, prog: 'time', weight: 0, restSec: rest, autoHold: true, ...(hint ? { note: hint } : {}) }))
  return { name: day.name, emoji: day.running ? 'run' : day.icon === 'arm' ? 'arm' : 'legs', ex }
}

/** About how long a day takes, in minutes: each set's time and its rest, to the nearest 5. */
export function liteMinutes(day) {
  let sec = 0
  for (const [, sets, t, rest] of day?.ex || []) sec += sets * (t + rest)
  return Math.max(5, Math.round(sec / 300) * 5)
}

/**
 * The three days for the Workout tab, from readiness() rows ([{ std, ev }]): each day with
 * `gap: true` on the one that trains the test furthest from its mark (none until a test is done).
 */
export function liteDays(rows, police = null) {
  const short = (rows || []).filter(r => r.ev && !r.ev.pass).sort((a, b) => a.ev.pct - b.ev.pct)[0]
  const gapId = short?.std?.id || null
  return liteDaysOf(police).map(d => ({ ...d, gap: !!gapId && d.tests.includes(gapId) }))
}

/**
 * The routine id for a gym day, made the first time and remembered in police.liteRoutines
 * ({ dayId: routineId }). Made again if it was deleted, or if it is from before the run day was
 * a routine. Mutates `s`; null for a day that does not exist.
 */
export function ensureLiteRoutine(s, dayId) {
  const gym = !!s.police?.liteGym
  const day = liteDaysOf(s.police).find(d => d.id === dayId)
  if (!day) return null
  const key = (gym ? 'gym-' : '') + dayId
  const fresh = s.police?.liteRoutineV === LITE_ROUTINE_V
  const map = fresh ? s.police?.liteRoutines || {} : {}
  const have = map[key]
  if (have && (s.routines || []).some(r => r.id === have)) return have
  // Routines from older days go, so the list does not fill with old copies.
  const old = !fresh ? Object.values(s.police?.liteRoutines || {}) : []
  const id = uid()
  s.routines = [...(s.routines || []).filter(r => !old.includes(r.id)), { id, ...liteRoutine(day) }]
  s.police = { ...(s.police || {}), liteRoutineV: LITE_ROUTINE_V, liteRoutines: { ...map, [key]: id } }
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
  const days = liteDays(rows, police)
  const nextId = days.find(d => !done.includes(d.id))?.id || 'pct'
  return [
    ...days.map(d => ({ ...d, state: done.includes(d.id) ? 'done' : d.id === nextId ? 'next' : 'later' })),
    { id: 'pct', state: nextId === 'pct' ? 'next' : 'later', last: (rows || []).filter(r => r.ev?.pass).length, tried: (rows || []).some(r => r.ev) },
  ]
}
