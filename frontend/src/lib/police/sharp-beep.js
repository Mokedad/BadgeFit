// The agility timer's beep: one short, high, sharp tone, used for go, the finish line and the
// 20 s cut-off so the runner hears it from the far cones. In the iPhone app it plays through
// SharpBeepPlugin.swift, which plays it even with the phone on silent; anywhere else it is the
// page's own WAV (lib/police/tones.js), as loud as the page may play it.
import { MOBILE } from '../mobile.js'
import { tonePlayer } from './tones.js'

export const SHARP = { freq: 3100, ms: 180, rate: 44100, volume: 1, sharp: true }

let native = null
async function plugin() {
  if (!MOBILE) return null
  if (native) return native
  try { const { registerPlugin, Capacitor } = await import('@capacitor/core'); if (Capacitor?.getPlatform?.() !== 'ios') return null; native = registerPlugin('SharpBeep'); return native } catch { return null }
}

/** Call inside the tap that starts the timer. play() then beeps; release() when it closes. */
export function sharpBeeper() {
  const page = tonePlayer(SHARP)
  let p = null
  const ready = plugin().then(x => (x ? x.prepare().then(() => { p = x }, () => {}) : null))
  page.unlock()
  return {
    ready,
    play() { if (p) p.play().catch(() => page.play()); else page.play() },
    release() { if (p) p.release().catch(() => {}) },
  }
}
