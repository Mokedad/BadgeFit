// Test day (BadgeFit): the whole PCT in one go, in its order, on the phone. Each test screen is
// laid out the same (lib/police/test-screen.js): Test N of M, a still photo, one line, then it takes its score (a 90 s hold for the prone bridge, push-ups to a beat, a
// stopwatch for the Illinois run with a spoken 5-4-3-2-1 and a camera finish line (AgilityTimer), the phone feeling the jump, the beep trainer saving
// its own level; grip needs a dynamometer), then a rest counts down before
// the next. At the end: what passed, the biggest gap, and one tap to save it all. Use it for a
// baseline now and a mock PCT a week out. Logic: lib/police/test-day.js. English only.
import { screenOn } from '../lib/wakelock.js'
import Icon from './Icon.jsx'
import { useEffect, useRef, useState } from 'react'
import { TEST_ORDER, REST_SEC, GRIP_SELF, restsBefore, scorable, testDaySummary, testDayLine, markOf, resultsText } from '../lib/police/test-day.js'
import { standardById, evaluate, fmtResult, DEFAULT_BEEP_TARGET, DEFAULT_BEEP_GOAL } from '../lib/police/standards.js'
import { say, primeSpeech, stopSpeaking } from '../lib/police/voice.js'
import { tonePlayer } from '../lib/police/tones.js'
import { sharpBeeper } from '../lib/police/sharp-beep.js'
import { callOut, COUNTDOWN } from '../lib/police/call-out.js'
import { repCounter } from '../lib/police/rep-counter.js'
import { watchProximity, buzz } from '../lib/police/proximity.js'
import { airTime, jumpCm, gOf } from '../lib/police/jump-meter.js'
import { pocketRemote } from '../lib/police/pocket.js'
import { useRemote } from './useRemote.js'

const wantsStart = c => c === 'play' || c === 'toggle'
const wantsStop = c => c === 'pause' || c === 'toggle'
import BeepTrainer from './BeepTrainer.jsx'
import FormCoach from './FormCoach.jsx'
import TestPhoto from './TestPhoto.jsx'
import { testLine, stepLabel, shortName } from '../lib/police/test-screen.js'
import AgilityTimer from './AgilityTimer.jsx'
import { PCT_APP } from '../lib/app-flavour.js'
import '../police.css'

