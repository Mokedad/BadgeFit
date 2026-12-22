import { afterEach, describe, expect, it, vi } from 'vitest'

const load = async lite => { vi.resetModules(); vi.doMock('../app-flavour.js', () => ({ isLite: () => lite })); return import('./test-name.js') }
afterEach(() => { vi.doUnmock('../app-flavour.js'); vi.resetModules() })

describe('what the day at the end of the plan is called', () => {
  it('is the test in BadgeFit, never the PCT', async () => {
    const n = await load(false)
    expect([n.testNameOf({}), n.testWordOf({}), n.testWordCap({})]).toEqual(['Test day', 'test', 'Test'])
    expect(n.testNameOf(undefined)).toBe('Test day')
  })
  it('stays the PCT in PCT Lite', async () => {
    const n = await load(true)
    expect([n.testNameOf({}), n.testWordOf({}), n.testWordCap({})]).toEqual(['PCT', 'PCT', 'PCT'])
  })
  it('is whatever the member typed, in both', async () => {
    for (const lite of [true, false]) {
      const n = await load(lite)
      expect([n.testNameOf({ testName: ' PAT ' }), n.testWordOf({ testName: 'PAT' })]).toEqual(['PAT', 'PAT'])
    }
  })
})
