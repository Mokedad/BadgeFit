// The picture on each PCT Lite test card: Hayden, the coach, doing that test (Ronald, 14 Dec 2026:
// "better images at dashboard home"). Drawn, so it looks the same on every phone and needs no download.
import { botSvg, useBotLook } from './HaydenBot.jsx'

const LOOK = {
  bridge: { act: 'plank' },
  pushups: { act: 'pushup' },
  jump: { pose: 'cheer', eyes: 'happy', jump: true },
  illinois: { act: 'run' },
  beep: { act: 'run' },
}

export default function TestHayden({ id }) {
  const mine = useBotLook()
  const l = LOOK[id] || { pose: 'wave', eyes: 'happy' }
  return <span className={'th' + (l.jump ? ' th-jump' : '')} aria-hidden="true"
    dangerouslySetInnerHTML={{ __html: botSvg({ line: mine.line, gear: [], ...l }) }} />
}
