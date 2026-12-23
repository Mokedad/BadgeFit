// After the member's date (BadgeFit, on the Road): Hayden asks, once, whether they started the
// Academy (or how a day they named went), and the plan follows the answer
// (lib/police/after-test.js). Getting in is the moment: confetti, Hayden puts his cap on, Applicant
// becomes Recruit, and it is worth a screenshot.
import { useEffect, useState } from 'react'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { todayISO } from '../lib/format.js'
import { afterPatch, afterChoices, afterQuestion } from '../lib/police/after-test.js'
import { installPlanIn, onBadgeFitPlan } from '../lib/police/install-plan.js'
import { goalOf, isAcademy } from '../lib/police/goal.js'
import { beep, beepVolume } from '../lib/police/bot-voice.js'
import { shareWin } from './ShareWin.jsx'
import { HaydenMood } from './HaydenBot.jsx'
import Icon from './Icon.jsx'
import { openTip } from './PassItOn.jsx'

const CONFETTI = ['#ffc629', '#ff3d67', '#2f7cf6', '#23a35d', '#ffffff', '#8b5cf6']

/** The pass moment, over the whole screen (the Road holds it: the question is gone once answered). */
export function PassMoment({ close, name }) {
  const academy = isAcademy({ testName: name })
  useEffect(() => { try { beep('excited', beepVolume(useStore.getState().S.police)) } catch { /* no sound */ } }, [])
  const [bits] = useState(() => Array.from({ length: 36 }, (_, i) => ({ left: Math.round(Math.random() * 100), c: CONFETTI[i % CONFETTI.length], d: (Math.random() * 2.2).toFixed(2), t: (2.4 + Math.random() * 1.4).toFixed(2) })))
  return <div className="pm" role="dialog" aria-label={academy ? "You're in" : 'You passed'}>
    <div className="pm-conf" aria-hidden="true">{bits.map((b, i) => <span key={i} style={{ left: b.left + '%', background: b.c, animationDelay: b.d + 's', animationDuration: b.t + 's' }} />)}</div>
    <div className="pm-hay"><HaydenMood mood="cap" size={150} /></div>
    <p className="pm-k">Applicant <Icon name="chevronRight" /> Recruit</p>
    <h2 className="pm-t">{academy ? "You're in" : `${name} passed`}</h2>
    <p className="pm-s">{academy ? 'You trained for this.' : 'The Academy road starts now.'}</p>
    <div className="pm-acts">
      <button type="button" className="pm-share" onClick={() => shareWin(academy ? "I'm in. I've started at the Academy." : `I passed my ${name}! Next stop: the Academy.`, 'win', 'passed')} aria-label="Share it"><Icon name="share" /></button>
      <button type="button" className="pm-go" onClick={close} aria-label="Back to the road"><Icon name="play" /></button>
      {/* Pass it on: one tip for the next class (components/PassItOn.jsx). */}
      <button type="button" className="pm-share" onClick={() => { close(); openTip() }} aria-label="Leave one tip for the next class"><Icon name="chat" /></button>
    </div>
  </div>
}

export default function AfterTest({ onPassed }) {
  const P = useStore(s => s.S.police) || {}
  const name = goalOf(P), academy = isAcademy(P)
  const answer = c => {
    useStore.getState().update(s => {
      s.police = { ...(s.police || {}), ...afterPatch(c.id, s.police, todayISO()) }
      // Started at the Academy, or a new Academy date: the plan they are on carries on.
      if (academy) return
      // A test of their own passed: the Academy prep plan (more running, more lifting) takes over
      // the BadgeFit plan; going again keeps the BadgeFit plan. A plan of your own is left as it is.
      const P2 = s.police
      if (P2.level && onBadgeFitPlan(P2) && (c.id === 'passed' || (c.id === 'retest' && P2.track === 'academy'))) {
        installPlanIn(s, { level: P2.level, choice: P2.planChoice === 'run' ? 'run' : 'badgefit', track: c.id === 'passed' ? 'academy' : undefined })
      } else if (c.id === 'passed') s.police = { ...s.police, track: 'academy' }
    })
    if (c.id === 'passed') { onPassed?.(name); return }
    useUI.getState().toast(c.id === 'retest' ? academy ? 'Set your new date here.' : 'We go again. Set your new date here.' : 'Your plan carries on. Train well.')
    if (c.id === 'retest') window.location.hash = '#/police?tab=tests'
  }
  return <div className="card calm-after rd-after">
    <b>{afterQuestion(P)}</b>
    <div className="calm-after-row">{afterChoices(P).map(c => <button key={c.id} type="button" onClick={() => answer(c)}><Icon name={c.icon} /><span>{c.label}</span><small>{c.sub}</small></button>)}</div>
  </div>
}
