// Camera on (BadgeFit): while a camera is watching a set (filming one, or a camera check on a test),
// Hayden stops listening, since the camera takes the microphone and the music may pause for it
// anyway. He listens again by himself once the camera is off. Anything that opens a camera calls
// holdCamera(true) and holdCamera(false) when it is done; a hold lets go by itself after `maxMs`, so
// a camera that closed without saying so never leaves him deaf for the rest of the workout.
let held = false, timer = null
const fns = new Set()

/** Whether a camera is on now. */
export const cameraOn = () => held

/** Camera on (true) or off (false). */
export function holdCamera(on, maxMs = 180000) {
  clearTimeout(timer); timer = null
  const was = held
  held = !!on
  if (held) timer = setTimeout(() => holdCamera(false), maxMs)
  if (was !== held) fns.forEach(f => { try { f(held) } catch { /* a listener */ } })
}

/** Calls fn(on) whenever the camera goes on or off; returns the unsubscribe. */
export function onCamera(fn) { fns.add(fn); return () => fns.delete(fn) }
