// The body map as a picture (BadgeFit's first screens, before there is any training to show): front
// and back, the muscles a week of the plan works lit in gold. Decoration, so it is hidden from
// screen readers and takes no taps.
import BodyMap from './BodyMap.jsx'

const LIT = { chest: 4, deltoids: 3, abs: 3, quadriceps: 4, 'upper-back': 4, gluteal: 3, hamstring: 3, triceps: 2, biceps: 2, calves: 2, trapezius: 2, obliques: 1, forearm: 1, 'lower-back': 1, adductors: 1, tibialis: 1 }

export default function BodyFigure({ className = '' }) {
  return <div className={'bf-fig ' + className} aria-hidden="true"><BodyMap levels={LIT} /></div>
}
