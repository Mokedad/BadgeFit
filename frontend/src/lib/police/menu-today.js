// What BadgeFit's menu says (components/Muster.jsx): today's session in real figures, the week as
// seven days, and the numbers on the four tiles. Read from the profile the way the Road, the plan
// and the session itself read it, so the menu never says something else. Pure.
import { buildCombinedEntries } from '../session-merge.js'
import { isWarmupRow, modeForEntry } from '../workout-model.js'
import { MUSCLES, MUSCLE_NAME, loadOf, loadOfWorkouts } from '../muscles.js'
import { EXIDX } from '../exercises.js'
import { exerciseNameFor } from '../i18n-core.js'
import { effectiveRoutineIds, sessionVolume, workoutDuration } from '../history.js'
import { addDays, nextStop, norm, roadStops } from './road.js'
import { dayInfo } from './day-info.js'
import { mondayOf } from './week-edit.js'
import { ZONES, hrFor, runMinutes, runParts } from './runs.js'

const DAY = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
const work = e => (e?.sets || []).filter(s => !isWarmupRow(s))
const plural = (n, one, many = one + 's') => (n === 1 ? one : many)
const trim = n => String(Math.round(n * 100) / 100)

/** What an exercise asks for: { big, small }: "50 kg" and "3 × 8", "12 reps" and "3 sets", "40 s". */
export function targetOf(entry, unit = 'kg') {
  const sets = work(entry), s = sets[0], n = sets.length
  if (!s) return { big: '', small: '' }
  const mode = modeForEntry(entry) || 'reps', times = `${n} ${plural(n, 'set')}`
  if (mode === 'time') return { big: `${s.sec || 0} s`, small: times }
  if (mode === 'cardio') return { big: `${s.min || 0} min`, small: '' }
  return Number(s.w) > 0 ? { big: `${trim(Number(s.w))} ${unit}`, small: `${n} × ${s.r || 0}` } : { big: `${s.r || 0} reps`, small: times }
}

/** The muscles that do most of it, in plain names: ["Chest", "Triceps", "Shoulders"]. */
export function topMuscles(load, n = 3) {
  // Every pull and every grip works the forearms a little: named only when they really lead.
  const of = m => (load[m] || 0) * (m === 'forearm' ? 0.5 : 1)
  const top = Math.max(0, ...MUSCLES.map(of))
  return MUSCLES.filter(m => of(m) >= top * 0.3 && of(m) > 0)
    .sort((a, b) => of(b) - of(a)).slice(0, n).map(m => (m === 'upper-back' ? 'Back' : MUSCLE_NAME[m]))
}

/**
 * A run as up to four small figures: its blocks ("10 min Warm-up", "10× Sprint 30 s"), or for one
 * even run what to hold: the zone, the heart rate for this age, and the pace you last ran it at.
 */
export function runTiles(run, P) {
  const parts = runParts(run)
  if (parts.length > 1) return parts.slice(0, 4).map(x => ({ big: x.big, small: x.label, kind: x.kind }))
  const zone = run?.segments?.[0]?.effort, hr = hrFor(zone, P?.age)
  const last = (P?.runLog || []).filter(r => r?.run === run?.id && Number(r.km) > 0 && Number(r.min) > 0).at(-1)
  const pace = last ? Math.round(last.min / last.km * 60) : 0
  return [
    ZONES[zone] && { big: ZONES[zone].name.split(' · ')[0], small: FEEL[zone] },
    hr && { big: String(hr.hi), small: 'top heart rate' },
    pace && { big: `${Math.floor(pace / 60)}:${String(pace % 60).padStart(2, '0')}`, small: 'per km last time' },
  ].filter(Boolean)
}
// What a run works, for the body map on a run day.
const RUN_LOAD = { quadriceps: 4, hamstring: 4, calves: 4, gluteal: 3, 'hip-flexors': 2, tibialis: 2, adductors: 1, abs: 1 }
const FEEL = { z1: 'very easy', z2: 'easy, can talk', z3: 'steady', z4: 'hard, few words', z5: 'flat out' }

const minutesOf = w => { const ms = workoutDuration(w); return ms > 0 ? Math.max(1, Math.round(ms / 60000)) : 0 }

/**
 * The session the menu opens on: { state, title, about, load, figures, moves, parts, run, next }.
 * `state`: active (a workout under way), done, gym, run (a walk too), first (the first ten
 * minutes), test (the day itself) or rest. `figures` are [{ v, u }], at most three. `moves` are the
 * exercises with what they ask for; `parts` a run in small figures; `load` what the body map
 * shows: today's muscles, or on a rest day the ones worked in the last seven days.
 */
