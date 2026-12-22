// A drawn exercise picture that moves (lib/police/move-art.js): our own figure, so it can go
// anywhere. It redraws only while it is on screen and playing, and holds still for anyone who has
// asked their phone for less motion. An exercise with no drawing shows the muscles it works.
import { useEffect, useMemo, useRef } from 'react'
import { MOVES, MOVE_OF, hasMove, moveArt, moveMs, moveStill, stillAt, viewBox } from '../lib/police/move-art.js'
import { loadOf } from '../lib/muscles.js'
import { exerciseNameFor } from '../lib/i18n.js'
import BodyMap from './BodyMap.jsx'

const lessMotion = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches } catch { return false } }

/** The muscles an exercise works, front and back: the picture where there is no drawing. */
export function MusclePic({ ex, className = '' }) {
  const load = useMemo(() => loadOf([{ id: ex.id, ex, sets: 1 }]), [ex])
  return <span className={'mv-mus ' + className} aria-hidden="true"><BodyMap load={load} /></span>
}

/** The still, for lists and tiles. */
export function MoveThumb({ ex }) {
  if (!hasMove(ex.id)) return <span className="thumb mv-thumb"><MusclePic ex={ex} /></span>
  return <span className="thumb mv-thumb" aria-hidden="true" dangerouslySetInnerHTML={{ __html: moveStill(ex.id) }} />
}

/** The big one: the move, round and round, while `play`. */
export default function MovePic({ ex, play = true, className = '' }) {
  const ref = useRef(null)
  const name = MOVE_OF[ex.id]
  useEffect(() => {
    const el = ref.current, m = MOVES[name]
    if (!el || !m) return
    const draw = t => { el.innerHTML = moveArt(name, t) }
    draw(stillAt(m))
    if (!play || lessMotion() || typeof requestAnimationFrame !== 'function') return
    const ms = moveMs(m)
    let id = 0, last = 0, t0 = null, seen = true
    const tick = now => {
      id = requestAnimationFrame(tick)
      if (!seen || now - last < 32) return      // 30 a second is plenty for a drawing
      last = now
      if (t0 == null) t0 = now - stillAt(m) * ms
      draw(((now - t0) / ms) % 1)
    }
    id = requestAnimationFrame(tick)
    const io = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(es => { seen = es[0].isIntersecting })
    io?.observe(el)
    return () => { cancelAnimationFrame(id); io?.disconnect() }
  }, [name, play])
  if (!name) return <MusclePic ex={ex} className={className} />
  return <svg ref={ref} className={'mv-pic ' + className} viewBox={viewBox(name)} role="img" aria-label={exerciseNameFor(ex)} />
}
