// "What members get": opened wherever a guest taps something locked, in place of a toast that
// said "Sign up free" with no way to do it. Shows the tiers side by side (lib/police/tiers.js)
// and one button to the sign-in screen. The passes are not shown until they are live; then, in
// the iPhone app, each pass card has a Buy button with the App Store's own price (lib/police/passes.js).
import { useEffect, useState } from 'react'
import { useUI } from '../store/useUI.js'
import { toSignIn } from '../lib/police/guest.js'
import { shownTiers } from '../lib/police/tiers.js'
import { canBuy, storeProducts, buyPass, restorePasses, passLine, loadPasses, renewPrompt } from '../lib/police/passes.js'
import Icon from './Icon.jsx'

function MembersSheet({ close, why }) {
  const signUp = () => { close(); toSignIn(); if (!/^#\/home/.test(window.location.hash)) window.location.hash = '#/home' }
  const [prices, setPrices] = useState({})
  const [busy, setBusy] = useState(false)
  const toast = msg => useUI.getState().toast(msg)
  useEffect(() => {
    if (!canBuy()) return
    let live = true
    storeProducts().then(list => { if (live) setPrices(Object.fromEntries(list.map(p => [p.key, p.price]))) })
    return () => { live = false }
  }, [])
  const buy = async key => {
    setBusy(true)
    try {
      const r = await buyPass(key)
      if (r.status === 'purchased') { toast(passLine(r.passes?.passes) || 'Your pass is on.'); close() }
      else if (r.status === 'pending') toast('The App Store is still confirming the payment. Your pass turns on when it does.')
    } catch (e) { toast(e?.message || 'The purchase did not go through.') }
    setBusy(false)
  }
  const restore = async () => {
    setBusy(true)
    try { const r = await restorePasses(); toast(r ? passLine(r.passes) || 'Nothing running to restore.' : 'No passes to restore on this Apple ID.') }
    catch { toast('The App Store did not answer. Try again in a minute.') }
    setBusy(false)
  }
  return <div className="mb-sheet">
    <h3>{why || 'Sign up free for more'}</h3>
    <p className="mb-sub">Same app, same plan. Signing in keeps everything you have done as a guest.</p>
    <div className="mb-tiers">{shownTiers().map(t => <div key={t.id} className={'mb-tier ' + t.id}>
      <div className="mb-tier-h"><b>{t.name}</b><span>{t.price}</span></div>
      <ul>{t.gets.map(g => <li key={g}><Icon name="check" />{g}</li>)}</ul>
      {t.product && prices[t.product] && <button type="button" className="mb-buy" disabled={busy} onClick={() => buy(t.product)}>Buy for {prices[t.product]}</button>}
    </div>)}</div>
    {canBuy() && <button type="button" className="mb-later" disabled={busy} onClick={restore}>Restore passes</button>}
    <button type="button" className="mb-go" onClick={signUp}>Sign up free</button>
    <button type="button" className="mb-later" onClick={close}>Not now</button>
  </div>
}

/** Opens the sheet. `why` names what was tapped ("Running focus is for members"). */
export function openMembersSheet(why) {
  useUI.getState().openSheet(close => <MembersSheet close={close} why={why} />)
}

/**
 * Near the end of a 12-week pass, one line on the home offering BadgeFit Monthly. Shows nothing
 * unless the passes are live in the iPhone app and the server says the pass ends soon. The price
 * is the App Store's own, on the sheet's Buy button.
 */
export function RenewNudge() {
  const [offer, setOffer] = useState(null)
  useEffect(() => {
    if (!canBuy()) return
    let live = true
    loadPasses().then(status => { if (live) setOffer(renewPrompt(status)) })
    return () => { live = false }
  }, [])
  if (!offer) return null
  return <button type="button" className="card mb-renew" onClick={() => openMembersSheet('Keep going month to month')}>
    <Icon name="calendar" /><span>{offer.text}</span>
  </button>
}

export default MembersSheet
