import { describe, expect, it } from 'vitest'
import { grey, verticalMotion, repCounter, repCamKind } from './rep-cam.js'

// A 48 by 64 frame: a light wall with a dark body whose top edge is at `top`.
const W = 48, H = 64
const frame = top => {
  const px = new Uint8ClampedArray(W * H * 4)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, body = y >= top && y < top + 30 && x >= 14 && x < 34
    const v = body ? 40 + ((x * 7 + (y - top) * 13) % 50) : 200
    px[i] = px[i + 1] = px[i + 2] = v; px[i + 3] = 255
  }
  return grey(px, W, H)
}

describe('camera rep check', () => {
  it('sees the body move down and up', () => {
    expect(verticalMotion(frame(10), frame(12), W, H).dy).toBeGreaterThan(1)
    expect(verticalMotion(frame(12), frame(10), W, H).dy).toBeLessThan(-1)
    expect(verticalMotion(frame(10), frame(10), W, H)).toEqual({ dy: 0, moving: 0 })
  })

  it('counts each squat as down and back up, and flags a short one', () => {
    const c = repCounter('squat')
    let prev = frame(8), out = []
    const move = (from, to) => { const step = from < to ? 1 : -1; for (let t = from + step; step > 0 ? t <= to : t >= to; t += step) { const f = frame(t); const r = c.feed(verticalMotion(prev, f, W, H).dy); prev = f; if (r) out.push(r) } }
    for (let i = 0; i < 3; i++) { move(8, 22); move(22, 8) }
    move(8, 15); move(15, 8)
    expect(c.reps).toBe(4)
    expect(out.map(r => r.short)).toEqual([false, false, false, true])
    expect(c.shorts).toBe(1)
  })

  it('does not count standing still', () => {
    const c = repCounter('pushup')
    for (let i = 0; i < 100; i++) c.feed(0)
    expect(c.reps).toBe(0)
  })

  it('knows push-ups and squats by name', () => {
    expect(repCamKind({ n: 'push-up' })).toBe('pushup')
    expect(repCamKind({ n: 'air squat' })).toBe('squat')
    expect(repCamKind({ n: 'dumbbell goblet squat' })).toBe('squat')
    expect(repCamKind({ n: 'barbell bench press' })).toBe(null)
  })
})
