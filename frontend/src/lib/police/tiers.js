// BadgeFit's three levels of access, in one place, so every screen asks the same question the
// same way instead of repeating `!user && !DEMO` and its own list of what is locked. Pure.
//
//   guest   no account. The basic BadgeFit plan (beginner, PCT track), the tests, the beep
//           test, PCT Lite. Everything stays on this phone.
//   member  signed in (Google or Apple for now). Every plan (running focus, Hayden's own plan,
//           Academy prep, the intermediate level), Community, sharing, Hayden's look and gear,
//           and the training saved to the account.
//   pass    the paying tier: a PCT Pass or an Academy Pass, each bought once on the App Store
//           for 12 weeks, or both together (docs/dev/BADGEFIT_PASSES.md). The purchase is built
//           (lib/police/passes.js, PassStorePlugin.swift, api/passes.js) but switched off: nothing
//           is gated on it while PASS_LIVE is false, and every member keeps everything until the
//           owner switches payments on, here and with PASSES_LIVE on the server.

import { isLite } from '../app-flavour.js'
export const TIERS = ['guest', 'member', 'pass']

/** The paid tier is switched off: no screen shows it, no feature needs it. */
export const PASS_LIVE = false

// What each feature needs. A feature not listed here is open to everyone.
export const FEATURES = {
  'plan.run': 'member',          // Running focus plan
  'plan.own': 'member',          // Hayden builds a plan around what you like
  'plan.intermediate': 'member', // The "I train regularly" level
  'plan.academy': 'member',      // Academy prep, after passing the PCT
  'plan.upload': 'member',       // Reading a program from a photo (AI on the server)
  community: 'member',           // Community chats, cheers and live workout bubbles
  share: 'member',               // Sharing a win or a week to Community
  'hayden.look': 'member',       // Hayden's colour and gear
  // What the passes add, never enforced while PASS_LIVE is false (see can()): members keep all
  // of these until the owner switches payments on. PASS_KIND says which pass each one needs.
  'pass.adaptive': 'pass',       // The plan changes every week to fit you
  'pass.hayden': 'pass',         // Hayden every day (the server counts the questions)
  'pass.taper': 'pass',          // The easy week before the test
  'pass.academy': 'pass',        // Academy prep that changes every week, with Hayden on it
}

/** Which pass a Pass feature needs: the PCT Pass, the Academy Pass, or either. */
export const PASS_KIND = {
  'pass.adaptive': 'pct',
  'pass.taper': 'pct',
  'pass.academy': 'academy',
  'pass.hayden': 'any',
}

/** Which tier this person is on. `pass` only counts once the paid tier is live. */
export function tierOf({ user = null, demo = false, pass = false } = {}) {
  if (demo) return 'member'
  if (!user) return 'guest'
  return PASS_LIVE && pass ? 'pass' : 'member'
}

const rank = t => Math.max(0, TIERS.indexOf(t))

/** The tier a feature needs ('guest' for anything not listed). */
export const needs = feature => FEATURES[feature] || 'guest'

/**
 * Whether this tier may use the feature. While the paid tier is not live, a Pass feature is
 * treated as a member one, so nothing a member has today is ever taken away by the placeholder.
 * Once live, `passes` ({ pct, academy } from GET /api/passes) says which pass the person holds.
 */
export function can(tier, feature, passes = null, live = PASS_LIVE) {
  let need = needs(feature)
  if (need === 'pass' && !live) need = 'member'
  if (rank(tier) < rank(need)) return false
  if (need !== 'pass') return true
  const kind = PASS_KIND[feature] || 'any'
  if (!passes) return true
  return kind === 'any' ? Boolean(passes.pct || passes.academy) : Boolean(passes[kind])
}

/** What the person gets at each tier, for the "what members get" sheet. The Pass is left out until live. */
export const TIER_CARDS = [
  {
    id: 'guest', name: 'Guest', price: 'Free, no account',
    gets: ['The BadgeFit plan for beginners, ending on your test', 'Every PCT test and the beep test', 'PCT Lite', 'Kept on this phone only'],
  },
  {
    id: 'member', name: 'Member', price: 'Free, sign in',
    gets: ['Every plan: running focus, Academy prep, the intermediate level, and one Hayden builds for you', 'Community chats and cheers on your sessions', 'Your training saved to your account, on any phone', 'Hayden\'s colour and gear'],
  },
  // The App Store sets the price the buyer sees; these are the suggested ones (A$19, A$29, A$39).
  {
    id: 'pass-pct', product: 'pct', name: 'PCT Pass', price: '12 weeks, one payment',
    gets: ['The plan changes every week to fit you', 'Hayden every day', 'The easy week before your test'],
  },
  {
    id: 'pass-academy', product: 'academy', name: 'Academy Pass', price: '12 weeks, one payment',
    gets: ['Academy prep that changes every week to fit you', 'Hayden every day'],
  },
  // Renews each month (suggested A$15) until cancelled in the App Store; covers both passes.
  {
    id: 'pass-monthly', product: 'monthly', name: 'BadgeFit Monthly', price: 'Month to month, cancel any time',
    gets: ['Everything in both passes', 'Hayden every day', 'Keeps going after your 12 weeks'],
  },
]

/** The cards to show: guest and member now, the passes only once they are live. */
export const shownTiers = (live = PASS_LIVE) => TIER_CARDS.filter(t => !t.id.startsWith('pass') || live)
  .map(t => (t.id === 'guest' && !isLite() ? { ...t, gets: GUEST_GETS } : t))
// BadgeFit's own list: the tests are the PCT Lite app's.
const GUEST_GETS = ['The BadgeFit plan for beginners, ending on your test', 'Every coached run and gym workout', 'Kept on this phone only']

/** One line for a locked feature, naming what unlocks it. */
export function lockedLine(feature, live = PASS_LIVE) {
  const need = needs(feature)
  if (need !== 'pass' || !live) return 'Sign up free to unlock this'
  const kind = PASS_KIND[feature] || 'any'
  return kind === 'pct' ? 'Part of the PCT Pass' : kind === 'academy' ? 'Part of the Academy Pass' : 'Part of the PCT or Academy Pass'
}
