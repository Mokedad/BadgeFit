import { describe, expect, it } from 'vitest'
import { clearVoice, COUNTDOWN } from './call-out.js'

describe('call outs', () => {
  it('counts down from five', () => { expect(COUNTDOWN).toEqual([5, 4, 3, 2, 1]) })

  it('picks the clearest English voice: enhanced first, Australian before others, no novelty voices', () => {
    const voices = [
      { name: 'Bubbles', lang: 'en-US' },
      { name: 'Thomas', lang: 'fr-FR' },
      { name: 'Samantha', lang: 'en-US' },
      { name: 'Karen', lang: 'en-AU' },
      { name: 'Lee (Enhanced)', lang: 'en-AU' },
    ]
    expect(clearVoice(voices).name).toBe('Lee (Enhanced)')
    expect(clearVoice(voices.slice(0, 4)).name).toBe('Karen')
    expect(clearVoice([{ name: 'Bubbles', lang: 'en-US' }])).toBe(null)
    expect(clearVoice(undefined)).toBe(null)
  })
})
