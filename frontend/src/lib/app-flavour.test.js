import { describe, expect, it } from 'vitest'
import { isLite, PCT_APP } from './app-flavour.js'

describe('app flavour', () => {
  it('is BadgeFit unless built as PCT Lite', () => {
    expect(PCT_APP).toBe(false)
    expect(isLite()).toBe(false)
    expect(isLite(true)).toBe(true)
  })
})
