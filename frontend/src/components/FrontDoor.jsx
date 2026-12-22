// BadgeFit's front door: the first screen before anyone is in (views/Login.jsx on the web,
// views/MobileOnboarding.jsx on the phone). The menu's own dawn, Hayden waving, and the ways in as
// tiles by the thumb. PCT Lite keeps its plain one.
import { BRAND } from '../lib/police/brand.js'
import DawnSky from './DawnSky.jsx'
import BadgeLogo from './BadgeLogo.jsx'
import HaydenBot from './HaydenBot.jsx'
import '../me.css'

/** `onShield` is the five quiet taps that bring back Log in. */
export default function FrontDoor({ onShield, children }) {
  return <div className="fd">
    <DawnSky />
    <header className="fd-top">
      <span className="fd-shield" onClick={onShield}><BadgeLogo size={64} /></span>
      <h1 className="bf-word">Badge<span>Fit</span></h1>
      <p>{BRAND.tagline}</p>
    </header>
    <div className="fd-hay" aria-hidden="true"><HaydenBot size={220} eyes="happy" pose="wave" gear={['headband']} /></div>
    <div className="fd-acts">{children}</div>
  </div>
}
