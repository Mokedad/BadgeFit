// The star's "shing" at the end of the MOKE Apps intro (Ronald, 22 Dec 2026: every app's intro
// star gets one). The same little bell as the MOKE kit's: a breath of air, then glassy notes that
// ring and shimmer away. The intro is CSS in index.html and lights its star 2.5 s in.
export const STAR_MS = 2500
const NOTES = [[2349, 0.5, 1.5, 0], [2355, 0.32, 1.4, 0], [3523, 0.34, 1.2, 0], [4722, 0.26, 0.95, 0], [6437, 0.16, 0.6, 0], [8830, 0.09, 0.4, 0], [4699, 0.16, 0.9, 0.09], [7040, 0.1, 0.7, 0.17]]

function ring(c) {
  const t = c.currentTime + 0.01
  const hp = c.createBiquadFilter(), out = c.createGain(), dl = c.createDelay(0.5), fb = c.createGain()
  hp.type = 'highpass'; hp.frequency.value = 1100; out.gain.value = 0.3; dl.delayTime.value = 0.13; fb.gain.value = 0.3
  hp.connect(out); out.connect(c.destination); out.connect(dl); dl.connect(fb); fb.connect(dl); fb.connect(c.destination)
  const len = Math.floor(c.sampleRate * 0.3), buf = c.createBuffer(1, len, c.sampleRate), a = buf.getChannelData(0)
  for (let i = 0; i < len; i++) a[i] = Math.random() * 2 - 1
  const air = c.createBufferSource(), bp = c.createBiquadFilter(), ag = c.createGain()
  air.buffer = buf; bp.type = 'bandpass'; bp.Q.value = 1.4
  bp.frequency.setValueAtTime(3200, t); bp.frequency.exponentialRampToValueAtTime(11000, t + 0.16)
  ag.gain.setValueAtTime(0.0001, t); ag.gain.exponentialRampToValueAtTime(0.5, t + 0.11); ag.gain.exponentialRampToValueAtTime(0.0001, t + 0.28)
  air.connect(bp); bp.connect(ag); ag.connect(hp); air.start(t)
  for (const [f, v, d, wait] of NOTES) {
    const o = c.createOscillator(), g = c.createGain(), s = t + 0.1 + wait
    o.frequency.value = f
    g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(v, s + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, s + d)
    o.connect(g); g.connect(hp); o.start(s); o.stop(s + d + 0.05)
  }
}

/** Plays it as the star lights up, `t` ms after launch now. Nothing when the star has already
 * landed, when sounds are off, or when the phone holds sound back until a touch: a late bell
 * over the menu would only be a stray noise. */
export function shingAtStar(on = true, t = performance.now()) {
  const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext
  if (!on || !Ctx || !Number.isFinite(t) || t > STAR_MS) return false
  setTimeout(() => {
    if (!document.getElementById('boot')) return
    try {
      const c = new Ctx(), at = Date.now(), end = () => setTimeout(() => c.close?.().catch?.(() => {}), 2600)
      if (c.state === 'running') { ring(c); end(); return }
      c.resume()?.then?.(() => { if (Date.now() - at < 500) ring(c); end() }).catch(() => {})
    } catch { /* no sound here: the intro is fine without it */ }
  }, STAR_MS - t)
  return true
}
