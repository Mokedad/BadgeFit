// The one bar (BadgeFit, once a plan is set up): Road, Community and Me. It replaces the app's tab
// bar and the hub's own row of tabs, so there is one way to move about and it never changes. The
// PCT Lite app has its own three (PCT, Workout, BadgeFit).
import { useLocation, useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { todayISO } from '../lib/format.js'
import { todayNow } from '../lib/police/today-now.js'
import { seenPatch } from '../lib/police/first-steps.js'
import { effectiveRoutineIds } from '../lib/history.js'
import { startFlow } from '../sheets.jsx'
import Icon from './Icon.jsx'
import { isLite, BADGEFIT_URL } from '../lib/app-flavour.js'
import { openExternal } from './CustomMedia.jsx'
import HaydenQuick from './HaydenQuick.jsx'
import ProgramUpload from './ProgramUpload.jsx'
import { DEMO } from '../lib/demo.js'

/** Hayden's "upload my own program": a member's own plan from a file or pasted text. */
export function uploadProgram() {
  if (!useStore.getState().user && !DEMO) { useUI.getState().toast('Sign up to upload your own program'); return }
  useUI.getState().openSheet(close => <ProgramUpload close={close} />)
}

/** Hayden, opened from the Road: his text sheet, today's session one tap away. */
export function openHayden(nav) {
  const now = todayNow(useStore.getState().S, todayISO())
  // Meeting Hayden ticks it off the first steps (lib/police/first-steps.js).
  const patch = seenPatch(useStore.getState().S.police, 'hayden')
  if (patch) useStore.getState().update(s => { s.police = { ...(s.police || {}), ...patch } })
  useUI.getState().openSheet(close => <HaydenQuick close={close} today={now.today} done={now.done} onCommand={cmd => {
    if (cmd === 'upload') return uploadProgram()
    if (cmd === 'plan') return nav('/home', { replace: true })
    // "Show me the test": the date and the days left. Doing the tests is PCT Lite's.
    if (cmd === 'tests') { if (isLite()) return nav('/police?tab=tests', { replace: true }); openTestDate(); return }
    // Start: straight in, today's session fitted to the time (no list to tap through).
    const st = useStore.getState().S
    if (st.active) return nav('/workout')
    const ids = effectiveRoutineIds(st, todayISO())
    if (ids.length) startFlow(ids, { auto: true }); else nav('/workout')
  }} />)
}

/** The test date, as a sheet, from anywhere (the hub's own code is fetched when it is first needed). */
export const openTestDate = () => import('../views/PoliceFit.jsx').then(m => useUI.getState().openSheet(() => <m.DateSheet />)).catch(() => {})

/** Which of the bar's three places a screen belongs to: the Road, Community, or Me (PCT Lite: PCT). */
export function navKey(pathname, search = '') {
  if (pathname === '/home' || pathname === '/plan' || (!isLite() && pathname === '/police' && /\btab=plan\b/.test(search))) return 'road'
  if (pathname === '/community') return 'community'
  if (pathname === '/lite-workout') return 'workout'
  return isLite() ? 'pct' : 'me'
}

/**
 * The one bar (BadgeFit, once a plan is set up): the Road, Community and Me, on every screen that has a
 * bar. Hayden lives on the Road; settings, food, care and the rest are filed under Me, so there
 * are three places and they never change.
 */
export default function CalmNav() {
  const nav = useNavigate()
  const loc = useLocation()
  const key = navKey(loc.pathname, loc.search)
  const go = to => () => nav(to, { replace: true })
  const tab = (k, icon, label, to) => <button className={key === k ? 'on' : ''} aria-current={key === k ? 'page' : undefined} onClick={go(to)}><Icon name={icon} /><span>{label}</span></button>
  // PCT Lite: PCT (the tests and the beep test), Workout (three days), and the way into the full
  // BadgeFit app (right). Nothing else.
  if (isLite()) {
    const lab = (k, icon, text, to) => <button className={'lite-tab' + (key === k ? ' on' : '')} aria-current={key === k ? 'page' : undefined} onClick={go(to)}><Icon name={icon} /><span>{text}</span></button>
    return <nav className="calm-nav three lite" aria-label="PCT Lite">
      {lab('pct', 'target', 'PCT', '/police?tab=tests')}
      {lab('workout', 'dumbbell', 'Workout', '/lite-workout')}
      <button className="lite-tab upgrade" onClick={() => openExternal(BADGEFIT_URL)}><Icon name="star" /><span>BadgeFit</span></button>
    </nav>
  }
  return <nav className="calm-nav three named" aria-label="BadgeFit">
    {tab('road', 'road', 'Road', '/home')}
    {tab('community', 'crew', 'Community', '/community')}
    {tab('me', 'person', 'Me', '/police?tab=me')}
  </nav>
}
