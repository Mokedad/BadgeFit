// The Illinois agility run, timed by the phone at the finish line. Start, get to the start line,
// then a spoken five, four, three, two, one and a beep. The camera watches the finish line like a
// timing gate (lib/police/finish-gate.js) and stops the clock as you cross; one short, sharp beep
// (lib/police/sharp-beep.js, heard from the far cones and on silent) and then the time read out,
// so nobody has to look. Nothing crosses by 20 s: the same beep, as 20 s is the mark. A tap on
// Stop always works, camera or not. Your best time runs as a ghost to race. The camera's frames
// are read in memory and dropped: no picture is kept, saved or sent.
import { useEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'
import { tonePlayer } from '../lib/police/tones.js'
import { sharpBeeper } from '../lib/police/sharp-beep.js'
import { callOut, spokenTime, COUNTDOWN } from '../lib/police/call-out.js'
import { finishGate, middleStrip } from '../lib/police/finish-gate.js'
import { screenOn } from '../lib/wakelock.js'
import { useRemote } from './useRemote.js'

const GET_SET_SEC = 10 // walk to the start line and lie down
const W = 48, H = 64 // the size each frame is shrunk to before it is read

// `ghost`: the best time so far, to race (null before the first run).
export default function AgilityTimer({ mark = 20, ghost = null, onStop }) {
  const [phase, setPhase] = useState('setup') // setup | getset | count | run | done
  const [useCam, setUseCam] = useState(() => typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia)
  const [camErr, setCamErr] = useState(null)
  const [shown, setShown] = useState({ n: null, el: 0, last: null, over: false })
  const video = useRef(null), stream = useRef(null), canvas = useRef(null)
  const timers = useRef([]), raf = useRef(0), goAt = useRef(0), gate = useRef(null), tones = useRef(null), live = useRef(false)
  const done = useRef(onStop); done.current = onStop

  const stopCamera = () => { try { stream.current?.getTracks().forEach(t => t.stop()) } catch { /* gone */ } stream.current = null; if (video.current) video.current.srcObject = null }
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; cancelAnimationFrame(raf.current); live.current = false }
  useEffect(() => () => { clear(); stopCamera(); screenOn('agility', false); tones.current?.sharp.release() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const openCamera = async () => {
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 640 }, frameRate: { ideal: 30 } }, audio: false })
      if (video.current) { video.current.srcObject = stream.current; await video.current.play().catch(() => {}) }
      setCamErr(null)
      return true
    } catch { setCamErr('The camera is not available, so tap Stop as you cross.'); return false }
  }

  // Reads one frame's middle strip; the frame itself goes nowhere.
  const readStrip = () => {
    const v = video.current
    if (!v || v.readyState < 2) return null
    const c = canvas.current || (canvas.current = Object.assign(document.createElement('canvas'), { width: W, height: H }))
    const ctx = c.getContext('2d', { willReadFrequently: true })
    if (!ctx) return null
    ctx.drawImage(v, 0, 0, W, H)
    return middleStrip(ctx.getImageData(0, 0, W, H).data, W, H)
  }

  const finish = (sec, how) => {
    if (!live.current) return
    clear()
    stopCamera()
    screenOn('agility', false)
    const beep = tones.current?.sharp
    beep?.play()
    // The time after the beep, so neither covers the other; the beep is the instant.
    const later = text => timers.current.push(setTimeout(() => callOut(text), 350))
    if (how === 'time-up') {
      later(`Time. ${mark} seconds.`)
      setShown(s => ({ ...s, el: mark, over: true }))
      setPhase('done')
      return
    }
    const v = Math.round(sec * 10) / 10
    const by = ghost != null && v < ghost ? Math.round((ghost - v) * 10) / 10 : null
    later(by ? `${spokenTime(v)}. You beat your best by ${spokenTime(by)}.` : spokenTime(v))
    setShown({ n: null, el: v, last: v, over: false, by })
    setPhase('done')
    done.current(v)
  }

  const tick = () => {
    if (!live.current) return
    const t = performance.now() - goAt.current
    if (t >= mark * 1000) { finish(mark, 'time-up'); return }
    if (gate.current) { const s = readStrip(); if (s) { const at = gate.current.feed(s, t); if (at != null) { finish(at / 1000, 'gate'); return } } }
    setShown(x => ({ ...x, el: t / 1000 }))
    raf.current = requestAnimationFrame(tick)
  }

  const start = async () => {
    clear()
    tones.current?.sharp.release()
    // The count is a soft pip under the spoken number; go, the finish and the cut-off are the sharp one.
    const count = tonePlayer({ freq: 660, ms: 120, volume: 0.7 })
    count.unlock()
    tones.current = { count, sharp: sharpBeeper() }
    screenOn('agility', true)
    live.current = true
    const cam = useCam ? await openCamera() : false
    gate.current = cam ? finishGate() : null
    setShown({ n: null, el: 0, last: shown.last, over: false })
    setPhase('getset')
    callOut('Get to the start line. Lie face down, hands by your shoulders.')
    const at = (ms, fn) => timers.current.push(setTimeout(fn, ms))
    COUNTDOWN.forEach((n, i) => at((GET_SET_SEC + i) * 1000, () => { setPhase('count'); setShown(s => ({ ...s, n })); tones.current?.count.play(); callOut(String(n)) }))
    at((GET_SET_SEC + COUNTDOWN.length) * 1000, () => {
      tones.current?.sharp.play()
      goAt.current = performance.now()
      setShown(s => ({ ...s, n: null, el: 0 }))
      setPhase('run')
      // Two calls on the way round, so the time can be heard without looking.
      at(10000, () => live.current && callOut('Ten'))
      at(15000, () => live.current && callOut('Fifteen'))
      raf.current = requestAnimationFrame(tick)
    })
  }
  const tapStop = () => { if (phase === 'run') finish((performance.now() - goAt.current) / 1000, 'tap'); else { clear(); stopCamera(); screenOn('agility', false); tones.current?.sharp.release(); setPhase('setup') } }

  const running = phase === 'getset' || phase === 'count' || phase === 'run'
  // The Apple Watch and AirPods start and stop it too (Now Playing), for testing alone.
  useRemote(c => { if (!running && (c === 'play' || c === 'toggle')) start(); else if (phase === 'run' && (c === 'pause' || c === 'toggle')) tapStop() })
  return <div className="td-sw ag">
    {phase === 'setup' && <ul className="ag-steps">
      <li><Icon name="flag" />Prop the phone at one end of the finish line (lean it on a shoe or a bottle), or have someone hold it there, the back camera looking along the line.</li>
      <li><Icon name="speaker" />Turn the volume up. The countdown and your time are read out.</li>
    </ul>}
    {useCam && <div className={'ag-cam' + (running ? ' on' : '') + (phase === 'done' ? ' off' : '')}>
      <video ref={video} playsInline muted aria-hidden="true" />
      <i className="ag-line" aria-hidden="true" />
      {!running && <span>Line up the gold line with the finish line once it starts.</span>}
    </div>}
    {camErr && <p className="rp-sub ag-err">{camErr}</p>}
    <div className={'rp-time td-time' + (shown.over ? ' over' : '')} aria-live="polite">
      {phase === 'getset' ? <small className="ag-set">Get set</small> : phase === 'count' ? shown.n : <>{(phase === 'done' && shown.over ? mark : shown.el).toFixed(1)}<small>s</small></>}
    </div>
    {phase === 'done' && shown.over && <p className="rp-sub">Time is up at {mark} s. Finished after that? Type your time below.</p>}
    {phase === 'done' && shown.by != null && <p className="ag-beat">You beat your best by {shown.by.toFixed(1)} s</p>}
    <div className="td-mark" aria-hidden="true"><span style={{ width: `${Math.min(100, (shown.el / mark) * 100)}%` }} /><i>{mark} s</i>
      {ghost != null && ghost < mark && <b className={'ag-ghost' + (phase === 'run' && shown.el > ghost ? ' past' : '')} style={{ left: `${(ghost / mark) * 100}%` }} />}</div>
    {ghost != null && phase !== 'done' && <p className="ag-ghost-t"><Icon name="flag" />Race your best: {ghost.toFixed(1)} s</p>}
    {phase === 'setup' && <label className="ag-toggle"><input type="checkbox" checked={useCam} onChange={e => setUseCam(e.target.checked)} /> Stop the clock with the camera</label>}
    {running
      ? <button className="bt-out" aria-label={phase === 'run' ? 'Stop' : 'Cancel'} onClick={tapStop}><Icon name={phase === 'run' ? 'stop' : 'xmark'} /></button>
      : <button className="pf-go" onClick={start} aria-label={phase === 'done' ? 'Run again' : 'Start the timer'}><Icon name={phase === 'done' ? 'reset' : 'play'} /></button>}
  </div>
}
