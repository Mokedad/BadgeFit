import { describe, expect, it } from 'vitest'
import { pctAppPatch, PCT_APP } from './app-flavour.js'

describe('app flavour', () => {
  it('is BadgeFit unless built as PCT Lite', () => { expect(PCT_APP).toBe(false) })

  it('keeps the PCT Lite app in PCT Lite, and leaves BadgeFit alone', () => {
    expect(pctAppPatch({ testName: 'AFP' }, true)).toEqual({ testName: 'AFP', lite: true })
    expect(pctAppPatch(undefined, true)).toEqual({ lite: true })
    expect(pctAppPatch({ lite: true }, true)).toBe(null)
    expect(pctAppPatch({ lite: false }, false)).toBe(null)
  })
})
