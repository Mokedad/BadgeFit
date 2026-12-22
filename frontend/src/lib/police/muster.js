// Whether the app opens on its menu (components/Muster.jsx). Pure.

/**
 * The menu greets you when the app starts fresh on its first screen with a plan set up. Not over
 * a workout under way, not when the app came back to a page you were on (lib/police/last-route.js),
 * and never in PCT Lite, which has a menu of its own.
 */
export const menuOnStart = ({ path, start, active = false, lite = false }) =>
  !lite && !!start && !active && (path === '/home' || path === '/' || path === '')
