// The camera rep check (lib/police/rep-cam.js): prop the phone side on to you, tap Start, and it
// counts 5, 4, 3, 2, 1 out loud, then each push-up or squat as you go down and come back up,
// calling the number. A rep much shorter than your others gets "Go lower" and is shown as short.
// Done hands the count back. The picture shows small in the corner so you can see you are in it;
// frames are read in memory and dropped, nothing is saved or sent. Without a camera, tap the big
// circle for each rep.
import { useEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'
import { grey, verticalMotion, repCounter } from '../lib/police/rep-cam.js'
import { callOut, COUNTDOWN } from '../lib/police/call-out.js'
import { tonePlayer } from '../lib/police/tones.js'
import { screenOn } from '../lib/wakelock.js'
import '../police.css'

const W = 48, H = 64 // each frame is shrunk to this before it is read

export default function RepCam({ name = 'Push-ups', kind = 'pushup', onDone, onClose }) {
  const [phase, setPhase] = useState('setup') // setup | count | live | done
  const [cd, setCd] = useState(null)
  const [reps, setReps] = useState(0)
  const [shorts, setShorts] = useState(0)
  const [note, setNote] = useState('')
  const [camErr, setCamErr] = useState(null)
  const video = useRef(null), stream = useRef(null), canvas = useRef(null), prev = useRef(null)
  const counter = useRef(null), timers = useRef([]), raf = useRef(0), live = useRef(false), tones = useRef(null)

  const stopCamera = () => { try { stream.current?.getTracks().forEach(t => t.stop()) } catch { /* gone */ } stream.current = null; if (video.current) video.current.srcObject = null }
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; cancelAnimationFrame(raf.current); live.current = false }
  useEffect(() => () => { clear(); stopCamera(); screenOn('repcam', false) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const openCamera = async () => {
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'user' }, width: { ideal: 640 }, frameRate: { ideal: 30 } }, audio: false })
      if (video.current) { video.current.srcObject = stream.current; await video.current.play().catch(() => {}) }
      setCamErr(null)
      return true
    } catch { setCamErr('The camera is not available. Tap the circle for each rep.'); return false }
  }

  const read = () => {
    const v = video.current
    if (!v || v.readyState < 2) return null
    const c = canvas.current || (canvas.current = Object.assign(document.createElement('canvas'), { width: W, height: H }))
    const ctx = c.getContext('2d', { willReadFrequently: true })
    if (!ctx) return null
    ctx.drawImage(v, 0, 0, W, H)
    return grey(ctx.getImageData(0, 0, W, H).data, W, H)
  }

  const counted = r => {
    setReps(r.reps)
    if (r.short) { setShorts(n => n + 1); setNote('Go lower'); tones.current?.low.play(); callOut('Go lower') }
    else { setNote(''); tones.current?.rep.play(); callOut(String(r.reps)) }
  }

  // About 15 frames a second is plenty for a rep, and kind to the battery.
  let lastAt = 0
  const tick = t => {
    if (!live.current) return
    raf.current = requestAnimationFrame(tick)
    if (t - lastAt < 66) return
    lastAt = t
    const f = read()
    if (!f) return
    if (prev.current) { const r = counter.current.feed(verticalMotion(prev.current, f, W, H).dy); if (r) counted(r) }
    prev.current = f
  }

  const start = async () => {
    tones.current = { count: tonePlayer({ freq: 660, ms: 140 }), go: tonePlayer({ freq: 990, ms: 300 }), rep: tonePlayer({ freq: 880, ms: 90 }), low: tonePlayer({ freq: 440, ms: 220 }) }
    Object.values(tones.current).forEach(p => p.unlock())
    screenOn('repcam', true)
    const cam = typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia ? await openCamera() : (setCamErr('The camera is not available. Tap the circle for each rep.'), false)
    counter.current = repCounter(kind); prev.current = null
    setReps(0); setShorts(0); setNote('')
    setPhase('count')
    COUNTDOWN.forEach((k, i) => timers.current.push(setTimeout(() => { setCd(k); tones.current.count.play(); callOut(String(k)) }, i * 1000)))
    timers.current.push(setTimeout(() => {
      setCd(null); tones.current.go.play(); callOut('Go'); setPhase('live')
      if (cam) { live.current = true; raf.current = requestAnimationFrame(tick) }
    }, COUNTDOWN.length * 1000))
  }

  const tapRep = () => { if (phase !== 'live' || live.current) return; setReps(n => { tones.current?.rep.play(); callOut(String(n + 1)); return n + 1 }) }
  const finish = () => { clear(); stopCamera(); screenOn('repcam', false); setPhase('done'); callOut(`${reps} reps.`) }

  return <div className="rp rc" role="dialog" aria-label={`Count ${name} with the camera`}>
    <div className="rp-top">
      <button className="rp-x" onClick={() => { clear(); stopCamera(); onClose?.() }} aria-label="Close"><Icon name="xmark" /></button>
      <span>{name}</span>
      <span className="rc-gap" />
    </div>
    <div className="rp-body rc-body">
      <video ref={video} className={'rc-video' + (phase === 'live' && !camErr ? ' on' : '')} playsInline muted aria-hidden="true" />
      {phase === 'setup' && <>
        <p className="rc-how">{kind === 'squat' ? 'Stand the phone side on to you, about two metres away, so your whole body is in the picture.' : 'Stand the phone on the floor side on to you, about a metre away, so your body is in the picture.'}</p>
        <button type="button" className="rc-ring" onClick={start} aria-label="Start"><Icon name="play" /></button>
        <p className="rc-small"><Icon name="lock" />The picture stays on your phone. Nothing is saved.</p>
      </>}
      {phase === 'count' && <div className="rc-ring big" aria-live="assertive"><b>{cd ?? COUNTDOWN[0]}</b><small>Get ready</small></div>}
      {(phase === 'live' || phase === 'done') && <>
        <button type="button" className="rc-ring big" onClick={tapRep} aria-label={`${reps} reps`} disabled={phase === 'done' || (live.current && !camErr)}>
          <b>{reps}</b><small>{phase === 'done' ? 'reps' : camErr ? 'Tap each rep' : 'reps'}</small>
        </button>
        <p className="rc-note" aria-live="polite">{note || (shorts ? `${shorts} short` : '')}</p>
        {camErr && <p className="rc-small">{camErr}</p>}
        {phase === 'live' ? <button type="button" className="rc-pill" onClick={finish}><Icon name="check" />Done</button>
          : <div className="rc-acts"><button type="button" className="rc-pill w" onClick={start}><Icon name="reset" />Again</button><button type="button" className="rc-pill" onClick={() => onDone?.(reps)}><Icon name="check" />Use {reps}</button></div>}
      </>}
    </div>
  </div>
}
