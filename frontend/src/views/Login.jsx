import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { webauthnOK, passkeyLogin, passkeyRegister, passkeyError, bio } from '../lib/api.js'
import { hasData } from '../store/useStore.js'
import { t } from '../lib/i18n.js'
import { DEMO, REPO } from '../lib/demo.js'
import { guestAllowed } from '../lib/guest.js'
import { useState, useRef, useEffect } from 'react'
import Icon from '../components/Icon.jsx'
import { Button, Segmented } from '../components/ui.jsx'
import { askAddDeviceData } from '../sheets.jsx'
import { passwordOn, PasswordRegisterForm, openPasswordSignIn, openPasswordRegister } from '../components/PasswordAuth.jsx'
import { appBase } from '../lib/api.js'
import { MOBILE } from '../lib/mobile.js'
import { BRAND } from '../lib/police/brand.js'
import BadgeLogo from '../components/BadgeLogo.jsx'
import '../police.css'
import FrontDoor from '../components/FrontDoor.jsx'
import { isLite } from '../lib/app-flavour.js'
import { openDeviceLinkRedeem } from '../components/Passkeys.jsx'
import { openLostAccess } from '../components/LostAccess.jsx'

function RegisterSheet({ close }) {
  const { setUser, pushState, pullState, loadConfig } = useStore()
  const config = useStore(s => s.config)
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const inviteOnly = !!config?.invite_only
  // A password is offered only where the instance allows it (#118), and is the only choice in a
  // browser that cannot make a passkey. Where both work, the passkey stays the first one.
  const pwOn = passwordOn(config)
  const [how, setHow] = useState(webauthnOK() ? 'passkey' : 'password')
  const ref = useRef(null)
  useEffect(() => { setTimeout(() => ref.current?.focus(), 250) }, [])
  // Boot already fetched this; retry here only if that attempt failed, so the invite field still
  // appears on an instance whose config arrived late rather than never.
  useEffect(() => { loadConfig() }, [loadConfig])
  const go = async () => {
    const n = name.trim()
    if (!n) { useUI.getState().toast(t('Enter a name')); return }
    if (inviteOnly && !code.trim()) { useUI.getState().toast(t('An invite code is required')); return }
    try {
      const u = await passkeyRegister(n, code.trim())
      setUser(u); close()
      if (hasData(useStore.getState().S)) { await pushState(); useUI.getState().toast(t('Profile created, and this device’s data moved into it')) }
      else { await pullState(); useUI.getState().toast(t('Welcome, {0}', u.name)) }
    } catch (e) { if (e.name !== 'NotAllowedError' && e.name !== 'AbortError') useUI.getState().toast(passkeyError(e, t('Registration failed'))) }
  }
  const choose = pwOn && webauthnOK() && <>
    <Segmented options={[{ value: 'passkey', label: t('Passkey'), icon: 'fingerprint' }, { value: 'password', label: t('Password'), icon: 'key' }]}
      value={how} onChange={setHow} />
    <div style={{ height: 12 }} />
  </>
  if (pwOn && how === 'password') return <>
    <h3>{t('Create your profile')}</h3>
    {choose}
    <div className="muted small" style={{ marginBottom: 14 }}>{t('Pick a name and a password. You sign in with both.')}</div>
    <PasswordRegisterForm close={close} inviteOnly={inviteOnly} name={name} setName={setName} code={code} setCode={setCode} />
  </>
  return <>
    <h3>{t('Create your profile')}</h3>
    {choose}
    <div className="muted small" style={{ marginBottom: 14 }}>{t('Pick a name, then confirm with {0}. The passkey lives on your device, so no password needed.', bio())}</div>
    <input ref={ref} className="input" placeholder={t('Your name')} maxLength={40} value={name} onChange={e => setName(e.target.value)} />
    {inviteOnly && <>
      <div style={{ height: 10 }} />
      <input className="input" placeholder={t('Invite code')} maxLength={40} value={code}
        onChange={e => setCode(e.target.value.toUpperCase())} style={{ letterSpacing: '.14em', fontWeight: 600, textAlign: 'center' }} />
      <div className="dim small" style={{ marginTop: 6 }}>{t('This app is invite-only. Enter the code you were given.')}</div>
    </>}
    <div style={{ height: 12 }} />
    <Button variant="primary" onClick={go}>{t('Create passkey')}</Button>
  </>
}

