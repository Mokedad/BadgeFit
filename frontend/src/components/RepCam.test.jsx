// @vitest-environment happy-dom
// The camera rep check opens with its setup line, a Start button and the privacy line.
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
vi.mock('../lib/police/call-out.js', () => ({ callOut: async () => true, COUNTDOWN: [5, 4, 3, 2, 1] }))
vi.mock('../lib/wakelock.js', () => ({ screenOn: () => {} }))

import RepCam from './RepCam.jsx'

let root, el
const mount = async node => {
  el = document.createElement('div'); document.body.appendChild(el)
  root = createRoot(el)
  await act(async () => { root.render(node) })
}
afterEach(async () => { await act(async () => root.unmount()); el.remove() })

describe('RepCam', () => {
  it('opens ready to start, side on, with nothing saved', async () => {
    await mount(<RepCam name="Push-ups" kind="pushup" onClose={() => {}} />)
    expect(el.querySelector('[aria-label="Start"]')).toBeTruthy()
    expect(el.textContent).toContain('side on')
    expect(el.textContent).toContain('Nothing is saved')
  })

  it('asks for the whole body in the picture for squats', async () => {
    await mount(<RepCam name="Air squat" kind="squat" onClose={() => {}} />)
    expect(el.textContent).toContain('whole body')
  })
})
