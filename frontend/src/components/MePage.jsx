// Me (BadgeFit, the bar's third place): your training at a glance and everything else one tap
// away. On top, your own Hayden in the kit he has earned, how far through the plan you are and
// the days left; then tiles, a picture of each number (Ronald, 22 Dec 2026: tiles to tap, not
// lists); then the tools. The tests themselves are PCT Lite's (lib/app-flavour.js isLite): this
// page only offers that app once it is in the store, and never throws an old score away.
import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { todayISO } from '../lib/format.js'
import { DEMO } from '../lib/demo.js'
import { heights, meView } from '../lib/police/me.js'
import { gearShelf } from '../lib/police/my-hayden.js'
import { moodOf } from '../lib/police/road.js'
import { testWordOf } from '../lib/police/test-name.js'
import { crewDate } from '../lib/police/crew.js'
import { hasLiteApp, liteRows, openPctLite } from '../lib/police/pct-lite-link.js'
import { readiness, standardById } from '../lib/police/standards.js'
import { SHORT, shownValue } from '../lib/police/ready-ring.js'
import { toSignIn } from '../lib/police/guest.js'
import { bwSheet } from '../sheets.jsx'
import { openGuide } from './PocketGuide.jsx'
import { openTip } from './PassItOn.jsx'
import { openPledge } from './Pledge.jsx'
import { hasPledged } from '../lib/police/pledge.js'
import HaydenBot, { HaydenMood } from './HaydenBot.jsx'
import Icon from './Icon.jsx'
import '../me.css'

/** Six weeks as bars, this week in gold. */
function Bars({ values }) {
  const h = heights(values)
  return <span className="me-bars" aria-hidden="true">{h.map((v, i) => <i key={i} className={i === h.length - 1 ? 'now' : ''} style={{ height: Math.max(v, 6) + '%' }} />)}</span>
}

/** A tile: what it is, the number, its picture, and where it goes. */
function Tile({ k, icon, value, unit, note, onClick, className = '', children, label }) {
  return <button type="button" className={'me-t ' + className} data-tile={k} onClick={onClick} aria-label={label}>
    <span className="me-tk"><Icon name={icon} />{k}</span>
    <span className="me-tv"><b>{value}</b>{unit && <small>{unit}</small>}</span>
    {children}
    {note && <span className="me-tn">{note}</span>}
  </button>
}

/** Scores from before the tests moved out (or done in PCT Lite), kept and shown, nothing to fill in. */
function SavedScores() {
  const P = useStore(s => s.S.police) || {}
  const rows = liteRows(readiness(P.results, P.beepTarget).rows).filter(r => r.latest)
  const day = iso => new Date(iso + 'T12:00:00').toLocaleDateString('en-AU', { day: 'numeric', month: 'short' })
  return <div className="me-sc">
    <h3>Your test scores</h3>
    <div className="me-scg">{rows.map(({ std, latest, ev }) => <div key={std.id} className={'me-sci' + (ev?.pass ? ' at' : '')}>
      <span>{SHORT[std.id]}</span><b>{shownValue(std.id, latest.v)}<small>{std.unit === 'reps' || std.unit === 'level' ? '' : ' ' + (standardById(std.id)?.unit || '')}</small></b>
      <small>{ev?.pass ? <><Icon name="check" /> Pass mark</> : `${ev?.pct || 0}% of the mark`} · {day(latest.at)}</small>
    </div>)}</div>
    <p>Kept safe on your account. Testing lives in the PCT Lite app.</p>
    {hasLiteApp() && <button type="button" className="me-pill" onClick={() => openPctLite()}><Icon name="target" /> Open PCT Lite</button>}
  </div>
}

