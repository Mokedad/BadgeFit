// PCT Lite's exercise cards (lib/police/lite-plan.js): opened from the results as a deck of
// slides, swipe or tap the arrows. What it is for, the dose, and three cues. No pictures from
// the exercise library here: those media carry their own licence (NOTICE.md).
import { useEffect, useRef, useState } from 'react'
import { useUI } from '../store/useUI.js'
import { LITE_EXERCISES } from '../lib/police/lite-plan.js'
import Icon from './Icon.jsx'

function ExerciseSlides({ ids, start = 0, close }) {
  const deck = useRef(null)
  const [at, setAt] = useState(start)
  useEffect(() => { const d = deck.current; if (d) d.scrollLeft = start * d.clientWidth }, [start])
  const go = n => { const d = deck.current; if (!d) return; const i = Math.max(0, Math.min(ids.length - 1, n)); d.scrollTo({ left: i * d.clientWidth, behavior: 'smooth' }) }
  const onScroll = () => { const d = deck.current; if (d) setAt(Math.round(d.scrollLeft / (d.clientWidth || 1))) }
  return <div className="xs" onKeyDown={e => { if (e.key === 'ArrowLeft') go(at - 1); if (e.key === 'ArrowRight') go(at + 1) }}>
    <div className="xs-deck" ref={deck} onScroll={onScroll} role="group" aria-roledescription="carousel" aria-label="Exercises">
      {ids.map((id, i) => { const ex = LITE_EXERCISES[id]; if (!ex) return null; return <section key={id} className="xs-slide" aria-roledescription="slide" aria-label={`${i + 1} of ${ids.length}: ${ex.name}`}>
        <div className="xs-pic" aria-hidden="true"><Icon name={ex.icon} /></div>
        <h3>{ex.name}</h3>
        <p className="xs-for">{ex.for}</p>
        <span className="xs-dose">{ex.dose}</span>
        <ol>{ex.cues.map(c => <li key={c}>{c}</li>)}</ol>
      </section> })}
    </div>
    <div className="xs-nav">
      <button type="button" onClick={() => go(at - 1)} disabled={at <= 0} aria-label="Previous"><Icon name="chevronLeft" /></button>
      <div className="xs-dots" aria-hidden="true">{ids.map((id, i) => <i key={id} className={i === at ? 'on' : ''} />)}</div>
      {at < ids.length - 1
        ? <button type="button" onClick={() => go(at + 1)} aria-label="Next"><Icon name="chevronRight" /></button>
        : <button type="button" onClick={close} aria-label="Done"><Icon name="check" /></button>}
    </div>
  </div>
}

export function openExerciseSlides(ids, start = 0) {
  useUI.getState().openSheet(close => <ExerciseSlides ids={ids} start={start} close={close} />)
}

export default ExerciseSlides
