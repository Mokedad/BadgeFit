// The muster: BadgeFit's own menu (Ronald, 22 Dec 2026: every app opens on its own menu, in its
// own style, after the MOKE intro). Hayden waits on the training track at first light with the one
// thing that matters today; around the gold Start are four shields, one for each place in the app.
// It opens once when the app starts, and again from the badge on the Road. Nobody is asked to
// read anything: tap a shield and you are there.
import { useEffect, useMemo, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { create } from 'zustand'
import { useStore } from '../store/useStore.js'
import { todayISO } from '../lib/format.js'
import { roadStops, musterLine, moodOf, testNameOf, weekTally } from '../lib/police/road.js'
import { daysUntil } from '../lib/police/programme.js'
import { menuOnStart } from '../lib/police/muster.js'
import { beep, beepVolume } from '../lib/police/bot-voice.js'
import { isLite } from '../lib/app-flavour.js'
import { useCrew } from './Crew.jsx'
import { HaydenMood } from './HaydenBot.jsx'
import { openHayden } from './CalmNav.jsx'
import { startToday } from './DaySheet.jsx'
import BadgeLogo from './BadgeLogo.jsx'
import Icon from './Icon.jsx'
import '../me.css'

export const useMuster = create(() => ({ open: false, seen: false }))
export const openMuster = () => useMuster.setState({ open: true, seen: true })
const close = () => useMuster.setState({ open: false })

const hello = h => (h < 5 ? 'Up late' : h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : 'Evening')
const TODAY_ICON = { gym: 'dumbbell', run: 'figureRun', walk: 'steps', first: 'play', rest: 'moon', test: 'badge' }

/** Opens the menu when the app starts on its first screen, never over a workout or a page you were on. */
export function useMusterOnStart(ready) {
  const loc = useLocation()
  const start = useStore(s => s.S.police?.start)
  const active = useStore(s => !!s.S.active)
  useEffect(() => {
    if (!ready || useMuster.getState().seen) return
    useMuster.setState({ seen: true, open: menuOnStart({ path: loc.pathname, start, active, lite: isLite() }) })
  }, [ready]) // eslint-disable-line react-hooks/exhaustive-deps
}

export default function Muster() {
  const open = useMuster(s => s.open)
  return open ? <Menu /> : null
}

function Menu() {
  const nav = useNavigate()
  const box = useRef(null)
  const S = useStore(s => s.S)
  const user = useStore(s => s.user)
  const crew = useCrew(s => s.crew)
  const P = S.police || {}
  const today = todayISO()
  const stop = useMemo(() => roadStops(S, today).find(s => s.iso === today) || null, [S.workouts, S.police, S.dayPlan, S.routines, S.week, today]) // eslint-disable-line react-hooks/exhaustive-deps
  const week = weekTally(S, today)
  const left = P.testDate ? daysUntil(P.testDate, today) : null
  const mood = moodOf(S, today)
  const first = String(P.name || user?.name || '').trim().split(/\s+/)[0]
  const line = musterLine(S, today, { crew })
  const done = stop?.state === 'done', rest = !stop || stop.kind === 'rest'
  const active = !!S.active
  const trainedToday = crew.filter(c => c.today).length
  const go = to => () => { close(); nav(to, { replace: true }) }
  const start = () => {
    try { beep('excited', beepVolume(P)) } catch { /* no sound */ }
    close()
    if (active) { nav('/workout'); return }
    if (done || rest || stop.kind === 'test') { nav('/home', { replace: true }); return }
    nav('/home', { replace: true })
    startToday({ first: stop.kind === 'first' ? stop.run : null })
  }
  useEffect(() => {
    box.current?.querySelector('.mu-go')?.focus({ preventScroll: true })
    const k = e => { if (e.key === 'Escape') close() }
    window.addEventListener('keydown', k)
    document.body.classList.add('mu-on')
    return () => { window.removeEventListener('keydown', k); document.body.classList.remove('mu-on') }
  }, [])
  const shield = (cls, icon, label, sub, onClick) => <button type="button" className={'mu-s ' + cls} onClick={onClick} aria-label={sub ? `${label}: ${sub}` : label}>
    <svg className="mu-sh" viewBox="0 0 120 132" preserveAspectRatio="none" aria-hidden="true"><path d="M60 3 L115 20 V66 C115 100 92 121 60 129 C28 121 5 100 5 66 V20 Z" /></svg>
    <span className="mu-si" aria-hidden="true"><Icon name={icon} /></span><b>{label}</b>{sub && <small>{sub}</small>}
  </button>
  const what = active ? 'Back to your workout' : done ? 'Done for today' : rest ? 'Rest day' : stop.kind === 'test' ? testNameOf(P) : stop.name
  return <div className="mu" ref={box} role="dialog" aria-modal="true" aria-label="BadgeFit menu" data-noswipe>
    <div className="mu-sky" aria-hidden="true"><i className="mu-sun" /><svg className="mu-hills" viewBox="0 0 400 120" preserveAspectRatio="none"><path d="M0 70 Q60 30 120 58 T250 46 T400 62 V120 H0 Z" className="a" /><path d="M0 92 Q90 58 170 84 T320 74 T400 86 V120 H0 Z" className="b" /></svg>
      <svg className="mu-track" viewBox="0 0 400 300" preserveAspectRatio="none"><path d="M150 0 H250 L520 300 H-120 Z" className="t" />{[165, 182, 200, 218, 235].map((x, i) => <path key={x} d={`M${x} 0 L${-60 + i * 130} 300`} className="l" />)}</svg></div>
    <header className="mu-top">
      <span className="mu-logo"><BadgeLogo size={34} /><b>Badge<i>Fit</i></b></span>
      <button type="button" className="mu-x" onClick={go('/settings')} aria-label="Settings"><Icon name="gear" /></button>
    </header>
    <div className="mu-hi">
      <h1>{hello(new Date().getHours())}{first ? `, ${first}` : ''}</h1>
      <p>{left != null && left >= 0 ? <><b>{left}</b> {left === 1 ? 'day' : 'days'} to your {testNameOf(P)}</> : 'Train today. Pass the day it counts.'}</p>
    </div>
    <div className="mu-hay">
      <button type="button" className="mu-say" onClick={() => { close(); nav('/home', { replace: true }); openHayden(nav) }} aria-label={`Hayden: ${line} Tap to ask him something`}>{line}</button>
      <span className="mu-bot" aria-hidden="true"><HaydenMood mood={mood} size={190} /></span>
    </div>
    <nav className="mu-pad" aria-label="Where to">
      {shield('s1', 'road', 'Road', `${Math.min(week.done, week.target)} of ${week.target} this week`, go('/home'))}
      {shield('s2', 'crew', 'Community', trainedToday ? `${trainedToday} trained today` : crew.length ? `${crew.length} in your crew` : 'Your people', go('/community'))}
      <button type="button" className={'mu-go' + (done || rest ? ' quiet' : '')} onClick={start} aria-label={active || done || rest ? what : `Start: ${what}${stop.minutes ? `, ${stop.minutes} minutes` : ''}`}>
        <span className="mu-gi" aria-hidden="true"><Icon name={done && !active ? 'check' : rest && !active ? 'moon' : 'play'} /></span>
        <b>{what}</b>{!active && !done && !rest && stop.minutes ? <small><Icon name={TODAY_ICON[stop.kind] || 'dumbbell'} />{stop.minutes} min</small> : null}
      </button>
      {shield('s3', 'figureRun', 'Runs', 'Coached', go('/police?tab=run'))}
      {shield('s4', 'person', 'Me', 'Progress and kit', go('/police?tab=me'))}
    </nav>
  </div>
}
