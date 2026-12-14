// "What members get": opened wherever a guest taps something locked, in place of a toast that
// said "Sign up free" with no way to do it. Shows the tiers side by side (lib/police/tiers.js)
// and one button to the sign-in screen. The paid tier is not shown until it is live.
import { useUI } from '../store/useUI.js'
import { toSignIn } from '../lib/police/guest.js'
import { shownTiers } from '../lib/police/tiers.js'
import Icon from './Icon.jsx'

function MembersSheet({ close, why }) {
  const signUp = () => { close(); toSignIn(); if (!/^#\/home/.test(window.location.hash)) window.location.hash = '#/home' }
  return <div className="mb-sheet">
    <h3>{why || 'Sign up free for more'}</h3>
    <p className="mb-sub">Same app, same plan. Signing in keeps everything you have done as a guest.</p>
    <div className="mb-tiers">{shownTiers().map(t => <div key={t.id} className={'mb-tier ' + t.id}>
      <div className="mb-tier-h"><b>{t.name}</b><span>{t.price}</span></div>
      <ul>{t.gets.map(g => <li key={g}><Icon name="check" />{g}</li>)}</ul>
    </div>)}</div>
    <button type="button" className="mb-go" onClick={signUp}>Sign up free</button>
    <button type="button" className="mb-later" onClick={close}>Not now</button>
  </div>
}

/** Opens the sheet. `why` names what was tapped ("Running focus is for members"). */
export function openMembersSheet(why) {
  useUI.getState().openSheet(close => <MembersSheet close={close} why={why} />)
}

export default MembersSheet