const fmt = sec => { const s = Math.max(0, Math.round(sec)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }

// Three short tones the test screens share, made on the tap that starts (so the phone lets them play).
const makeTones = () => {
  const t = { go: tonePlayer({ freq: 880, ms: 260 }), count: tonePlayer({ freq: 660, ms: 140 }), low: tonePlayer({ freq: 520, ms: 180 }), high: tonePlayer({ freq: 990, ms: 180 }) }
  Object.values(t).forEach(p => p.unlock())
  return t
}
const DONE_AFTER_MS = 8000 // push-ups: no rep for this long and the set is over

/** The prone bridge: hold for 90 s. The 0 in the ring is the start button: a tap counts
 * 5-4-3-2-1 (a pip and the number each second, a sharp beep on go), then the ring fills as you
 * hold. A tap in the countdown cancels, a tap while holding stops it. Hayden calls the time, and
 * 90 stops by itself as a pass. */
function HoldTimer({ goal = 90, onStop, onBegin }) {
  const [t0, setT0] = useState(null), [now, setNow] = useState(0), [cd, setCd] = useState(null)
  const said = useRef(new Set()), cdTimers = useRef([])
  // Face down on your forearms you cannot see the screen: a tone (and a buzz) at each mark, three
  // at the end, whether or not Hayden's voice is on.
  const tones = useRef(null)
  const mark = (n = 1) => { try { navigator.vibrate?.(n > 1 ? [150, 80, 150, 80, 150] : 120) } catch { /* none */ } const t = tones.current; if (!t) return; t.count.play(); if (n > 1) { setTimeout(() => t.count.play(), 260); setTimeout(() => t.go.play(), 520) } }
  const done = useRef(onStop); done.current = onStop
  const clearCd = () => { cdTimers.current.forEach(clearTimeout); cdTimers.current = [] }
  useEffect(() => () => { clearCd(); tones.current?.sharp?.release() }, [])
  useEffect(() => {
    if (t0 == null) return
    const i = setInterval(() => {
      const n = performance.now(), el = (n - t0) / 1000
      for (const [at, line] of [[30, '30 seconds'], [45, 'Halfway'], [60, '30 to go'], [80, '10 to go']]) if (el >= at && !said.current.has(at)) { said.current.add(at); mark(); say(line) }
      if (el >= goal) { clearInterval(i); setT0(null); mark(3); say('Time. That is a pass.'); done.current(goal); return }
      setNow(n)
    }, 100)
    return () => clearInterval(i)
  }, [t0, goal])
  const el = t0 == null ? 0 : Math.min(goal, Math.max(0, (now - t0) / 1000))
  const begin = () => {
    primeSpeech(); clearCd(); onBegin?.()
    tones.current = { ...makeTones(), sharp: sharpBeeper() }; said.current = new Set()
    COUNTDOWN.forEach((k, i) => cdTimers.current.push(setTimeout(() => { setCd(k); tones.current?.count.play(); callOut(String(k)) }, i * 1000)))
    cdTimers.current.push(setTimeout(() => { setCd(null); tones.current?.sharp.play(); callOut(`Hold. ${goal} seconds.`); const n = performance.now(); setT0(n); setNow(n) }, COUNTDOWN.length * 1000))
  }
  const cancel = () => { clearCd(); setCd(null) }
  const drop = () => { const v = Math.floor((performance.now() - t0) / 1000); setT0(null); say(`${v} seconds.`); onStop(v) }
  useRemote(c => { if (t0 == null && cd == null) { if (wantsStart(c)) begin() } else if (wantsStop(c)) { if (cd != null) cancel(); else drop() } })
  const idle = t0 == null && cd == null
  return <div className="td-sw">
    <button type="button" className={'td-ring td-press' + (cd != null ? ' cd' : idle ? ' idle' : ' run')} style={{ '--p': `${(el / goal) * 100}%` }}
      onClick={cd != null ? cancel : idle ? begin : drop} aria-label={cd != null ? 'Cancel' : idle ? `Start ${goal} seconds` : 'Done'}>
      {cd != null
        ? <span className="rp-time td-time" aria-live="assertive">{cd}<small>Get ready</small></span>
        : <span className="rp-time td-time">{Math.floor(el)}<small>{idle ? <Icon name="play" /> : <Icon name="check" />}{goal} s</small></span>}</button>
  </div>
}

/** Push-ups: the circle is the only control. A tap counts 5-4-3-2-1, then the phone, face up
 * under your chest, counts each time the chest comes down close and goes back up (the iPhone's
 * proximity sensor, lib/police/rep-counter.js). A tap on the circle ends the set and keeps the
 * score; it also ends by itself after 8 s with no rep. Where there is no such sensor (the web,
 * Android, an iPad) each tap on the circle is one rep, by you or a partner, and the set ends
 * itself 8 s after the last tap. 25 is a pass. */
function PushupRing({ goal = 25, value, onChange, onBegin, camera = true }) {
  const [phase, setPhase] = useState('idle') // idle | cd | go
  const [cd, setCd] = useState(null), [reps, setReps] = useState(0), [taps, setTaps] = useState(false), [cam, setCam] = useState(false)
  const counter = useRef(repCounter()), watch = useRef(null), timers = useRef([]), idleT = useRef(null), tones = useRef(null)
  const repsRef = useRef(0), live = useRef(false), phaseRef = useRef('idle'), end = useRef(null)
  const set = useRef(onChange); set.current = onChange
  const to = p => { phaseRef.current = p; setPhase(p) }
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; clearTimeout(idleT.current) }
  const quiet = () => { live.current = false; clear(); watch.current?.stop(); watch.current = null; screenOn('pushups', false) }
  useEffect(() => () => quiet(), []) // eslint-disable-line react-hooks/exhaustive-deps
  const armIdle = () => { clearTimeout(idleT.current); idleT.current = setTimeout(() => end.current(), DONE_AFTER_MS) }
  end.current = () => { if (!live.current) return; quiet(); to('idle'); const r = repsRef.current; set.current(r); callOut(`${r} push-ups.`) }
  const rep = () => {
    if (!live.current || phaseRef.current !== 'go') return
    const r = ++repsRef.current
    setReps(r); buzz(); tones.current?.high.play(); callOut(r === goal ? `${r}. That is the pass mark.` : String(r)); armIdle()
  }
  const start = async () => {
    primeSpeech(); onBegin?.(); clear()
    tones.current = makeTones(); counter.current.reset(); repsRef.current = 0; setReps(0); setCd(null)
    live.current = true; screenOn('pushups', true); to('cd')
    const w = await watchProximity(near => { if (live.current && phaseRef.current === 'go' && counter.current.feed(near, performance.now())) rep() })
    if (!live.current) { w.stop(); return }
    watch.current = w; setTaps(!w.available)
    COUNTDOWN.forEach((k, i) => timers.current.push(setTimeout(() => { setCd(k); tones.current?.count.play(); callOut(String(k)) }, i * 1000)))
    timers.current.push(setTimeout(() => { setCd(null); tones.current?.go.play(); callOut('Go'); to('go'); armIdle() }, COUNTDOWN.length * 1000))
  }
  const cancel = () => { quiet(); setCd(null); to('idle') }
  useRemote(c => { if (phase === 'idle') { if (wantsStart(c)) start() } else if (wantsStop(c)) { if (phase === 'cd') cancel(); else end.current() } })
  const n = phase === 'idle' ? Number(value) || 0 : reps
  return <div className="td-sw">
    <button type="button" className={'td-ring td-press' + (phase === 'cd' ? ' cd' : phase === 'idle' ? ' idle' : ' run')} style={{ '--p': `${Math.min(100, (n / goal) * 100)}%` }}
      onClick={phase === 'cd' ? cancel : phase === 'idle' ? start : taps ? rep : () => end.current()}
      aria-label={phase === 'cd' ? 'Cancel' : phase === 'idle' ? `Start ${goal} push-ups` : taps ? `Rep. ${reps} so far` : `Done, ${reps} push-ups`}>
      {phase === 'cd'
        ? <span className="rp-time td-time" aria-live="assertive">{cd ?? COUNTDOWN[0]}<small>Get ready</small></span>
        : <span className="rp-time td-time">{n}<small>{phase === 'idle' ? <Icon name="play" /> : !taps && <Icon name="check" />}/ {goal}</small></span>}</button>
    {phase === 'go' && taps && <p className="rp-hint">Tap the circle for each rep</p>}
    {camera && phase === 'idle' && <button type="button" className="td-cam" onClick={() => setCam(true)}><Icon name="camera" />Check my form</button>}
    {cam && <FormCoach kind="pushup" name="Push-ups" onClose={() => setCam(false)} onDone={r => { setCam(false); if (r > 0) set.current(r) }} />}
  </div>
}

