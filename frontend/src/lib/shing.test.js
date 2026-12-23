// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest'
import { STAR_MS, shingAtStar } from './shing.js'

afterEach(() => { vi.useRealTimers(); delete globalThis.AudioContext; document.body.innerHTML = '' })

it('rings once as the star lights up, and only over the intro', () => {
  vi.useFakeTimers()
  const made = vi.fn(function () { throw new Error('no audio in a test') })
  globalThis.AudioContext = made
  document.body.innerHTML = '<div id="boot"></div>'
  expect(shingAtStar(true, 400)).toBe(true)
  vi.advanceTimersByTime(STAR_MS - 401)
  expect(made).not.toHaveBeenCalled()
  vi.advanceTimersByTime(2)
  expect(made).toHaveBeenCalledTimes(1)
  shingAtStar(true, 400)
  document.body.innerHTML = ''
  vi.advanceTimersByTime(STAR_MS)
  expect(made).toHaveBeenCalledTimes(1)
})

it('stays quiet with sounds off, or when the star has already landed', () => {
  globalThis.AudioContext = vi.fn()
  expect(shingAtStar(false, 0)).toBe(false)
  expect(shingAtStar(true, STAR_MS + 1)).toBe(false)
})
