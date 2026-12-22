// The test week guide (BadgeFit): free, no account, offered on the first Done screen and kept in
// Me. What people who passed say they wish they had done in the last days. The standards, how each
// is tested and the beep test's levels are the PCT Lite app's.
import { useUI } from '../store/useUI.js'
import { TEST_WEEK } from '../lib/police/test-week.js'
import HaydenBot from './HaydenBot.jsx'
import Icon from './Icon.jsx'
import LiteGuide from './LiteGuide.jsx'
import { isLite } from '../lib/app-flavour.js'
import '../road.css'
import '../me.css'

function Guide() {
  return <div className="pg">
    <div className="pg-top"><HaydenBot size={92} eyes="happy" pose="wave" /><div><h3 className="pg-t">Test week guide</h3><p>What people who passed wish they had done.</p></div></div>
    <ol className="pg-grid">{TEST_WEEK.map(([icon, text]) => { const [a, ...b] = text.split(/(?<=[,.:]) /); return <li key={text}><span aria-hidden="true"><Icon name={icon} /></span><b>{a.replace(/[,.:]$/, '')}</b>{b.length > 0 && <small>{b.join(' ')}</small>}</li> })}</ol>
  </div>
}

export const openGuide = () => useUI.getState().openSheet(() => (isLite() ? <LiteGuide /> : <Guide />))