/** The vertical jump, estimated: the phone held flat to the chest feels the time in the air
 * (lib/police/jump-meter.js, h = g t² / 8). The big number is the start button: a tap counts
 * 5-4-3-2-1, a beep says jump, and the height lands in the same spot. Read on the phone only, kept
 * nowhere but the score. A tap while waiting or in the air ends the try. */
function JumpMeter({ value, onResult, onBegin }) {
  const [phase, setPhase] = useState('idle') // idle | ready | jump | done | none
  const [cd, setCd] = useState(null)
  const samples = useRef([]), timers = useRef([]), handler = useRef(null)
  const stop = () => { if (handler.current) window.removeEventListener('devicemotion', handler.current); handler.current = null; timers.current.forEach(clearTimeout); timers.current = [] }
  useEffect(() => stop, [])
  const finish = () => {
    const got = samples.current.length > 20
    stop()
    if (!got) { setPhase('none'); return }
    const cm = jumpCm(airTime(samples.current))
    setPhase('done')
    if (cm) { onResult(cm); say(`About ${cm} centimetres.`) } else say('No jump felt. Try again.')
  }
  useRemote(c => { if ((phase === 'idle' || phase === 'done') && wantsStart(c)) start(); else if (phase === 'jump' && wantsStop(c)) finish() })
  const start = async () => {
    onBegin?.()
    primeSpeech()
    try {
      const DM = typeof window !== 'undefined' ? window.DeviceMotionEvent : undefined
      if (!DM) { setPhase('none'); return }
      if (typeof DM.requestPermission === 'function' && (await DM.requestPermission()) !== 'granted') { setPhase('none'); return }
    } catch { setPhase('none'); return }
    const tones = makeTones()
    samples.current = []
    handler.current = e => { samples.current.push({ t: performance.now(), g: gOf(e) }) }
    window.addEventListener('devicemotion', handler.current)
    setPhase('ready'); setCd(COUNTDOWN[0])
    COUNTDOWN.forEach((k, i) => timers.current.push(setTimeout(() => { setCd(k); tones.count.play(); callOut(String(k)) }, i * 1000)))
    const go = COUNTDOWN.length * 1000
    timers.current.push(setTimeout(() => { tones.go.play(); callOut('Jump'); setPhase('jump') }, go))
    timers.current.push(setTimeout(finish, go + 5500))
  }
  const live = phase === 'ready' || phase === 'jump'
  const cm = Number(value) || 0
  return <div className="td-sw">
    <button type="button" className={'td-ring td-press' + (live ? ' run' : ' idle') + (phase === 'jump' ? ' cd' : '')} style={{ '--p': live ? '100%' : '0%' }}
      onClick={live ? finish : start} aria-label={live ? 'Done' : cm ? `${cm} centimetres, jump again` : 'Measure with the phone'}>
      {phase === 'ready'
        ? <span className="rp-time td-time" aria-live="assertive">{cd}<small>Get ready</small></span>
        : phase === 'jump'
          ? <span className="rp-time td-time td-word" aria-live="assertive">Jump!<small><Icon name="check" />Tap when done</small></span>
          : <span className="rp-time td-time">{cm ? `≈${cm}` : 0}<small><Icon name={cm ? 'reset' : 'play'} />cm</small></span>}</button>
    {phase === 'none' && <p className="rp-hint">This phone cannot feel the jump. Swipe left to skip it.</p>}
  </div>
}

