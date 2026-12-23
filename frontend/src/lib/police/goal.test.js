import { describe, expect, it, vi } from 'vitest'
import { goalOf, isAcademy, toGoal } from './goal.js'

describe('what the road leads to', () => {
  it('is the Academy, also for someone set up when it was the PCT', () => {
    for (const P of [undefined, {}, { testName: '' }, { testName: 'PCT' }, { testName: ' pct ' }, { testName: 'Academy' }]) {
      expect(goalOf(P)).toBe('Academy')
      expect(toGoal(P)).toBe('the Academy')
      expect(isAcademy(P)).toBe(true)
    }
  })
  it('keeps a name the member typed', () => {
    const P = { testName: 'AFP day' }
    expect(goalOf(P)).toBe('AFP day')
    expect(toGoal(P)).toBe('your AFP day')
    expect(isAcademy(P)).toBe(false)
  })
  it('is the PCT in the PCT Lite app', async () => {
    vi.resetModules()
    vi.doMock('../app-flavour.js', () => ({ isLite: () => true }))
    const m = await import('./goal.js')
    expect(m.goalOf({})).toBe('PCT')
    expect(m.toGoal({ testName: 'AFP' })).toBe('your AFP')
    expect(m.isAcademy({})).toBe(false)
    vi.doUnmock('../app-flavour.js')
  })
})
