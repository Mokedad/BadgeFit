// A session's exercises as pictures you can change, the way you change your iPhone home screen.
// Hold a picture: a menu (edit, swap, take it out, the Plan). Hold and move it: the pictures start
// to jiggle and it goes where you drop it. While they jiggle, the x takes one out and a drag moves
// one straight away; Done stops it. Every change is to the session itself (the routine).
import { useEffect, useRef, useState } from 'react'
import { useStore } from '../store/useStore.js'
import { EXIDX } from '../lib/exercises.js'
import { exerciseNameFor, exerciseNameClass } from '../lib/i18n-core.js'
import { swallowNextClick } from '../lib/swallow-click.js'
import { menuSheet, exercisePicker } from '../sheets.jsx'
import { DEMO } from '../lib/demo.js'
import { Thumb } from './Media.jsx'
import Icon from './Icon.jsx'
import { moveTo } from './PlanDays.jsx'

const HOLD_MS = 450

function EditPic({ ex, idx, editing, onMenu, onEdit, onMove, onRemove }) {
  const g = useRef(null), t = useRef(null), me = useRef(null)
  const [drag, setDrag] = useState(null)
  // A finger on a lifted picture must not scroll the sheet under it.
  useEffect(() => {
    const el = me.current
    if (!el) return
    const stop = e => { if (g.current?.lifted || g.current?.held) e.preventDefault() }
    el.addEventListener('touchmove', stop, { passive: false })
    return () => el.removeEventListener('touchmove', stop)
  }, [])
  const clear = () => { clearTimeout(t.current); t.current = null }
  const down = e => {
    g.current = { x: e.clientX, y: e.clientY, lifted: false, held: editing }
    if (editing) { me.current?.setPointerCapture?.(e.pointerId); return }
    t.current = setTimeout(() => {
      if (!g.current) return
      g.current.held = true
      try { navigator.vibrate?.(15) } catch { /* none */ }
      me.current?.setPointerCapture?.(e.pointerId)
      setDrag({ dx: 0, dy: 0 })
    }, HOLD_MS)
  }
  const move = e => {
    const s = g.current
    if (!s) return
    const dx = e.clientX - s.x, dy = e.clientY - s.y
    if (s.lifted) { e.stopPropagation(); setDrag({ dx, dy }); return }
    if (s.held && Math.hypot(dx, dy) > 8) { s.lifted = true; if (!editing) onEdit(); setDrag({ dx, dy }); return }
    if (!s.held && Math.hypot(dx, dy) > 10) { clear(); g.current = null }
  }
  const up = e => {
    const s = g.current; g.current = null
    clear()
    setDrag(null)
    if (!s) return
    if (s.lifted) {
      e.stopPropagation()
      swallowNextClick(300) // short: the x is often the very next tap
      me.current.style.visibility = 'hidden'
      const under = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-epic]')
      me.current.style.visibility = ''
      const to = under ? Number(under.dataset.epic) + (e.clientX > under.getBoundingClientRect().left + under.offsetWidth / 2 ? 1 : 0) : null
      if (to != null && to !== idx && to !== idx + 1) onMove(idx, to)
      return
    }
    if (s.held && !editing) { swallowNextClick(); onMenu() }
  }
  return <figure ref={me} data-epic={idx} className={'ep-pic' + (drag && (g.current?.lifted || editing) ? ' lifted' : drag ? ' held' : '')}
    style={drag && (drag.dx || drag.dy) ? { transform: `translate(${drag.dx}px, ${drag.dy}px) scale(1.08)`, zIndex: 30 } : undefined}
    onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { clear(); g.current = null; setDrag(null) }}
    onContextMenu={e => e.preventDefault()}>
    {editing && <button type="button" className="ep-x" onPointerDown={e => e.stopPropagation()} onClick={onRemove} aria-label={'Take out ' + exerciseNameFor(ex)}><Icon name="xmark" /></button>}
    <Thumb ex={ex} /><figcaption className={exerciseNameClass(ex)}>{exerciseNameFor(ex)}</figcaption>
  </figure>
}

/** `routine`: the session to change; `onPlan`: opens the Plan screen (the long-press menu's last row). */
export default function EditPics({ routine, editing, setEditing, onPlan }) {
  const member = !!useStore(s => s.user) || DEMO
  const update = useStore(s => s.update)
  const change = fn => update(s => { const r = (s.routines || []).find(x => x.id === routine.id); if (r) r.ex = fn(r.ex) })
  const remove = i => change(ex => ex.filter((_, j) => j !== i))
  const swap = (i, ex) => { const picker = exercisePicker(x => { change(list => list.map((e, j) => (j === i ? { ...e, id: x.id } : e))); picker.close() }, { title: 'Swap ' + exerciseNameFor(ex), like: ex.id }) }
  const add = () => { const picker = exercisePicker(x => { change(list => [...list, { id: x.id, sets: 3, mode: 'reps', repsMin: 10, reps: 12, prog: 'double', weight: 0 }]); picker.close() }, { title: 'Add to ' + routine.name }) }
  const menu = (i, ex) => menuSheet({ title: exerciseNameFor(ex), titleClass: exerciseNameClass(ex), items: [
    { icon: 'pencil', label: 'Edit', onClick: () => setEditing(true) },
    member && { icon: 'swap', label: 'Swap exercise', onClick: () => swap(i, ex) },
    { icon: 'trash', danger: true, label: 'Delete', onClick: () => remove(i) },
    onPlan && { icon: 'calendar', label: 'Open the Plan', onClick: onPlan },
  ].filter(Boolean) })
  return <div className={'ep' + (editing ? ' editing' : '')}>
    {routine.ex.map((e, i) => { const ex = EXIDX[e.id]; return ex ? <EditPic key={e.id + i} idx={i} ex={ex} editing={editing}
      onMenu={() => menu(i, ex)} onEdit={() => setEditing(true)} onMove={(from, to) => change(list => moveTo(list, from, to))} onRemove={() => remove(i)} /> : null })}
    {editing && <button type="button" className="ep-add" onClick={add} aria-label={'Add an exercise to ' + routine.name}><Icon name="plus" /></button>}
  </div>
}