function ScoreInput({ id, value, onChange, onBeep, onBegin, ghost = null, camera = true }) {
  if (id === 'grip') {
    const pick = k => onChange(GRIP_SELF[k])
    const on = k => value?.self && value.left === GRIP_SELF[k].left
    return <>
      <div className="td-q">
        <button type="button" className={'td-qb' + (on('yes') ? ' on' : '')} onClick={() => pick('yes')}><Icon name="check" /><b>Yes</b></button>
        <button type="button" className={'td-qb' + (on('no') ? ' on' : '')} onClick={() => pick('no')}><Icon name="reset" /><b>Not yet</b></button>
      </div>
    </>
  }
  // The beep test runs on its own screen, which counts 5-4-3-2-1 before level 1. The circle opens it.
  if (id === 'beep') return <div className="td-sw">
    <button type="button" className="td-ring td-press idle" style={{ '--p': '0%' }} onClick={onBeep} aria-label="Run the beep test">
      <span className="rp-time td-time">{value != null && value !== '' ? value : 0}<small><Icon name="play" />level</small></span></button>
  </div>
  if (id === 'pushups') return <PushupRing value={value} onChange={onChange} onBegin={onBegin} camera={camera} />
  if (id === 'bridge') return <HoldTimer onStop={onChange} onBegin={onBegin} />
  if (id === 'illinois') return <AgilityTimer mark={standardById('illinois').min} ghost={ghost} onStart={onBegin} onStop={onChange} camera={camera} />
  return <JumpMeter value={value} onResult={onChange} onBegin={onBegin} />
}

