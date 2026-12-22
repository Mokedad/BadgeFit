import { registerPlugin } from '@capacitor/core'

// The boot screen in index.html is the MOKE Apps intro: markup and CSS only, so the web image's
// CSP needs no new hash. It goes once the app can draw and the intro has played (3.1 s from launch,
// the same with reduced motion, then a 0.75 s fade: 3.9 s in all, as in every MOKE app), or at once
// on a script error, so it never lifts forever. It always plays in full: no tap skips it.
const INTRO_MS = 3100, CALM_MS = 3100, FADE_MS = 750

/** How long to keep the intro up, `t` ms after launch. */
export function bootWait(t, reduced) {
  if (!Number.isFinite(t)) return 0
  return Math.max(0, (reduced ? CALM_MS : INTRO_MS) - t)
}

export function hideBoot(e) {
  const b = document.getElementById('boot')
  if (!b || b.dataset.leaving) return
  b.dataset.leaving = '1'
  let wait = 0
  if (!(e instanceof Event)) {
    try {
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      wait = bootWait(performance.now(), reduced)
    } catch { wait = 0 }
  }
  setTimeout(() => {
    b.className = 'out'
    setTimeout(() => b.remove(), FADE_MS + 60)
  }, wait)
}

// The phone's own launch screen stays up until the page has painted the boot screen, so the
// WebView starting up never shows as seconds of plain black (capacitor.config.json SplashScreen
// also drops it by itself after 8 s, should this never run).
export function handOverFromLaunchScreen() {
  try {
    if (!window.Capacitor?.isNativePlatform?.()) return
    registerPlugin('SplashScreen').hide({ fadeOutDuration: 180 }).catch(() => {})
  } catch { /* no plugin in this build: the launch screen goes on its own */ }
}
