// A stop on the Road, opened (BadgeFit): the day as pictures (a gym day's exercises, a run's
// shape), and what you can do with it, as symbols: ▶ start (today), the shift arrow (on shift:
// today and the rest of the week move a day later) and swap (something else for the day). A
// brand-new member's first session also has the dumbbell: chest today, the ten-minute run
// tomorrow (lib/police/chest-first.js), and the runner takes that back. The test opens its test-week checklist; the Academy shows when it opens.
import { useState } from 'react'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { EXIDX } from '../lib/exercises.js'
import { exerciseNameFor, exerciseNameClass } from '../lib/i18n-core.js'
import { Thumb } from './Media.jsx'
import Icon from './Icon.jsx'
import RunShape from './RunShape.jsx'
import { HaydenMood } from './HaydenBot.jsx'
import { dayInfo } from '../lib/police/day-info.js'
import { pushBack, stopDay, testNameOf } from '../lib/police/road.js'
import { chestFirstIn, undoChestFirstIn, isChestFirst } from '../lib/police/chest-first.js'
import { reopenPatch } from '../lib/police/reopen.js'
import { effectiveRoutineIds } from '../lib/history.js'
import { dayOverrideSheet, startFlow } from '../sheets.jsx'
import { countIn, countInRun, actForRoutine } from './CountIn.jsx'
import { fitRun, runMinutes } from '../lib/police/runs.js'
import { crewDateLong } from '../lib/police/crew.js'
import { todayISO } from '../lib/format.js'
import { whyFor } from '../lib/police/why.js'
import { daysUntil } from '../lib/police/programme.js'
import EditPics from './EditPics.jsx'

// Test week: what people who passed say they wish they had done (lib/police/test-week.js).
export { TEST_WEEK } from '../lib/police/test-week.js'
import { TEST_WEEK } from '../lib/police/test-week.js'

/** Chest first on (a gym day today, the ten-minute run tomorrow) or off again. */
export function chestSwap(on) {
  const today = todayISO()
  let did = false
  useStore.getState().update(st => { did = on ? chestFirstIn(st, today) : undoChestFirstIn(st, today) })
  if (did) useUI.getState().toast(on ? 'Chest today. The run moves to tomorrow' : 'Back to the ten-minute run')
}
/** Starts today's session (or its short version): the guided run, or the gym session counted in. */
export function startToday({ half = false, first = null } = {}) {
  const st = useStore.getState().S
  if (st.active) { window.location.hash = '#/workout'; return }
  if (first) { const run = half ? fitRun(first, 5) : first; countInRun({ ...run, name: 'First session' }, runMinutes(run)); return }
  const today = todayISO()
  const ids = effectiveRoutineIds(st, today)
  const d = dayInfo(st, today)
  if (d.gym.length) countIn({ title: d.name, sub: half ? '½' : '', act: actForRoutine(d.gym[0]), onGo: () => startFlow(ids, { auto: true, half }) })
  else startFlow(ids, { auto: true, half })
}

function Pictures({ d }) {
  const ex = d.gym.flatMap(r => r.ex).map(e => EXIDX[e.id]).filter(Boolean)
  return <div className="ds-pics">{ex.map((x, i) => <figure key={x.id + i}><Thumb ex={x} /><figcaption className={exerciseNameClass(x)}>{exerciseNameFor(x)}</figcaption></figure>)}</div>
}

function TestWeek({ P, close }) {
  const key = P.testDate
  const ticked = new Set(P.testPrep?.[key] || [])
  const tick = i => useStore.getState().update(s => {
    const p = s.police || {}
    const have = new Set(p.testPrep?.[key] || [])
    if (have.has(i)) have.delete(i); else have.add(i)
    s.police = { ...p, testPrep: { [key]: [...have] } }
  })
  return <>
    <ul className="ds-check">{TEST_WEEK.map(([icon, text], i) => <li key={i}>
      <button type="button" className={ticked.has(i) ? 'on' : ''} aria-pressed={ticked.has(i)} onClick={() => tick(i)}>
        <span className="ds-ci" aria-hidden="true"><Icon name={ticked.has(i) ? 'check' : icon} /></span><span>{text}</span>
      </button></li>)}</ul>
    <button type="button" className="ds-link" onClick={() => { close(); window.location.hash = '#/police?tab=tests' }}><Icon name="target" /></button>
  </>
}

