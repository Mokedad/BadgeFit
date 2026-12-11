// Test day (BadgeFit): the whole PCT in one go, in its order, on the phone. Each test screen is
// laid out the same (lib/police/test-screen.js): Test N of M, a still photo, one line, then it takes its score (a 90 s hold for the prone bridge, push-ups to a beat, a
// stopwatch for the Illinois run with a spoken 5-4-3-2-1 and a camera finish line (AgilityTimer), the phone feeling the jump, the beep trainer saving
// its own level; grip needs a dynamometer), then a rest counts down before
// the next. At the end: what passed, the biggest gap, and one tap to save it all. Use it for a
// baseline now and a mock PCT a week out. Logic: lib/police/test-day.js. English only.
import { screenOn } from '../lib/wakelock.js'
import Icon from './Icon.jsx'
import { useEffect, useRef, useState } from 'react'
import { TEST_ORDER, REST_SEC, GRIP_SELF, restsBefore, scorable, testDaySummary, testDayLine } from '../lib/police/test-day.js'
import { standardById, evaluate, fmtResult, DEFAULT_BEEP_TARGET, DEFAULT_BEEP_GOAL } from '../lib/police/standards.js'
import { say, primeSpeech, stopSpeaking } from '../lib/police/voice.js'
import { NumberField } from './ui.jsx'
import { tonePlayer } from '../lib/police/tones.js'
import { sharpBeeper } from '../lib/police/sharp-beep.js'
import { callOut, COUNTDOWN } from '../lib/police/call-out.js'
import { cadenceAt } from '../lib/police/pushup-cadence.js'
import { airTime, jumpCm, gOf } from '../lib/police/jump-meter.js'
import { pocketRemote } from '../lib/police/pocket.js'
import { useRemote } from './useRemote.js'

const wantsStart = c => c === 'play' || c === 'toggle'
const wantsStop = c => c === 'pause' || c === 'toggle'
import BeepTrainer from './BeepTrainer.jsx'
import TestPhoto from './TestPhoto.jsx'
import { testLine, stepLabel, shortName } from '../lib/police/test-screen.js'
import { testBand } from '../lib/police/test-band.js'
import AgilityTimer from './AgilityTimer.jsx'
import PushupCounter from './PushupCounter.jsx'
import '../police.css'

