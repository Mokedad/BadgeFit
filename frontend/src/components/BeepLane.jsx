// The beep test's runner (Ronald, 14 Dec 2026: "show a visual of the runner from one line to the
// other"): Hayden runs between the two lines in time with the shuttle, so you can see at a glance
// whether you are on pace. `frac` is how far through this shuttle (0 to 1); `back` is the way home.
import { botSvg, useBotLook } from './HaydenBot.jsx'

export default function BeepLane({ frac = 0, back = false }) {
  const { line } = useBotLook()
  const f = Math.max(0, Math.min(1, frac))
  const x = back ? 1 - f : f
  return <div className="bl" aria-hidden="true">
    <i className="bl-line" /><i className="bl-line r" />
    <span className="bl-track"><span className="bl-done" style={back ? { left: x * 100 + '%', right: 0 } : { left: 0, right: (1 - x) * 100 + '%' }} /></span>
    <span className={'bl-runner' + (back ? ' back' : '')} style={{ left: x * 100 + '%' }} dangerouslySetInnerHTML={{ __html: botSvg({ act: 'run', line }) }} />
  </div>
}
