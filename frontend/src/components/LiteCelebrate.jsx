// PCT Lite's one big moment after a save: a new rank, a level, a personal best, today's challenge,
// the weekly goal or a badge (lib/police/lite-game.js gains().celebrate), shown for under two
// seconds with a firm tap on the phone. Tap to close sooner. The toast still carries the full line.
import { useEffect, useState } from 'react'
import Icon from './Icon.jsx'
import { buzz } from '../lib/police/proximity.js'

const EVT = 'bf-lite-celebrate'
const ICON = { rank: 'shield', level: 'star', pb: 'trophy', daily: 'bolt', week: 'calendar', badge: 'check' }
const SHOW_MS = 1800

/** Shows `c` ({ kind, title, sub }) on the board. */
export function celebrateLite(c) {
  if (!c || typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(EVT, { detail: c }))
}

export default function LiteCelebrate() {
  const [c, setC] = useState(null)
  useEffect(() => {
    let t = 0
    const on = e => { setC(e.detail); buzz(); clearTimeout(t); t = setTimeout(() => setC(null), SHOW_MS) }
    window.addEventListener(EVT, on)
    return () => { window.removeEventListener(EVT, on); clearTimeout(t) }
  }, [])
  if (!c) return null
  return <button type="button" className={'lc lc-' + c.kind} onClick={() => setC(null)} aria-live="assertive" aria-label={`${c.sub}: ${c.title}`}>
    <span className="lc-burst" aria-hidden="true">{Array.from({ length: 8 }, (_, i) => <i key={i} style={{ '--a': i * 45 + 'deg' }} />)}</span>
    <span className="lc-i" aria-hidden="true"><Icon name={ICON[c.kind] || 'star'} /></span>
    <small>{c.sub}</small><b>{c.title}</b>
  </button>
}
