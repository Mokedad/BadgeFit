// Plays the recorded voice clips (voice-lines.js) for a line the timers say out loud, so the
// countdown, the reps, the beep levels and the form tips sound like a person rather than the
// phone reading. A line is played when every part of it has a clip ready in memory: "Hold. 20
// seconds." is "Hold." then "20" then "seconds". Otherwise it says false and the caller uses the
// phone's own voice, so a number never waits on a file. In the phone app the clip goes through the
// native player (pocket.js), which lowers your music and plays with the silent switch on.
import { VOICE_LINES, lineKey } from './voice-lines.js'
import { pocketPlay, pocketHush } from './pocket.js'
import { MOBILE as NATIVE } from '../mobile.js'

export const VOICE_BASE = '/voice/coach/'
const FILE = new Map(VOICE_LINES.map(([file, text]) => [lineKey(text), file]))
const packed = new Map() // file -> base64 mp3, from pack.json (every clip in one download)
const ready = new Map() // file -> Blob, made the first time a clip is played
let loading = null
const OFF = import.meta.env?.MODE === 'test'

/** The clip files that say `text`, in order, or null when some part has no clip. */
export function clipsFor(text) {
  const whole = lineKey(text)
  if (FILE.has(whole)) return [FILE.get(whole)]
  const out = []
  for (const sentence of String(text ?? '').split(/(?<=[.!?])\s+/)) {
    const k = lineKey(sentence)
    if (!k) continue
    if (FILE.has(k)) { out.push(FILE.get(k)); continue }
    const a = k.match(/^(\d+) (.+)$/), b = k.match(/^(.+) (\d+)$/)
    if (a && FILE.has(a[1]) && FILE.has(a[2])) { out.push(FILE.get(a[1]), FILE.get(a[2])); continue }
    if (b && FILE.has(b[1]) && FILE.has(b[2])) { out.push(FILE.get(b[1]), FILE.get(b[2])); continue }
    return null
  }
  return out.length ? out : null
}

/** Loads every clip (one small file, pack.json), quietly; without it the phone's voice speaks. */
export function warmVoice() {
  if (OFF || loading || typeof fetch !== 'function') return
  loading = fetch(VOICE_BASE + 'pack.json').then(r => (r.ok ? r.json() : null))
    .then(p => { for (const [f, b] of Object.entries(p || {})) if (typeof b === 'string' && b.length > 200) packed.set(f, b) })
    .catch(() => { loading = null })
}

function blobOf(file) {
  if (ready.has(file)) return ready.get(file)
  const b = packed.get(file)
  if (!b) return null
  try {
    const bin = atob(b), u = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i)
    const blob = new Blob([u], { type: 'audio/mpeg' })
    ready.set(file, blob)
    return blob
  } catch { return null }
}

// Load early so the first countdown already has its voice.
if (!OFF && typeof window !== 'undefined') setTimeout(warmVoice, 1200)

let turn = 0
let el = null
const stopWeb = () => { try { el?.pause() } catch { /* nothing playing */ } }

async function playWeb(blob, my) {
  if (my !== turn) return
  if (!el) el = new Audio()
  const url = URL.createObjectURL(blob)
  try {
    el.src = url
    await el.play()
    await new Promise(r => { el.onended = r; el.onerror = r; el.onpause = r })
  } finally { URL.revokeObjectURL(url) }
}

/**
 * Says `text` with the recorded voice if every part is ready, cutting off anything still being
 * said. True when it started; false (and the clips start loading) when the phone should say it.
 * `fallback` runs if the first clip then fails to play (the web page not yet allowed to play sound).
 */
export function playLine(text, fallback = null) {
  if (OFF) return false
  const files = clipsFor(text)
  if (!files) return false
  if (!files.every(f => blobOf(f))) { warmVoice(); return false }
  const my = ++turn
  if (NATIVE) pocketHush(); else stopWeb()
  ;(async () => {
    for (const [i, f] of files.entries()) {
      if (my !== turn) return
      if (NATIVE) {
        const ms = await pocketPlay(blobOf(f))
        if (!ms) { if (!i) fallback?.(); return }
        await new Promise(r => setTimeout(r, ms + 30))
      } else {
        try { await playWeb(blobOf(f), my) } catch { if (!i) fallback?.(); return }
      }
    }
  })()
  return true
}
