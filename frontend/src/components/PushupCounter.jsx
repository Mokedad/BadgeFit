// Push-ups counted by the phone: it lies face up on the floor under your chest, and each time your
// chest comes down close and goes back up is one (the iPhone's proximity sensor, the one that
// darkens the screen on a call; lib/police/rep-counter.js). No camera. Each rep is a tap on the
// phone, a beep and the number read out. Stop when you are done, or it stops by itself after a
// rest with no rep. Where there is no sensor (the web, Android, an iPad) a training partner taps
// the screen for each rep instead.
import { useEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'
import { tonePlayer } from '../lib/police/tones.js'
import { callOut, COUNTDOWN } from '../lib/police/call-out.js'
import { repCounter } from '../lib/police/rep-counter.js'
import { watchProximity, buzz } from '../lib/police/proximity.js'
import { screenOn } from '../lib/wakelock.js'

const DONE_AFTER_MS = 8000 // no rep for this long: the set is over

export default function PushupCounter({ goal = 25, onDone, onClose }) {
  const [phase, setPhase] = useState('setup') // setup | count | go | done
  const [n, setN] = useState(null)
  const [reps, setReps] = useState(0)
  const [taps, setTaps] = useState(false) // no sensor: a partner taps
  const counter = useRef(repCounter()), watch = useRef(null), timers = useRef([]), idle = useRef(null), tone = useRef(null)
  const repsRef = useRef(0), live = useRef(false)
  const end = useRef(null)
  const phaseRef = useRef('setup')
  useEffect(() => { phaseRef.current = phase }, [phase])

  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; clearTimeout(idle.current) }
  useEffect(() => () => { clear(); live.current = false; watch.current?.stop(); screenOn('pushups', false) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const armIdle = () => { clearTimeout(idle.current); idle.current = setTimeout(() => end.current?.(), DONE_AFTER_MS) }
  const rep = () => {
    if (!live.current) return
    const r = ++repsRef.current
    setReps(r)
    buzz(); tone.current?.play(); callOut(r === goal ? `${r}. That is the pass mark.` : String(r))
    armIdle()
  }
  end.current = () => {
    if (!live.current) return
    live.current = false
    clear(); watch.current?.stop(); watch.current = null; screenOn('pushups', false)
    const r = repsRef.current
    callOut(`${r} push-ups.`)
    setPhase('done')
    onDone(r)
  }

  const start = async () => {
    clear()
    tone.current = tonePlayer({ freq: 990, ms: 120, volume: 1 })
    const count = tonePlayer({ freq: 660, ms: 160, volume: 1 }), go = tonePlayer({ freq: 880, ms: 500, volume: 1 })
    ;[tone.current, count, go].forEach(p => p.unlock())
    counter.current.reset(); repsRef.current = 0; setReps(0)
    screenOn('pushups', true)
    live.current = true
    const w = await watchProximity(near => { if (live.current && phaseRef.current === 'go' && counter.current.feed(near, performance.now())) rep() })
    watch.current = w
    setTaps(!w.available)
    setPhase('count')
    callOut(w.available ? 'Get into position over the phone.' : 'Get into position. Your partner taps the screen for each rep.')
    COUNTDOWN.forEach((k, i) => timers.current.push(setTimeout(() => { setN(k); count.play(); callOut(String(k)) }, (3 + i) * 1000)))
    timers.current.push(setTimeout(() => { setN(null); go.play(); callOut('Go'); phaseRef.current = 'go'; setPhase('go'); armIdle() }, (3 + COUNTDOWN.length) * 1000))
  }
  return <div className="rp pc" role="dialog" aria-label="Push-up counter">
    <div className="rp-top"><span>Push-ups</span>
      <button className="iconbtn" onClick={() => { if (live.current) end.current(); onClose() }} aria-label="Close"><Icon name="xmark" /></button></div>
    <div className="rp-body">
      {phase === 'setup' && <>
        <div className="pc-pic" aria-hidden="true"><i className="pc-phone" /><i className="pc-chest" /></div>
        <h2>The phone counts</h2>
        <ul className="ag-steps">
          <li><Icon name="arm" />Put the phone face up on the floor under your chest, top edge toward your head.</li>
          <li><Icon name="arrowDown" />Each time your chest comes down close to it and back up is one.</li>
          <li><Icon name="speaker" />Turn the volume up. Every rep is beeped and read out.</li>
        </ul>
        <p className="rp-sub">The screen goes dark while you are close, like on a call. It stops after {DONE_AFTER_MS / 1000} seconds with no rep.</p>
        <button className="pf-go bt-start" onClick={start} aria-label="Start counting"><Icon name="play" /></button>
      </>}
      {phase === 'count' && <div className="rp-time pc-n">{n ?? <small>Get set</small>}</div>}
      {(phase === 'go' || phase === 'done') && <>
        <button type="button" className={'pc-tap' + (taps && phase === 'go' ? ' on' : '')} disabled={!taps || phase !== 'go'} onClick={rep} aria-label={taps ? `Rep. ${reps} so far` : `${reps} reps`}>
          <span className="rp-time pc-n">{reps}</span><small>/ {goal}</small>
          {taps && phase === 'go' && <em>Tap for each rep</em>}
        </button>
        {phase === 'go'
          ? <button className="bt-out" onClick={() => end.current()} aria-label="Done"><Icon name="stop" /></button>
          : <p className="rp-sub">{reps >= goal ? 'At the pass mark.' : `${goal - reps} to the pass mark.`} Saved to this test.</p>}
      </>}
    </div>
  </div>
}
