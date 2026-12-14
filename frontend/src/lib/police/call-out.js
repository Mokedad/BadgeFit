// Spoken calls for the timers you do away from the phone (the agility run, the push-up counter):
// the countdown, the reps and the time. Always the phone's own voice, so nothing waits on the
// network and a number lands on its beat. In the phone app it is the native voice
// (AVSpeechSynthesizer, through RestAlert), which plays with the silent switch on; on the web,
// the browser's own speech. It speaks whether or not Hayden's chat voice is switched on, because
// these timers are used by ear.
import { speakNative } from '../rest-alert.js'

/** Says `text` now, cutting off anything still being said. Resolves true when it was spoken. */
export async function callOut(text) {
  if (!text) return false
  if (await speakNative(String(text), { lang: 'en-US', rate: 1.05, onSilent: true, flush: true })) return true
  try {
    const synth = typeof window !== 'undefined' ? window.speechSynthesis : null
    if (!synth || typeof SpeechSynthesisUtterance === 'undefined') return false
    synth.cancel()
    const u = new SpeechSynthesisUtterance(String(text))
    u.lang = 'en-US'; u.rate = 1.05; u.volume = 1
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
