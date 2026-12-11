// @vitest-environment happy-dom
// PCT Lite runs the tests at your own pace: no rest clock between them, and any test not done
// yet is one tap away. The full Test day keeps its 5-minute rest.
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

const m = vi.hoisted(() => ({ S: { police: { voice: false } } }))
vi.mock('../store/useStore.js', () => {
  const useStore = sel => sel({ S: m.S })
  useStore.getState = () => ({ S: m.S, update: fn => fn(m.S) })
  return { useStore }
})
vi.mock('../lib/police/voice.js', () => ({ say: async () => true, primeSpeech: () => {}, preloadSpeech: () => {}, stopSpeaking: () => {} }))
vi.mock('../lib/police/pocket.js', async orig => ({ ...(await orig()), pocketRemote: () => {} }))
vi.mock('../lib/wakelock.js', () => ({ screenOn: () => {} }))

import TestDay from './TestDay.jsx'

let root, el
const mount = async node => {
  try { localStorage.clear() } catch { /* none */ }
  el = document.createElement('div'); document.body.appendChild(el)
  root = createRoot(el)
  await act(async () => { root.render(node) })
}
afterEach(async () => { await act(async () => root.unmount()); el.remove() })
const click = async sel => { await act(async () => { el.querySelector(sel).click() }) }

describe('TestDay', () => {
  it('PCT Lite: no rest clock, and every test screen reads the same', async () => {
    await mount(<TestDay lite onClose={() => {}} onSave={() => {}} />)
    expect(el.textContent).toContain('at your own pace')
    await click('[aria-label="Start"]')
    expect(el.querySelector('.tw-step').textContent).toBe('Test 1 of 5')
    expect(el.querySelector('h2').textContent).toBe('Prone bridge')
    expect(el.querySelector('.tf-line').textContent).toBe('Forearms and toes. Hold one straight line.')
    // BadgeFit's workout layout: the picture in the white card, and the row of the five tests
    // with the one you are on marked.
    expect(el.querySelector('.tw-card .tf-art svg')).toBeTruthy()
    expect(el.querySelectorAll('.tw-thumbs .tw-th').length).toBe(5)
    expect(el.querySelector('.tw-th.on').getAttribute('aria-label')).toBe('Prone bridge')
    // Few words: Finish and skip are icons, and the header clock waits for the first Start.
    expect(el.querySelector('.tw-finish').getAttribute('aria-label')).toBe('Finish')
    expect(el.querySelector('.tw-finish').textContent).toBe('')
    expect(el.querySelector('[aria-label="Skip this one"]').textContent).toBe('')
    expect(el.querySelector('.tw-clock')).toBe(null)
    // Nothing drawn or moving on a test screen: no course map, no picture of the move.
    expect(el.querySelector('.cd, .rp-emoji, .pc-pic')).toBe(null)
    await click('[aria-label="Skip this one"]')
    expect(el.querySelector('.rp-kind')?.textContent).not.toBe('Rest')
    expect(el.querySelector('.tw-step').textContent).toBe('Test 2 of 5')
    expect(el.querySelector('h2').textContent).toBe('Vertical jump')
    // Each picture in the row has its name under it, and the skipped one gets a grey ring.
    expect(el.querySelector('.tw-th small').textContent).toBe('Bridge')
    expect(el.querySelector('.tw-th').classList.contains('b-skip')).toBe(true)
    expect(el.querySelector('.tw-th').getAttribute('aria-label')).toBe('Prone bridge, skipped')
  })

  it('a tap on another test in the row goes straight to it', async () => {
    await mount(<TestDay lite onClose={() => {}} onSave={() => {}} />)
    await click('[aria-label="Start"]')
    await click('.tw-th[aria-label="Push-ups"]')
    expect(el.querySelector('h2').textContent).toBe('Push-ups')
    expect(el.querySelector('.tw-step').textContent).toBe('Test 3 of 5')
  })

  it('the full Test day keeps its rest between tests', async () => {
    await mount(<TestDay onClose={() => {}} onSave={() => {}} />)
    await click('[aria-label="Start"]')
    expect(el.querySelector('.tw-step').textContent).toBe('Test 1 of 6')
    await click('[aria-label="Skip this one"]')
    expect(el.querySelector('.rp-kind')?.textContent).toBe('Rest')
  })
})
