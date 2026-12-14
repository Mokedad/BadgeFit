import { describe, it, expect } from 'vitest'
import { repCounter } from './rep-counter.js'

// Feeds near/far readings: [[near, ms], ...], returns the count.
const run = (seq, rules) => { const c = repCounter(rules); for (const [n, t] of seq) c.feed(n, t); return c.reps }

describe('push-up counter', () => {
  it('counts a rep when the chest comes down close and goes back up', () => {
    expect(run([[true, 0], [false, 400], [true, 1200], [false, 1600], [true, 2400], [false, 2800]])).toBe(3)
  })
  it('counts on the way up, not on the way down', () => {
    const c = repCounter()
    expect(c.feed(true, 0)).toBe(false)
    expect(c.reps).toBe(0)
    expect(c.feed(false, 400)).toBe(true)
    expect(c.reps).toBe(1)
  })
  it('ignores a blip too short to be a dip', () => {
    expect(run([[true, 0], [false, 50]])).toBe(0)
  })
  it('ignores a second rep faster than anyone can do one', () => {
    expect(run([[true, 0], [false, 300], [true, 400], [false, 560]])).toBe(1)
  })
  it('does not count a long rest lying on the phone', () => {
    expect(run([[true, 0], [false, 9000]])).toBe(0)
  })
  it('ignores repeated readings of the same state', () => {
    expect(run([[true, 0], [true, 100], [false, 400], [false, 500]])).toBe(1)
  })
  it('starts again from nothing on reset', () => {
    const c = repCounter(); c.feed(true, 0); c.feed(false, 400); c.reset()
    expect(c.reps).toBe(0)
    expect(c.near).toBe(false)
  })
})
