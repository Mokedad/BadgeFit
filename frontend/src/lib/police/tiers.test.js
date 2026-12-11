import { describe, it, expect } from 'vitest'
import { tierOf, can, needs, shownTiers, lockedLine, PRO_LIVE, FEATURES } from './tiers.js'

describe('BadgeFit tiers', () => {
  it('reads the tier from the account', () => {
    expect(tierOf({})).toBe('guest')
    expect(tierOf({ user: { id: 1 } })).toBe('member')
    expect(tierOf({ demo: true })).toBe('member')
  })

  it('keeps the paid tier off while it is not live', () => {
    expect(PRO_LIVE).toBe(false)
    expect(tierOf({ user: { id: 1 }, pro: true })).toBe('member')
    expect(shownTiers().map(t => t.id)).toEqual(['guest', 'member'])
  })

  it('locks member features for a guest only', () => {
    expect(can('guest', 'plan.run')).toBe(false)
    expect(can('guest', 'plan.academy')).toBe(false)
    expect(can('member', 'plan.run')).toBe(true)
    expect(can('guest', 'beep')).toBe(true) // anything unlisted is open
    expect(needs('beep')).toBe('guest')
  })

  it('never takes a feature away from a member through the pro placeholder', () => {
    for (const f of Object.keys(FEATURES)) expect(can('member', f)).toBe(true)
    expect(can('guest', 'pro.placeholder')).toBe(false)
  })

  it('names what unlocks a locked feature', () => {
    expect(lockedLine('plan.run')).toBe('Sign up free to unlock this')
  })
})
