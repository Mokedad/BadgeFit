// PCT Lite's Workout tab, as BadgeFit's "This week" path (Ronald, 14 Dec 2026): three days joined
// by a dotted trail, the next one a big gold Play, then the PCT again to see
// the improvement on last time. Tapping a day opens it as BadgeFit's day sheet (its exercises as
// drawings, a round Play); every day, the run too, then plays through in BadgeFit's own workout
// screen on its own, with no Set done to tap (Ronald, 14 Dec 2026). Starting a day ticks it off
// this week (lib/police/lite-workout.js).
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { EXIDX } from '../lib/exercises.js'
import { exerciseNameFor, exerciseNameClass } from '../lib/i18n-core.js'
import { readiness } from '../lib/police/standards.js'
import { litePath, ensureLiteRoutine, markLiteDone, liteMinutes } from '../lib/police/lite-workout.js'
import { todayISO } from '../lib/format.js'
import { beginWorkout } from '../sheets.jsx'
import { Thumb } from './Media.jsx'
import BadgeMark from './BadgeMark.jsx'
import Icon from './Icon.jsx'
import BeepTrainer from './BeepTrainer.jsx'

/** Starts one day straight into the session (no weigh-in): a 5 s get-ready, then it plays through. */
export function startLiteDay(d) {
  const st = useStore.getState().S
  if (st.active) { window.location.hash = '#/workout'; return }
  useStore.getState().update(s => { s.police = { ...(s.police || {}), ...markLiteDone(s.police, d.id, todayISO()) } })
  let id = null
  useStore.getState().update(s => { id = ensureLiteRoutine(s, d.id) })
  if (!id) return
  beginWorkout([id], null)
  // Every set is timed and starts by itself (lib/auto-holds.js): the end of this short get-ready
  // counts in the first exercise, and the session runs on from there.
  useUI.getState().startRest(5, 0)
}

/** A day, opened: BadgeFit's day sheet (components/DaySheet.jsx), its drawings and a round Play. */
function LiteDaySheet({ d, close, onTread }) {
  const ex = d.ex.map(([id]) => EXIDX[id]).filter(Boolean)
  return <div className="ds lw-ds">
    <p className="ds-k">{d.state === 'done' ? 'Done this week' : d.state === 'next' ? 'Next' : 'This week'}</p>
    <h3 className="ds-t">{d.name}</h3>
    <p className="ds-s">{liteMinutes(d)} min</p>
    <div className="ds-pics">{ex.map((x, i) => <figure key={x.id + i}><Thumb ex={x} /><figcaption className={exerciseNameClass(x)}>{exerciseNameFor(x)}</figcaption></figure>)}</div>
    <div className="ds-acts">
      {d.running ? <button type="button" className="ds-r" onClick={() => { close(); onTread() }} aria-label="Treadmill beep run"><Icon name="gauge" /></button> : <span className="ds-r ghost" aria-hidden="true" />}
      <button type="button" className="ds-go" onClick={() => { close(); startLiteDay(d) }} aria-label={'Start ' + d.name}><Icon name="play" /></button>
      <span className="ds-r ghost" aria-hidden="true" />
    </div>
  </div>
}

// An even zig-zag. Each step's circle size, to keep the dotted path out from under it.
const ROW = 138, XS = [64, 36, 64, 36]
const radius = d => (d.id === 'pct' ? (d.state === 'next' ? 48 : 42) : d.state === 'next' ? 46 : 33)

