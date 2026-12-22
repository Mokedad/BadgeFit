// @vitest-environment happy-dom
// The camera form coach opens on its setup screen where the phone can track the body, and falls
// back to counting reps from movement where it cannot.
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
const m = vi.hoisted(() => ({ can: true }))
vi.mock('../lib/police/body-pose.js', () => ({ bodyPoseAvailable: async () => m.can, detectPose: async () => null }))
vi.mock('../lib/police/call-out.js', () => ({ callOut: async () => true, COUNTDOWN: [5, 4, 3, 2, 1] }))
vi.mock('../lib/wakelock.js', () => ({ screenOn: () => {} }))

import FormCoach from './FormCoach.jsx'

let root, el
const mount = async node => {
  el = document.createElement('div'); document.body.appendChild(el)
  root = createRoot(el)
  await act(async () => { root.render(node) })
  await act(async () => {})
}
afterEach(async () => { await act(async () => root.unmount()); el.remove() })

describe('FormCoach', () => {
  it('opens ready to start, side on, with nothing saved', async () => {
    m.can = true
    await mount(<FormCoach kind="row" name="Dumbbell row" onClose={() => {}} />)
    expect(el.querySelector('[aria-label="Start"]')).toBeTruthy()
    expect(el.textContent).toContain('Dumbbell row')
    expect(el.textContent).toContain('Nothing is saved')
  })

  it('counts from movement where the phone cannot track the body', async () => {
    m.can = false
    await mount(<FormCoach kind="pushup" onClose={() => {}} />)
    expect(el.querySelector('.rc')).toBeTruthy()
  })
})