const fmt = sec => { const s = Math.max(0, Math.round(sec)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }

// Three short tones the test screens share, made on the tap that starts (so the phone lets them play).
const makeTones = () => {
  const t = { go: tonePlayer({ freq: 880, ms: 260 }), count: tonePlayer({ freq: 660, ms: 140 }), low: tonePlayer({ freq: 520, ms: 180 }), high: tonePlayer({ freq: 990, ms: 180 }) }
  Object.values(t).forEach(p => p.unlock())
  return t
}
const COUNT_IN = 3

/** The prone bridge: hold for 90 s. Start counts 5-4-3-2-1 in the ring (a pip and the number
 * each second, a sharp beep on go), then the ring fills as you hold. Hayden calls the time, and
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
  return <div className="td-sw">
    <div className={'td-ring' + (cd != null ? ' cd' : '')} style={{ '--p': `${(el / goal) * 100}%` }}>
      {cd != null
        ? <div className="rp-time td-time" aria-live="assertive">{cd}<small>Get ready</small></div>
        : <div className="rp-time td-time">{Math.floor(el)}<small>/ {goal} s</small></div>}</div>
    {cd != null
      ? <button className="bt-out" aria-label="Cancel" onClick={cancel}><Icon name="stop" /></button>
      : t0 == null
        ? <button className="pf-go" onClick={begin} aria-label={`Start ${goal} seconds`}><Icon name="play" />Start</button>
        : <button className="bt-out" aria-label="Dropped" onClick={drop}><Icon name="stop" />Stop</button>}
  </div>
}

/** Push-ups to the beat: down on the low beep, up on the high one, Hayden counts. 25 is a pass. */
function PushupCadence({ goal = 25, value, onChange, onBegin }) {
  const [t0, setT0] = useState(null), [now, setNow] = useState(0)
  const tones = useRef(null), last = useRef(null)
  const set = useRef(onChange); set.current = onChange
  useEffect(() => {
    if (t0 == null) return
    const i = setInterval(() => {
      const n = performance.now(), c = cadenceAt(n - t0), key = c.reps + c.phase
      if (c.phase === 'ready') { const left = Math.ceil((t0 - n) / 1000); if (last.current !== 'r' + left) { last.current = 'r' + left; tones.current?.count.play() } }
      else if (key !== last.current) {
        last.current = key
        if (c.phase === 'down') { tones.current?.low.play(); if (c.reps > 0) { set.current(c.reps); say(String(c.reps)) } } else tones.current?.high.play()
      }
      if (c.reps >= goal) { clearInterval(i); setT0(null); set.current(goal); say(`${goal}. That is a pass.`); return }
      setNow(n)
    }, 40)
    return () => clearInterval(i)
  }, [t0, goal])
  const c = t0 == null ? null : cadenceAt(now - t0)
  const start = () => { primeSpeech(); onBegin?.(); tones.current = makeTones(); last.current = null; onChange(0); say('Down on the low beep, up on the high beep.'); const n = performance.now(); setT0(n + (COUNT_IN + 1) * 1000); setNow(n) }
  const stopNow = () => { const r = cadenceAt(performance.now() - t0).reps; setT0(null); onChange(r); say(`${r} push-ups.`) }
  useRemote(c => { if (t0 == null) { if (wantsStart(c)) start() } else if (wantsStop(c)) stopNow() })
  return <div className="td-sw">
    <div className="rp-time td-time">{Number(value) || 0}<small>/ {goal}</small></div>
    {c && <div className={'td-phase ' + c.phase}>{c.phase === 'ready' ? `Get ready · ${Math.max(1, Math.ceil(-(now - t0) / 1000))}` : c.phase === 'down' ? '▼ Down' : '▲ Up'}</div>}
    {t0 == null
      ? <button className="pf-go" onClick={start} aria-label="Start to the beat"><Icon name="play" />Start</button>
      : <button className="bt-out" aria-label="Stop" onClick={stopNow}><Icon name="stop" />Stop</button>}
  </div>
}

/** The vertical jump, estimated: the phone held to the chest feels the time in the air. */
function JumpMeter({ onResult, onBegin }) {
  const [phase, setPhase] = useState('idle') // idle | ready | jump | done | none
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
    setPhase('ready')
    say('Hold the phone flat to your chest with both hands. Jump on the beep.')
    timers.current.push(setTimeout(() => { tones.go.play(); setPhase('jump') }, 3500))
    timers.current.push(setTimeout(finish, 9000))
  }
  return <div className="td-sw">
    {phase === 'ready' && <div className="td-phase">Phone to your chest · wait for the beep</div>}
    {phase === 'jump' && <><div className="td-phase down">Jump!</div><button className="bt-out" onClick={finish} aria-label="Done"><Icon name="check" />Done</button></>}
    {phase === 'none' && <p className="rp-hint">This phone cannot feel the jump. Type it in.</p>}
    {(phase === 'idle' || phase === 'done') && <button className="pf-go" onClick={start} aria-label={phase === 'done' ? 'Jump again' : 'Measure with the phone'}><Icon name={phase === 'done' ? 'reset' : 'phoneScreen'} />{phase === 'done' ? 'Again' : 'Start'}</button>}
    {phase === 'done' && <p className="rp-hint">≈ estimate</p>}
  </div>
}

// The typed box, tucked away under the guided test: the timer or the phone fills it in.
const TypeIt = ({ children }) => <details className="td-kg"><summary aria-label="Type it instead"><Icon name="pencil" /></summary>{children}</details>

