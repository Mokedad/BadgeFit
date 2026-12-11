// The agility run's camera finish line (components/AgilityTimer.jsx), like a timing gate. The
// phone stands at one end of the finish line, its camera looking along the line, so a runner
// crossing it moves through the middle of the picture. Each frame is shrunk to a few dozen pixels,
// the middle strip is turned to brightness, and the clock stops when that strip changes much more
// than it does with nobody there. Frames are read in memory and dropped: nothing is saved or sent.
// Pure, tested beside this file.

/** Brightness (0-255) of the middle columns of an RGBA frame `w` wide and `h` tall. */
export function middleStrip(rgba, w, h, share = 0.2) {
  const cols = Math.max(1, Math.round(w * share)), x0 = Math.floor((w - cols) / 2)
  const out = new Float32Array(cols * h)
  let k = 0
  for (let y = 0; y < h; y++) for (let x = x0; x < x0 + cols; x++) {
    const i = (y * w + x) * 4
    out[k++] = 0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2]
  }
  return out
}

/** The mean absolute difference of two strips of the same size, or 0. */
export function meanDiff(a, b) {
  if (!a || !b || a.length !== b.length || !a.length) return 0
  let s = 0
  for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i])
  return s / a.length
}

// armMs: the gate stays closed at the start, while the runner gets up and leaves the start line
// beside it (the fastest runs take about 13 s). trip: frames in a row over the line. floor: the
// least change that counts, in brightness steps. factor: how far over the usual flicker.
export const GATE = { armMs: 9000, trip: 2, floor: 14, factor: 3.5 }

/**
 * A gate to feed with (strip, timeMs since go). feed() returns the time the runner crossed (the
 * first frame of the change) once it trips, else null. The gate keeps a picture of the empty
 * line (each quiet frame blended in) and compares every frame with it, so someone standing in the
 * strip keeps counting as a change and a single odd frame does not. Before it is armed it only
 * learns the scene and its usual flicker (light, leaves, the phone settling).
 */
export function finishGate(rules = {}) {
  const { armMs, trip, floor, factor } = { ...GATE, ...rules }
  let bg = null, noise = null, hits = 0, first = null, done = null
  return {
    get noise() { return noise },
    get tripped() { return done },
    feed(strip, t) {
      if (done != null) return done
      if (!bg || bg.length !== strip.length) { bg = Float32Array.from(strip); return null }
      const d = meanDiff(bg, strip)
      const big = d > Math.max(floor, (noise ?? 0) * factor)
      if (!big) {
        // Learn the quiet only from frames that are not a crossing, so a runner does not raise it.
        noise = noise == null ? d : noise * 0.9 + d * 0.1
        for (let i = 0; i < bg.length; i++) bg[i] = bg[i] * 0.9 + strip[i] * 0.1
        hits = 0; first = null
        return null
      }
      if (t < armMs) return null
      if (hits === 0) first = t
      if (++hits >= trip) done = first
      return done
    },
  }
}
