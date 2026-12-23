// After the member's date has gone by (BadgeFit): Hayden asks, once, and the plan carries on for what
// comes next. The date is the Academy's first day, unless the member named it something else, which
// is then a test of theirs: how it went, with the Academy after it. Pure.
import { planStart } from './programme.js'
import { goalOf, isAcademy } from './goal.js'

export const AFTER_CHOICES = [
  { id: 'passed', icon: 'trophy', label: 'I passed', sub: 'Get ready for the Academy' },
  { id: 'retest', icon: 'repeat', label: 'Not yet', sub: 'Go again, stronger' },
  { id: 'own', icon: 'dumbbell', label: 'Just training', sub: 'Keep fit my own way' },
]
const ACADEMY_CHOICES = [
  { id: 'passed', icon: 'trophy', label: "I'm in", sub: 'Keep fit alongside it' },
  { id: 'retest', icon: 'repeat', label: 'Not yet', sub: 'Set a new date' },
  { id: 'own', icon: 'dumbbell', label: 'Just training', sub: 'Keep fit my own way' },
]
export const afterChoices = P => (isAcademy(P) ? ACADEMY_CHOICES : AFTER_CHOICES)
export const afterQuestion = P => (isAcademy(P) ? 'Did you start the Academy?' : `How did your ${goalOf(P)} go?`)

/** Whether to ask: a date that has gone by, not yet answered for that date. */
export const needsAfterTest = (P, today) => !!P?.start && !!P?.testDate && P.testDate < today && P.afterAsked !== P.testDate

/**
 * The police patch for an answer. Each starts a fresh 12 weeks from now (the old date is cleared so
 * the countdown stops; a new one can be set on the Academy page).
 *   passed: in at the Academy (`inAcademy`: the day it started), or, for a test of their own, the
 *           Academy next.
 *   retest: the same goal, date to be set.
 *   own:    no date, no countdown.
 */
export function afterPatch(choice, P, today) {
  const base = { afterAsked: P?.testDate, afterTest: choice, testDate: undefined, start: planStart(null, today), planV: 3 }
  if (choice === 'passed') return { ...base, testName: 'Academy', passedOn: P?.testDate, ...(isAcademy(P) ? { inAcademy: P?.testDate } : {}) }
  if (choice === 'own') return { ...base, testName: undefined }
  return base
}