export default function MePage({ setTab, openDate, openHaydenSettings }) {
  const nav = useNavigate()
  const S = useStore(s => s.S)
  const user = useStore(s => s.user)
  const P = S.police || {}
  const today = todayISO()
  const guest = !user && !DEMO
  const v = useMemo(() => meView(S, today), [S.workouts, S.police, S.bodyweight, S.dayPlan, S.routines, S.targetW, today]) // eslint-disable-line react-hooks/exhaustive-deps
  const shelf = useMemo(() => gearShelf(S, { today }), [S.workouts, S.police, S.dayPlan, today]) // eslint-disable-line react-hooks/exhaustive-deps
  const mood = moodOf(S, today)
  const got = shelf.filter(k => k.earned), next = shelf.find(k => k.next)
  const passed = shelf.find(k => k.id === 'cap')?.earned
  const w = v.thisWeek
  const first = String(P.name || user?.name || '').trim().split(/\s+/)[0]
  const target = Math.max(v.week.target, 1)
  const sheet = C => useUI.getState().openSheet(() => <C />)
  const tool = (icon, label, go) => <button key={label} type="button" className="me-tool" onClick={go}><span aria-hidden="true">{icon === 'hayden' ? <HaydenBot size={30} head /> : <Icon name={icon} />}</span><small>{label}</small></button>
  return <div className="me">
    <section className="me-top">
      <button type="button" className="me-hay" onClick={() => nav('/my-hayden')} aria-label="Your Hayden: his colour and his kit"><HaydenMood mood={mood} size={60} head /></button>
      <div className="me-who">
        <span className="me-rank">{passed ? 'Recruit' : 'Applicant'}</span>
        <h2>{first || 'Your training'}</h2>
        {v.plan ? <button type="button" className="me-plan" onClick={() => setTab('plan')} aria-label={`${v.plan.label}. Open your plan`}>
          <span>{v.plan.label}</span><span className="me-plan-b" aria-hidden="true"><i style={{ width: v.plan.pct + '%' }} /></span>
        </button> : null}
      </div>
    </section>

    <div className="me-grid">
      <Tile k={v.test.name} icon="calendar" onClick={openDate}
        value={v.test.days != null ? v.test.days : 'Set'} unit={v.test.days != null ? (v.test.days === 1 ? 'day' : 'days') : 'your date'}
        note={v.test.iso ? crewDate(v.test.iso) : 'Your plan ends on it'} label={v.test.days != null ? `${v.test.days} days to your ${testWordOf(P)}. Change the date` : 'Set your test date'} />
      <Tile k="Stripes" icon="stripes" value={v.stripes} unit={v.stripes === 1 ? 'week on plan' : 'weeks on plan'} onClick={() => nav('/home', { replace: true })} label={`${v.stripes} stripes. ${Math.min(v.week.done, target)} of ${target} sessions this week. Open the road`}>
        <span className="rd-ticks me-ticks" aria-hidden="true">{Array.from({ length: target }, (_, i) => <span key={i} className={i < v.week.done ? 'on' : ''}>{i < v.week.done && <Icon name="check" />}</span>)}</span>
      </Tile>
      <Tile k="Sessions" icon="dumbbell" value={v.sessions} unit="in all" onClick={() => nav('/stats')} note={`${w.sessions} this week`} label={`${v.sessions} sessions, ${w.sessions} this week. Open your progress`}><Bars values={v.bars.map(b => b.sessions)} /></Tile>
      <Tile k="Runs" icon="figureRun" value={w.km > 0 ? w.km : w.min} unit={w.km > 0 ? 'km this week' : 'min this week'} onClick={() => setTab('run')} note={`${w.runs} ${w.runs === 1 ? 'run' : 'runs'}`} label={`${w.runs} runs this week. Open runs`}><Bars values={v.bars.map(b => b.min)} /></Tile>
      <Tile k="Weight" icon="scale" value={v.body ? v.body.now : 'Add'} unit={v.body ? v.body.unit : 'your weight'} onClick={() => bwSheet()} note={v.body?.change ? `${v.body.change > 0 ? 'Up' : 'Down'} ${Math.abs(v.body.change)} ${v.body.unit} so far` : 'Same time, most mornings'} label={v.body ? `${v.body.now} ${v.body.unit}. Log your weight` : 'Log your weight'}>
        {v.body?.spark && <svg className="me-spark" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><polyline points={v.body.spark} /></svg>}
      </Tile>
      <Tile k="Kit" icon="gift" value={`${got.length}/${shelf.length}`} onClick={() => nav('/my-hayden')} note={next ? `Next: ${next.name.toLowerCase()}` : 'All of it'} label={`Hayden's kit: ${got.length} of ${shelf.length} earned${next ? `. Next: ${next.name}, ${next.how}` : ''}`}>
        {next && <span className="me-kit" aria-hidden="true"><HaydenBot size={46} gear={next.gear} /><span className="me-plan-b"><i style={{ width: (next.progress?.pct || 0) + '%' }} /></span></span>}
      </Tile>
    </div>

    {passed && !P.tipLeft && <button type="button" className="me-wide" onClick={openTip}><span aria-hidden="true"><Icon name="chat" /></span><b>Pass it on</b><small>One tip for the next class</small></button>}
    {guest && <button type="button" className="me-wide" onClick={() => toSignIn(nav)}><span aria-hidden="true"><Icon name="cloud" /></span><b>Keep all of this</b><small>Sign up free and it is safe on any phone</small></button>}

    <div className="me-tools">
      {tool('figureRun', 'Runs', () => setTab('run'))}
      {tool('dumbbell', 'Strength', () => setTab('strength'))}
      {tool('flame', 'Food', () => setTab('food'))}
      {tool('heart', 'Care', () => setTab('care'))}
      {tool('magnifier', 'Exercises', () => nav('/library'))}
      {tool('clipboard', 'Test week', openGuide)}
      {tool('hayden', 'Hayden', openHaydenSettings)}
      {tool('badge', hasPledged(P) ? 'Pledged' : 'Pledge', openPledge)}
      {v.tested ? tool('medal', 'Test scores', () => sheet(SavedScores)) : tool('arm', 'Muscles', () => nav('/muscles'))}
      {hasLiteApp() && tool('target', 'PCT Lite', () => openPctLite())}
    </div>
  </div>
}
