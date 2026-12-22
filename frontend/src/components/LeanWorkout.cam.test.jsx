// @vitest-environment happy-dom
// The camera belongs to the exercise in BadgeFit (Ronald, 22 Dec 2026): a Form check button on the
// card while you train, its count going into the set. PCT Lite runs the same screen without it.
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

const m = vi.hoisted(() => ({ S: null, name: 'push-up' }))
vi.mock('../store/useStore.js', () => {
  const useStore = sel => sel({ S: m.S })
  useStore.getState = () => ({ S: m.S, update: fn => fn(m.S) })
  return { useStore }
})
vi.mock('../store/useUI.js', () => {
  const ui = { timer: null, work: null, stopRest: () => {}, toast: () => {} }
  const useUI = sel => sel(ui)
  useUI.getState = () => ui
  return { useUI }
})
vi.mock('../lib/exercises.js', () => ({ exOr: id => ({ id, n: m.name }) }))
vi.mock('../lib/i18n.js', () => ({ exerciseNameFor: ex => ex.n, t: s => s }))
vi.mock('../lib/history.js', () => ({ lastEntryFor: () => null, modeOf: () => 'reps', isBw: () => true }))
vi.mock('./Media.jsx', () => ({ default: () => null, Thumb: () => null }))
vi.mock('./FormCoach.jsx', () => ({ default: ({ kind, onDone }) => <button data-testid="coach" data-kind={kind} onClick={() => onDone(12)} /> }))

import LeanWorkout from './LeanWorkout.jsx'

let root, el
const mount = async (police, onField = () => {}) => {
  m.S = { unit: 'kg', police, active: { cur: 0, entries: [{ id: 'x', rid: 'r', target: {}, sets: [{ r: 8, done: false }] }] } }
  el = document.createElement('div'); document.body.appendChild(el)
  root = createRoot(el)
  await act(async () => { root.render(<LeanWorkout cur={0} onField={onField} onMutateSet={() => {}} onTick={() => {}} />) })
}
afterEach(async () => { await act(async () => root.unmount()); el.remove(); m.name = 'push-up' })
const cam = () => el.querySelector('[aria-label="Check my form with the camera"]')

describe('LeanWorkout camera', () => {
  it('BadgeFit: opens on the exercise and fills in the reps it counted', async () => {
    const onField = vi.fn()
    await mount({ level: 2 }, onField)
    await act(async () => { cam().click() })
    expect(el.querySelector('[data-testid="coach"]').dataset.kind).toBe('pushup')
    await act(async () => { el.querySelector('[data-testid="coach"]').click() })
    expect(onField).toHaveBeenCalledWith(0, 0, 'r', 12)
    expect(el.querySelector('[data-testid="coach"]')).toBe(null)
  })

  it('only for lifts the form coach knows', async () => {
    m.name = 'lever leg curl'
    await mount({ level: 2 })
    expect(cam()).toBe(null)
  })

  it('keeps the camera for an account that is also used in PCT Lite', async () => {
    await mount({ lite: true })
    expect(cam()).not.toBe(null)
  })
})
