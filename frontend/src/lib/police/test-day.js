// Test day (BadgeFit, components/TestDay.jsx): the five standards a phone can run, in the order
// the owner set (bridge, jump, push-ups, agility, beep), with the rest between, then the grip as
// one question (no dynamometer: carrying 35 kg a hand, or squeezing an orange dry, is enough), and
// the read-out. Done again once a week (retestDue). Pure.
import { standardById, evaluate, fmtResult, DEFAULT_BEEP_TARGET } from './standards.js'

export const TEST_ORDER = ['bridge', 'jump', 'pushups', 'illinois', 'beep', 'grip']
/** Grip without a dynamometer: yes is the pass mark each hand, not yet is half of it; marked `self`. */
export const GRIP_SELF = { yes: { left: 30, right: 30, self: true }, no: { left: 15, right: 15, self: true } }
/** Whether the rest runs before this standard: not before a question. */
export const restsBefore = id => id !== 'grip'
export const RETEST_DAYS = 7

/** When Test day is due again: { last (ISO or null), days since, due, next (ISO) }. A week after the last result. */
export function retestDue(results, today) {
  const last = (results || []).map(r => String(r?.at || '').slice(0, 10)).filter(Boolean).sort().at(-1) || null
  if (!last || !today) return { last, days: null, due: false, next: null }
  const d = iso => Date.parse(iso + 'T12:00:00Z')
  const days = Math.round((d(today) - d(last)) / 86400000)
  return { last, days, due: days >= RETEST_DAYS, next: new Date(d(last) + RETEST_DAYS * 86400000).toISOString().slice(0, 10) }
}
export const REST_SEC = 300

/** Is this a value the standard can be scored on? */
export const scorable = (id, v, beepTarget = DEFAULT_BEEP_TARGET) => !!evaluate(id, v, beepTarget)

/**
 * The read-out: { rows: [{ std, v, ev }], passed, tested, total, weakest (the furthest from its
 * mark among those tested, or null) }.
 */
export function testDaySummary(values, beepTarget = DEFAULT_BEEP_TARGET) {
  const rows = TEST_ORDER.map(id => {
    const v = values?.[id]
    return { std: standardById(id), v: v ?? null, ev: v != null ? evaluate(id, v, beepTarget) : null }
  })
  const tested = rows.filter(r => r.ev)
  const fails = tested.filter(r => !r.ev.pass).sort((a, b) => a.ev.pct - b.ev.pct)
  return { rows, passed: tested.filter(r => r.ev.pass).length, tested: tested.length, total: rows.length, weakest: fails[0] || null }
}

/**
 * PCT Lite's result in one line (Ronald, 22 Dec 2026: the Test day tile "is the result mainly"):
 * how many are done and at the mark, a plain verdict, and what stands between them and ready.
 * `rows` are readiness's: { std, latest, ev }.
 */
export function resultTally(rows) {
  const total = rows.length
  const done = rows.filter(r => r.ev).length
  const passed = rows.filter(r => r.ev?.pass).length
  const ready = total > 0 && passed === total
  const under = done - passed
  const left = total - done
  const more = ready ? 'All at the mark' : [under ? `${under} under` : '', left ? `${left} to do` : ''].filter(Boolean).join(', ')
  return { done, passed, total, ready, word: !done ? 'No tests yet' : ready ? 'Ready' : 'Not ready yet', more }
}

/** What Hayden says at the end. */
export function testDayLine(sum, testName = 'PCT') {
  if (!sum.tested) return 'Nothing logged this time. Run it when you are ready.'
  if (sum.passed === sum.total) return `All six passed. You are ready for your ${testName}. Now we keep you sharp and fresh.`
  const w = sum.weakest
  return `${sum.passed} of ${sum.tested} passed.${w ? ` Your biggest gap is ${w.std.name.toLowerCase()}, at ${w.ev.pct} percent. That is where we win the next weeks.` : ''}`
}

/** The results to save, dated: only the standards that were scored. */
export function testDayResults(values, at, beepTarget = DEFAULT_BEEP_TARGET) {
  return TEST_ORDER.filter(id => values?.[id] != null && scorable(id, values[id], beepTarget)).map(id => ({ id, v: values[id], at }))
}

/** The pass mark as written beside a result: "90 s", "25 reps", "under 20 s", "level 7.1". */
export function markOf(std, beepTarget = DEFAULT_BEEP_TARGET) {
  if (!std || std.id === 'grip') return ''
  if (std.id === 'beep') return `level ${beepTarget}`
  const unit = std.unit === 'reps' ? 'reps' : std.unit
  return `${std.better === 'lower' ? 'under ' : ''}${std.min} ${unit}`.trim()
}

/**
 * The results as plain text, for whoever ran the test to copy and pass on (Ronald, 14 Dec 2026:
 * usable "even for the PCT team"). One line a test: result, the app's own mark, and whether it is
 * at the mark. No official standards or branding beyond the marks the app already uses.
 */
export function resultsText(sum, date, beepTarget = DEFAULT_BEEP_TARGET) {
  const lines = sum.rows.filter(r => r.ev).map(r => `${r.std.name}: ${fmtResult(r.std.id, r.v)} (mark ${markOf(r.std, beepTarget)}) ${r.ev.pass ? 'at the mark' : 'not yet'}`)
  return [`Fitness test practice, ${date}`, `${sum.passed} of ${sum.tested} at the mark`, ...lines].join('\n')
}
