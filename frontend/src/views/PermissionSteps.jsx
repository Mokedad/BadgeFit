// Phone app, first start: the permission steps between the onboarding choice and the app
// (lib/onboarding-perms.js decides which are due). One step per screen with a single Continue
// that always goes on to the OS dialog (App Review 5.1.1(iv): no way to skip the real ask from
// our own screen; "Don't allow" there is the user's no), and the app as soon as the list is through. A step with nothing to ask never renders, so a phone
// that already allowed everything goes straight on without a flash of this screen.
import { useEffect, useState } from 'react'
import { useStore } from '../store/useStore.js'
import { t } from '../lib/i18n.js'
import { pendingSteps, markStepSeen } from '../lib/onboarding-perms.js'
import Icon from '../components/Icon.jsx'

// What each step says. Literal t() calls, so check-source-strings sees them; a new step adds its
// own entry here and its check/request in onboarding-perms.js.
const COPY = {
  notifications: () => ({
    icon: 'bell',
    title: t('Never miss the end of a rest'),
    body: t('openGym can tap you on the shoulder when a rest is over, even with the phone locked in your pocket.'),
    lines: [t('Rest timer, right on the lock screen'), t('Training reminders, only if you switch them on')],
  }),
  appleHealth: () => ({
    icon: 'heart',
    title: t('Your workouts in Apple Health'),
    body: t('openGym can save every workout and weigh-in to Apple Health, and your Apple Watch can show your heart rate while you lift.'),
    lines: [t('Workouts and weigh-ins saved to Apple Health'), t('Heart rate per set on your Apple Watch'), t('Switch it off anytime in Settings')],
    foot: t('You can change it anytime in Settings.'),
  }),
}

export default function PermissionSteps() {
  const done = useStore(s => s.finishPermSteps)
  const [steps, setSteps] = useState(null)
  const [i, setI] = useState(0)
  const [busy, setBusy] = useState(false)
  useEffect(() => { pendingSteps().then(setSteps).catch(() => setSteps([])) }, [])
  const step = steps && steps[i]
  useEffect(() => { if (steps && !step) done() }, [steps, step])
  if (!step) return null

  const next = async () => {
    setBusy(true)
    markStepSeen(step.id)
    await Promise.resolve(step.request()).catch(() => false)
    setBusy(false)
    setI(i + 1)
  }
  const c = (COPY[step.id] || (() => ({ icon: 'info', title: step.id, body: '', lines: [] })))()
  // One screen, phone first: the symbol in a soft glow, the title, one line under it, what it does
  // as small chips, and one compact round-cornered Continue (no full-width bar). Dots when there
  // is more than one step.
  return <div className="perm">
    <div className="perm-mid">
      <div className="perm-ic" aria-hidden="true"><Icon name={c.icon} /></div>
      <div className="perm-k">{t('One quick thing')}</div>
      <h1 className="perm-t">{c.title}</h1>
      <p className="perm-b">{c.body}</p>
      <ul className="perm-chips">
        {c.lines.map(l => <li key={l}><Icon name="check" /><span>{l}</span></li>)}
      </ul>
    </div>
    <div className="perm-foot">
      {steps.length > 1 && <div className="perm-dots" aria-hidden="true">{steps.map((x, k) => <i key={x.id} className={k === i ? 'on' : ''} />)}</div>}
      <button type="button" className="perm-go" disabled={busy} onClick={next}>{t('Continue')}<Icon name="chevronRight" /></button>
      <div className="perm-f">{c.foot || t('You can change it anytime in your phone’s settings.')}</div>
    </div>
  </div>
}
