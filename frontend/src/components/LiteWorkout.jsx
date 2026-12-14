// PCT Lite's Workout tab, as BadgeFit's "This week" path (Ronald, 14 Dec 2026): three days joined
// by a dotted trail, the next one a big gold Play with Hayden beside it, then the PCT again to see
// the improvement on last time. A gym day starts in BadgeFit's own workout screen, the run day as
// the guided run with Hayden. Starting a day ticks it off this week (lib/police/lite-workout.js).
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { EXIDX } from '../lib/exercises.js'
import { readiness } from '../lib/police/standards.js'
import { litePath, ensureLiteRoutine, markLiteDone } from '../lib/police/lite-workout.js'
import { runById, runMinutes } from '../lib/police/runs.js'
import { todayISO } from '../lib/format.js'
import { beginWorkout } from '../sheets.jsx'
import { countInRun } from './CountIn.jsx'
import { Thumb } from './Media.jsx'
import { HaydenMark } from './HaydenBot.jsx'
import BadgeMark from './BadgeMark.jsx'
import Icon from './Icon.jsx'
import BeepTrainer from './BeepTrainer.jsx'

/** Starts one day: the run as the guided run, a gym day straight into the session (no weigh-in). */
export function startLiteDay(d) {
  const st = useStore.getState().S
  if (st.active) { window.location.hash = '#/workout'; return }
  useStore.getState().update(s => { s.police = { ...(s.police || {}), ...markLiteDone(s.police, d.id, todayISO()) } })
  if (d.run) { const run = runById(d.run); if (run) countInRun(run, runMinutes(run)); return }
  let id = null
  useStore.getState().update(s => { id = ensureLiteRoutine(s, d.id) })
  if (id) beginWorkout([id], null)
}

const ROW = 138, XS = [62, 36, 62, 38]

export default function LiteWorkout() {
  const nav = useNavigate()
  const P = useStore(s => s.S.police) || {}
  // The treadmill beep run (lib/police/lite-workout.js notes): practice, kept apart from PCT results.
  const [tread, setTread] = useState(false)
  if (tread) return <BeepTrainer treadmill remote={false} onClose={() => setTread(false)} onSave={v => {
    useStore.getState().update(s => { const prev = s.police?.treadBeep?.best; s.police = { ...(s.police || {}), treadBeep: { best: prev && Number(prev) >= Number(v) ? prev : v, at: todayISO() } } })
    setTread(false)
  }} />
  const path = litePath(P, readiness(P.results, P.beepTarget).rows, todayISO())
  const dots = []
  for (let i = 0; i < path.length - 1; i++) for (let k = 1; k < 7; k++) {
    const t = k / 7
    dots.push(<i key={i + '-' + k} className="lw-dot" style={{ left: XS[i] + (XS[i + 1] - XS[i]) * t + '%', top: (i + 0.5) * ROW + ROW * t }} />)
  }
  return <div className="narrow lw lw-path">
    <h1 className="lw-h">This week</h1>
    <div className="lw-trail" style={{ height: path.length * ROW }}>
      {dots}
      {path.map((d, i) => {
        const x = XS[i], right = x < 50, top = i * ROW
        const run = d.run ? runById(d.run) : null
        const pct = d.id === 'pct'
        const go = pct ? () => nav('/police?tab=tests&test=1') : () => startLiteDay(d)
        const label = pct ? 'PCT again' : d.name
        return <div key={d.id} className={'lw-step ' + d.state + (pct ? ' pct' : '')}>
          <button type="button" className="lw-node" style={{ left: x + '%', top: top + ROW / 2 }} onClick={go}
            aria-label={`${pct ? 'Do the PCT again' : 'Start ' + d.name}${d.state === 'done' ? ', done this week' : ''}`}>
            {pct ? <BadgeMark size={d.state === 'next' ? 70 : 58} /> : d.state === 'next' ? <Icon name="play" /> : d.state === 'done' ? <Icon name="check" /> : <Icon name={run ? 'figureRun' : 'dumbbell'} />}
          </button>
          {d.state === 'next' && !pct && <span className="lw-coach" style={{ left: `calc(${x}% ${right ? '-' : '+'} 64px)`, top: top + ROW / 2 - 24 }} aria-hidden="true"><HaydenMark size={44} eyes="happy" /></span>}
          <div className={'lw-lab' + (right ? ' r' : ' l')} style={{ top: top + 14 }}>
            {d.state === 'next' && <em className="lw-chip">{pct ? 'Now' : 'Next'}</em>}
            {d.state === 'done' && <em className="lw-chip done">Done</em>}
            <b>{label}</b>
            <small>{pct ? (d.tried ? `Last time ${d.last} of 5 at the mark` : 'Your first test day') : run ? `${runMinutes(run)} min run` : `${d.ex.length} exercises · about 25 min`}</small>
            {!pct && !run && <span className="lw-pics" aria-hidden="true">{d.ex.slice(0, 3).map(([id]) => EXIDX[id] ? <Thumb key={id} ex={EXIDX[id]} /> : null)}</span>}
            {run && <button type="button" className="lw-tread" onClick={() => setTread(true)}><Icon name="gauge" />Treadmill{P.treadBeep?.best ? ` · best ${P.treadBeep.best}` : ''}</button>}
            {d.gap && d.state !== 'done' && <span className="lw-gap"><Icon name="target" />Your gap</span>}
          </div>
        </div>
      })}
    </div>
  </div>
}
