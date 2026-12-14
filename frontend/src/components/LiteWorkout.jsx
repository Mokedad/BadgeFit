// PCT Lite's Workout tab (lib/police/lite-workout.js): three days as cards, each with its
// exercises as pictures (or the run's shape) and one round Play. A gym day starts in BadgeFit's
// own workout screen, a run day as the guided run with Hayden. The day aimed at your biggest gap
// carries a small tag. Few words.
import { useStore } from '../store/useStore.js'
import { EXIDX } from '../lib/exercises.js'
import { readiness } from '../lib/police/standards.js'
import { liteDays, ensureLiteRoutine } from '../lib/police/lite-workout.js'
import { runById, runMinutes } from '../lib/police/runs.js'
import { beginWorkout } from '../sheets.jsx'
import { countInRun } from './CountIn.jsx'
import { Thumb } from './Media.jsx'
import RunShape from './RunShape.jsx'
import Icon from './Icon.jsx'

/** Starts one day: the run as the guided run, a gym day straight into the session (no weigh-in). */
export function startLiteDay(d) {
  const st = useStore.getState().S
  if (st.active) { window.location.hash = '#/workout'; return }
  if (d.run) { const run = runById(d.run); if (run) countInRun(run, runMinutes(run)); return }
  let id = null
  useStore.getState().update(s => { id = ensureLiteRoutine(s, d.id) })
  if (id) beginWorkout([id], null)
}

export default function LiteWorkout() {
  const P = useStore(s => s.S.police) || {}
  const days = liteDays(readiness(P.results, P.beepTarget).rows)
  return <div className="narrow lw">
    <h1 className="lw-h">Workout</h1>
    <p className="lw-sub">Three days a week. No gym needed.</p>
    <div className="lw-days">
      {days.map((d, i) => {
        const run = d.run ? runById(d.run) : null
        return <section key={d.id} className={'lw-day' + (d.gap ? ' gap' : '')} aria-label={`Day ${i + 1}: ${d.name}${d.gap ? ', aimed at your biggest gap' : ''}`}>
          <div className="lw-txt">
            <span className="lw-k">Day {i + 1}{d.gap && <em className="lw-tag"><Icon name="target" />Your gap</em>}</span>
            <b className="lw-name">{d.name}</b>
            <span className="lw-meta">{run ? `${runMinutes(run)} min` : `${d.ex.length} exercises`}</span>
            {run ? <RunShape run={run} h={22} className="lw-shape" />
              : <span className="lw-pics" aria-hidden="true">{d.ex.map(([id]) => EXIDX[id] ? <Thumb key={id} ex={EXIDX[id]} /> : null)}</span>}
          </div>
          <button type="button" className="lw-go" onClick={() => startLiteDay(d)} aria-label={`Start day ${i + 1}, ${d.name}`}><Icon name="play" /></button>
        </section>
      })}
    </div>
  </div>
}
