// @vitest-environment happy-dom
// Continue with Google in the iPhone app: the iPhone's own sign-in sheet (WebAuthPlugin) opens
// Google through the server with ?app=1, and the server's badgefit://pair return links the app.
// An older server, without socialApp, still gets the website's link page.
import React, { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRoot } from 'react-dom/client'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { _setLangState } from '../lib/i18n-core.js'

const cap = vi.hoisted(() => ({ start: null }))
vi.mock('@capacitor/core', () => ({
  Capacitor: { getPlatform: () => 'ios', isPluginAvailable: () => false, isNativePlatform: () => true },
  registerPlugin: () => ({ start: (...a) => cap.start(...a) }),
}))
import MobileOnboarding from './MobileOnboarding.jsx'

let root, host, config
const googleButton = () => [...host.querySelectorAll('button')].find(b => b.textContent.trim() === 'Continue with Google')

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  _setLangState('en', null, null, null)
  useUI.setState({ sheets: [], toastMsg: '' })
  config = { social: ['google'], socialApp: true }
  vi.stubGlobal('fetch', vi.fn(async url => String(url).endsWith('/api/config') ? { ok: true, json: async () => config } : { ok: false, json: async () => ({}) }))
  cap.start = vi.fn(async () => ({ url: 'badgefit://pair?code=ABCD2345&new=1' }))
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
})
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals() })

const open = async () => {
  await act(async () => root.render(<MobileOnboarding />))
  await act(async () => { await new Promise(r => setTimeout(r, 0)) })
  const b = [...host.querySelectorAll('button')].find(x => x.textContent.trim() === 'I have an account')
  if (b) await act(async () => { b.click(); await new Promise(r => setTimeout(r, 0)) })
}
const tap = async () => act(async () => { googleButton().click(); await new Promise(r => setTimeout(r, 0)) })

describe('Continue with Google in the BadgeFit app', () => {
  it('opens Google through the server and links the app with the code it sends back', async () => {
    const connectToServer = vi.fn(async () => {})
    useStore.setState({ connectToServer })
    await open()
    await tap()
    expect(cap.start).toHaveBeenCalledWith({ url: 'https://app.badgefit.com.au/api/auth/google?app=1', scheme: 'badgefit' })
    expect(connectToServer).toHaveBeenCalledWith('app.badgefit.com.au', 'ABCD2345', expect.any(Function))
    expect(useUI.getState().toastMsg).toBe('Signed in')
  })

  it('says why when Google sends it back without a code', async () => {
    const connectToServer = vi.fn(async () => {})
    useStore.setState({ connectToServer })
    cap.start = vi.fn(async () => ({ url: 'badgefit://pair?error=failed' }))
    await open()
    await tap()
    expect(connectToServer).not.toHaveBeenCalled()
    expect(useUI.getState().toastMsg).toBe('Sign-in did not work. Please try again.')
  })

  it('says nothing when the person backs out of Google', async () => {
    cap.start = vi.fn(async () => ({ url: 'badgefit://pair?error=cancelled' }))
    await open()
    await tap()
    expect(useUI.getState().toastMsg).toBe('')
  })

  it('an older server: the website\'s link page, as before', async () => {
    config = { social: ['google'] }
    useStore.setState({ connectToServer: vi.fn(async () => {}) })
    await open()
    await tap()
    expect(cap.start).toHaveBeenCalledWith({ url: 'https://app.badgefit.com.au/#/link-app?with=google', scheme: 'badgefit' })
  })
})
