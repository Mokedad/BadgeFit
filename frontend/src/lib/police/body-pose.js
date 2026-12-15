// The camera form coach's body tracking (BodyPosePlugin.swift in the iPhone app: Apple's Vision,
// on the phone). The camera picture stays in the app; a small copy of one frame goes to Vision and
// only the joints come back, the frame is dropped. Anywhere else (the web, Android) there is no
// body tracking and the coach falls back to counting reps from movement (lib/police/rep-cam.js).
import { MOBILE } from '../mobile.js'

let plugin = null
async function vision() {
  if (!MOBILE) return null
  if (plugin) return plugin
  try { const { registerPlugin, Capacitor } = await import('@capacitor/core'); if (Capacitor?.getPlatform?.() !== 'ios') return null; plugin = registerPlugin('BodyPose'); return plugin } catch { return null }
}

/** Whether this phone can track the body. */
export async function bodyPoseAvailable() {
  const p = await vision()
  if (!p) return false
  try { return !!(await p.available())?.available } catch { return false }
}

/** The joints in one frame ({ name: { x, y, c } }, 0 to 1 across and down), or null. */
export async function detectPose(jpegDataUrl) {
  const p = await vision()
  if (!p || !jpegDataUrl) return null
  try {
    const res = await p.detect({ image: String(jpegDataUrl).replace(/^data:image\/jpeg;base64,/, '') })
    return res?.found ? res.joints : null
  } catch { return null }
}
