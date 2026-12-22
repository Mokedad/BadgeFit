// Your lifts (BadgeFit, the Strength page): the exercises you do most, what you last lifted and
// how far each has come. Read from the finished workouts; warm-ups, sets not done and sessions
// kept out of progress are not counted. Pure.
import { isWarmupRow } from '../workout-model.js'
import { entryExcluded } from '../history.js'

const top = sets => sets.reduce((a, s) => (!a || s.w > a.w || (s.w === a.w && s.r > a.r) ? { w: s.w, r: s.r } : a), null)

/**
 * [{ id, w, r, d, up, n }] most trained first: the best set of the last time, the day, how much
 * heavier than the first time (0 when lighter), and how many sessions it was in. Only exercises
 * lifted with a weight: push-ups and planks have no kilos to show.
 */
export function yourLifts(S, max = 6) {
  const by = new Map()
  for (const w of S?.workouts || []) {
    for (const en of w?.entries || []) {
      if (!en?.id || entryExcluded(w, en)) continue
      const best = top((en.sets || []).filter(s => s?.done && !isWarmupRow(s) && Number(s.w) > 0 && Number(s.r) > 0))
      if (!best) continue
      const x = by.get(en.id) || { id: en.id, first: best.w, n: 0 }
      by.set(en.id, { ...x, ...best, d: w.d, n: x.n + 1 })
    }
  }
  return [...by.values()]
    .sort((a, b) => b.n - a.n || String(b.d).localeCompare(String(a.d)))
    .slice(0, max)
    .map(({ first, ...x }) => ({ ...x, up: Math.max(0, Math.round((x.w - first) * 100) / 100) }))
}
