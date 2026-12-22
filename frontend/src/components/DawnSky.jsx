// BadgeFit's dawn: the hills, the sun coming up and the running track. Behind the menu
// (components/Muster.jsx) and the first and last screens of the welcome (components/Welcome.jsx).
import '../me.css'

export default function DawnSky() {
  return <div className="mu-sky" aria-hidden="true"><i className="mu-sun" /><svg className="mu-hills" viewBox="0 0 400 120" preserveAspectRatio="none"><path d="M0 70 Q60 30 120 58 T250 46 T400 62 V120 H0 Z" className="a" /><path d="M0 92 Q90 58 170 84 T320 74 T400 86 V120 H0 Z" className="b" /></svg>
    <svg className="mu-track" viewBox="0 0 400 300" preserveAspectRatio="none"><path d="M150 0 H250 L520 300 H-120 Z" className="t" />{[165, 182, 200, 218, 235].map((x, i) => <path key={x} d={`M${x} 0 L${-60 + i * 130} 300`} className="l" />)}</svg></div>
}
