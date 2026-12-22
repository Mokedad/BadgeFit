import { describe, expect, it } from 'vitest'
import { blocksPicker, cameraOff, isLite, pctAppPatch, pctNoSave, PCT_APP } from './app-flavour.js'

describe('app flavour', () => {
  it('is BadgeFit unless built as PCT Lite', () => { expect(PCT_APP).toBe(false) })

  it('keeps the PCT Lite app in PCT Lite, and leaves BadgeFit alone', () => {
    expect(pctAppPatch({ testName: 'AFP' }, true)).toEqual({ testName: 'AFP', lite: true })
    expect(pctAppPatch(undefined, true)).toEqual({ lite: true })
    expect(pctAppPatch({ lite: true }, true)).toBe(null)
    expect(pctAppPatch({ lite: false }, false)).toBe(null)
  })

  it('shows PCT Lite in the PCT Lite app and nowhere else', () => {
    expect(isLite()).toBe(false)
    expect(isLite(true)).toBe(true)
  })

  it('PCT Lite saves nothing until someone is signed in; BadgeFit always saves', () => {
    const store = v => ({ getItem: k => (k === 'gym_user' ? v : null) })
    expect(pctNoSave(true, store(null))).toBe(true)
    expect(pctNoSave(true, store('{"id":"u1"}'))).toBe(false)
    expect(pctNoSave(false, store(null))).toBe(false)
  })

  it('PCT Lite has no camera; BadgeFit keeps it', () => {
    expect(cameraOff({ level: 2 }, false)).toBe(false)
    expect(cameraOff(undefined, false)).toBe(false)
    // The same account used in PCT Lite is marked lite; BadgeFit takes no notice of it.
    expect(cameraOff({ lite: true }, false)).toBe(false)
    expect(cameraOff({ level: 2 }, true)).toBe(true)
    const pick = accept => ({ tagName: 'INPUT', type: 'file', accept })
    expect(blocksPicker(pick('image/*'), true)).toBe(true)
    expect(blocksPicker(pick('image/*,video/*'), true)).toBe(true)
    expect(blocksPicker(pick('.json,application/json'), true)).toBe(false)
    expect(blocksPicker(pick('image/*'), false)).toBe(false)
  })
})
