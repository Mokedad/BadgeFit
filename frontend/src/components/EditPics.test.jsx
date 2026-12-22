// @vitest-environment happy-dom
// Today's pictures you can change: while they jiggle, each has an x that takes it out of the
// session, + adds one, and outside edit mode none of that shows.
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

const m = vi.hoisted(() => ({ S: null }))
vi.mock('../store/useStore.js', () => {
  const update = fn => fn(m.S)
  const useStore = sel => sel({ S: m.S, user: null, update })
  useStore.getState = () => ({ S: m.S, update })
  return { useStore }
})
vi.mock('../sheets.jsx', () => ({ menuSheet: () => {}, exercisePicker: () => ({ close: () => {} }) }))
vi.mock('./PlanDays.jsx', () => ({ moveTo: (l, f, t) => { const o = l.slice(); const [x] = o.splice(f, 1); o.splice(t > f ? t - 1 : t, 0, x); return o } }))
vi.mock('./Media.jsx', () => ({ Thumb: () => <span className="thumb" /> }))
vi.mock('../lib/exercises.js', () => ({ EXIDX: { a: { id: 'a', name: 'A' }, b: { id: 'b', name: 'B' }, c: { id: 'c', name: 'C' } } }))
vi.mock('../lib/i18n-core.js', () => ({ exerciseNameFor: x => x.name, exerciseNameClass: () => '' }))

import EditPics from './EditPics.jsx'

let root, el
const mount = async node => {
  el = document.createElement('div'); document.body.appendChild(el)
  root = createRoot(el)
  await act(async () => { root.render(node) })
}
afterEach(async () => { await act(async () => root.unmount()); el.remove() })

describe('EditPics', () => {
  it('shows only the pictures until you edit', async () => {
    m.S = { routines: [{ id: 'r', name: 'Push', ex: [{ id: 'a' }, { id: 'b' }, { id: 'c' }] }] }
    await mount(<EditPics routine={m.S.routines[0]} editing={false} setEditing={() => {}} />)
    expect(el.querySelectorAll('.ep-pic').length).toBe(3)
    expect(el.querySelector('.ep-x')).toBeNull()
    expect(el.querySelector('.ep-add')).toBeNull()
  })

  it('jiggles with an x on each picture that takes it out of the session', async () => {
    m.S = { routines: [{ id: 'r', name: 'Push', ex: [{ id: 'a' }, { id: 'b' }, { id: 'c' }] }] }
    await mount(<EditPics routine={m.S.routines[0]} editing setEditing={() => {}} />)
    expect(el.querySelector('.ep.editing')).toBeTruthy()
    expect(el.querySelectorAll('.ep-x').length).toBe(3)
    expect(el.querySelector('.ep-add')).toBeTruthy()
    await act(async () => { el.querySelector('[aria-label="Take out B"]').click() })
    expect(m.S.routines[0].ex.map(e => e.id)).toEqual(['a', 'c'])
  })
})
