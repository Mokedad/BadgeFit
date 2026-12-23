import { expect, it } from 'vitest'
import { bootWait } from './boot.js'

it('keeps the MOKE Apps intro up until it has played', () => {
  expect(bootWait(300, false)).toBe(2800)
  expect(bootWait(3100, false)).toBe(0)
  expect(bootWait(5000, false)).toBe(0)
})

it('plays the same length with reduced motion, and goes at once with no timing to read', () => {
  expect(bootWait(300, true)).toBe(2800)
  expect(bootWait(NaN, false)).toBe(0)
})
