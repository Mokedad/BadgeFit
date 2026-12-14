import { describe, it, expect } from 'vitest'
import { middleStrip, meanDiff, finishGate } from './finish-gate.js'

const strip = (v, n = 40) => new Float32Array(n).fill(v)
// A quiet scene that flickers by a step or two, with a runner (a big change) at `at` ms.
const feedRun = (gate, { at = null, until = 20000, every = 33 } = {}) => {
  let out = null, k = 0
  for (let t = 0; t <= until && out == null; t += every, k++) {
    const runner = at != null && t >= at && t < at + 200
    out = gate.feed(strip(runner ? 200 : 100 + (k % 2) * 2), t)
  }
  return out
}

describe('camera finish line', () => {
  it('reads the brightness of the middle of the frame', () => {
    // 5 wide, 1 tall: white in the middle column only.
    const rgba = new Uint8ClampedArray(5 * 4)
    rgba.set([255, 255, 255, 255], 2 * 4)
    const s = middleStrip(rgba, 5, 1, 0.2)
    expect(s.length).toBe(1)
    expect(Math.round(s[0])).toBe(255)
  })
  it('measures how much a strip changed', () => {
    expect(meanDiff(strip(10), strip(30))).toBe(20)
    expect(meanDiff(strip(10), strip(10, 3))).toBe(0)
  })
  it('stops the clock when someone crosses the line', () => {
    const t = feedRun(finishGate(), { at: 15000 })
    expect(t).toBeGreaterThanOrEqual(15000)
    expect(t).toBeLessThan(15100)
  })
  it('stays shut at the start while the runner leaves the start line', () => {
    expect(feedRun(finishGate(), { at: 1000, until: 8000 })).toBe(null)
  })
  it('does not stop for the usual flicker of the scene', () => {
    expect(feedRun(finishGate())).toBe(null)
  })
  it('needs more than one odd frame', () => {
    const g = finishGate({ armMs: 0 })
    g.feed(strip(100), 0); g.feed(strip(100), 33)
    expect(g.feed(strip(200), 66)).toBe(null)
    expect(g.feed(strip(100), 99)).toBe(null)
  })
  it('keeps the first crossing time once tripped', () => {
    const g = finishGate({ armMs: 0 })
    g.feed(strip(100), 0); g.feed(strip(100), 33); g.feed(strip(200), 66)
    expect(g.feed(strip(190), 99)).toBe(66)
    expect(g.feed(strip(100), 500)).toBe(66)
  })
})
