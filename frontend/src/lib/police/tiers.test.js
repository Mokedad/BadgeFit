import { describe, it, expect } from 'vitest'
import { tierOf, can, needs, shownTiers, lockedLine, PASS_LIVE, FEATURES, PASS_KIND } from './tiers.js'

describe('BadgeFit tiers', () => {
  it('reads the tier from the account', () => {
    expect(tierOf({})).toBe('guest')
    expect(tierOf({ user: { id: 1 } })).toBe('member')
    expect(tierOf({ demo: true })).toBe('member')
  })

  it('keeps the paid tier off while it is not live', () => {
    expect(PASS_LIVE).toBe(false)
    expect(tierOf({ user: { id: 1 }, pass: true })).toBe('member')
    expect(shownTiers().map(t => t.id)).toEqual(['guest', 'member'])
  })

  it('locks member features for a guest only', () => {
    expect(can('guest', 'plan.run')).toBe(false)
    expect(can('guest', 'plan.academy')).toBe(false)
    expect(can('member', 'plan.run')).toBe(true)
    expect(can('guest', 'beep')).toBe(true) // anything unlisted is open
    expect(needs('beep')).toBe('guest')
  })

  it('never takes a feature away from a member through the Pass placeholder', () => {
    for (const f of Object.keys(FEATURES)) expect(can('member', f)).toBe(true)
    expect(can('guest', 'pass.hayden')).toBe(false)
  })

  it('names what unlocks a locked feature', () => {
    expect(lockedLine('plan.run')).toBe('Sign up free to unlock this')
  })

  it('once live, a Pass feature needs the right pass', () => {
    const pct = { pct: 1, academy: null }
    const academy = { pct: null, academy: 1 }
    expect(can('pass', 'pass.taper', pct, true)).toBe(true)
    expect(can('pass', 'pass.taper', academy, true)).toBe(false)
    expect(can('pass', 'pass.academy', academy, true)).toBe(true)
    expect(can('pass', 'pass.hayden', academy, true)).toBe(true)
    expect(can('member', 'pass.hayden', null, true)).toBe(false)
    expect(lockedLine('pass.taper', true)).toBe('Part of the PCT Pass')
    expect(shownTiers(true).map(t => t.id)).toEqual(['guest', 'member', 'pass-pct', 'pass-academy', 'pass-monthly'])
    for (const f of Object.keys(PASS_KIND)) expect(needs(f)).toBe('pass')
  })
})
