// The Me page and the menu (components/MePage.jsx, components/Muster.jsx): your training in
// numbers, read from the profile as it stands. Sessions and runs by week, body weight, and the
// tests you passed before the tests moved to PCT Lite. Pure.
import { addDays, stripesOf, weekTally, testNameOf } from './road.js'
import { mondayOf } from './week-edit.js'
import { daysUntil, planWeekOf } from './programme.js'
import { bodyProgress } from './meals.js'

const round1 = n => Math.round(n * 10) / 10

/**
 * The last `n` weeks, oldest first: { mon, sessions, runs, min, km }. A session is a day trained
 * (two on one day count once, as they do toward a stripe); the runs are the ones logged.
 */
export function weekBars(S, today, n = 6) {
  const mon = mondayOf(today)
  const out = []
  for (let i = n - 1; i >= 0; i--) {
    const from = addDays(mon, -7 * i), to = addDays(from, 6)
    const within = d => d && d >= from && d <= to
    const days = new Set((S?.workouts || []).filter(w => within(w?.d)).map(w => w.d))
    const runs = (S?.police?.runLog || []).filter(r => within(String(r?.at || '').slice(0, 10)))
    for (const r of runs) days.add(String(r.at).slice(0, 10))
    out.push({ mon: from, sessions: days.size, runs: runs.length, min: Math.round(runs.reduce((a, r) => a + (Number(r.min) || 0), 0)), km: round1(runs.reduce((a, r) => a + (Number(r.km) || 0), 0)) })
  }
  return out
}

/** Bar heights (0 to 100) for a list of numbers: the highest is 100, nothing at all is 0. */
export function heights(list) {
  const top = Math.max(0, ...list)
  return list.map(v => (top > 0 && v > 0 ? Math.max(12, Math.round(v / top * 100)) : 0))
}

/** The points of a small line chart in a w × h box, or '' with fewer than two weights. */
export function sparkPoints(series, w = 100, h = 30) {
  if (!series || series.length < 2) return ''
  const lo = Math.min(...series), hi = Math.max(...series), r = hi - lo || 1
  return series.map((v, i) => `${round1(i / (series.length - 1) * w)},${round1(h - 2 - (v - lo) / r * (h - 4))}`).join(' ')
}

/** Where you are in the plan: { week, last, pct, label } or null without one. */
export function planProgress(P, today) {
  if (!P?.start) return null
  const pw = planWeekOf(P, today)
  if (!pw.week) return null
  if (pw.after) return { week: pw.week, last: pw.last, pct: 100, label: 'Plan done' }
  const pct = Math.max(4, Math.min(100, Math.round((pw.before ? 0 : pw.week - 1 + dayOfWeek(today) / 7) / pw.last * 100)))
  return { week: pw.week, last: pw.last, pct, label: `Week ${pw.week} of ${pw.last}` }
}
const dayOfWeek = iso => (new Date(iso + 'T12:00:00Z').getUTCDay() + 6) % 7

/** Everything the Me page says: see the fields. */
export function meView(S, today) {
  const P = S?.police || {}
  const left = P.testDate ? daysUntil(P.testDate, today) : null
  const bars = weekBars(S, today)
  const week = weekTally(S, today)
  const body = bodyProgress(S?.bodyweight, { startISO: P.start, startWeight: P.startWeight, goal: S?.targetW })
  return {
    test: { name: testNameOf(P), iso: P.testDate || null, days: left != null && left >= 0 ? left : null },
    plan: planProgress(P, today),
    stripes: stripesOf(S, today),
    week, bars, thisWeek: bars.at(-1),
    sessions: (S?.workouts || []).length,
    body: body && { now: body.now, change: body.change, spark: sparkPoints(body.series), unit: S?.unit === 'lb' ? 'lb' : 'kg' },
    // Tests done here before they moved to PCT Lite, or in PCT Lite on the same account.
    tested: (P.results || []).length > 0,
  }
}
