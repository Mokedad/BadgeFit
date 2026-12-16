import { describe, it, expect } from 'vitest'
import { clipsFor, playLine } from './voice-pack.js'
import { VOICE_LINES, lineKey } from './voice-lines.js'

describe('the recorded voice lines', () => {
  it('has one file per line, and no line twice', () => {
    const files = VOICE_LINES.map(l => l[0]), keys = VOICE_LINES.map(l => lineKey(l[1]))
    expect(new Set(files).size).toBe(files.length)
    expect(new Set(keys).size).toBe(keys.length)
  })
  it('finds the clips for the lines the timers say', () => {
    expect(clipsFor('5')).toEqual(['num-005'])
    expect(clipsFor('Go!')).toEqual(['go'])
    expect(clipsFor('Go')).toEqual(['go'])
    expect(clipsFor('Level 8')).toEqual(['level-08'])
    expect(clipsFor('Go. Level 1.')).toEqual(['go-level-1'])
    expect(clipsFor('35 push-ups.')).toEqual(['num-035', 'word-push-ups'])
    expect(clipsFor('Hold. 20 seconds.')).toEqual(['hold', 'num-020', 'word-seconds'])
    expect(clipsFor('12 reps. Average 82.')).toEqual(['num-012', 'word-reps', 'word-average', 'num-082'])
    expect(clipsFor('Level 9. Treadmill to 12.')).toEqual(['level-09', 'treadmill-to-12'])
    expect(clipsFor('Keep your hips up, body in one line')).toHaveLength(1)
  })
  it('leaves a line with no clip to the phone', () => {
    expect(clipsFor('12.4 seconds')).toBe(null)
    expect(clipsFor('Something new')).toBe(null)
    expect(playLine('5')).toBe(false) // nothing plays in the tests
  })
})
