import { describe, it, expect } from 'vitest'
import { testBand } from './test-band.js'

describe('testBand', () => {
  it('is null with no value', () => { expect(testBand('pushups', null)).toBeNull() })
  it('push-ups: pass at 25, close under 5 short, red from 5 short', () => {
    expect(testBand('pushups', 25)).toBe('pass')
    expect(testBand('pushups', 21)).toBe('near')
    expect(testBand('pushups', 20)).toBe('fail')
  })
  it('Illinois: up to 5 s too slow is close', () => {
    expect(testBand('illinois', 19.8)).toBe('pass')
    expect(testBand('illinois', 24.9)).toBe('near')
    expect(testBand('illinois', 25)).toBe('near')
    expect(testBand('illinois', 25.1)).toBe('fail')
  })
  it('jump: within 10 cm is close', () => {
    expect(testBand('jump', 30)).toBe('pass')
    expect(testBand('jump', 21)).toBe('near')
    expect(testBand('jump', 20)).toBe('fail')
  })
  it('bridge: within 15 s is close', () => {
    expect(testBand('bridge', 90)).toBe('pass')
    expect(testBand('bridge', 76)).toBe('near')
    expect(testBand('bridge', 75)).toBe('fail')
  })
  it('beep: missed by up to one level is close', () => {
    expect(testBand('beep', '7.1')).toBe('pass')
    expect(testBand('beep', '6.1')).toBe('near')
    expect(testBand('beep', '6.9')).toBe('near')
    expect(testBand('beep', '5.9')).toBe('fail')
    expect(testBand('beep', '7.5', '8.2')).toBe('near')
  })
})
