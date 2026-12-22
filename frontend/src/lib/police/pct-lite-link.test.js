import { describe, it, expect, vi } from 'vitest'
import { openPctLite, hasLiteApp, liteRows } from './pct-lite-link.js'

describe('openPctLite', () => {
  it('switches to the in-app mode while there is no separate app', () => {
    const switchMode = vi.fn()
    expect(openPctLite({ app: { scheme: '', store: '' }, switchMode })).toBe('mode')
    expect(switchMode).toHaveBeenCalled()
  })
  it('opens the app, then the App Store when the page is still showing', () => {
    const open = vi.fn()
    const app = { scheme: 'lite://', store: 'https://apps.apple.com/app/id1' }
    openPctLite({ app, open, later: fn => fn(), visible: () => true })
    expect(open.mock.calls.map(c => c[0])).toEqual(['lite://', 'https://apps.apple.com/app/id1'])
  })
  it('stays in the app when it opened', () => {
    const open = vi.fn()
    openPctLite({ app: { scheme: 'lite://', store: 's' }, open, later: fn => fn(), visible: () => false })
    expect(open).toHaveBeenCalledTimes(1)
  })
  it('knows when the app is set up', () => {
    expect(hasLiteApp({ scheme: 'a', store: 'b' })).toBe(true)
    expect(hasLiteApp({ scheme: 'a', store: '' })).toBe(false)
  })
})

describe('liteRows', () => {
  it('leaves out grip', () => {
    const rows = ['grip', 'beep', 'jump'].map(id => ({ std: { id } }))
    expect(liteRows(rows).map(r => r.std.id)).toEqual(['beep', 'jump'])
  })
})
