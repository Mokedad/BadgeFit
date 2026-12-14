import { describe, it, expect } from 'vitest'
import { artSvg, ART_IDS, poseOf, ART_BOX, capsule } from './test-art.js'
import { TEST_ORDER } from './test-day.js'

describe('test pictures', () => {
  it('every PCT test has its own picture', () => {
    for (const id of TEST_ORDER) expect(ART_IDS).toContain(id)
    for (const id of ART_IDS) expect(artSvg(id)).toMatch(/^<svg viewBox="0 0 320 200"/)
  })
  it('shows the working muscles in red', () => {
    for (const id of ART_IDS) expect(artSvg(id)).toContain('#dd3a2f')
  })
  it('keeps every limb joined and inside the picture', () => {
    for (const id of ART_IDS) {
      const { joints, limbs, head } = poseOf(id)
      expect(!!joints[head[0]]).toBe(true)
      for (const l of limbs) {
        for (const k of [l.a, l.b]) {
          const [x, y] = joints[k]
          expect(x >= 0 && x <= ART_BOX.w && y >= 0 && y <= ART_BOX.h).toBe(true)
        }
      }
    }
  })
  it('keeps the shading names of two pictures on one screen apart', () => {
    const a = artSvg('jump', 'big'), b = artSvg('jump', 'thumb')
    expect(a).toContain('id="big-g0"')
    expect(b).toContain('id="thumb-g0"')
    expect(b.includes('big-g0')).toBe(false)
  })
  it('gives nothing for a test it does not know', () => {
    expect(artSvg('swim')).toBe('')
  })
  it('draws a limb lit on the side facing the light', () => {
    const c = capsule([0, 0], [100, 0], 10, 10)
    expect(c.g[0][1]).toBeLessThan(c.g[1][1])
  })
})
