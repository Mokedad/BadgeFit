// Which app this build is. PCT Lite is its own iPhone app (Ronald, 14 Dec 2026: "pct as it own
// app but same server as badgefit"): the same code, server and accounts as BadgeFit, built with
// VITE_APP=pctlite (scripts/ios/pctlite-brand.sh, .github/workflows/pctlite-testflight.yml). It
// opens straight into PCT Lite and stays there; its BadgeFit tab opens the BadgeFit app. A
// member's PCT results are on their account, so BadgeFit shows them too. Replaced at build time,
// like MOBILE, so the BadgeFit build carries none of it.
export const PCT_APP = import.meta.env?.VITE_APP === 'pctlite'

// The BadgeFit app's address: a link to it opens BadgeFit when it is on the phone (its app links),
// and BadgeFit on the web otherwise.
export const BADGEFIT_URL = 'https://app.badgefit.com.au/'

/** Whether the app is showing PCT Lite: only ever in the PCT Lite app (Ronald, 21 Dec 2026: "remove
 * the pct feature for the app inside badgfit before we launch"). BadgeFit is the training and the
 * community; the test itself is PCT Lite's. The two share an account, and PCT Lite marks it
 * police.lite, so BadgeFit leaves that mark where it is and takes no notice of it: clearing it
 * would have the two apps undoing each other on every sync. */
export const isLite = (pct = PCT_APP) => !!pct

/** The police patch that keeps the PCT Lite app in PCT Lite, or null when nothing needs to change. */
export const pctAppPatch = (police, pct = PCT_APP) => (pct && police?.lite !== true ? { ...(police || {}), lite: true } : null)

/** PCT Lite with nobody signed in (Ronald, 22 Dec 2026: "if they're not logged in, it has to be
 * reset ... only saved if it's logged in"). The app then opens fresh every time and keeps nothing
 * on the phone: no saved copy is read at start, and changes stay in memory until it closes.
 * Signed in, it saves as BadgeFit does. Sign in with Google is for later. */
export const pctNoSave = (pct = PCT_APP, store = globalThis.localStorage) => {
  if (!pct) return false
  try { return !store?.getItem('gym_user') } catch { return true }
}

/** No camera in PCT Lite (Ronald, 22 Dec 2026: the camera form check is "not in the PCT, only in
 * the BadgeFit", during the exercise): no form check, no camera finish line, no filming. BadgeFit
 * always has it, also for someone whose account has been used in PCT Lite (police.lite). */
export const cameraOff = (police, pct = PCT_APP) => isLite(pct)

/** The PCT Lite app never asks for the camera, so its iPhone build has no camera permission text
 * (scripts/ios/pctlite-brand.sh). A photo or video picker would offer "Take Photo" and iOS closes
 * an app that opens the camera without that text, so in that build those pickers stay shut. */
export const blocksPicker = (el, pct = PCT_APP) => !!pct && el?.tagName === 'INPUT' && el.type === 'file' && /image|video/.test(el.accept || '')
export const guardPickers = (doc = globalThis.document, pct = PCT_APP) => {
  if (!pct || !doc) return () => {}
  const stop = e => { if (blocksPicker(e.target, pct)) e.preventDefault() }
  doc.addEventListener('click', stop, true)
  return () => doc.removeEventListener('click', stop, true)
}
