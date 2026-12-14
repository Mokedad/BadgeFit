// BadgeFit's three levels of access, in one place, so every screen asks the same question the
// same way instead of repeating `!user && !DEMO` and its own list of what is locked. Pure.
//
//   guest   no account. The basic BadgeFit plan (beginner, PCT track), the tests, the beep
//           test, PCT Lite. Everything stays on this phone.
//   member  signed in (Google or Apple for now). Every plan (running focus, Hayden's own plan,
//           Academy prep, the intermediate level), Community, sharing, Hayden's look and gear,
//           and the training saved to the account.
//   pass    the paying tier, the Prep Pass (docs/dev/BADGEFIT_MONETISATION.md, the owner's
//           revision of 18 November 2026). NOT BUILT: there is no purchase anywhere in the app,
//           and nothing is gated on it while PASS_LIVE is false. Every member keeps everything
//           until payments go on. It is here so the shape is ready (App Store in-app purchase).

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
  // The Prep Pass candidates from the monetisation note, never enforced while PASS_LIVE is false
  // (see can()): members keep all of these until the owner switches payments on.
  'pass.adaptive': 'pass',       // The plan changes every week to fit you
  'pass.hayden': 'pass',         // Unlimited Hayden questions
  'pass.taper': 'pass',          // The easy week before the test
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
 */
export function can(tier, feature) {
  let need = needs(feature)
  if (need === 'pass' && !PASS_LIVE) need = 'member'
  return rank(tier) >= rank(need)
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
  {
    // Prices to test, from the monetisation note: $19 once for the 12-week block, or $9.99 a month.
    id: 'pass', name: 'Prep Pass', price: 'Not on sale yet',
    gets: ['The plan changes every week to fit you', 'Unlimited Hayden questions', 'The easy week before your test'],
  },
]

/** The cards to show: guest and member now, the Pass only once it is live. */
export const shownTiers = () => TIER_CARDS.filter(t => t.id !== 'pass' || PASS_LIVE)

/** One line for a locked feature, naming what unlocks it. */
export function lockedLine(feature) {
  const need = needs(feature)
  return need === 'pass' && PASS_LIVE ? 'Part of the Prep Pass' : 'Sign up free to unlock this'
}
