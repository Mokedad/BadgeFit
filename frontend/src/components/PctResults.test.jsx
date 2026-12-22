// @vitest-environment happy-dom
// PCT Lite's sixth tile: tapping it opens the results, its small button does the test, and the
// results page shows every score beside its mark with each test one tap away.
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
vi.mock('./TestPic.jsx', () => ({ default: () => null }))

import { ResultTile, PctResults } from './PctResults.jsx'
import { readiness, setLiteMode } from '../lib/police/standards.js'

let root, el
const mount = async node => {
  el = document.createElement('div'); document.body.appendChild(el)
  root = createRoot(el)
  await act(async () => { root.render(node) })
}
const tap = async q => { await act(async () => { el.querySelector(q).click() }) }
beforeEach(() => setLiteMode(true))
afterEach(async () => { setLiteMode(false); await act(async () => root.unmount()); el.remove() })

const some = [{ id: 'bridge', v: 96, at: '2026-12-22' }, { id: 'pushups', v: 12, at: '2026-12-22' }]

describe('PCT Lite result', () => {
  it('opens the results from the tile, and only the small button starts the test', async () => {
    const openResults = vi.fn(), openTest = vi.fn()
    await mount(<ResultTile rows={readiness(some).rows} openResults={openResults} openTest={openTest} />)
    expect(el.textContent).toContain('1of 5')
    expect(el.textContent).toContain('Not ready yet')
    expect(el.textContent).toContain('1 under, 3 to do')
    await tap('.lp3-hit')
    expect(openResults).toHaveBeenCalledTimes(1)
    expect(openTest).not.toHaveBeenCalled()
    await tap('.lp3-do')
    expect(openTest).toHaveBeenCalledTimes(1)
    expect(openResults).toHaveBeenCalledTimes(1)
  })

  it('says there are no tests yet before the first one', async () => {
    await mount(<ResultTile rows={readiness([]).rows} openResults={() => {}} openTest={() => {}} />)
    expect(el.textContent).toContain('No tests yet')
    expect(el.textContent).not.toContain('0of')
  })

  it('shows all five with score and mark, each one tap from doing it, and the test as the sixth', async () => {
    const openOne = vi.fn(), openTest = vi.fn()
    await mount(<PctResults rows={readiness(some).rows} onClose={() => {}} openOne={openOne} openTest={openTest} />)
    expect(el.querySelectorAll('.pr-cell')).toHaveLength(6)
    expect(el.textContent).toContain('96 s')
    expect(el.textContent).toContain('90 s')
    await tap('[aria-label^="Push-ups"]')
    expect(openOne).toHaveBeenCalledWith('pushups')
    await tap('.pr-do')
    expect(openTest).toHaveBeenCalledTimes(1)
  })
})
