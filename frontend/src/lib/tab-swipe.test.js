import { describe, it, expect } from 'vitest'
import { swipeStep, swipeTarget } from './tab-swipe.js'

const sw = o => swipeStep({ dx: 0, dy: 0, ms: 200, startX: 200, width: 390, ...o })

describe('tab swipe', () => {
  it('a quick sideways swipe steps one tab; left goes right', () => {
    expect(sw({ dx: -120 })).toBe(1)
    expect(sw({ dx: 120 })).toBe(-1)
  })
  it('ignores short, slow, slanted and edge touches', () => {
    expect(sw({ dx: -40 })).toBe(0)
    expect(sw({ dx: -120, ms: 1200 })).toBe(0)
    expect(sw({ dx: -120, dy: 90 })).toBe(0)
    expect(sw({ dx: 120, startX: 10 })).toBe(0)       // the back swipe's
    expect(sw({ dx: -120, startX: 380 })).toBe(0)
  })
  it('moves between the app tabs and stops at the ends', () => {
    expect(swipeTarget('/home', '', 1)).toEqual({ path: '/plan', search: '' })
    expect(swipeTarget('/plan', '', -1)).toEqual({ path: '/home', search: '' })
    expect(swipeTarget('/home', '', -1)).toBe(null)
    expect(swipeTarget('/library', '', 1)).toBe(null)
    expect(swipeTarget('/settings', '', 1)).toBe(null)
    expect(swipeTarget('/home', '', 0)).toBe(null)
  })
  it('BadgeFit\'s one bar: Road, Community, Me, and no further', () => {
    const me = { path: '/police', search: '?tab=me' }
    expect(swipeTarget('/home', '', 1, true)).toEqual({ path: '/community', search: '' })
    expect(swipeTarget('/home', '', -1, true)).toBe(null)
    expect(swipeTarget('/community', '', 1, true)).toEqual(me)
    expect(swipeTarget('/community', '', -1, true)).toEqual({ path: '/home', search: '' })
    expect(swipeTarget('/police', '?tab=me', 1, true)).toBe(null)
    // A page opened from Me: a swipe either way goes back to it. The plan goes back to the Road.
    const back = { ...me, back: true }
    for (const tab of ['run', 'strength', 'food', 'care']) expect(swipeTarget('/police', '?tab=' + tab, -1, true)).toEqual(back)
    for (const p of ['/stats', '/library', '/settings', '/my-hayden']) expect(swipeTarget(p, '', 1, true)).toEqual(back)
    expect(swipeTarget('/police', '?tab=plan', 1, true)).toEqual({ path: '/home', search: '', back: true })
  })
  it('moves between the BadgeFit hub tabs', () => {
    expect(swipeTarget('/police', '', 1)).toEqual({ path: '/police', search: '?tab=plan' })
    expect(swipeTarget('/police', '?tab=plan', -1)).toEqual({ path: '/police', search: '' })
    expect(swipeTarget('/police', '?tab=more', 1)).toBe(null)
    expect(swipeTarget('/police', '?tab=food', 1)).toBe(null) // a page under More: not a tab
  })
})

import { swipeStep as ss } from './tab-swipe.js'
describe('BadgeFit: top of the screen only', () => {
  it('changes tab from the title, not from the middle or the bottom', () => {
    const base = { dx: -120, dy: 4, ms: 200, startX: 200, width: 390, top: 170 }
    expect(ss({ ...base, startY: 90 })).toBe(1)
    expect(ss({ ...base, startY: 400 })).toBe(0)
    expect(ss({ ...base, startY: 780 })).toBe(0)
  })
})

describe('BadgeFit: an easy swipe', () => {
  it('a shorter, slower, less straight swipe counts, from the edge too', () => {
    expect(ss({ dx: 55, dy: 30, ms: 900, startX: 10, width: 390, easy: true, edges: true })).toBe(-1)
    expect(ss({ dx: 55, dy: 30, ms: 900, startX: 10, width: 390 })).toBe(0)
    expect(ss({ dx: 30, dy: 0, ms: 200, startX: 200, width: 390, easy: true })).toBe(0)
    expect(ss({ dx: 80, dy: 70, ms: 200, startX: 200, width: 390, easy: true })).toBe(0)
  })
})
