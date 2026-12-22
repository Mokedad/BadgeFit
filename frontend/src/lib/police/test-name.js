// What the day at the end of the plan is called. The PCT itself is the PCT Lite app's (Ronald, 21
// Dec 2026: "remove the pct feature for the app inside badgfit before we launch"), so BadgeFit says
// "test"; a name the member typed in always wins. Pure.
import { isLite } from '../app-flavour.js'

const own = P => (P?.testName || '').trim()

/** On its own, as a title or the start of a line: "Test day" ("PCT" in PCT Lite). */
export const testNameOf = P => own(P) || (isLite() ? 'PCT' : 'Test day')

/** Inside a sentence, after "your" or "the": "test" ("PCT" in PCT Lite). */
export const testWordOf = P => own(P) || (isLite() ? 'PCT' : 'test')

/** The same word where a line opens with it: "Test week". */
export const testWordCap = P => { const w = testWordOf(P); return w.charAt(0).toUpperCase() + w.slice(1) }
