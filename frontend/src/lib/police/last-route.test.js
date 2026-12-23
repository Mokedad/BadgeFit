import { describe, it, expect, vi } from 'vitest'
import { LAST_ROUTE, WELCOME, forgetRoute, hasPlanAfterAll, restoreTarget, rememberable } from './last-route.js'

describe('back on the same screen after iOS restarts the app', () => {
  it('goes back within 10 minutes, to a real screen, from the start screen only', () => {
    expect(restoreTarget({ h: '#/police?tab=plan', at: 1000 }, '#/home', 1000 + 60000)).toBe('#/police?tab=plan')
    expect(restoreTarget({ h: '#/workout', at: 1000 }, '', 2000)).toBe('#/workout')
    expect(restoreTarget({ h: '#/police?tab=plan', at: 1000 }, '#/home', 1000 + 11 * 60000)).toBe(null)
    expect(restoreTarget({ h: '#/police?tab=plan', at: 1000 }, '#/stats', 2000)).toBe(null)
    expect(restoreTarget(null, '#/home', 2000)).toBe(null)
  })
  it('never to Home itself or the sign-in screens', () => {
    expect(rememberable('#/home')).toBe(false)
    expect(rememberable('#/login')).toBe(false)
    expect(rememberable('#/link-app')).toBe(false)
    expect(rememberable('#/community')).toBe(true)
  })
})

describe('signed out', () => {
  it('forgets the screen from before, so signing in opens on the road', () => {
    const m = new Map([[LAST_ROUTE, '{"h":"#/settings/account","at":1}']])
    vi.stubGlobal('localStorage', { getItem: k => m.get(k) ?? null, removeItem: k => m.delete(k) })
    forgetRoute()
    expect(localStorage.getItem(LAST_ROUTE)).toBe(null)
    vi.unstubAllGlobals()
  })
})

describe('signing in on a new phone', () => {
  it('goes back to the road once the account turns out to have a plan', () => {
    const search = WELCOME.split('?')[1]
    expect(hasPlanAfterAll(search, {})).toBe(false)
    expect(hasPlanAfterAll(search, { start: '2026-11-23' })).toBe(true)
    expect(hasPlanAfterAll('tab=plan', { start: '2026-11-23' })).toBe(false)
    expect(hasPlanAfterAll('', { start: '2026-11-23' })).toBe(false)
  })
})
