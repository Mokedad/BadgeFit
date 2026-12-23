// What the road leads to. In BadgeFit that is the Academy (Ronald, 22 Dec 2026: "no pct", with the
// academy road plan as before); the PCT itself is the PCT Lite app's. A name the member typed for
// their date always wins, except the old default. Pure.
import { isLite } from '../app-flavour.js'

const typed = P => (P?.testName || '').trim()
/** The name the member typed for their date, or '' (the old default, PCT, counts as none). */
export const ownName = P => (/^(the )?(pct|academy)$/i.test(typed(P)) ? '' : typed(P))

/** On its own, as a title or a stop on the road: "Academy". */
export const goalOf = P => (isLite() ? typed(P) || 'PCT' : ownName(P) || 'Academy')

/** Inside a sentence, after "to": "the Academy", or "your AFP day" for a name they typed. */
export const toGoal = P => (isLite() || ownName(P) ? `your ${goalOf(P)}` : 'the Academy')

/** Whether the date is the Academy's first day, rather than something the member named. */
export const isAcademy = P => !isLite() && !ownName(P)
