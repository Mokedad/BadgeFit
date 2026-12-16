// The camera rep check (Ronald said yes, 14 Dec 2026): the phone stands side on to you, its
// camera watching, and counts each push-up or squat as your body goes down and comes back up. It
// also says when a rep was much shorter than your others ("Go lower"). No pose model and nothing
// to download: each frame is shrunk to a few dozen pixels, small blocks of it are matched with the
// frame before to see how far they moved up or down, and that movement is added up into how high
// you are. Frames are read in memory and dropped: nothing is saved or sent. Pure, tested beside
// this file; the camera itself is components/RepCam.jsx.

/** Brightness (0-255) of each pixel of an RGBA frame, as one array. */
export function grey(rgba, w, h) {
  const out = new Float32Array(w * h)
  for (let i = 0, k = 0; k < out.length; i += 4, k++) out[k] = 0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2]
  return out
}

/**
 * How far the moving parts of the picture went down between two grey frames, in pixels (up is
 * negative), and how much of the picture moved (0 to 1). Each `block`-pixel square that changed
 * is matched against the frame before, moved up to `maxShift` pixels up or down; still squares
 * (light flicker, the wall) are left out.
 */
export function verticalMotion(prev, cur, w, h, { block = 8, maxShift = 3, minDiff = 8 } = {}) {
  if (!prev || !cur || prev.length !== cur.length) return { dy: 0, moving: 0 }
  let sum = 0, weight = 0, moving = 0, blocks = 0
  const sad = (bx, by, s) => {
    let d = 0, n = 0
    for (let y = by; y < by + block; y++) {
      const py = y - s
      if (py < 0 || py >= h) continue
      for (let x = bx; x < bx + block; x++) { d += Math.abs(cur[y * w + x] - prev[py * w + x]); n++ }
    }
    return n ? d / n : Infinity
  }
  for (let by = 0; by + block <= h; by += block) for (let bx = 0; bx + block <= w; bx += block) {
    blocks++
    const still = sad(bx, by, 0)
    if (still < minDiff) continue
    moving++
    let best = 0, bestD = still
    for (let s = -maxShift; s <= maxShift; s++) { if (!s) continue; const d = sad(bx, by, s); if (d < bestD) { bestD = d; best = s } }
    const gain = still - bestD
    if (best && gain > 0) { sum += best * gain; weight += gain }
  }
  return { dy: weight ? sum / weight : 0, moving: blocks ? moving / blocks : 0 }
}

// How far you go between the top and the bottom of a rep before it counts, in pixels of a frame
// 64 tall: a squat moves the body a lot more than a push-up seen side on.
export const TRAVEL = { squat: 6, pushup: 4 }

/**
 * A rep counter to feed with each frame's movement down (verticalMotion's dy). feed() returns
 * { reps, depth, short } on the frame a rep ends (down, then back up), else null. A rep under
 * 60% of the usual depth of your earlier reps comes back `short: true`, and still counts in
 * `reps` (the screen shows how many were short). Your height drifts back to zero slowly, so a
 * shuffle of the phone does not throw it off for long.
 */
export function repCounter(kind = 'squat', { leak = 0.995 } = {}) {
  const travel = TRAVEL[kind] || TRAVEL.squat
  let y = 0, phase = 'up', top = 0, bottom = 0, reps = 0, shorts = 0
  const depths = []
  const usual = () => { const d = depths.slice().sort((a, b) => a - b); return d.length ? d[Math.floor(d.length / 2)] : 0 }
  return {
    get reps() { return reps },
    get shorts() { return shorts },
    feed(dy) {
      y = y * leak + (Number(dy) || 0)
      if (phase === 'up') {
        if (y < top) top = y
        if (y - top >= travel) { phase = 'down'; bottom = y }
        return null
      }
      if (y > bottom) bottom = y
      if (bottom - y >= travel * 0.7) {
        const depth = bottom - top
        const short = depths.length >= 2 && depth < usual() * 0.6
        if (short) shorts++; else depths.push(depth)
        reps++; phase = 'up'; top = y
        return { reps, depth, short }
      }
      return null
    },
  }
}

/** Which camera check an exercise gets, from its catalogue name: 'pushup', 'squat' or null. */
export function repCamKind(ex) {
  const n = String(ex?.n || ex?.name || '').toLowerCase()
  if (/\bpush[- ]?ups?\b/.test(n)) return 'pushup'
  if (/\bsquats?\b/.test(n) && !/\b(hold|wall sit|machine|smith)\b/.test(n)) return 'squat'
  return null
}
