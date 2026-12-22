// @vitest-environment happy-dom
// The climb on the beep test's run screen: levels done are full, this one fills, the mark is outlined.
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import BeepClimb from './BeepClimb.jsx'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
let root, el
const mount = async node => {
  el = document.createElement('div'); document.body.appendChild(el)
  root = createRoot(el)
  await act(async () => { root.render(node) })
}
afterEach(async () => { await act(async () => root.unmount()); el.remove() })
const bars = () => [...el.querySelectorAll('.bc span')]

describe('BeepClimb', () => {
  it('fills the levels done and part of this one, and outlines the pass mark', async () => {
    await mount(<BeepClimb level={3} frac={0.5} mark={7} />)
    expect(bars().map(b => b.textContent)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'])
    expect(bars().slice(0, 4).map(b => b.querySelector('i').style.height)).toEqual(['100%', '100%', '50%', '0%'])
    expect(bars()[2].classList.contains('on')).toBe(true)
    expect(bars()[6].classList.contains('mk')).toBe(true)
  })
  it('slides along past level 12', async () => {
    await mount(<BeepClimb level={14} frac={0} mark={7} />)
    expect(bars().map(b => b.textContent).slice(-1)).toEqual(['14'])
    expect(bars()).toHaveLength(12)
  })
})