export default function DaySheet({ stop, close }) {
  const S = useStore(s => s.S)
  const [editing, setEditing] = useState(false)
  const P = S.police || {}
  const today = todayISO()
  const label = stopDay(stop.iso, today)
  const isToday = stop.iso === today
  const toast = m => useUI.getState().toast(m)

  if (stop.kind === 'test') {
    const near = stop.state === 'test'
    return <div className="ds">
      <div className="ds-hay"><HaydenMood mood={near ? 'focused' : 'ready'} size={72} head /></div>
      <h3 className="ds-t">{testNameOf(P)}</h3>
      <p className="ds-s">{stop.iso ? `${crewDateLong(stop.iso)}${stop.left > 0 ? ` · ${stop.left} ${stop.left === 1 ? 'day' : 'days'}` : ''}` : 'No date yet'}</p>
      {near ? <TestWeek P={P} close={close} />
        : <button type="button" className="ds-go wide" onClick={() => { close(); window.location.hash = '#/police?tab=tests' }} aria-label={stop.iso ? 'Your standards and date' : 'Set your test date'}><Icon name={stop.iso ? 'target' : 'calendar'} /></button>}
    </div>
  }
  if (stop.kind === 'next') {
    return <div className="ds">
      <div className="ds-hay"><HaydenMood mood="cap" size={72} head /></div>
      <h3 className="ds-t">Academy prep</h3>
      <p className="ds-s">{stop.state === 'open' ? 'Your road now: more running, more lifting.' : 'Opens the day you pass.'}</p>
      {stop.state !== 'open' && <div className="ds-lock" aria-hidden="true"><Icon name="lock" /></div>}
    </div>
  }

  const d = stop.kind === 'first' ? null : dayInfo(S, stop.iso)
  const run = stop.kind === 'first' ? stop.run : d?.runs?.[0] || null
  const done = stop.state === 'done'
  const canStart = isToday && !done && stop.kind !== 'rest'
  const chestFirst = isToday && isChestFirst(S, today)
  // Why this session: one line on what it does for the test, and where that comes from.
  const left = P.testDate && stop.iso ? daysUntil(P.testDate, stop.iso) : null
  const why = whyFor({ kind: stop.kind === 'first' ? 'first' : d?.gym?.length ? 'gym' : d?.kind || stop.kind, run, testWeek: left != null && left >= 0 && left <= 7 })
  const shift = () => {
    const out = pushBack(useStore.getState().S, today)
    if (!out) return
    useStore.getState().update(s => { s.dayPlan = { ...(s.dayPlan || {}), ...out } })
    close(); toast('Moved a day later')
  }
  const again = () => { useStore.getState().update(s => { s.police = { ...(s.police || {}), ...reopenPatch(s.police, today, Date.now(), today) } }); close() }
  // Today (and days to come) read like the Plan's day card: the name, the minutes, swap ⇄, a big
  // Start, and the exercises as pictures you can change (components/EditPics.jsx).
  const canEdit = !done && stop.kind !== 'first' && stop.iso >= today && d?.gym?.length > 0
  const swapDay = () => { close(); dayOverrideSheet(stop.iso) }
  const toPlan = () => { useUI.getState().closeAll(); window.location.hash = '#/police?tab=plan' }
  return <div className="ds">
    <div className={'ds-card' + (stop.kind === 'rest' ? ' rest' : '')}>
      <div className="ds-ch">
        <span className="ds-cm"><span className="ds-k">{label}</span>
          <b className="ds-t">{stop.kind === 'rest' ? 'Rest' : stop.name}</b>
          {(stop.minutes || run) && stop.kind !== 'rest' && <small className="ds-s">{[stop.minutes ? `${stop.minutes} min` : null, run && !run.fitted ? run.km : null].filter(Boolean).join(' · ')}</small>}</span>
        {!done && stop.kind !== 'first' && stop.iso >= today && <button type="button" className="ds-sw" onClick={swapDay} aria-label="Swap this day"><Icon name="swap" /></button>}
        {stop.state === 'missed' && <button type="button" className="ds-sw" onClick={swapDay} aria-label="Log it or change it"><Icon name="pencil" /></button>}
      </div>
      {canStart && !editing && <button type="button" className="ds-start" onClick={() => { close(); startToday({ first: stop.kind === 'first' ? stop.run : null }) }} aria-label="Start"><Icon name="play" /><span>Start</span></button>}
      {stop.kind === 'rest' ? <div className="ds-rest" aria-hidden="true"><HaydenMood mood="sleepy" size={84} head /></div>
        : canEdit ? d.gym.map(r => <EditPics key={r.id} routine={r} editing={editing} setEditing={setEditing} onPlan={toPlan} />)
          : d?.gym?.length ? <Pictures d={d} /> : run ? <RunShape run={run} h={46} className="ds-shape" /> : null}
      {d?.gym?.length > 0 && d.runs.length > 0 && <RunShape run={d.runs[0]} h={30} className="ds-shape" />}
      {editing ? <button type="button" className="ds-done-edit" onClick={() => setEditing(false)}>Done</button>
        : canEdit && <p className="ds-hint"><Icon name="grid" /> Hold a picture to change it</p>}
      {canStart && !editing && <div className="ds-mini">
        {stop.kind === 'first' ? <button type="button" className="ds-r" onClick={() => { close(); chestSwap(true) }} aria-label="Chest workout today instead, the run moves to tomorrow"><Icon name="dumbbell" /></button>
          : chestFirst ? <button type="button" className="ds-r" onClick={() => { close(); chestSwap(false) }} aria-label="Back to the ten-minute run today"><Icon name="figureRun" /></button> : null}
        {stop.kind !== 'first' && !chestFirst && <button type="button" className="ds-r" onClick={shift} aria-label="On shift: move today and the rest of the week a day later"><Icon name="shift" /></button>}
      </div>}
      {done && <div className="ds-done"><span aria-hidden="true"><Icon name="check" /></span>{isToday && <button type="button" className="ds-r" onClick={again} aria-label="Train this again"><Icon name="repeat" /></button>}</div>}
    </div>
    {why && !editing && <div className="ds-why"><p>{why.line}</p>{why.source && <p className="ds-src"><Icon name="checkCircle" />{why.source}</p>}</div>}
  </div>
}