// Why a Sign in with Apple / Google / Facebook came back without a session (api/server.js socialFinish).
const SOCIAL_FAIL = {
  cancelled: 'Sign-in was cancelled.',
  expired: 'That sign-in took too long or came from somewhere else. Please try again.',
  invite: 'This app is invite-only. Create an account with your invite code first.',
  disabled: 'This account is switched off. Ask the admin.',
  failed: 'Sign-in did not work. Please try again.',
  off: 'That sign-in option is not set up yet.',
}

/**
 * BadgeFit's sign-in (PASSKEYS=0 on the server): no passkeys, just the big buttons a beginner
 * expects. Apple, Google and Facebook appear once the server has their keys (api/social-login.js); the
 * phone app sends people to the browser for those, so it shows them only on the web for now.
 */
function SimpleLogin({ config }) {
  const social = MOBILE ? [] : (config?.social || [])
  useEffect(() => {
    const q = new URLSearchParams(location.search)
    const why = q.get('login')
    if (why) { useUI.getState().toast(SOCIAL_FAIL[why] || SOCIAL_FAIL.failed); history.replaceState(null, '', location.pathname + location.hash) }
  }, [])
  const [taps, setTaps] = useState(0)
  const go = p => { location.href = appBase().replace(/\/$/, '') + '/api/auth/' + p }
  const ways = <>
    {social.includes('apple') && <button className="ls-btn ls-apple" onClick={() => go('apple')}><svg className="ls-apple-i" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9s-2-.9-3.4-.9C5.9 6.8 4.2 7.8 3.3 9.5c-1.9 3.3-.5 8.1 1.4 10.8.9 1.3 2 2.8 3.4 2.7 1.4-.1 1.9-.9 3.5-.9s2.1.9 3.5.9c1.5 0 2.4-1.3 3.3-2.6 1-1.5 1.5-3 1.5-3-.1 0-2.9-1.1-3-4.8ZM13.8 4.9c.7-.9 1.3-2.2 1.1-3.4-1.1 0-2.4.7-3.2 1.6-.7.8-1.3 2.1-1.1 3.3 1.2.1 2.5-.6 3.2-1.5Z"/></svg> Continue with Apple</button>}
    {social.includes('google') && <button className="ls-btn ls-google" onClick={() => go('google')}><span className="ls-g" aria-hidden="true">G</span> Continue with Google</button>}
    {social.includes('facebook') && <button className="ls-btn ls-facebook" onClick={() => go('facebook')}><span className="ls-f" aria-hidden="true">f</span> Continue with Facebook</button>}
  </>
  const logIn = <>
    {/* Members sign in with Google, Apple or Facebook, no BadgeFit password: Log in, Sign up and Forgot
        password only when neither is offered, or after five taps on the shield. */}
    {(!social.length || taps >= 5) && <>
      {social.length > 0 && <div className="ls-or"><span>or</span></div>}
      <button className="ls-btn ls-primary" onClick={() => openPasswordSignIn()}>Log in</button>
      {!social.length && <button className="ls-btn" onClick={() => openPasswordRegister()}>Sign up</button>}
      <button className="ls-link" onClick={openLostAccess}>Forgot password?</button>
    </>}
  </>
  const guest = <>
    {/* A look around first: the simple plan and a few questions a day with Hayden, nothing saved
        to an account (ALLOW_GUEST on the server). */}
    {guestAllowed(config) && <button className="ls-guest" onClick={() => useStore.getState().setGuest(true)}>Guest</button>}
  </>
  const shield = () => setTaps(n => n + 1)
  // BadgeFit: the menu's look, the ways in as tiles by the thumb (components/FrontDoor.jsx).
  if (!isLite()) return <FrontDoor onShield={shield}>{social.length > 0 && <div className="fd-ways">{ways}</div>}{logIn}{guest}</FrontDoor>
  // The same navy and gold as the BadgeFit card on Home: the shield, Badge in white, Fit in gold.
  return <div className="login-simple-bg"><div className="narrow login-simple">
    {/* Five taps on the shield bring back Log in (older password accounts, testers). */}
    <div className="ls-shield" onClick={shield}><BadgeLogo size={92} /></div>
    <h1 className="bf-word">Badge<span>Fit</span></h1>
    <p className="ls-tag">{BRAND.tagline}</p>
    {ways}
    {logIn}
    {guest}
  </div></div>
}

export default function Login() {
  const { setUser, adoptProfile, setGuest } = useStore()
  const config = useStore(s => s.config)
  const canGuest = guestAllowed(config)
  const pwOn = passwordOn(config)
  const register = () => useUI.getState().openSheet(close => <RegisterSheet close={close} />)
  const signIn = async () => {
    try { const u = await passkeyLogin(); setUser(u, { adopt: true }); await adoptProfile(askAddDeviceData); useUI.getState().toast(t('Welcome back, {0}', u.name)) }
    catch (e) { if (e.name !== 'NotAllowedError' && e.name !== 'AbortError') useUI.getState().toast(passkeyError(e, t('Sign-in failed'))) }
  }
  const head = <>
    <div style={{ fontSize: 54, display: 'flex', justifyContent: 'center', color: 'var(--acc-ink)' }}><Icon name="dumbbell" /></div>
    <h1 className="t-large" style={{ fontWeight: 700, margin: '10px 0 4px' }}>openGym</h1>
  </>
  const wrap = { display: 'flex', flexDirection: 'column', justifyContent: 'center', minHeight: '78vh', textAlign: 'center' }

  if (!DEMO && config?.passkeys === false && passwordOn(config)) return <SimpleLogin config={config} />

  // Demo build: no backend to sign in against — the only way in is the local guest profile.
  if (DEMO) return (
    <div className="narrow" style={wrap}>
      {head}
      <div className="muted" style={{ marginBottom: 30 }}>{t('Live demo. Everything stays in this browser.')}</div>
      <Button variant="primary" icon="play" onClick={() => setGuest(true)}>{t('Start the demo')}</Button>
      <div className="card small muted" style={{ textAlign: 'start', marginTop: 16 }}>
        {t('This demo runs entirely in your browser on example data. Nothing is sent anywhere. Passkey sign-in and sync across your devices come with the openGym server, which you get by self-hosting it.')}
      </div>
      <div className="dim small" style={{ marginTop: 22, lineHeight: 1.6 }}>
        <a href={REPO} target="_blank" rel="noopener">{t('Self-host it in a minute →')}</a>
      </div>
    </div>
  )

  return (
    <div className="narrow" style={wrap}>
      {head}
      <div className="muted" style={{ marginBottom: 34 }}>{t('Your workouts. Your weights. Your profile.')}</div>
      {webauthnOK() ? <>
        <Button variant="primary" icon="fingerprint" onClick={signIn}>{t('Sign in with passkey')}</Button>
        <div style={{ height: 10 }} />
        {pwOn && <><Button icon="key" onClick={() => openPasswordSignIn()}>{t('Sign in with password')}</Button><div style={{ height: 10 }} /></>}
        <Button icon="plusCircle" onClick={register}>{t('Create new profile')}</Button>
        {/* Already signed in on another device: a code from there gives this one a passkey of
            its own (#95), instead of a new, empty profile. */}
        <div style={{ height: 10 }} />
        <Button variant="ghost" className="dim" icon="qr" onClick={openDeviceLinkRedeem}>{t('Use a code from your other device')}</Button>
        {/* No device signs you in any more (#584): what to try, and where a recovery code goes. */}
        <Button variant="ghost" className="dim" onClick={openLostAccess}>{t('Lost access?')}</Button>
        {canGuest && <div style={{ height: 4 }} />}
      </> : pwOn ? <>
        {/* Plain http on a LAN address, or a browser without passkey support: the password is
            the way in, and the only way to create a profile from here. */}
        <div className="card small muted" style={{ textAlign: 'start', marginBottom: 14 }}>{t("This browser doesn't support passkeys. Sign in with your name and password instead.")}</div>
        <Button variant="primary" icon="key" onClick={() => openPasswordSignIn()}>{t('Sign in with password')}</Button>
        <div style={{ height: 10 }} />
        <Button icon="plusCircle" onClick={register}>{t('Create new profile')}</Button>
        <Button variant="ghost" className="dim" onClick={openLostAccess}>{t('Lost access?')}</Button>
        {canGuest && <div style={{ height: 10 }} />}
      </> : <div className="card small muted" style={{ textAlign: 'start' }}>{canGuest
        ? t("This browser doesn't do passkeys, but you can still use openGym locally on this device.")
        // Without passkeys and without the guest entrance there is no way in from this browser,
        // so say that plainly instead of offering a local profile that cannot be created.
        : t("This browser doesn't support passkeys, and this instance requires an account. Try a browser or device with passkey support.")}</div>}
      {canGuest && <Button variant="ghost" className="dim" onClick={() => setGuest(true)}>{t('Continue without account')}</Button>}
      <div className="dim small" style={{ marginTop: 26, lineHeight: 1.5 }}>{pwOn ? t('Passkeys use {0}. A password works too, where passkeys do not.', bio()) : t('Passkeys use {0}. No passwords to remember.', bio())}<br />{t('Each profile keeps its own plan, workouts & body weight.')}</div>
    </div>
  )
}
