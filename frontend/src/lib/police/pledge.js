// The pledge (BadgeFit): the small yes at the end of the welcome. The member says, in their own
// terms, when they start the Academy and when they train; holding the button signs it, and their crew
// sees that they pledged. Breaking it costs nothing and is never thrown back at anyone: it can be
// taken down on the Academy page. Pure.
import { goalOf, isAcademy } from './goal.js'

const longDay = iso => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
const WHEN = { morning: 'mornings', lunch: 'at lunch', evening: 'evenings', shifts: 'around my shifts' }

/** "I start the Academy on Sunday 20 December", the date they named, or no date yet. */
export function pledgeText(P) {
  if (isAcademy(P)) return P?.testDate ? `I start the Academy on ${longDay(P.testDate)}` : "I'm getting ready for the Academy"
  return P?.testDate ? `I'm sitting the ${goalOf(P)} on ${longDay(P.testDate)}` : `I'm training for the ${goalOf(P)}, starting today`
}

/** "Four sessions a week, mornings. Ten minutes today." `fresh`: nothing trained yet. */
export function pledgeSub(P, { fresh = false } = {}) {
  const when = WHEN[P?.trainAt] ? `, ${WHEN[P.trainAt]}` : ''
  return `Four sessions a week${when}.${fresh ? ' Ten minutes today.' : ''}`
}

/** The police patch that signs it, and the one that takes it down. */
export const signPatch = (P, today) => ({ pledge: { at: today, test: P?.testDate || null } })
export const unsignPatch = () => ({ pledge: null })
export const hasPledged = P => !!P?.pledge?.at
