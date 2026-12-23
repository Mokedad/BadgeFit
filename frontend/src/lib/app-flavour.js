// Which app this build is. PCT Lite is its own iPhone app, built from the same code with
// VITE_APP=pctlite; everything else is BadgeFit. Replaced at build time, like MOBILE.
export const PCT_APP = import.meta.env?.VITE_APP === 'pctlite'

/** Whether the app is showing PCT Lite: only ever in the PCT Lite app (Ronald, 21 Dec 2026: "remove
 * the pct feature for the app inside badgfit before we launch"). BadgeFit takes no notice of the
 * old switch (police.lite), so a member who last closed the app in PCT Lite opens on the road. The
 * mark and every saved result stay on the account, for PCT Lite. */
export const isLite = (pct = PCT_APP) => !!pct
