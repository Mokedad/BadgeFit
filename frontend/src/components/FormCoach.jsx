// The camera form coach (lib/police/form-coach.js): prop the phone side on, tap Start, and after a
// spoken 5-4-3-2-1 the camera shows you with lines drawn on your body. It counts each rep, shows
// the phase you are in (for a row: stretch, pull, squeeze, lower), scores each rep out of 100 and
// says one plain thing to fix. Done shows the reps and their scores. Apple's body tracking runs on
// the phone (lib/police/body-pose.js); frames are dropped as soon as they are read. Where there is
// no body tracking (the web, Android) it counts reps from movement instead (RepCam).
import { useEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'
import RepCam from './RepCam.jsx'
import { formCoach, BONES, TORSO_BONES, EXERCISES } from '../lib/police/form-coach.js'
import { bodyPoseAvailable, detectPose } from '../lib/police/body-pose.js'
import { callOut, COUNTDOWN } from '../lib/police/call-out.js'
import { tonePlayer } from '../lib/police/tones.js'
import { screenOn } from '../lib/wakelock.js'
import '../police.css'

const SEND_W = 288 // the width of the copy sent for tracking

export default function FormCoach({ kind = 'pushup', name, onDone, onClose }) {
  const ex = EXERCISES[kind] || EXERCISES.pushup
  const title = name || ex.name
  const [can, setCan] = useState(null) // null while checking, then true or false
  const [phase, setPhase] = useState('setup') // setup | count | live | done
  const [cd, setCd] = useState(null)
  const [view, setView] = useState({ phase: ex.phases[0], live: [], seen: false })
  const [reps, setReps] = useState([])
  const [line, setLine] = useState('')
  const video = useRef(null), overlay = useRef(null), stream = useRef(null), send = useRef(null)
  const coach = useRef(null), timers = useRef([]), on = useRef(false), busy = useRef(false), tones = useRef(null)

  useEffect(() => { let gone = false; bodyPoseAvailable().then(a => { if (!gone) setCan(a) }); return () => { gone = true } }, [])
  const stopCamera = () => { try { stream.current?.getTracks().forEach(t => t.stop()) } catch { /* gone */ } stream.current = null; if (video.current) video.current.srcObject = null }
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; on.current = false }
  useEffect(() => () => { clear(); stopCamera(); screenOn('formcoach', false) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // The skeleton, drawn over the picture where the picture is (it fills the screen, cropped).
  const draw = joints => {
    const c = overlay.current, v = video.current
    if (!c || !v) return
    const w = c.clientWidth, h = c.clientHeight
    if (c.width !== w * 2) { c.width = w * 2; c.height = h * 2 }
    const ctx = c.getContext('2d')
    if (!ctx) return
    ctx.setTransform(2, 0, 0, 2, 0, 0)
    ctx.clearRect(0, 0, w, h)
    if (!joints) return
    const vw = v.videoWidth || 3, vh = v.videoHeight || 4, s = Math.max(w / vw, h / vh)
    const X = p => p.x * vw * s + (w - vw * s) / 2, Y = p => p.y * vh * s + (h - vh * s) / 2
    ctx.lineCap = 'round'
    for (const [a, b] of BONES) {
      const p = joints[a], q = joints[b]
      if (!p || !q) continue
      ctx.strokeStyle = TORSO_BONES.has(a + '-' + b) ? '#ff4f8b' : '#b6f23a'
      ctx.lineWidth = 5
      ctx.beginPath(); ctx.moveTo(X(p), Y(p)); ctx.lineTo(X(q), Y(q)); ctx.stroke()
    }
    ctx.fillStyle = '#fff'
    for (const k in joints) { const p = joints[k]; ctx.beginPath(); ctx.arc(X(p), Y(p), 4.5, 0, Math.PI * 2); ctx.fill() }
  }

  const step = async () => {
    if (!on.current) return
    const v = video.current
    if (busy.current || !v || v.readyState < 2) { timers.current.push(setTimeout(step, 60)); return }
    busy.current = true
    try {
      const sc = send.current || (send.current = document.createElement('canvas'))
      const w = SEND_W, h = Math.round(SEND_W * (v.videoHeight || 4) / (v.videoWidth || 3))
      sc.width = w; sc.height = h
      sc.getContext('2d')?.drawImage(v, 0, 0, w, h)
      const joints = await detectPose(sc.toDataURL('image/jpeg', 0.6))
      if (!on.current) return
      draw(joints)
      const f = coach.current.feed(joints || {}, performance.now())
      setView({ phase: f.phase, live: f.live, seen: f.seen })
      if (f.rep) {
        setReps(r => [...r, f.rep])
        setLine(f.rep.line)
        if (f.rep.score >= 70) { tones.current?.rep.play(); callOut(String(f.rep.n)) } else { tones.current?.low.play(); callOut(f.rep.line) }
      }
    } finally { busy.current = false }
    timers.current.push(setTimeout(step, 40))
  }

  const start = async () => {
    tones.current = { count: tonePlayer({ freq: 660, ms: 140 }), go: tonePlayer({ freq: 990, ms: 300 }), rep: tonePlayer({ freq: 880, ms: 90 }), low: tonePlayer({ freq: 440, ms: 220 }) }
    Object.values(tones.current).forEach(p => p.unlock())
    screenOn('formcoach', true)
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'user' }, width: { ideal: 1280 } }, audio: false })
      if (video.current) { video.current.srcObject = stream.current; await video.current.play().catch(() => {}) }
    } catch { setCan(false); return }
    coach.current = formCoach(kind); setReps([]); setLine('')
    setPhase('count')
    COUNTDOWN.forEach((k, i) => timers.current.push(setTimeout(() => { setCd(k); tones.current.count.play(); callOut(String(k)) }, i * 1000)))
    timers.current.push(setTimeout(() => { setCd(null); tones.current.go.play(); callOut('Go'); setPhase('live'); on.current = true; step() }, COUNTDOWN.length * 1000))
  }
  const finish = () => { clear(); stopCamera(); draw(null); screenOn('formcoach', false); setPhase('done'); const n = coach.current?.reps.length || 0; callOut(n ? `${n} reps. Average ${avg(coach.current.reps)}.` : 'No reps seen.') }
  const avg = rs => (rs.length ? Math.round(rs.reduce((a, r) => a + r.score, 0) / rs.length) : 0)

  if (can === false) return <RepCam name={title} kind={kind === 'pushup' ? 'pushup' : 'squat'} onClose={onClose} onDone={onDone} />

  const last = reps[reps.length - 1]
  const missed = (() => { const m = {}; for (const r of reps) for (const c of r.checks) if (!c.ok) m[c.label] = (m[c.label] || 0) + 1; return Object.entries(m).sort((a, b) => b[1] - a[1])[0] })()
  return <div className="rp fc" role="dialog" aria-label={`${title}: form check`}>
    <video ref={video} className={'fc-video' + (phase === 'live' || phase === 'count' ? ' on' : '')} playsInline muted aria-hidden="true" />
    <canvas ref={overlay} className="fc-overlay" aria-hidden="true" />
    <div className="fc-top">
      <button className="rp-x" onClick={() => { clear(); stopCamera(); onClose?.() }} aria-label="Close"><Icon name="xmark" /></button>
      <div className="fc-title"><b>{title}</b>{phase === 'live' && <small>{reps.length ? `rep ${reps.length + 1}` : 'rep 1'}</small>}</div>
      {phase === 'live' ? <button className="fc-done" onClick={finish}><Icon name="check" />Done</button> : <span className="fc-gap" />}
    </div>

    {phase === 'setup' && <div className="fc-mid">
      <p className="fc-how">{kind === 'squat' || kind === 'lunge' || kind === 'rdl' ? 'Stand the phone side on to you, about two metres away, so your whole body is in the picture.' : kind === 'pushup' ? 'Stand the phone on the floor side on to you, about a metre away, so your body is in the picture.' : 'Stand the phone side on to you, so your arm and body are in the picture.'}</p>
      <button type="button" className="fc-go" onClick={start} aria-label="Start" disabled={can == null}><Icon name="play" /></button>
      <p className="fc-small"><Icon name="lock" />The picture stays on your phone. Nothing is saved.</p>
    </div>}

    {phase === 'count' && <div className="fc-mid"><div className="fc-cd" aria-live="assertive"><b>{cd ?? COUNTDOWN[0]}</b><small>Get ready</small></div></div>}

    {phase === 'live' && <>
      <div className="fc-panel">
        <div className="fc-phases" aria-label="Phase">{ex.phases.map(p => <span key={p} className={view.phase === p ? 'on' : ''}>{p}</span>)}</div>
        <div className="fc-reps">{reps.slice(-4).map(r => <span key={r.n} className={r.score >= 85 ? 'good' : r.score >= 60 ? 'ok' : 'low'}><small>rep {r.n}</small><b>{r.score}</b></span>)}</div>
        {view.seen ? <ul className="fc-live">{view.live.map(([l, v, u, signed]) => <li key={l}><span>{l}</span><b>{v == null ? '–' : (signed && v > 0 ? '+' : '') + v + u}</b></li>)}</ul>
          : <p className="fc-lost">Step into the picture, side on</p>}
      </div>
      {line && <p className="fc-line" aria-live="polite">{line}</p>}
    </>}

    {phase === 'done' && <div className="fc-mid fc-sum">
      <h2>{reps.length ? `${reps.length} reps · ${avg(reps)} average` : 'No reps seen'}</h2>
      <div className="fc-reps big">{reps.map(r => <span key={r.n} className={r.score >= 85 ? 'good' : r.score >= 60 ? 'ok' : 'low'}><small>rep {r.n}</small><b>{r.score}</b></span>)}</div>
      {missed && <p className="fc-tip">Most to work on: {missed[0].toLowerCase()} ({missed[1]} of {reps.length})</p>}
      {last && <ul className="fc-checks">{last.checks.map(c => <li key={c.id} className={c.ok ? 'ok' : ''}><Icon name={c.ok ? 'check' : 'minus'} />{c.label}</li>)}</ul>}
      <div className="fc-acts"><button type="button" className="fc-pill w" onClick={() => { setPhase('setup') }}><Icon name="reset" />Again</button><button type="button" className="fc-pill" onClick={() => onDone?.(reps.length)}><Icon name="check" />Use {reps.length}</button></div>
    </div>}
  </div>
}
