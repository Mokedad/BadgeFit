// The exercise's quick options as big symbol tiles, the way a game shows its choices (BadgeFit):
// one tap each, a word under each symbol, the red one for the thing you can't undo.
import { useUI } from '../store/useUI.js'
import Icon from './Icon.jsx'
import '../road.css'

function Tiles({ title, tiles, close }) {
  return <div className="ot">
    {title && <p className="ot-title">{title}</p>}
    <div className="ot-grid">
      {tiles.map(t => <button key={t.label} type="button" className={'ot-tile' + (t.danger ? ' danger' : '') + (t.on ? ' on' : '')}
        aria-pressed={t.on === undefined ? undefined : !!t.on}
        onClick={() => { close(); t.onClick() }}>
        <span className="ot-ico" aria-hidden="true"><Icon name={t.icon} /></span>
        <span className="ot-lbl">{t.label}</span>
      </button>)}
    </div>
  </div>
}

/** Opens the tile sheet. `tiles`: { icon, label, onClick, danger?, on? } (falsy entries are skipped). */
export function optionTiles({ title, tiles }) {
  const list = tiles.filter(Boolean)
  useUI.getState().openSheet(close => <Tiles title={title} tiles={list} close={close} />)
}
