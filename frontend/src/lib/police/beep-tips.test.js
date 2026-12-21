import { describe, expect, it } from 'vitest'
import { BEEP_TIPS, tipsFor, tipAt } from './beep-tips.js'

describe('beep test tips', () => {
  it('has the five tips, with no emoji', () => {
    expect(BEEP_TIPS.map(t => t.id)).toEqual(['pace', 'beat', 'legs', 'breath', 'switch'])
    for (const t of BEEP_TIPS) expect(/\p{Extended_Pictographic}/u.test(t.title + t.text)).toBe(false)
  })
  it('the treadmill run only shows tips with no lines or turns', () => {
    expect(tipsFor(true).map(t => t.id)).toEqual(['legs', 'breath'])
  })
  it('moves on one tip each level and on each tap, round the list', () => {
    expect(tipAt(1).id).toBe('pace')
    expect(tipAt(2).id).toBe('beat')
    expect(tipAt(6).id).toBe('pace')
    expect(tipAt(1, false, 1).id).toBe('beat')
    expect(tipAt(3, true).id).toBe('legs')
  })
})
