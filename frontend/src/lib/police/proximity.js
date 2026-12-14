// The iPhone's proximity sensor, for the push-up counter (ProximityPlugin.swift in the iPhone app).
// Anywhere else (the web, Android, an iPad) start() answers { available: false } and the counter
// offers taps instead.
import { MOBILE } from '../mobile.js'

let plugin = null
async function sensor() {
  if (!MOBILE) return null
  if (plugin) return plugin
  try { const { registerPlugin, Capacitor } = await import('@capacitor/core'); if (Capacitor?.getPlatform?.() !== 'ios') return null; plugin = registerPlugin('Proximity'); return plugin } catch { return null }
}

/** Starts watching. onChange(near) on each change. Resolves { available, stop }. */
export async function watchProximity(onChange) {
  const p = await sensor()
  if (!p) return { available: false, stop: async () => {} }
  let handle = null
  try {
    const res = await p.start()
    if (!res?.available) return { available: false, stop: async () => {} }
    handle = await p.addListener('change', e => onChange(!!e?.near))
  } catch { return { available: false, stop: async () => {} } }
  return { available: true, stop: async () => { try { await handle?.remove() } catch { /* gone */ } try { await p.stop() } catch { /* gone */ } } }
}

/** A light tap on the phone (one rep). */
export async function buzz() {
  const p = await sensor()
  if (p) { try { await p.buzz() } catch { /* none */ } return }
  try { navigator.vibrate?.(60) } catch { /* none */ }
}
