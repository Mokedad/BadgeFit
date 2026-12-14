// How the full BadgeFit app reaches PCT Lite.
//
// Today PCT Lite lives inside BadgeFit as a mode (S.police.lite). Once the separate
// "BadgeFit PCT Lite" app is in the App Store, fill in PCT_LITE_APP and the same button
// opens that app when it is installed, or its App Store page when it is not.

export const PCT_LITE_APP = {
  scheme: '', // e.g. 'badgefitpctlite://' once the app registers its URL scheme
  store: '', // e.g. 'https://apps.apple.com/app/id0000000000' once the app is listed
}

/** Is the separate PCT Lite app set up yet? */
export const hasLiteApp = (app = PCT_LITE_APP) => !!(app.scheme && app.store)

/**
 * Open PCT Lite. With the separate app: try its scheme, and if the page is still visible a
 * moment later (not installed), open the App Store page. Without it: switch to the in-app mode.
 * `env` is injectable for tests: { app, open, later, visible, switchMode }.
 */
export function openPctLite(env = {}) {
  const app = env.app || PCT_LITE_APP
  if (!hasLiteApp(app)) { env.switchMode?.(); return 'mode' }
  const open = env.open || (url => { window.location.href = url })
  const later = env.later || ((fn, ms) => setTimeout(fn, ms))
  const visible = env.visible || (() => typeof document === 'undefined' || document.visibilityState === 'visible')
  open(app.scheme)
  later(() => { if (visible()) open(app.store) }, 1200)
  return 'app'
}

/** Results only: the standards PCT Lite tests (grip is not one of them). */
export const liteRows = rows => rows.filter(r => r.std.id !== 'grip')
