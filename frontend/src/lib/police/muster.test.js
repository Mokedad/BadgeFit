import { describe, expect, it } from 'vitest'
import { menuOnStart } from './muster.js'

describe('the menu on start', () => {
  const at = { path: '/home', start: '2026-12-07' }
  it('greets you on a fresh start, once there is a plan', () => {
    expect(menuOnStart(at)).toBe(true)
    expect(menuOnStart({ ...at, start: undefined })).toBe(false)
  })
  it('stays out of the way of a workout, or a page the app came back to', () => {
    expect(menuOnStart({ ...at, active: true })).toBe(false)
    expect(menuOnStart({ ...at, path: '/police' })).toBe(false)
  })
  it('is not PCT Lite\'s', () => { expect(menuOnStart({ ...at, lite: true })).toBe(false) })
})
