import { describe, expect, it } from 'vitest'
import { TEST_LINES, TEST_PHOTOS, testLine, testPhoto, shortName, stepLabel } from './test-screen.js'
import { TEST_ORDER } from './test-day.js'

describe('the PCT test screens', () => {
  it('has one short line and a photo slot for every test', () => {
    for (const id of TEST_ORDER) {
      expect(testLine(id).length > 0).toBe(true)
      expect(testLine(id).length <= 60).toBe(true)
      expect(id in TEST_PHOTOS).toBe(true)
    }
    expect(Object.keys(TEST_LINES).sort()).toEqual([...TEST_ORDER].sort())
  })

  it('keeps every line plain: one sentence or two, no dashes', () => {
    for (const line of Object.values(TEST_LINES)) expect(/[–—]/.test(line)).toBe(false)
  })

  it('shows the placeholder until a photo is set', () => {
    expect(testPhoto('pushups')).toBe(null)
    expect(testPhoto('pushups', { pushups: 'test-photos/pushups.jpg' })).toBe('test-photos/pushups.jpg')
    expect(testPhoto('nope')).toBe(null)
  })

  it('says which test this is out of how many', () => {
    expect(stepLabel(2, 5)).toBe('Test 2 of 5')
    expect(stepLabel(9, 5)).toBe('Test 5 of 5')
    expect(stepLabel(1, 1, 'Beep test (20 m shuttle)')).toBe('Beep test')
    expect(stepLabel(0, 0)).toBe('Test')
    expect(shortName('Illinois agility run')).toBe('Illinois agility run')
  })
})
