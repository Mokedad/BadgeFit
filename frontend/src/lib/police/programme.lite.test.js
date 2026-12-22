import { describe, it, expect, vi } from 'vitest'

vi.mock('../app-flavour.js', async real => ({ ...(await real()), isLite: () => true }))
const { weekPlan } = await import('./programme.js')

describe('the plan in PCT Lite', () => {
  it('still re-tests the standards at the end of each phase', () => {
    expect(weekPlan('beginner', 4).test).toBe(true)
    expect(weekPlan('beginner', 5).test).toBe(false)
    expect(weekPlan('beginner', 8, null, { beepFocus: true }).days.find(d => d.day === 6).kind).toBe('test')
    expect(weekPlan('beginner', 4, 30, { track: 'academy' }).days[5].title).toBe('Test day: keep all six standards')
  })
})
