// @vitest-environment happy-dom
import { describe, it, expect } from 'vitest'
import { needsPlanSetup } from './guest.js'

// A BadgeFit server (passkeys off) with someone who has not set up a plan yet.
const BF = { passkeys: false }

describe('needsPlanSetup', () => {
  it('shows the first screen to someone with no plan', () => {
    expect(needsPlanSetup({ police: {} }, BF)).toBe(true)
    expect(needsPlanSetup({}, BF)).toBe(true)
  })
  it('stops once a plan is running', () => {
    expect(needsPlanSetup({ police: { level: 'beginner', start: '2026-12-07' } }, BF)).toBe(false)
  })
  it('lets a member who skipped the plan use the rest of the app', () => {
    expect(needsPlanSetup({ police: { noPlan: true } }, BF)).toBe(false)
  })
  it('never applies outside BadgeFit', () => {
    expect(needsPlanSetup({}, { passkeys: true })).toBe(false)
  })
})
