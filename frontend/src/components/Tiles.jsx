// BadgeFit's tiles (Ronald, 22 Dec 2026: tiles to tap, not lists): a navy panel for what matters
// on the page, and tiles under it, each with its number, that open the rest in a sheet. Used by
// Runs, Strength, Food and Care. Never drawn in PCT Lite.
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { useUI } from '../store/useUI.js'
import Icon from './Icon.jsx'
import '../me.css'

/** The panel at the top of a page: a small label, a title, one line, and one round button. */
export function Hero({ k, title, sub, children, onGo, goLabel = 'Start', goIcon = 'play', done = false }) {
  return <section className="tl-hero">
    <div className="tl-hm">
      {k && <span className="tl-hk">{k}</span>}
      <h2>{title}</h2>
      {sub && <p>{sub}</p>}
    </div>
    {onGo ? <button type="button" className="go-round" onClick={onGo} aria-label={goLabel}><Icon name={goIcon} /></button>
      : done ? <span className="tl-done" role="img" aria-label="Done"><Icon name="check" /></span> : null}
    {children && <div className="tl-hb">{children}</div>}
  </section>
}

/** Numbers in the panel: [{ v, k }]. */
export const HeroNums = ({ items }) => <div className="tl-nums">{items.map(({ v, k }) => <div key={k}><b>{v}</b><span>{k}</span></div>)}</div>

export const TileGrid = ({ children, three = false, label }) => <div className={'tl-grid' + (three ? ' three' : '')} role="group" aria-label={label}>{children}</div>

/** One tile: an icon or a picture, the name, a number, a word under it. */
export function Tile({ icon, pic, title, value, unit, note, onClick, className = '', label }) {
  return <button type="button" className={'tl ' + (pic ? 'has-pic ' : '') + className} onClick={onClick} aria-label={label}>
    {pic ? <span className="tl-pic" aria-hidden="true">{pic}</span> : icon ? <span className="tl-i" aria-hidden="true"><Icon name={icon} /></span> : null}
    <span className="tl-t">{title}</span>
    {value != null && value !== '' && <span className="tl-v"><b>{value}</b>{unit && <small>{unit}</small>}</span>}
    {note && <span className="tl-n">{note}</span>}
  </button>
}

/** The sheet's own spot for a tile's content; tells the tile when it is there and when it is gone. */
const Slot = ({ title, onEl }) => <div className="pf tl-sheet"><h2>{title}</h2><div ref={onEl} /></div>

/**
 * A tile that holds something: a tap opens it in a sheet. The content is drawn by the page itself
 * (a portal), so what you change in it shows at once and the page keeps its state.
 */
export function FoldTile({ icon, pic, title, value, unit, note, className, children }) {
  const [el, setEl] = useState(null)
  const open = () => useUI.getState().openSheet(() => <Slot title={title} onEl={setEl} />)
  return <>
    <Tile icon={icon} pic={pic} title={title} value={value} unit={unit} note={note} className={className} onClick={open} />
    {el && createPortal(children, el)}
  </>
}