export default function LiteWorkout() {
  const nav = useNavigate()
  const P = useStore(s => s.S.police) || {}
  // The treadmill beep run (lib/police/lite-workout.js notes): practice, kept apart from PCT results.
  const [tread, setTread] = useState(false)
  // A swipe across the week flips between the home and gym plans (Ronald, 14 Dec 2026): left for
  // the gym, right for home. The Home or Gym switch moves with it; a hint shows until the first flip.
  const sw = useRef(null)
  const setGym = gym => useStore.getState().update(s => { s.police = { ...(s.police || {}), liteGym: gym || undefined, liteSwiped: true } })
  const swipeDown = e => { sw.current = { x: e.clientX, y: e.clientY } }
  const swipeUp = e => {
    const d = sw.current; sw.current = null
    if (!d) return
    const dx = e.clientX - d.x, dy = e.clientY - d.y
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return
    if ((dx < 0) !== !!P.liteGym) setGym(dx < 0)
  }
  if (tread) return <BeepTrainer treadmill remote={false} onClose={() => setTread(false)} onSave={v => {
    useStore.getState().update(s => { const prev = s.police?.treadBeep?.best; s.police = { ...(s.police || {}), treadBeep: { best: prev && Number(prev) >= Number(v) ? prev : v, at: todayISO() } } })
    setTread(false)
  }} />
  const path = litePath(P, readiness(P.results, P.beepTarget).rows, todayISO())
  const dots = []
  for (let i = 0; i < path.length - 1; i++) for (let k = 1; k < 10; k++) {
    const t = k / 10
    // No dot under or touching a circle: only the stretch between them (on a phone about 360 px wide).
    const len = Math.hypot((XS[i + 1] - XS[i]) * 3.6, ROW)
    if (len * t < radius(path[i]) + 12 || len * (1 - t) < radius(path[i + 1]) + 12) continue
    dots.push(<i key={i + '-' + k} className="lw-dot" style={{ left: XS[i] + (XS[i + 1] - XS[i]) * t + '%', top: (i + 0.5) * ROW + ROW * t }} />)
  }
  return <div className="narrow lw lw-path">
    <div className="lw-top">
      <h1 className="lw-h">This week</h1>
      {/* At home or at the gym (Ronald, 14 Dec 2026: a basic gym weights plan too). Same three days. */}
      <div className="lw-where" role="group" aria-label="Where you train">
        {[['Home', false], ['Gym', true]].map(([t, gym]) => <button key={t} type="button" className={!!P.liteGym === gym ? 'on' : ''} aria-pressed={!!P.liteGym === gym}
          onClick={() => setGym(gym)}>{t}</button>)}
      </div>
    </div>
    {!P.liteSwiped && <p className="lw-hint"><Icon name="swap" />Swipe to see the {P.liteGym ? 'home' : 'gym'} plan</p>}
    <div className="lw-trail" style={{ height: path.length * ROW, touchAction: 'pan-y' }} onPointerDown={swipeDown} onPointerUp={swipeUp} onPointerCancel={() => { sw.current = null }}>
      {dots}
      {path.map((d, i) => {
        const x = XS[i], right = x < 50, top = i * ROW
        const run = d.running
        const pct = d.id === 'pct'
        const go = pct ? () => nav('/police?tab=tests&test=1') : () => useUI.getState().openSheet(close => <LiteDaySheet d={d} close={close} onTread={() => setTread(true)} />)
        const label = pct ? 'PCT again' : d.name
        return <div key={d.id} className={'lw-step ' + d.state + (pct ? ' pct' : '')}>
          <button type="button" className="lw-node" style={{ left: x + '%', top: top + ROW / 2 }} onClick={go}
            aria-label={`${pct ? 'Do the PCT again' : 'Open ' + d.name}${d.state === 'done' ? ', done this week' : ''}`}>
            {pct ? <BadgeMark size={d.state === 'next' ? 70 : 58} /> : d.state === 'next' ? <Icon name="play" /> : d.state === 'done' ? <Icon name="check" /> : <Icon name={run ? 'figureRun' : 'dumbbell'} />}
          </button>
          <div className={'lw-lab' + (right ? ' r' : ' l')} style={{ top: top + 14 }}>
            {d.state === 'next' && <em className="lw-chip">{pct ? 'Now' : 'Next'}</em>}
            {d.state === 'done' && <em className="lw-chip done">Done</em>}
            <b>{label}</b>
            <small>{pct ? (d.tried ? `Last time ${d.last} of 5 at the mark` : 'Your first test day') : d.running ? `Warm-up, ${d.ex[1]?.[1] || 10} fast runs, walk · ${liteMinutes(d)} min` : `${d.ex.length} exercises · ${liteMinutes(d)} min`}</small>
            {!pct && <span className="lw-pics" aria-hidden="true">{[...new Set(d.ex.map(([id]) => id))].slice(0, 3).map(id => EXIDX[id] ? <Thumb key={id} ex={EXIDX[id]} /> : null)}</span>}
            {run && P.treadBeep?.best && <small className="lw-best">Treadmill best {P.treadBeep.best}</small>}
            {d.gap && d.state !== 'done' && <span className="lw-gap"><Icon name="target" />Your gap</span>}
          </div>
        </div>
      })}
    </div>
  </div>
}