function ScoreInput({ id, value, onChange, onBeep, onCounter, onBegin, ghost = null }) {
  if (id === 'grip') {
    const pick = k => onChange(GRIP_SELF[k])
    const on = k => value?.self && value.left === GRIP_SELF[k].left
    return <>
      <div className="td-q">
        <button type="button" className={'td-qb' + (on('yes') ? ' on' : '')} onClick={() => pick('yes')}><Icon name="check" /><b>Yes</b></button>
        <button type="button" className={'td-qb' + (on('no') ? ' on' : '')} onClick={() => pick('no')}><Icon name="reset" /><b>Not yet</b></button>
      </div>
      <details className="td-kg"><summary aria-label="Type kilograms from a dynamometer"><Icon name="pencil" /> kg</summary>
        <div className="pf-2">
          <label>Left (kg)<NumberField className="field" value={value?.self ? null : value?.left ?? null} nullable onChange={x => onChange({ left: x, right: value?.self ? null : value?.right ?? null })} /></label>
          <label>Right (kg)<NumberField className="field" value={value?.self ? null : value?.right ?? null} nullable onChange={x => onChange({ left: value?.self ? null : value?.left ?? null, right: x })} /></label>
        </div>
      </details>
    </>
  }
  if (id === 'beep') return <>
    <button className="pf-go" onClick={onBeep} aria-label="Run the beep test"><Icon name="play" />Start</button>
  </>
  if (id === 'pushups') return <>
    <PushupCadence value={value} onChange={onChange} onBegin={onBegin} />
    <button type="button" className="td-alt" onClick={onCounter}>Let the phone count them</button>
    <TypeIt><label>Reps<NumberField className="field" value={value ?? null} nullable decimal={false} onChange={onChange} /></label></TypeIt>
  </>
  if (id === 'bridge') return <><HoldTimer onStop={onChange} onBegin={onBegin} /><TypeIt><label>Seconds held<NumberField className="field" value={value ?? null} nullable decimal={false} onChange={onChange} /></label></TypeIt></>
  if (id === 'illinois') return <><AgilityTimer mark={standardById('illinois').min} ghost={ghost} onStart={onBegin} onStop={onChange} /><TypeIt><label>Seconds<NumberField className="field" value={value ?? null} nullable onChange={onChange} /></label></TypeIt></>
  return <><JumpMeter onResult={onChange} onBegin={onBegin} /><TypeIt><label>Centimetres (wall test)<NumberField className="field" value={value ?? null} nullable decimal={false} onChange={onChange} /></label></TypeIt></>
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
  // `lite`: PCT Lite's run of the standards, without handgrip. `bests`: best score per standard
  // (lib/police/lite-game.js), so the agility run can race your best time.
  const order = only ? [only] : lite ? TEST_ORDER.filter(x => x !== 'grip') : TEST_ORDER
  const draft = useRef(only ? null : readDraft())
  const [step, setStep] = useState(only ? 0 : draft.current ? Math.min(draft.current.step, order.length - 1) : -1) // -1 intro, 0..5 a standard, 6 the read-out
  const [resting, setResting] = useState(null) // { until } between standards
  const [vals, setVals] = useState(draft.current?.vals || {})
  // Tests passed over with the skip button or a swipe: their picture gets a plain grey ring.
  const [skipped, setSkipped] = useState({})
  useEffect(() => { if (!only && step >= 0 && step < order.length) writeDraft({ day: today(), step, vals }) }, [step, vals]) // eslint-disable-line react-hooks/exhaustive-deps
  // Picked from the board: say what it is and how it is tested, once.
  useEffect(() => { if (!only) return; primeSpeech(); const sd = standardById(only); if (sd) say(`${sd.name}. ${sd.how}`) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const [beep, setBeep] = useState(false)
  const [counter, setCounter] = useState(false)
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
  // A swipe to the left across the card skips the test, the same as the fast-forward button.
  const swipe = useRef(null)
  const onTouchStart = e => { const p = e.touches?.[0]; swipe.current = p ? { x: p.clientX, y: p.clientY } : null }
  const onTouchEnd = e => {
    const a = swipe.current, p = e.changedTouches?.[0]; swipe.current = null
    if (!a || !p || order.length < 2) return
    const dx = p.clientX - a.x, dy = p.clientY - a.y
    if (dx < -70 && Math.abs(dy) < 50 && !(v != null && scorable(id, v, target))) skip()
  }
  // Each finished test's ring: green pass, yellow close, red further off, grey skipped.
  const ring = x => { const b = vals[x] != null ? testBand(x, vals[x], target) : null; return b || (skipped[x] ? 'skip' : '') }
  const bandWord = { pass: 'passed', near: 'close', fail: 'not yet', skip: 'skipped' }

  const sum = step >= order.length ? testDaySummary(vals, target) : null
  // One test, or PCT Lite's five: the read-out lists only the ones in this run.
  if (sum && (only || lite)) { sum.rows = sum.rows.filter(r => order.includes(r.std.id)); sum.total = sum.rows.length }

  // The Apple Watch and AirPods start and stop the clock (Now Playing), for testing alone.
  useEffect(() => { if (std) pocketRemote({ on: true, title: std.name }) }, [std])
  useEffect(() => () => { pocketRemote({ on: false }) }, [])
  useRemote(c => { if (c !== 'next' || beep) return; if (resting) setResting(null); else if (std) next() })

  if (counter) return <PushupCounter label={stepLabel(only ? 1 : step + 1, order.length, 'Push-ups')} goal={standardById('pushups').min} onClose={() => setCounter(false)} onDone={r => setVals(o => ({ ...o, pushups: r }))} />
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
      <div className="rp-body td-step tf tw-card" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <TestPhoto id={id} />
        <h2 className="tf-name">{shortName(std.name)}</h2>
        <p className="tf-line">{testLine(id)}</p>
        <div className="td-in pf"><ScoreInput id={id} value={v} onChange={setV} onBeep={() => { markStart(); setBeep(true) }} onCounter={() => { markStart(); setCounter(true) }} onBegin={markStart} ghost={id === 'illinois' ? (bests.illinois ?? null) : null} /></div>
        {ev && <p className={'td-ev ' + (ev.pass ? 'pass' : 'fail')}>{ev.pass ? 'Pass' : `${ev.pct}% of the mark`}</p>}
      </div>
      <div className="tw-foot">{v != null && scorable(id, v, target)
        ? <button type="button" className="tw-pill" onClick={next} aria-label="Next">{lastOne ? 'Done' : 'Next test'}</button>
        : <button type="button" className="tw-skip" onClick={skip} aria-label="Skip this one"><Icon name="skipForward" /></button>}</div>
    </>}

    {sum && <div className="rp-body">
      <div className="rp-emoji"><Icon name={sum.passed === sum.total ? 'trophy' : 'clipboard'} /></div>
      <h2>{sum.passed} of {sum.tested} passed</h2>
      <div className="td-sum">{sum.rows.map(r => <div key={r.std.id} className="td-row">
        <span>{shortName(r.std.name)}</span>
        <b className={r.ev ? (r.ev.pass ? 'pass' : 'fail') : ''}>{r.ev ? <>{fmtResult(r.std.id, r.v)} <Icon name={r.ev.pass ? 'check' : 'xmark'} /></> : 'skipped'}</b>
      </div>)}</div>
      {sum.weakest && <p className="rp-sub">Biggest gap: <b>{sum.weakest.std.name}</b>. Hayden will put the work there.</p>}
      {sum.tested > 0 && <button className="pf-go bt-start" onClick={() => { writeDraft(null); onSave(vals) }} aria-label="Save all to PCT"><Icon name="check" /></button>}
      
    </div>}
  </div>
}
