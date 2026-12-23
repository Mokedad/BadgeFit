// After iOS restarts the app behind your back (it reloads the page when it is short of memory),
// it comes back on the screen you were on, not at the start. The screen is remembered with the
// time; one older than 10 minutes, or one of the sign-in and pairing screens, is not brought back.
export const KEEP_MS = 10 * 60 * 1000
export const LAST_ROUTE = 'badgefit_last_route'
/** Signing in starts at the start: the road, not a screen someone was on before signing out. */
export const forgetRoute = () => { try { localStorage.removeItem(LAST_ROUTE) } catch { /* private mode */ } }
// The screens worth coming back to; Home is where the app opens anyway, and sign-in screens never.
const SCREENS = /^#\/(police|plan|stats|library|workout|community|settings|measurements|progress-photos)\b/

export const rememberable = hash => SCREENS.test(String(hash || ''))

/** The screen to go back to, or null. `saved`: { h, at } as stored. */
export function restoreTarget(saved, nowHash, now = Date.now()) {
  if (!saved || typeof saved.h !== 'string' || !(now - saved.at < KEEP_MS)) return null
  if (nowHash && nowHash !== '#/' && nowHash !== '#/home' && nowHash !== '#') return null
  return rememberable(saved.h) ? saved.h : null
}

/** Where Home sends someone with no plan yet: the hub, which asks the first questions. */
export const WELCOME = '/police?welcome=1'

/**
 * True when they were sent for the first questions but have a plan after all: signing in on a new
 * phone shows Home a moment before the account's own copy lands. They belong on the road.
 */
export const hasPlanAfterAll = (search, P) => new URLSearchParams(search || '').get('welcome') === '1' && !!P?.start
