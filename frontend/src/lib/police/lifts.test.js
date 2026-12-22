import { describe, it, expect } from 'vitest'
import { yourLifts } from './lifts.js'

const set = (w, r, o = {}) => ({ w, r, done: true, ...o })
const day = (d, entries, o = {}) => ({ id: d, d, entries, ...o })

describe('yourLifts', () => {
  it('shows the best set of the last time and how far it has come', () => {
    const S = { workouts: [
      day('2026-12-01', [{ id: 'bench', sets: [set(40, 12), set(42.5, 8)] }]),
      day('2026-12-08', [{ id: 'bench', sets: [set(50, 6), set(50, 8), set(45, 12)] }]),
    ] }
    expect(yourLifts(S)).toEqual([{ id: 'bench', w: 50, r: 8, d: '2026-12-08', up: 7.5, n: 2 }])
  })
  it('puts what you train most first, and stops at the number asked for', () => {
    const S = { workouts: [
      day('2026-12-01', [{ id: 'a', sets: [set(10, 10)] }, { id: 'b', sets: [set(10, 10)] }]),
      day('2026-12-03', [{ id: 'b', sets: [set(12, 10)] }, { id: 'c', sets: [set(9, 10)] }]),
    ] }
    expect(yourLifts(S).map(x => x.id)).toEqual(['b', 'c', 'a'])
    expect(yourLifts(S, 1).map(x => x.id)).toEqual(['b'])
  })
  it('leaves out body weight, warm-ups, sets not done and sessions that do not count', () => {
    const S = { workouts: [
      day('2026-12-01', [{ id: 'pushup', sets: [set(0, 20)] }, { id: 'row', sets: [set(60, 5, { done: false }), set(30, 10)] }]),
      day('2026-12-02', [{ id: 'row', sets: [set(20, 10)] }], { excludeFromProgression: true }),
    ] }
    expect(yourLifts(S)).toEqual([{ id: 'row', w: 30, r: 10, d: '2026-12-01', up: 0, n: 1 }])
  })
  it('is never negative, and copes with nothing', () => {
    const S = { workouts: [day('2026-12-01', [{ id: 'a', sets: [set(50, 5)] }]), day('2026-12-02', [{ id: 'a', sets: [set(40, 8)] }])] }
    expect(yourLifts(S)[0].up).toBe(0)
    expect(yourLifts({})).toEqual([])
    expect(yourLifts(null)).toEqual([])
  })
})
