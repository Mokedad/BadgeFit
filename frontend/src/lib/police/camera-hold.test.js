import { describe, it, expect, vi } from 'vitest'
import { cameraOn, holdCamera, onCamera } from './camera-hold.js'

describe('camera hold', () => {
  it('tells listeners when the camera goes on and off, and lets go by itself', () => {
    vi.useFakeTimers()
    const seen = []
    const off = onCamera(on => seen.push(on))
    holdCamera(true, 1000)
    expect(cameraOn()).toBe(true)
    holdCamera(true, 1000)
    vi.advanceTimersByTime(1001)
    expect(cameraOn()).toBe(false)
    expect(seen).toEqual([true, false])
    off()
    holdCamera(true); holdCamera(false)
    expect(seen).toEqual([true, false])
    vi.useRealTimers()
  })
})
