// The muster: BadgeFit's own menu (Ronald, 22 Dec 2026: every app opens on its own menu after the
// MOKE intro; and of the first one, "looks to gamification, not a professional fitness app"). A
// clean training screen: today's session is the one big thing, with its muscles, its lifts and
// what they ask for; above it the week as seven days; under it four tiles with real figures, one
// for each part of the app. No cartoon, one gold button, nothing that moves by itself.
// It opens once when the app starts, and again from the badge on the Road.
import { useEffect, useMemo, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { create } from 'zustand'
import { useStore } from '../store/useStore.js'
import { todayISO } from '../lib/format.js'
import { stopDay, roadStops } from '../lib/police/road.js'
import { heights, meView } from '../lib/police/me.js'
import { menuToday, menuWeek } from '../lib/police/menu-today.js'
import { menuOnStart } from '../lib/police/muster.js'
import { beep, beepVolume } from '../lib/police/bot-voice.js'
import { isLite } from '../lib/app-flavour.js'
import { useCrew } from './Crew.jsx'
import { useNearby } from './NearbyBots.jsx'
import { startToday } from './DaySheet.jsx'
import BadgeLogo from './BadgeLogo.jsx'
import BodyMap from './BodyMap.jsx'
import RunShape from './RunShape.jsx'
import Icon from './Icon.jsx'
import '../me.css'

export const useMuster = create(() => ({ open: false, seen: false }))
export const openMuster = () => useMuster.setState({ open: true, seen: true })
const close = () => useMuster.setState({ open: false })

const hello = h => (h < 5 ? 'Up late' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening')
const DAY_SAID = { done: 'trained', plan: 'planned', missed: 'missed', rest: 'rest', test: 'the day itself', off: 'not in your plan yet' }
const KICK = { active: 'In progress', done: 'Today', gym: 'Today', run: 'Today', first: 'Today', test: 'Today', rest: 'Today' }
const GO = { active: 'Resume', done: 'See today', gym: 'Start', run: 'Start', first: 'Start', test: 'Open', rest: 'See the week' }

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

/** Six weeks as bars, this week in full colour. */
function Bars({ values }) {
  const h = heights(values)
  return <span className="mn-bars" aria-hidden="true">{h.map((v, i) => <i key={i} className={i === h.length - 1 ? 'now' : ''} style={{ height: Math.max(v, 8) + '%' }} />)}</span>
}

/** A part of the app: its name, one figure, the picture of it, and a line under it. */
function Tile({ k, icon, value, unit, note, onClick, label, children }) {
  return <button type="button" className="mn-t" data-tile={k} onClick={onClick} aria-label={label}>
    <span className="mn-tk">{k}<Icon name={icon} /></span>
    <span className="mn-tv"><b>{value}</b>{unit && <small>{unit}</small>}</span>
    <span className="mn-tp">{children}</span>
    {note && <span className="mn-tn">{note}</span>}
  </button>
}

function Menu() {
  const nav = useNavigate()
  const box = useRef(null)
  const S = useStore(s => s.S)
  const user = useStore(s => s.user)
  const crew = useCrew(s => s.crew)
  const live = useNearby(s => s.live)
  const P = S.police || {}
  const today = todayISO()
  const deps = [S.workouts, S.police, S.dayPlan, S.routines, S.week, S.active, S.bodyweight, today]
  const d = useMemo(() => menuToday(S, today), deps) // eslint-disable-line react-hooks/exhaustive-deps
  const week = useMemo(() => menuWeek(S, today), deps) // eslint-disable-line react-hooks/exhaustive-deps
  const me = useMemo(() => meView(S, today), deps) // eslint-disable-line react-hooks/exhaustive-deps
  const first = String(P.name || user?.name || '').trim().split(/\s+/)[0]
  const go = to => () => { close(); nav(to, { replace: true }) }
  const start = () => {
    if (d.state === 'active') { close(); nav('/workout'); return }
    if (!['gym', 'run', 'first'].includes(d.state)) { go('/home')(); return }
    try { beep('happy', beepVolume(P)) } catch { /* no sound */ }
    go('/home')()
    const stop = d.state === 'first' ? roadStops(S, today).find(s => s.iso === today) : null
    startToday({ first: stop?.run || null })
  }
  useEffect(() => {
    box.current?.focus({ preventScroll: true })
    const k = e => { if (e.key === 'Escape') close() }
    window.addEventListener('keydown', k)
    document.body.classList.add('mu-on')
    return () => { window.removeEventListener('keydown', k); document.body.classList.remove('mu-on') }
  }, [])

  const w = me.thisWeek, target = Math.max(me.week.target, 1), done = Math.min(me.week.done, target)
  const trained = crew.filter(c => c.today)
  const now = live.find(b => b.training)
  const km = me.bars.some(b => b.km > 0), ran = me.bars.some(b => b.runs > 0)
  const nextUp = d.next && `${stopDay(d.next.iso, today)}: ${d.next.name}${d.next.minutes && !/\d+\s*min/.test(d.next.name) ? `, ${d.next.minutes} min` : ''}`
  const showsNext = d.state === 'done' || d.state === 'rest'
  // A run in blocks is drawn as its shape; everything else as the body it works.
  const shape = !d.moves.length && d.run?.segments?.length > 1
  const figs = d.figures.map(f => `${f.v} ${f.u}`).join(', ')
  return <div className="mn" ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label="BadgeFit menu" data-noswipe>
    <header className="mn-top">
      <span className="mn-logo"><BadgeLogo size={30} /><b>BadgeFit</b></span>
      <button type="button" className="mn-x" onClick={go('/settings')} aria-label="Settings"><Icon name="gear" /></button>
    </header>

    <div className="mn-hi">
      <p>{new Date().toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      <h1>{hello(new Date().getHours())}{first ? `, ${first}` : ''}</h1>
    </div>

    <button type="button" className="mn-week" onClick={go('/home')} aria-label={`Your week: ${week.map(x => `${x.day} ${x.n} ${DAY_SAID[x.state]}`).join(', ')}. Open it`}>
      {week.map(x => <span key={x.iso} className={x.state + (x.today ? ' today' : '')} aria-hidden="true"><small>{x.day}</small><i>{x.state === 'done' ? <Icon name="check" /> : x.n}</i></span>)}
    </button>

    <section className="mn-day" data-state={d.state} data-shape={shape || undefined} aria-label="Today">
      <button type="button" className="mn-open" onClick={go('/home')} aria-label={`${d.title}${figs ? `: ${figs}` : ''}. Open today`} />
      <div className="mn-head">
        <div className="mn-what">
          <span className="mn-k">{KICK[d.state]}</span>
          <h2 className={d.title.length > 20 ? 'long' : ''}>{d.title}</h2>
          {d.about && <p>{d.about}</p>}
        </div>
        {!shape && <BodyMap className="mn-map" load={d.load} body={S.body} />}
      </div>
      {d.moves.length > 0 && <ol className="mn-moves" aria-label="First up">{d.moves.slice(0, 3).map((m, i) => <li key={m.id + i}><span>{m.name}</span><b>{m.big}</b>{m.small && <small>{m.small}</small>}</li>)}</ol>}
      {!d.moves.length && d.run && <div className="mn-run">{shape && <RunShape run={d.run} h={58} />}{d.parts.length > 0 && <ol className="mn-moves" aria-label="The run">{d.parts.map((x, i) => <li key={i}><b>{x.big}</b><span>{x.small}</span></li>)}</ol>}</div>}
      {showsNext && nextUp && <p className="mn-next"><Icon name="calendar" />{nextUp}</p>}
      <div className="mn-foot">
        <dl>{d.figures.map(f => <div key={f.u}><dt>{f.u}</dt><dd>{f.v}</dd></div>)}</dl>
        <button type="button" className={'mn-go' + (showsNext || d.state === 'test' ? ' quiet' : '')} onClick={start} aria-label={`${GO[d.state]}${showsNext ? '' : `: ${d.title}`}`}>
          {!showsNext && d.state !== 'test' && <Icon name="play" />}{GO[d.state]}
        </button>
      </div>
    </section>

    <nav className="mn-grid" aria-label="Where to">
      <Tile k="Plan" icon="calendar" value={me.plan ? `Week ${Math.min(me.plan.week, me.plan.last)}` : `${done} of ${target}`} unit={me.plan ? `of ${me.plan.last}` : 'this week'}
        note={me.plan ? `${done} of ${target} this week` : 'sessions on your plan'} onClick={go('/police?tab=plan')} label={`Plan: ${me.plan ? me.plan.label + ', ' : ''}${done} of ${target} sessions this week`}>
        <span className="mn-bar" aria-hidden="true"><i style={{ width: (me.plan?.pct || Math.round(done / target * 100)) + '%' }} /></span>
      </Tile>
      <Tile k="Runs" icon="figureRun" value={!ran ? 'Coached' : km ? w.km : w.min} unit={!ran ? '' : km ? 'km' : 'min'} note={ran ? `${w.runs} ${w.runs === 1 ? 'run' : 'runs'} this week` : 'Easy, hills and sprints'} onClick={go('/police?tab=run')} label={`Runs: ${w.runs} this week, ${km ? `${w.km} km` : `${w.min} minutes`}`}>
        {ran && <Bars values={me.bars.map(b => (km ? b.km : b.min))} />}
      </Tile>
      <Tile k="Community" icon="crew" value={crew.length ? trained.length : 'Join in'} unit={crew.length ? 'trained today' : ''} onClick={go('/community')}
        note={now ? <span className="mn-live"><i aria-hidden="true" /><span>{now.name} is training</span></span> : crew.length ? `${crew.length} in your crew` : 'People on the same plan'} label={`Community${crew.length ? `: ${trained.length} trained today` : ''}${now ? `. ${now.name} is training now` : ''}`}>
        {crew.length > 0 && <span className="mn-faces" aria-hidden="true">{[...trained, ...crew.filter(c => !c.today)].slice(0, 5).map((c, i) => <i key={i} className={c.today ? 'on' : ''}>{(c.name || '?').slice(0, 1).toUpperCase()}</i>)}</span>}
      </Tile>
      {me.body
        ? <Tile k="Progress" icon="chartLine" value={me.body.now} unit={me.body.unit} note={me.body.change ? `${me.body.change > 0 ? 'Up' : 'Down'} ${Math.abs(me.body.change)} ${me.body.unit} so far` : `${me.sessions} ${me.sessions === 1 ? 'session' : 'sessions'} so far`} onClick={go('/police?tab=me')} label={`Progress: ${me.body.now} ${me.body.unit}, ${me.sessions} sessions so far`}>
          {me.body.spark && <svg className="mn-spark" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><polyline points={me.body.spark} /></svg>}
        </Tile>
        : <Tile k="Progress" icon="chartLine" value={me.sessions} unit={me.sessions === 1 ? 'session' : 'sessions'} note={me.sessions ? `${w.sessions} this week` : 'The first one counts'} onClick={go('/police?tab=me')} label={`Progress: ${me.sessions} sessions so far`}>{me.sessions > 0 && <Bars values={me.bars.map(b => b.sessions)} />}</Tile>}
    </nav>
  </div>
}
