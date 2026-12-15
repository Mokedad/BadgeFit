// Spoken calls for the timers you do away from the phone (the agility run, the push-up counter,
// the beep test, the form coach): the countdown, the reps, the levels and the tips. First a natural
// recorded voice (voice-pack.js: clips that ship with the app, so nothing waits on the network and
// a number lands on its beat); for a line with no clip, the phone's own voice. In the phone app
// that is the native voice (AVSpeechSynthesizer, through RestAlert), which plays with the silent
// switch on; on the web, the browser's own speech. It speaks whether or not Hayden's chat voice is
// switched on, because these timers are used by ear.
import { speakNative } from '../rest-alert.js'
import { playLine } from './voice-pack.js'

// The clearest English voice the device has, for the browser's speech: a premium or enhanced
// voice first, an Australian one before others of the same quality, never a novelty voice.
const NOVELTY = /bells|bubbles|boing|cellos|organ|whisper|zarvox|trinoids|albert|bahh|jester|wobble|superstar|grandpa|grandma|rocko|shelley|sandy|flo|eddy|reed|junior|ralph|fred|kathy/i
export function clearVoice(voices) {
  const score = v => {
    const lang = String(v?.lang || '').toLowerCase().replace('_', '-')
    if (!lang.startsWith('en') || NOVELTY.test(v?.name || '')) return -1
    const name = `${v?.name || ''} ${v?.voiceURI || ''}`.toLowerCase()
    return (/premium|enhanced|natural|neural|siri/.test(name) ? 40 : 0) + (lang === 'en-au' ? 6 : lang === 'en-gb' || lang === 'en-us' ? 3 : 1) + (v.localService !== false ? 2 : 0)
  }
  return (voices || []).filter(v => score(v) >= 0).sort((a, b) => score(b) - score(a))[0] || null
}

/** Says `text` now, cutting off anything still being said. Resolves true when it was spoken. */
export async function callOut(text) {
  if (!text) return false
  if (playLine(String(text), () => phoneSays(text))) return true
  return phoneSays(text)
}

async function phoneSays(text) {
  if (await speakNative(String(text), { lang: 'en-US', rate: 1.05, onSilent: true, flush: true })) return true
  try {
    const synth = typeof window !== 'undefined' ? window.speechSynthesis : null
    if (!synth || typeof SpeechSynthesisUtterance === 'undefined') return false
    synth.cancel()
    const u = new SpeechSynthesisUtterance(String(text))
    const v = clearVoice(synth.getVoices?.())
    if (v) { u.voice = v; u.lang = v.lang } else u.lang = 'en-US'
    u.rate = 1.05; u.volume = 1
    synth.speak(u)
    return true
  } catch { return false }
}

/** A time as it is read out: "12.4 seconds", "20 seconds". */
export function spokenTime(sec) {
  const v = Math.round(Number(sec) * 10) / 10
  if (!Number.isFinite(v)) return ''
  return `${Number.isInteger(v) ? v : v.toFixed(1)} seconds`
}

/** The count before go: five, four, three, two, one. */
export const COUNTDOWN = [5, 4, 3, 2, 1]
