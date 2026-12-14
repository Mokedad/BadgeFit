// The picture on each PCT Lite test card: BadgeFit's own exercise drawing for that test (Ronald,
// 14 Dec 2026: "the same way as BadgeFit, not the cartoon"), from the same catalogue the workouts use.
import { EXIDX } from '../lib/exercises.js'
import { Thumb } from './Media.jsx'

export const TEST_EX = { bridge: '0463', jump: '4254', pushups: '0662', illinois: '5974', beep: '3556' }

export default function TestPic({ id }) {
  const ex = EXIDX[TEST_EX[id]]
  return <span className="th" aria-hidden="true">{ex ? <Thumb ex={ex} /> : null}</span>
}
