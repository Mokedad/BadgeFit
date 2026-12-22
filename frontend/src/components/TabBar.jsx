import { useLocation, useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { effectiveRoutineIds, effectiveRoutines } from '../lib/history.js'
import { todayISO } from '../lib/format.js'
import { t } from '../lib/i18n.js'
import Icon from './Icon.jsx'
import Elapsed from './Elapsed.jsx'
import { useConnectionTrouble } from './SyncBanner.jsx'
import { retapTab } from '../lib/scroll-top.js'
import { useUI } from '../store/useUI.js'
import CalmNav from './CalmNav.jsx'
import { isBadgeFit } from '../lib/police/guest.js'
import { DEMO } from '../lib/demo.js'
import { isLite } from '../lib/app-flavour.js'

// Module scope, not TabBar's render body. Declared inside it, `Tab` was a new function on every
// render, so React saw a different component type each time and threw the button away and built a
// fresh one — on a bar that is fixed on screen, and once a second for the whole of a rest. The
// state it took with it is the DOM node itself: focus, the :active tint, any in-flight transition.
function Tab({ active, icon, label, onClick, dot, tour }) {
  return (
    <button className={active ? 'on' : ''} onClick={onClick} data-tour={tour} aria-label={dot ? label + ', ' + t('Connection problem') : undefined}>
      <span className="tab-ic"><Icon name={icon} />{dot && <span className="tab-dot" aria-hidden="true" />}</span><span>{label}</span>
    </button>
  )
}

export default function TabBar({ onStart }) {
  const nav = useNavigate()
  const loc = useLocation()
  const S = useStore(s => s.S)
  const user = useStore(s => s.user)
  const isGuest = useStore(s => s.isGuest())
  const config = useStore(s => s.config)
  // With the connection banner switched off, a sync problem shows as a dot on Home, the tab
  // Settings lives under (#369, #330).
  const trouble = useConnectionTrouble()
  if (!user && !isGuest) return null
  // BadgeFit with a plan: its own bar, the same on every screen (components/CalmNav.jsx).
  // PCT Lite gets its three tabs from there too, with or without a plan.
  if (S.police?.start || isLite()) return <CalmNav />
  // BadgeFit before a plan is set up: the setup page has no bar of its own to move from. A member
  // who skipped the plan gets the full bar.
  if (isBadgeFit(S, config) && !DEMO && !S.police?.noPlan) return null
  const cur = loc.pathname.split('/')[1] || 'home'
  // A screen without a tab of its own lights the tab it is opened from (Muscles from both).
  const PARENT = { history: 'stats', 'structural-balance': 'stats', 'progress-photos': 'stats', measurements: 'stats', settings: 'home', checkin: 'home', muscles: 'library' }
  const parent = cur === 'muscles' && loc.state?.from === '/stats' ? 'stats' : PARENT[cur]
  const on = k => cur === k || parent === k

  // Root tabs are peers, not another level to unwind with Android Back. The tab you are already
  // on takes you to the top of its page instead (lib/scroll-top.js).
  const switchTab = path => {
    if (loc.pathname !== path || loc.search) nav(path, { replace: true })
    else retapTab(path)
  }

  const running = !!S.active && cur !== 'workout' && !S.active.editingWorkoutId && !S.active.backfill && S.active.start > 0
  // BadgeFit: today's plan done is done and dusted. Start shows a tick and starts nothing; an
  // extra workout is added on purpose from Home ("Add an extra workout"), and once one is running
  // the button resumes it as usual.
  const ids = effectiveRoutineIds(S, todayISO())
  const doneIds = new Set(S.workouts.filter(w => w.d === todayISO()).flatMap(w => [].concat(w.routineIds ?? w.routineId ?? [])))
  // Done = something trained today and every planned routine left today covered (a removed
  // plan leaves none, so a day trained and then cleared counts as done too).
  const trainedToday = S.workouts.some(w => w.d === todayISO())
  const dayDone = !S.active && !!S.police?.level && trainedToday && ids.every(id => doneIds.has(id))
  const startWorkout = () => {
    if (dayDone) { useUI.getState().toast('Today is done. Want more? Add an extra workout on Home.'); return }
    if (!S.active) {
      // A weekday can hold several routines; start the combined session if any of them has
      // exercises, otherwise fall through to the picker.
      if (effectiveRoutines(S, todayISO()).some(r => r.ex.length)) { onStart(ids); return }
    }
    nav('/workout')
  }

  return (
    <nav id="tabbar">
      <Tab active={on('home')} icon="house" label={t('Home')} dot={trouble} onClick={() => switchTab('/home')} tour="tab-home" />
      <Tab active={on('plan')} icon="calendar" label={t('Plan')} onClick={() => switchTab('/plan')} tour="tab-plan" />
      {/* On the workout screen itself there is nothing to resume, so the button reads as the
          tab it is and stays lit (#29); anywhere else it brings you back to the exercise you
          were on — the marker is kept in S.active.cur and never moves on its own (#21). The
          glyph is always play: start and resume are one concept, and an exercise is a dumbbell.
          A live session you stepped away from shows its running time instead of a word, the
          button still named Resume; a past workout being edited or logged after the fact has no
          clock to run. */}
      <button data-tour="start" className={'start' + (S.active ? ' rec' : '') + (S.active && cur === 'workout' ? ' on' : '') + (dayDone ? ' day-done' : '')} onClick={startWorkout}
        aria-label={running ? t('Resume') : dayDone ? 'Today done' : undefined} aria-disabled={dayDone || undefined}>
        <span className="cir"><Icon name={dayDone ? 'check' : 'play'} /></span>
        {dayDone ? <span>{t('Done')}</span> : running ? <span className="tab-time"><Elapsed start={S.active.start} pausedAt={S.active.pausedAt} /></span>
          : <span>{S.active ? (cur === 'workout' ? t('Workout') : S.active.editingWorkoutId ? t('Edit workout') : t('Resume')) : t('Start')}</span>}
      </button>
      <Tab active={on('stats')} icon="chart" label={t('Stats')} onClick={() => switchTab('/stats')} tour="tab-stats" />
      <Tab active={on('library')} icon="dumbbell" label={t('Exercises')} onClick={() => switchTab('/library')} tour="tab-library" />
    </nav>
  )
}
