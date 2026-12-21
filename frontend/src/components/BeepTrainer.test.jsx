// @vitest-environment happy-dom
// The beep test opens: the full screen from My PCT, and PCT Lite's home with its four round
// controls. A missing import once made it crash on open, and no test caught it.
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

const m = vi.hoisted(() => ({ S: { police: { voice: false } }, updates: 0 }))
vi.mock('../store/useStore.js', () => {
  const useStore = sel => sel({ S: m.S })
  useStore.getState = () => ({ S: m.S, update: fn => { m.updates++; fn(m.S) } })
  return { useStore }
})
vi.mock('../lib/police/call-out.js', () => ({ callOut: async () => true }))
vi.mock('../lib/police/voice.js', () => ({ say: async () => true, primeSpeech: () => {}, preloadSpeech: () => {}, stopSpeaking: () => {} }))
vi.mock('../lib/police/pocket.js', async orig => ({ ...(await orig()), pocketRemote: () => {} }))
vi.mock('../lib/wakelock.js', () => ({ screenOn: () => {} }))

import BeepTrainer from './BeepTrainer.jsx'

let root, el
const mount = async node => {
  el = document.createElement('div'); document.body.appendChild(el)
  root = createRoot(el)
  await act(async () => { root.render(node) })
}
afterEach(async () => { await act(async () => root.unmount()); el.remove() })

describe('BeepTrainer', () => {
  it('opens the full screen with a start button', async () => {
    await mount(<BeepTrainer onClose={() => {}} remote={false} />)
    expect(el.querySelector('[aria-label="Start"]')).toBeTruthy()
  })

  it("shows Ronald's beep test tips as tiles; tapping one shows its advice", async () => {
    await mount(<BeepTrainer onClose={() => {}} remote={false} />)
    const tiles = [...el.querySelectorAll('.bt-tips button')].map(b => b.textContent)
    expect(tiles).toEqual(['Pace it', 'On the beat', 'Use your legs', 'Breathing', 'Switch legs'])
    expect(el.querySelector('.bt-tiptext').textContent).toContain('8 seconds')
    await act(async () => { el.querySelectorAll('.bt-tips button')[3].click() })
    expect(el.querySelector('.bt-tiptext').textContent).toContain('through your nose')
  })

  it('opens PCT Lite home with four round controls; call outs start on and the button turns them off', async () => {
    await mount(<BeepTrainer home remote={false} />)
    const labels = [...el.querySelectorAll('.bt-circle')].map(b => b.getAttribute('aria-label'))
    expect(labels).toEqual(['Play', 'Pause', 'Call outs', 'Vibration'])
    expect(el.querySelector('[aria-label="Call outs"]').getAttribute('aria-pressed')).toBe('true')
    await act(async () => { el.querySelector('[aria-label="Call outs"]').click() })
    expect(m.S.police.beepCalls).toBe(false)
  })

  it('opens the treadmill run: its own name, the speed to set and that it is practice', async () => {
    await mount(<BeepTrainer treadmill onClose={() => {}} remote={false} />)
    expect(el.textContent).toContain('Treadmill beep run')
    expect(el.textContent).toContain('Set the treadmill to 8 km/h')
    expect(el.textContent).toContain('about every 9 s')
    expect(el.textContent).toContain('Practice only')
  })
})
