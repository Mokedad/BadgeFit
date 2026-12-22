// The beep test, on the phone (BadgeFit): set two lines 20 m apart, tap Start, and run to the
// beeps. One beep ends a shuttle, three end a level, and each new level is called out. Tap
// "I'm out" when you miss the line: the score is the last shuttle completed, and it goes into
// the PCT tab by itself a few seconds later (Run it again stops that), nothing to type. Timing: lib/police/beep-run.js, from the same level table the
// standard is scored with. The screen stays awake while it runs. English only.
import { screenOn } from '../lib/wakelock.js'
import { useStore } from '../store/useStore.js'
import Icon from './Icon.jsx'
import BeepLane from './BeepLane.jsx'
import BeepClimb from './BeepClimb.jsx'
import { useEffect, useMemo, useRef, useState } from 'react'
import { beepSchedule, beepStats, positionAt, scoreAt, timeTo } from '../lib/police/beep-run.js'
import { evaluate, DEFAULT_BEEP_TARGET, DEFAULT_BEEP_GOAL, BEEP_LEVELS } from '../lib/police/standards.js'
import { tonePlayer } from '../lib/police/tones.js'
import { say, primeSpeech, preloadSpeech, stopSpeaking } from '../lib/police/voice.js'
import { callOut } from '../lib/police/call-out.js'
import { pocketRemote } from '../lib/police/pocket.js'
import { useRemote } from './useRemote.js'
import TestPhoto from './TestPhoto.jsx'
import { tipsFor, tipAt } from '../lib/police/beep-tips.js'
import '../police.css'

// Ronald's beep test tips (lib/police/beep-tips.js): advice to read, not a voice. Tiles on the
// start screens (tap one to read it underneath); one tip at the bottom edge while you run, a new
// one each level, tap for the next.
function BeepTips({ treadmill }) {
  const list = tipsFor(treadmill)
  const [pick, setPick] = useState(0)
  const t = list[Math.min(pick, list.length - 1)]
  return <div className={'bt-tips' + (treadmill ? ' two' : '')} aria-label="Beep test tips">
    {list.map((x, i) => <button key={x.id} type="button" className={x === t ? 'on' : ''} aria-pressed={x === t} onClick={() => setPick(i)}><Icon name={x.icon} /><b>{x.title}</b></button>)}
    <p className="bt-tiptext">{t.text}</p>
  </div>
}
function BeepTip({ level, treadmill }) {
  const [skip, setSkip] = useState(0)
  const t = tipAt(level, treadmill, skip)
  return <button type="button" className="bt-tip" onClick={() => setSkip(n => n + 1)} aria-label={`Tip: ${t.title}. ${t.text} Tap for the next tip.`}>
    <Icon name={t.icon} /><span><b>{t.title}</b>{t.text}</span>
  </button>
}

