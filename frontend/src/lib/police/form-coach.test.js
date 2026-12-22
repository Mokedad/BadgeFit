import { describe, expect, it } from 'vitest'
import { angle, formCoach, formKind, nearSide, EXERCISES } from './form-coach.js'

// A body seen side on, left side to the camera, with the elbow at `elbow` degrees.
const pushupAt = (elbow, { hipDrop = 0 } = {}) => {
  const sh = { x: 0.3, y: 0.5, c: 0.9 }, el = { x: 0.3 + 0.15, y: 0.5, c: 0.9 }
  const a = (180 - elbow) * Math.PI / 180
  const wr = { x: el.x + 0.15 * Math.cos(a), y: el.y + 0.15 * Math.sin(a), c: 0.9 }
  return { leftShoulder: sh, leftElbow: el, leftWrist: wr, leftHip: { x: 0.6, y: 0.52 + hipDrop, c: 0.9 }, leftKnee: { x: 0.75, y: 0.535, c: 0.9 }, leftAnkle: { x: 0.9, y: 0.55, c: 0.9 } }
}
const run = (coach, seq, make) => { let t = 0; const out = []; for (const v of seq) { const f = coach.feed(make(v), t); t += 100; if (f.rep) out.push(f.rep) } return out }
const rep = (top, bottom, steps = 8) => { const s = []; for (let i = 0; i <= steps; i++) s.push(top + (bottom - top) * i / steps); for (let i = steps - 1; i >= 0; i--) s.push(top + (bottom - top) * i / steps); return s }

describe('camera form coach', () => {
  it('measures angles', () => {
    expect(Math.round(angle({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }))).toBe(90)
    expect(Math.round(angle({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }))).toBe(180)
    expect(Math.round(angle(...[0, 1, 2].map(i => ({ x: i, y: 0 }))))).toBe(180)
    expect(Math.round(angle(pushupAt(90).leftShoulder, pushupAt(90).leftElbow, pushupAt(90).leftWrist))).toBe(90)
  })

  it('picks the side the camera sees best', () => {
    expect(nearSide(pushupAt(160))).toBe('left')
    expect(nearSide({ rightShoulder: { x: 0, y: 0, c: 1 }, rightElbow: { x: 0, y: 0, c: 1 } })).toBe('right')
  })

  it('counts push-ups, scores a good one 100 and a shallow one lower with its fix', () => {
    const c = formCoach('pushup')
    const seq = [...Array(4).fill(165), ...rep(165, 85, 10), ...Array(4).fill(165), ...rep(165, 115, 10), ...Array(4).fill(165)]
    const reps = run(c, seq, pushupAt)
    expect(reps.length).toBe(2)
    expect(reps[0].score).toBe(100)
    expect(reps[1].score).toBeLessThan(100)
    expect(reps[1].line).toBe('Go lower: chest down to a fist from the floor')
    expect(reps[1].checks.find(x => x.id === 'depth').ok).toBe(false)
  })

  it('says when the hips sag', () => {
    const c = formCoach('pushup')
    const reps = run(c, [...Array(4).fill(165), ...rep(165, 85, 10), 165, 165], v => pushupAt(v, { hipDrop: v < 120 ? 0.12 : 0 }))
    expect(reps.length).toBe(1)
    expect(reps[0].checks.find(x => x.id === 'line').ok).toBe(false)
  })

  it('names the phases of a rep', () => {
    const c = formCoach('row')
    const seen = new Set()
    let t = 0
    for (const v of [...Array(3).fill(165), ...rep(165, 70, 10), 165, 165]) { seen.add(c.feed(pushupAt(v), t).phase); t += 100 }
    expect([...seen].sort()).toEqual(['lower', 'pull', 'squeeze', 'stretch'])
    expect(c.reps.length).toBe(1)
  })

  it('does not count standing still or a body it cannot see', () => {
    const c = formCoach('squat')
    for (let i = 0; i < 50; i++) c.feed({}, i * 100)
    expect(c.reps.length).toBe(0)
    expect(c.feed({}, 0).seen).toBe(false)
  })

  it('knows the exercises by name', () => {
    expect(formKind({ n: 'push-up' })).toBe('pushup')
    expect(formKind({ n: 'dumbbell goblet squat' })).toBe('squat')
    expect(formKind({ n: 'dumbbell one arm row (rack support)' })).toBe('row')
    expect(formKind({ n: 'dumbbell seated shoulder press' })).toBe('press')
    expect(formKind({ n: 'dumbbell biceps curl' })).toBe('curl')
    expect(formKind({ n: 'dumbbell romanian deadlift' })).toBe('rdl')
    expect(formKind({ n: 'dumbbell lunge' })).toBe('lunge')
    expect(formKind({ n: 'barbell bench press' })).toBe(null)
    expect(formKind({ n: 'lever leg curl' })).toBe(null)
    for (const e of Object.values(EXERCISES)) expect(e.phases.length).toBe(4)
  })
})
