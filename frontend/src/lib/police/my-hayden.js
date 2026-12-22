// My Hayden (views/MyHayden.jsx): every piece of kit Hayden can earn, in the order it usually
// comes, with what earns it, whether it is earned, and how close the next one is. The kit itself
// is decided in lib/police/kit.js; this only lays it out. Pure.
import { KIT, KIT_RUNS, KIT_WEEKS, kitOf } from './kit.js'
import { weekTally, stripesOf } from './road.js'
import { readiness } from './standards.js'
import { SHORT } from './ready-ring.js'
import { isLite } from '../app-flavour.js'

export const SHELF = KIT.map(k => ({ ...k, gear: [k.id] }))

/**
 * [{ id, name, gear, how, earned, next, progress }] in kit order. `next` marks the first one not
 * earned yet; `progress` ({ pct, text }) says how close an unearned one is, where there is a
 * number to it.
 */
export function gearShelf(S, { today = new Date().toISOString().slice(0, 10) } = {}) {
  const P = S?.police || {}
  const got = new Set(kitOf(S, today).filter(k => k.got).map(k => k.id))
  const prog = {}
  const w = weekTally(S, today)
  if (w.target) prog.whistle = { pct: Math.round(Math.min(w.done, w.target) / w.target * 100), text: `${Math.min(w.done, w.target)} of ${w.target} this week` }
  const upTo = (n, of, what) => ({ pct: Math.round(Math.min(n, of) / of * 100), text: `${Math.min(n, of)} of ${of} ${what}` })
  const weeks = stripesOf(S, today)
  prog.bolt = upTo((P.runLog || []).length, KIT_RUNS, 'runs')
  prog.stripes = upTo(weeks, 4, 'weeks')
  prog.badge = upTo(weeks, KIT_WEEKS, 'weeks')
  if (isLite()) {
    // PCT Lite is the tests: how close the best standard is, and how many are at the mark.
    const ready = readiness(P.results || [], P.beepTarget)
    const closest = ready.rows.filter(x => x.ev).sort((a, b) => b.ev.pct - a.ev.pct)[0]
    delete prog.bolt
    if (closest) prog.bolt = { pct: closest.ev.pct, text: `Closest: ${SHORT[closest.std.id].toLowerCase()} ${closest.ev.pct}%` }
    prog.badge = { pct: Math.round(ready.passed / ready.total * 100), text: `${ready.passed} of ${ready.total} at the mark` }
  }
  const items = SHELF.map(item => ({ ...item, earned: got.has(item.id) }))
  const next = items.find(i => !i.earned)
  return items.map(i => ({ ...i, next: i === next, progress: i.earned ? null : prog[i.id] || null }))
}