const fmt = sec => { const s = Math.max(0, Math.round(sec)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }
const COUNT = 5

// The board on the beep test screens: three live figures (an estimated VO2 max, shuttles done,
// distance), then the level and shuttle large with the clock beside them, between two side lines.
function BeepBoard({ schedule, now, running }) {
  const at = running ? now : 0
  const st = beepStats(schedule, at), pos = running ? positionAt(schedule, at) : null
  const live = pos && !pos.finished
  return <div className="bt-board">
    <div className="bt-stats">
      <div><span>VO2 max</span><b>{st.vo2 ?? '0'}</b><small>est. ml/kg/min</small></div>
      <div><span>Shuttles</span><b>{st.shuttles}</b></div>
      <div><span>Distance</span><b>{st.metres} m</b></div>
    </div>
    <div className="bt-stage" aria-label={`Level ${live ? pos.level : 1}, shuttle ${live ? pos.shuttle : 0}, ${fmt(at)}`}>
      <b>Level {live ? pos.level : 1}<em>.{live ? pos.shuttle : 0}</em></b><span>{fmt(at)}</span>
    </div>
  </div>
}

// `treadmill`: the beep test on a treadmill (Ronald, 14 Dec 2026), a straight line with no turns. The
// same levels and beeps: a beep each time you would reach a 20 m line (9 s at level 1's 8 km/h, 8 s
// at level 2's 9 km/h), and at each new level Hayden says the speed to set. Practice only: the
// real test has turns, so its level is kept apart from your beep test results.
const kmh = level => BEEP_LEVELS[level - 1]?.speed
export default function BeepTrainer({ target = DEFAULT_BEEP_TARGET, goal = DEFAULT_BEEP_GOAL, remote = true, onClose, onSave, home = false, label, treadmill = false }) {
  label = label || (treadmill ? 'Treadmill beep run' : 'Beep test')
  // PCT Lite's start screen (home): four round buttons, play/stop, pause, call outs, vibration.
  // The beep itself always sounds.
  const police = useStore(s => s.S.police) || {}
  const setPolice = patch => useStore.getState().update(s => { s.police = { ...(s.police || {}), ...patch } })
  const buzz = pat => { if (police.vibrate === false) return; try { navigator.vibrate?.(pat) } catch { /* none */ } }
  const schedule = useMemo(() => beepSchedule(), [])
  const [phase, setPhase] = useState('setup') // setup | count | run | out
  const [now, setNow] = useState(0)
  const [score, setScore] = useState('')
  const t0 = useRef(0), next = useRef(0), timer = useRef(null), countdown = useRef(null), wake = useRef(null), said = useRef(new Set())
  // Pause: the clock stops and the time spent paused is not counted (elapsed() is the test's time).
  const pausedAt = useRef(null), pausedMs = useRef(0)
  const elapsed = () => ((pausedAt.current ?? performance.now()) - t0.current - pausedMs.current) / 1000
  const [paused, setPaused] = useState(false)
  const tones = useRef(null), autoT = useRef(null)
  const [saved, setSaved] = useState(false)
  const goalLevel = Number(String(goal).split('.')[0]) || 7
  // Call outs (Ronald, 14 Dec 2026): the 5-4-3-2-1, each new level ("Level 3", with the treadmill
  // speed on the treadmill run), the pass mark, pause and back, spoken in the phone's own voice so
  // they land on the beat. On unless switched off with the speaker button; the beeps always sound.
  const callsOn = useRef(true)
  callsOn.current = police.beepCalls !== false
  const call = text => { if (callsOn.current) callOut(text) }

  useEffect(() => {
    // Hayden's end-of-run lines, fetched while you set up.
    preloadSpeech(`Level ${goal}. Goal smashed. That is a comfortable pass.`)
    return () => { clearTimeout(autoT.current); clearInterval(timer.current); clearInterval(countdown.current); try { wake.current?.release() } catch { /* gone */ } screenOn('beep', false); stopSpeaking() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const passT = timeTo(schedule, target), goalT = timeTo(schedule, goal)
  // Start and I'm out from the Apple Watch or AirPods (Now Playing); Test day turns it on itself.
  useEffect(() => { if (!remote) return; pocketRemote({ on: true, title: 'Beep test' }); return () => { pocketRemote({ on: false }) } }, [remote])
  useRemote(c => { if (phase === 'setup' && (c === 'play' || c === 'toggle')) start(); else if (phase === 'run' && (c === 'pause' || c === 'toggle')) stop() })

  const tick = () => {
    const el = elapsed()
    while (next.current < schedule.length && schedule[next.current].t <= el) {
      const b = schedule[next.current++]
      if (b.newLevel) { tones.current.level.play(); buzz([150, 80, 150, 80, 150]); if (b.level < 21) call(treadmill ? `Level ${b.level + 1}. Treadmill to ${kmh(b.level + 1)}.` : `Level ${b.level + 1}`) }
      else { tones.current.shuttle.play(); buzz(120) }
      if (passT && Math.abs(b.t - passT) < 0.01 && !said.current.has('pass')) { said.current.add('pass'); setTimeout(() => call('That is the pass mark. Keep going.'), 900) }
      if (goalT && Math.abs(b.t - goalT) < 0.01 && !said.current.has('goal')) { said.current.add('goal'); setTimeout(() => call('Goal reached. Everything now is a bonus.'), 900) }
    }
    setNow(el)
    if (next.current >= schedule.length) stop()
  }

  const start = () => {
    tones.current = { shuttle: tonePlayer({ freq: 880, ms: 260 }), level: tonePlayer({ freq: 988, ms: 160, tones: 3, gapMs: 90 }), count: tonePlayer({ freq: 660, ms: 140 }) }
    Object.values(tones.current).forEach(p => p.unlock())
    primeSpeech()
    try { navigator.wakeLock?.request('screen').then(w => { wake.current = w }).catch(() => {}) } catch { /* not offered */ } screenOn('beep', true);
    t0.current = performance.now() + COUNT * 1000
    pausedAt.current = null; pausedMs.current = 0; setPaused(false)
    next.current = 0
    setPhase('count')
    let n = COUNT
    tones.current.count.play(); call(String(n))
    countdown.current = setInterval(() => {
      n--
      if (n > 0) { tones.current.count.play(); call(String(n)) }
      if (n <= 0) { clearInterval(countdown.current); tones.current.shuttle.play(); call(treadmill ? `Go. Treadmill at ${kmh(1)}.` : 'Go. Level 1.'); setPhase('run') }
    }, 1000)
    timer.current = setInterval(() => setNow(elapsed()), 100)
  }

  useEffect(() => {
    if (phase !== 'run') return
    clearInterval(timer.current)
    timer.current = setInterval(tick, 50)
    return () => clearInterval(timer.current)
  }, [phase]) // eslint-disable-line react-hooks/exhaustive-deps

  // Back: to the start of this level if you are into it, otherwise to the start of the one before.
  // Time paused stays paused; the beeps from that point come again.
  function backLevel() {
    if (phase !== 'run') return
    const el = elapsed()
    const starts = schedule.filter(b => b.newLevel).map(b => b.t)
    const before = starts.filter(t => t <= el - 3)
    const target = before.length ? before[before.length - 1] : 0
    const at = (pausedAt.current ?? performance.now())
    pausedMs.current = at - t0.current - target * 1000
    next.current = schedule.findIndex(b => b.t >= target - 0.01)
    if (next.current < 0) next.current = schedule.length
    call('Back to level ' + (starts.indexOf(target) + 1) + '.')
    setNow(target)
  }

  // Swipe on the run screen: right goes back a level, left pauses or carries on.
  const swipe = useRef(null)
  const swipeDown = e => { swipe.current = { x: e.clientX, y: e.clientY } }
  const swipeUp = e => {
    const d = swipe.current; swipe.current = null
    if (!d) return
    const dx = e.clientX - d.x, dy = e.clientY - d.y
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return
    if (dx > 0) backLevel(); else togglePause()
  }

  function togglePause() {
    if (phase !== 'run') return
    if (pausedAt.current == null) { pausedAt.current = performance.now(); setPaused(true); clearInterval(timer.current); call('Paused.') }
    else { pausedMs.current += performance.now() - pausedAt.current; pausedAt.current = null; setPaused(false); call('Carry on.'); clearInterval(timer.current); timer.current = setInterval(tick, 50) }
  }

  function stop() {
    clearInterval(timer.current)
    const el = elapsed()
    const s = scoreAt(schedule, el)
    setScore(s)
    setPhase('out')
    // Saved by itself once Hayden has said the level: nothing to type, nothing to tap.
    if (s && onSave) autoT.current = setTimeout(() => { setSaved(true); onSave(s) }, 3000)
    try { wake.current?.release() } catch { /* gone */ } screenOn('beep', false);
    const p = s && evaluate('beep', s, target), g = s && evaluate('beep', s, goal)
    if (treadmill) { say(!s ? 'No shuttles done. Have a breather and go again.' : `Level ${s} on the treadmill. Good practice.`); return }
    say(!s ? 'No shuttles done. Have a breather and go again.' : g?.pass ? `Level ${s}. Goal smashed. That is a comfortable pass.` : p?.pass ? `Level ${s}. That is a pass. Now we build the margin.` : `Level ${s}. Not there yet, but now we know the gap. We close it.`)
  }

  const pos = phase === 'run' ? positionAt(schedule, now) : null
  const p = score && evaluate('beep', score, target), g = score && evaluate('beep', score, goal)

  const playStop = () => (phase === 'run' ? stop() : phase === 'setup' || phase === 'out' ? start() : null)
  if (home) return <div className={'rp bt bt-home bt-field ' + (phase === 'run' ? 'rp-work' : 'rp-warm')} role="region" aria-label="Beep test">
    <div className="bt-circles" role="toolbar" aria-label="Beep test controls">
      <button className="bt-circle" onClick={playStop} aria-label={phase === 'run' ? 'Stop' : 'Play'}><Icon name={phase === 'run' ? 'stop' : 'play'} /></button>
      <button className="bt-circle" onClick={togglePause} disabled={phase !== 'run'} aria-label={paused ? 'Carry on' : 'Pause'}><Icon name={paused ? 'play' : 'pause'} /></button>
      <button className={'bt-circle' + (police.beepCalls !== false ? ' on' : '')} onClick={() => setPolice({ beepCalls: police.beepCalls === false ? undefined : false })} aria-pressed={police.beepCalls !== false} aria-label="Call outs"><Icon name="speaker" /></button>
      <button className={'bt-circle' + (police.vibrate !== false ? ' on' : '')} onClick={() => setPolice({ vibrate: police.vibrate === false ? undefined : false })} aria-pressed={police.vibrate !== false} aria-label="Vibration"><Icon name="vibrate" /></button>
    </div>
    {phase === 'setup' && <div className="rp-body">
      <BeepBoard schedule={schedule} now={0} running={false} />
      <p className="rp-sub">Lines 20 m apart. Pass mark {target}.</p>
      <p className="rp-hint">Volume up. The beep always sounds.</p>
      <BeepTips treadmill={treadmill} />
    </div>}
    {phase === 'count' && <div className="rp-body"><div className="rp-kind">Get ready</div><div className="rp-time">{Math.max(1, Math.ceil(-now))}</div></div>}
    {phase === 'run' && pos && !pos.finished && <div className="rp-body bt-swipe" onPointerDown={swipeDown} onPointerUp={swipeUp} onPointerCancel={() => { swipe.current = null }}>
      <BeepBoard schedule={schedule} now={now} running />
      <BeepLane frac={1 - pos.shuttleLeft / pos.shuttleTotal} back={beepStats(schedule, now).shuttles % 2 === 1} />
      {treadmill && <p className="bt-speed">Treadmill <b>{kmh(pos.level)}</b> km/h</p>}
      <p className="rp-sub">{passT && now < passT ? `Pass ${target} in ${fmt(passT - now)}` : goalT && now < goalT ? `Goal ${goal} in ${fmt(goalT - now)}` : 'Keep going'}</p>
      <BeepClimb level={pos.level} frac={(pos.shuttle - 1) / BEEP_LEVELS[pos.level - 1].shuttles} mark={treadmill ? null : Number(String(target).split('.')[0])} />
      <BeepTip level={pos.level} treadmill={treadmill} />
    </div>}
    {phase === 'out' && <div className="rp-body"><h2>{score ? `Level ${score}` : 'No shuttles yet'}</h2></div>}
  </div>
  // Call outs and vibration, on every screen but the result.
  const toggles = <div className="bt-togs" role="toolbar" aria-label="Call outs and vibration">
    <button className={'bt-tog' + (police.beepCalls !== false ? ' on' : '')} onClick={() => setPolice({ beepCalls: police.beepCalls === false ? undefined : false })} aria-pressed={police.beepCalls !== false} aria-label="Call outs"><Icon name="speaker" /></button>
    <button className={'bt-tog' + (police.vibrate !== false ? ' on' : '')} onClick={() => setPolice({ vibrate: police.vibrate === false ? undefined : false })} aria-pressed={police.vibrate !== false} aria-label="Vibration"><Icon name="vibrate" /></button>
  </div>
  return <div className={'rp bt bt-field ' + (phase === 'run' ? 'rp-work' : 'rp-warm')} role="dialog" aria-label="Beep test">
    <div className="rp-top">
      <button className="rp-x" onClick={() => { if (phase === 'run' && !confirm('Stop the beep test?')) return; clearInterval(timer.current); clearInterval(countdown.current); onClose() }} aria-label="Close">✕</button>
      <span>{label}</span>
      {phase !== 'out' && toggles}
    </div>

    {phase === 'setup' && <div className="rp-body tf">
      <h2 className="tf-name">Beep test</h2>
      <TestPhoto id="beep" />
      <BeepBoard schedule={schedule} now={0} running={false} />
      <p className="tf-line">{treadmill ? `Set the treadmill to ${kmh(1)} km/h. Each beep is a 20 m line, about every ${Math.round(BEEP_LEVELS[0].secPerShuttle)} s. Raise the speed when each new level is called.` : `Two lines 20 m apart. Reach the far line before each beep. Pass mark ${target}.`}</p>
      {treadmill && <p className="rp-hint">Practice only: the real test has turns.</p>}
      <button className="pf-go bt-start" onClick={start} aria-label="Start"><Icon name="play" /></button>
      <BeepTips treadmill={treadmill} />
    </div>}

    {phase === 'count' && <div className="rp-body">
      <div className="rp-kind">Get ready</div>
      <div className="rp-time">{Math.max(1, Math.ceil(-now))}</div>
      <p className="rp-sub">Stand behind the line.</p>
      <BeepTip level={1} treadmill={treadmill} />
    </div>}

    {phase === 'run' && pos && !pos.finished && <div className="rp-body bt-swipe" onPointerDown={swipeDown} onPointerUp={swipeUp} onPointerCancel={() => { swipe.current = null }}>
      <BeepBoard schedule={schedule} now={now} running />
      <BeepLane frac={1 - pos.shuttleLeft / pos.shuttleTotal} back={beepStats(schedule, now).shuttles % 2 === 1} />
      {treadmill && <p className="bt-speed">Treadmill <b>{kmh(pos.level)}</b> km/h</p>}
      <p className="rp-sub">{passT && now < passT ? `Pass ${target} in ${fmt(passT - now)}` : goalT && now < goalT ? `Goal ${goal} in ${fmt(goalT - now)}` : 'Keep going'}</p>
      <BeepClimb level={pos.level} frac={(pos.shuttle - 1) / BEEP_LEVELS[pos.level - 1].shuttles} mark={treadmill ? null : Number(String(target).split('.')[0])} />
      <BeepTip level={pos.level} treadmill={treadmill} />
      <div className="bt-row">
        <button className="bt-pause" onClick={backLevel} aria-label="Back a level"><Icon name="chevronLeft" /></button>
        <button className="bt-pause" onClick={togglePause} aria-label={paused ? 'Carry on' : 'Pause'}><Icon name={paused ? 'play' : 'pause'} /></button>
        <button className="bt-out" onClick={stop} aria-label="I'm out"><Icon name="stop" /></button>
      </div>
    </div>}

    {phase === 'out' && <div className="rp-body">
      <div className="rp-emoji"><Icon name={g?.pass ? 'trophy' : p?.pass ? 'checkCircle' : 'arm'} /></div>
      <h2>{score ? `Level ${score}` : 'No shuttles yet'}</h2>
      {score && <p className="rp-sub">{g?.pass ? `Goal ${goal} reached: a comfortable pass.` : p?.pass ? `Pass mark ${target} reached. Goal ${goal} next.` : `${p?.pct || 0}% of the pass mark ${target}. Keep at the intervals.`}</p>}
      {score && onSave && <p className="rp-hint bt-saved"><Icon name="checkCircle" /> {saved ? 'PCT ✓' : 'PCT …'}</p>}
      <button className="pf-link bt-again" onClick={() => { clearTimeout(autoT.current); setSaved(false); setScore(''); setNow(0); said.current = new Set(); setPhase('setup') }} aria-label="Run it again"><Icon name="reset" /></button>
    </div>}
  </div>
}
