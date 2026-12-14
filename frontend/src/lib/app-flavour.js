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

/** The police patch that keeps the PCT Lite app in PCT Lite, or null when nothing needs to change. */
export const pctAppPatch = (police, pct = PCT_APP) => (pct && police?.lite !== true ? { ...(police || {}), lite: true } : null)
