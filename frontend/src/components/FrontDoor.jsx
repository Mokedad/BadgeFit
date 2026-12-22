// BadgeFit's front door: the first screen before anyone is in (views/Login.jsx on the web,
// views/MobileOnboarding.jsx on the phone). The menu's own look (components/Muster.jsx): plain
// navy, the body map as the picture, and the ways in as tiles by the thumb. PCT Lite keeps its
// plain one.
import { BRAND } from '../lib/police/brand.js'
import BadgeLogo from './BadgeLogo.jsx'
import BodyFigure from './BodyFigure.jsx'
import '../me.css'

/** `onShield` is the five quiet taps that bring back Log in. */
export default function FrontDoor({ onShield, children }) {
  return <div className="fd">
    <header className="fd-top"><span className="fd-shield" onClick={onShield}><BadgeLogo size={34} /></span><h1 className="bf-word">BadgeFit</h1></header>
    <BodyFigure className="fd-fig" />
    <div className="fd-say"><p className="fd-tag">{BRAND.tagline}</p><p>Your plan, your runs and your lifts in one place.</p></div>
    <div className="fd-acts">{children}</div>
  </div>
}