export function menuToday(S0, today) {
  const S = norm(S0)
  const P = S?.police || {}
  const unit = S?.unit === 'lb' ? 'lb' : 'kg'
  const out = { state: 'rest', title: 'Rest day', about: '', load: {}, figures: [], moves: [], parts: [], run: null, next: nextStop(S, today) }
  const recent = () => loadOfWorkouts((S?.workouts || []).filter(w => w?.d > addDays(today, -7) && w.d <= today))
  const gymOf = entries => {
    const lifts = entries.filter(e => work(e).length)
    const sets = lifts.reduce((a, e) => a + work(e).length, 0)
    return {
      sets, count: lifts.length,
      load: loadOf(lifts.map(e => ({ id: e.id, ex: e.exercise || e, sets: work(e).length }))),
      moves: lifts.map(e => ({ id: e.id, name: exerciseNameFor(EXIDX[e.id] || e.exercise || { n: e.n || '' }), ...targetOf(e, unit) })),
    }
  }

  if (S?.active) {
    const g = gymOf(S.active.entries || [])
    const done = (S.active.entries || []).reduce((a, e) => a + work(e).filter(s => s.done).length, 0)
    return { ...out, state: 'active', title: S.active.name || 'Workout', load: g.load, moves: g.moves, about: 'Under way', figures: [{ v: `${done}/${g.sets}`, u: 'sets done' }] }
  }

  const stop = roadStops(S, today).find(s => s.iso === today) || null
  const d = dayInfo(S, today)

  if (stop?.state === 'done' || (d.trained && d.done)) {
    const mine = (S.workouts || []).filter(w => w?.d === today)
    const runs = (P.runLog || []).filter(r => String(r?.at || '').slice(0, 10) === today)
    const min = mine.reduce((a, w) => a + minutesOf(w), 0)
    const vol = Math.round(mine.reduce((a, w) => a + sessionVolume(w, S), 0))
    const sets = mine.reduce((a, w) => a + (w.entries || []).reduce((b, e) => b + work(e).filter(s => s.done && modeForEntry(e) !== 'cardio').length, 0), 0)
    const km = Math.round(runs.reduce((a, r) => a + (Number(r.km) || 0), 0) * 10) / 10
    const load = loadOfWorkouts(mine)
    return {
      ...out, state: 'done', title: stop?.name && stop.kind !== 'rest' ? stop.name : d.name !== 'Rest' ? d.name : mine[0]?.name || 'Training',
      about: 'Done for today', load: Object.keys(load).length ? load : recent(),
      figures: [min && { v: min, u: 'min' }, km && { v: km, u: 'km' }, sets && !km && { v: sets, u: plural(sets, 'set') }, vol && !km && { v: vol.toLocaleString('en-AU'), u: `${unit} lifted` }].filter(Boolean).slice(0, 3),
    }
  }

  if (stop?.kind === 'test') return { ...out, state: 'test', title: stop.name, about: 'Warm up ten minutes, then go', load: recent() }

  if (stop?.kind === 'first' && stop.run) {
    return { ...out, state: 'first', title: stop.run.name, about: 'Ten easy minutes. Your plan builds from here', run: stop.run, parts: runTiles(stop.run, P), load: RUN_LOAD, figures: [{ v: stop.minutes || runMinutes(stop.run), u: 'min' }] }
  }

  if (d.gym.length && stop?.kind !== 'rest') {
    const g = gymOf(buildCombinedEntries(S, effectiveRoutineIds(S, today).filter(id => d.gym.some(r => r.id === id))).entries)
    return {
      ...out, state: 'gym', title: d.name, about: topMuscles(g.load).join(', '), load: g.load, moves: g.moves, run: d.runs[0] || null,
      figures: [d.minutes && { v: d.minutes, u: 'min' }, { v: g.count, u: plural(g.count, 'exercise') }, { v: g.sets, u: plural(g.sets, 'set') }].filter(Boolean),
    }
  }
  if (d.runs.length && stop?.kind !== 'rest') {
    const run = d.runs[0], parts = runTiles(run, P)
    return { ...out, state: 'run', title: d.name, about: run.why || '', run, parts, load: RUN_LOAD, figures: [{ v: d.minutes || runMinutes(run), u: 'min' }, run.km && !run.fitted && { v: String(run.km).replace(/^about\s+/i, '~').replace(/\s*km$/i, ''), u: 'km' }].filter(Boolean) }
  }
  const worked = recent()
  return { ...out, load: worked, about: Object.keys(worked).length ? 'Worked in the last 7 days' : 'Nothing planned today' }
}

/** Monday to Sunday: { iso, day, n, state }, where state is done, today, plan, missed, rest or off. */
export function menuWeek(S, today) {
  const stops = roadStops(S, today)
  const mon = mondayOf(today)
  return DAY.map((day, i) => {
    const iso = addDays(mon, i), s = stops.find(x => x.iso === iso)
    const state = !s ? 'off' : s.state === 'done' ? 'done' : s.state === 'missed' ? 'missed' : s.kind === 'rest' ? 'rest' : s.kind === 'test' ? 'test' : 'plan'
    return { iso, day, n: Number(iso.slice(8)), state, today: iso === today, name: s?.kind === 'rest' ? 'Rest' : s?.name || '' }
  })
}
