// The push-up counter's rule (components/PushupCounter.jsx): the phone lies face up under the
// chest, and its proximity sensor says near or far. One push-up is the chest coming down close
// (near) and going back up (far); the rep counts on the way up, so a half rep that never comes
// down close does not count. A blip shorter than a real dip, a second rep faster than anyone can
// do one, and a long rest lying on the phone do not count either. Pure, tested beside this file.

export const REP_RULES = { minNearMs: 120, minRepMs: 550, maxNearMs: 6000 }

/** A counter to feed with (near, timeMs); feed() returns true when that reading finished a rep. */
export function repCounter(rules = {}) {
  const { minNearMs, minRepMs, maxNearMs } = { ...REP_RULES, ...rules }
  let near = false, since = 0, last = -Infinity, reps = 0
  return {
    get reps() { return reps },
    get near() { return near },
    feed(isNear, t) {
      isNear = !!isNear
      if (isNear === near) return false
      near = isNear
      if (isNear) { since = t; return false }
      const held = t - since
      if (held < minNearMs || held > maxNearMs || t - last < minRepMs) return false
      reps++; last = t
      return true
    },
    reset() { near = false; since = 0; last = -Infinity; reps = 0 },
  }
}