// A Test day left part way (a call, the gym closing, the app closed) picks up where it stopped,
// the same day: the test you were on, with what you had done. Kept on this phone only.
const DRAFT = 'badgefit_testday'
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
export function readDraft() {
  try { const d = JSON.parse(localStorage.getItem(DRAFT) || 'null'); return d && d.day === today() && d.step >= 0 ? d : null } catch { return null }
}
const writeDraft = d => { try { if (d) localStorage.setItem(DRAFT, JSON.stringify(d)); else localStorage.removeItem(DRAFT) } catch { /* private mode */ } }

// The name under each test's picture in the row: one short word or two.
const THUMB = { bridge: 'Bridge', jump: 'Jump', pushups: 'Push-ups', illinois: 'Illinois', beep: 'Beep', grip: 'Grip' }
const thumbName = x => THUMB[x] || shortName(standardById(x).name)

export default function TestDay({ target = DEFAULT_BEEP_TARGET, goal = DEFAULT_BEEP_GOAL, testName = 'PCT', onClose, onSave, only = null, lite = false, bests = {} }) {
  // `only`: one standard picked from PCT Lite's board, straight in, no intro and no saved draft.
  // `lite`: PCT Lite's run of the standards, without handgrip and without the camera (lib/app-flavour.js). `bests`: best score per standard
  // (lib/police/lite-game.js), so the agility run can race your best time.
  const order = only ? [only] : lite ? TEST_ORDER.filter(x => x !== 'grip') : TEST_ORDER
  const draft = useRef(only ? null : readDraft())
  const [step, setStep] = useState(only ? 0 : draft.current ? Math.min(draft.current.step, order.length - 1) : -1) // -1 intro, 0..5 a standard, 6 the read-out
  const [resting, setResting] = useState(null) // { until } between standards
  const [vals, setVals] = useState(draft.current?.vals || {})
  // Tests passed over with a swipe: their picture gets a plain grey ring.
  const [skipped, setSkipped] = useState({})
  useEffect(() => { if (!only && step >= 0 && step < order.length) writeDraft({ day: today(), step, vals }) }, [step, vals]) // eslint-disable-line react-hooks/exhaustive-deps
  // Picked from the board: say what it is and how it is tested, once.
  useEffect(() => { if (!only) return; primeSpeech(); const sd = standardById(only); if (sd) say(`${sd.name}. ${sd.how}`) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const [beep, setBeep] = useState(false)
  const [, tick] = useState(0)
  const wake = useRef(null)
  useEffect(() => () => { try { wake.current?.release() } catch { /* gone */ } screenOn('test', false); stopSpeaking() }, [])
  // Picked up part way: the screen stays on, as it does from the start.
  useEffect(() => { if (!draft.current) return; try { navigator.wakeLock?.request('screen').then(w => { wake.current = w }).catch(() => {}) } catch { /* not offered */ } screenOn('test', true) }, [])
  useEffect(() => { if (!resting) return; const i = setInterval(() => tick(x => x + 1), 500); return () => clearInterval(i) }, [resting])
  useEffect(() => { if (resting && Date.now() >= resting.until) { setResting(null); say(`Rest is up. ${standardById(order[step]).name}. Let us go.`) } })

  const id = order[step]
  const std = id && standardById(id)
  const v = id ? vals[id] : null
  const ev = id && v != null ? evaluate(id, v, target) : null
  const setV = x => setVals(o => ({ ...o, [id]: x }))

  const begin = () => {
    primeSpeech()
    try { navigator.wakeLock?.request('screen').then(w => { wake.current = w }).catch(() => {}) } catch { /* not offered */ } screenOn('test', true);
    setStep(0)
    say(`Test day. First, ${standardById(order[0]).name.toLowerCase()}. ${standardById(order[0]).how}`)
  }
  const next = () => {
    primeSpeech()
    // PCT Lite: on to the next test not done yet (the run may have jumped around), else the read-out.
    const open = lite && !only ? order.findIndex((x, i) => i > step && vals[x] == null) : -1
    const back = lite && !only && open < 0 ? order.findIndex((x, i) => i < step && vals[x] == null) : -1
    const n = open >= 0 ? open : back >= 0 ? back : lite && !only ? order.length : step + 1
    if (n >= order.length) {
      setStep(n)
      say(testDayLine(testDaySummary(vals, target), testName))
      return
    }
    setStep(n)
    if (!restsBefore(order[n])) { say('Last one. A quick question about your grip.'); return }
    // PCT Lite is at your own pace: no rest clock, the next test waits until you are ready.
    if (lite) { say(`Good. Rest as long as you like. Next up, ${standardById(order[n]).name.toLowerCase()}.`); return }
    setResting({ until: Date.now() + REST_SEC * 1000 })
    say(`Good. Five minutes rest. Next up, ${standardById(order[n]).name.toLowerCase()}.`)
  }

  // The clock in the header: time since the first test began. It stays hidden until then, so
  // nothing runs before Start.
  const started = useRef(null)
  const markStart = () => { if (started.current == null) { started.current = Date.now(); tick(x => x + 1) } }
  const onStep = !!std && !resting
  useEffect(() => { if (!onStep) return; const i = setInterval(() => tick(x => x + 1), 1000); return () => clearInterval(i) }, [onStep])
  // Any test in the row is one tap away; Finish goes to the read-out with what is done.
  const goTo = i => { primeSpeech(); setResting(null); setStep(i); say(standardById(order[i]).name) }
  const finish = () => {
    if (!order.some(x => vals[x] != null)) { if (confirm('Leave test day? Nothing is saved yet.')) onClose(); return }
    setStep(order.length); say(testDayLine(testDaySummary(vals, target), testName))
  }
  const lastOne = order.every((x, i) => i === step || vals[x] != null)
  const skip = () => { setSkipped(o => ({ ...o, [id]: true })); next() }
  // No buttons under the card: a swipe to the left moves on, to the next test once this one has a
  // score, else it skips it (a grey ring); a swipe to the right goes back to the test before. By
  // finger or mouse, anywhere on the card. iOS hands a sideways drag to the page's own scrolling
  // (pointercancel, and no pointerup) unless the card says it only scrolls up and down
  // (touch-action: pan-y, police.css), so the last point seen while moving counts too, and touch
  // events stand in where pointer events never arrive. The tap that ends a swipe starts nothing.
  const swipe = useRef(null), swiped = useRef(0)
  const scored = v != null && scorable(id, v, target)
  const back = () => { if (step > 0) { swiped.current = performance.now(); goTo(step - 1) } }
  const swipeFrom = (a, x, y) => {
    if (!a || performance.now() - swiped.current < 350) return
    const dx = x - a.x, dy = y - a.y
    if (Math.abs(dx) < 55 || Math.abs(dx) < Math.abs(dy) * 1.2) return
    swiped.current = performance.now()
    if (dx < 0) { if (scored) next(); else if (order.length > 1) skip() } else back()
  }
  const onPointerDown = e => { swipe.current = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY } }
  const onPointerMove = e => { if (swipe.current) { swipe.current.lx = e.clientX; swipe.current.ly = e.clientY } }
  const onPointerUp = e => { const a = swipe.current; swipe.current = null; swipeFrom(a, e.clientX, e.clientY) }
  const onPointerCancel = () => { const a = swipe.current; swipe.current = null; if (a) swipeFrom(a, a.lx, a.ly) }
  const touch = useRef(null)
  const onTouchStart = e => { const t = e.touches?.[0]; touch.current = t ? { x: t.clientX, y: t.clientY } : null }
  const onTouchEnd = e => { const t = e.changedTouches?.[0]; const a = touch.current; touch.current = null; if (t) swipeFrom(a, t.clientX, t.clientY) }
  const onClickCapture = e => { if (performance.now() - swiped.current < 400) { e.preventDefault(); e.stopPropagation() } }
  // Each test in the row: ticked once it has a score, grey if skipped. No red, yellow or green
  // scoring on the rings (Ronald, 14 Dec 2026): the result reads against its mark at the end.
  const ring = x => (vals[x] != null ? 'done' : skipped[x] ? 'skip' : '')
  const bandWord = { done: 'done', skip: 'skipped' }

  const sum = step >= order.length ? testDaySummary(vals, target) : null
  // For whoever ran the test for someone else: the results as plain text, one line a test.
  const [copied, setCopied] = useState(false)
  const copyResults = async s => { try { await navigator.clipboard.writeText(resultsText(s, new Date().toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }), target)); setCopied(true) } catch { setCopied(false) } }
  // One test, or PCT Lite's five: the read-out lists only the ones in this run.
  if (sum && (only || lite)) { sum.rows = sum.rows.filter(r => order.includes(r.std.id)); sum.total = sum.rows.length }

  // The Apple Watch and AirPods start and stop the clock (Now Playing), for testing alone.
  useEffect(() => { if (std) pocketRemote({ on: true, title: std.name }) }, [std])
  useEffect(() => () => { pocketRemote({ on: false }) }, [])
  useRemote(c => { if (c !== 'next' || beep) return; if (resting) setResting(null); else if (std) next() })

  if (beep) return <BeepTrainer label={stepLabel(only ? 1 : step + 1, order.length, 'Beep test')} remote={false} target={target} goal={goal} onClose={() => setBeep(false)} onSave={s => { setVals(o => ({ ...o, beep: s })); setBeep(false) }} />

  return <div className={'rp td rp-warm' + (onStep ? ' tw-on' : '')} role="dialog" aria-label="Test day">
    {!onStep && <div className="rp-top">
      <button className="rp-x" onClick={() => { if (step >= 0 && step < order.length && !confirm('Leave test day? Scores not saved are lost.')) return; onClose() }} aria-label="Close">✕</button>
      <span>{std ? stepLabel(only ? 1 : step + 1, order.length, std.name) : lite ? 'PCT Lite' : 'Test day'}</span>
      <span />
    </div>}

    {step === -1 && <div className="rp-body">
      <div className="rp-emoji"><Icon name="clipboard" /></div>
      <h2>Test day</h2>
      <p className="rp-sub">{lite ? 'Five tests at your own pace. Rest as long as you like between them, skip one, or come back to it later.' : 'Five tests with 5 minutes rest between, then one question about your grip. Do it once a week and watch the numbers move.'}</p>
      <ol className="rp-steps">{order.map(x => <li key={x}>{shortName(standardById(x).name)}</li>)}</ol>
      <p className="rp-hint">20 m · 4 cones</p>
      <button className="pf-go bt-start" onClick={begin} aria-label="Start"><Icon name="play" /></button>
    </div>}

    {std && resting && <div className="rp-body">
      <div className="rp-kind">Rest</div>
      <div className="rp-time">{fmt((resting.until - Date.now()) / 1000)}</div>
      <p className="rp-sub">Next: <b>{shortName(std.name)}</b>. Walk around, sip water, shake it out.</p>
      <button className="pf-go bt-start" onClick={() => setResting(null)} aria-label="Skip the rest"><Icon name="skipForward" /></button>
    </div>}

    {/* Every test reads the same, laid out like a BadgeFit workout: the navy bar (name, clock,
        Test N of M, Finish), the thin progress line, the row of tests, then one white card with
        the picture, the name, one line and the big number, and one yellow button. Nothing moves. */}
    {onStep && <>
      <div className="tw-head">
        <div className="tw-hl"><b>{shortName(std.name)}</b><span>{started.current != null && <><span className="tw-clock">{fmt((Date.now() - started.current) / 1000)}</span>{order.length > 1 && ' · '}</>}{order.length > 1 && <><span className="tw-step">{stepLabel(step + 1, order.length, std.name)}</span></>}</span></div>
        <button type="button" className="tw-finish" onClick={finish} aria-label="Finish"><Icon name="flag" /></button>
      </div>
      {order.length > 1 && <>
        <div className="tw-bar" aria-hidden="true"><span style={{ width: `${(order.filter(x => vals[x] != null).length / order.length) * 100}%` }} /></div>
        <div className="tw-thumbs">{order.map((x, i) => { const b = ring(x); return <button key={x} type="button" className={'tw-th' + (i === step ? ' on' : '') + (b ? ' b-' + b : '')}
          onClick={() => i !== step && goTo(i)} aria-label={`${shortName(standardById(x).name)}${b ? ', ' + bandWord[b] : ''}`} aria-current={i === step ? 'step' : undefined}>
          <span className="tw-pic"><TestPhoto id={x} uid="th" small /></span><small>{thumbName(x)}</small></button> })}</div>
      </>}
      <div className="rp-body td-step tf tw-card" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerCancel} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} onClickCapture={onClickCapture}>
        <TestPhoto id={id} />
        <h2 className="tf-name">{shortName(std.name)}</h2>
        <p className="tf-line">{testLine(id)}</p>
        <div className="td-in pf"><ScoreInput id={id} value={v} onChange={setV} onBeep={() => { markStart(); setBeep(true) }} onBegin={markStart} ghost={id === 'illinois' ? (bests.illinois ?? null) : null} camera={!lite && !PCT_APP} /></div>
        {ev && <p className={'td-ev ' + (ev.pass ? 'pass' : 'fail')}>{ev.pass ? 'Pass' : `${ev.pct}% of the mark`}</p>}
        {(scored || step > 0) && <p className="tw-swipe" aria-hidden="true">{scored ? <><Icon name="chevronLeft" />{lastOne ? 'Swipe left to finish' : 'Swipe left for the next test'}</> : 'Swipe right to go back'}</p>}
      </div>
    </>}

    {sum && <div className="rp-body">
      <div className="rp-emoji"><Icon name={sum.passed === sum.total ? 'trophy' : 'clipboard'} /></div>
      <h2>{sum.passed} of {sum.tested} passed</h2>
      <div className={"td-sum" + (lite ? " grid" : "")}>{sum.rows.map(r => <div key={r.std.id} className="td-row">
        <span>{shortName(r.std.name)}{lite && r.ev && <small className="td-mark">mark {markOf(r.std, target)}</small>}</span>
        <b className={r.ev ? (r.ev.pass ? 'pass' : 'fail') : ''}>{r.ev ? <>{fmtResult(r.std.id, r.v)} <Icon name={r.ev.pass ? 'check' : 'xmark'} /></> : 'skipped'}</b>
      </div>)}</div>
      {sum.weakest && <p className="rp-sub">Biggest gap: <b>{sum.weakest.std.name}</b>.{lite ? '' : ' Hayden will put the work there.'}</p>}
      <div className="td-end">
        {sum.tested > 0 && lite && <button className="td-copy" onClick={() => copyResults(sum)}><Icon name={copied ? 'check' : 'clipboard'} />{copied ? 'Copied' : 'Copy results'}</button>}
        {sum.tested > 0 && <button className="pf-go bt-start" onClick={() => { writeDraft(null); onSave(vals) }} aria-label="Save all to PCT"><Icon name="check" /></button>}
      </div>
      
    </div>}
  </div>
}
