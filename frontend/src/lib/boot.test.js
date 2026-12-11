import { expect, it } from 'vitest'
import { bootWait } from './boot.js'

it('keeps the MOKE Apps intro up until it has played', () => {
  expect(bootWait(300, false)).toBe(1500)
  expect(bootWait(1800, false)).toBe(0)
  expect(bootWait(5000, false)).toBe(0)
})

it('is shorter with reduced motion, and goes at once with no timing to read', () => {
  expect(bootWait(300, true)).toBe(400)
  expect(bootWait(NaN, false)).toBe(0)
})
