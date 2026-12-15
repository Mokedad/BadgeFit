// Every line the timers, the beep test and the form coach say out loud, each with the file that
// says it (public/voice/coach/<file>.mp3). A natural recorded voice plays these in place of the
// phone's own speech (voice-pack.js). The clips shipped now are stand-ins made with a free open
// voice model (scripts/voice/render-coach.py); a recording saved over a file under the same name
// replaces it, so Ronald can record his own voice line by line (scripts/voice/RECORD.md).
import { EXERCISES } from './form-coach.js'
import { BEEP_LEVELS } from './standards.js'

/** How a line is looked up: lower case, plain quotes, no closing stop. "Go!" and "go" match. */
export const lineKey = text => String(text ?? '').replace(/[‘’]/g, "'").toLowerCase().replace(/\s+/g, ' ').trim().replace(/[.!?,;:]+$/, '').trim()

const pad = (n, w = 2) => String(n).padStart(w, '0')
const slug = s => lineKey(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48)

function build() {
  const L = []
  const add = (file, text, how = '') => L.push([file, text, how])
  // numbers: the countdown, reps, seconds
  for (let n = 0; n <= 100; n++) add(`num-${pad(n, 3)}`, String(n), n >= 1 && n <= 5 ? 'Countdown: crisp, on the beat.' : 'Rep count: short and even.')
  add('go', 'Go!', 'Sharp and lifted, the start of the effort.')
  add('jump', 'Jump!', 'Sharp.')
  add('ten', 'Ten', 'Agility run, 10 seconds gone. Calm.')
  add('fifteen', 'Fifteen', 'Agility run, 15 seconds gone. Calm.')
  add('hold', 'Hold.', 'Firm.')
  add('time', 'Time.', 'Firm, the effort is over.')
  add('word-seconds', 'seconds', 'Said after a number: "20 seconds".')
  add('word-reps', 'reps', 'Said after a number: "12 reps".')
  add('word-push-ups', 'push-ups', 'Said after a number: "35 push-ups".')
  add('word-average', 'Average', 'Said before a number: "Average 82".')
  add('pass-mark', 'That is the pass mark.', 'Pleased, not over the top.')
  add('go-lower', 'Go lower', 'Encouraging, a quick nudge.')
  add('no-reps', 'No reps seen.', 'Plain.')
  add('paused', 'Paused.', 'Quiet.')
  add('carry-on', 'Carry on.', 'Warm.')
  add('rest-over', 'Rest is over', 'Upbeat, back to work.')
  add('ten-seconds', '10 seconds', 'Heads up, 10 seconds of rest left.')
  add('get-in-position-phone', 'Get into position over the phone.', 'Calm set-up.')
  add('get-in-position-partner', 'Get into position. Your partner taps the screen for each rep.', 'Calm set-up.')
  add('start-line', 'Get to the start line. Lie face down, hands by your shoulders.', 'Calm set-up for the agility run.')
  // the beep test
  add('go-level-1', 'Go. Level 1.', 'Start of the beep test. Sharp then steady.')
  for (let l = 2; l <= 21; l++) add(`level-${pad(l)}`, `Level ${l}`, 'New level: clear and lifted.')
  for (let l = 1; l <= 21; l++) add(`back-to-level-${pad(l)}`, `Back to level ${l}.`, 'Plain.')
  add('beep-pass', 'That is the pass mark. Keep going.', 'Pleased, pushing them on.')
  add('beep-goal', 'Goal reached. Everything now is a bonus.', 'Proud.')
  const speeds = [...new Set(BEEP_LEVELS.map(l => l.speed))]
  for (const s of speeds) add(`treadmill-to-${String(s).replace('.', '-')}`, `Treadmill to ${s}.`, 'Treadmill beep run: the new speed.')
  add('go-treadmill', `Go. Treadmill at ${BEEP_LEVELS[0].speed}.`, 'Start of the treadmill beep run.')
  // the form coach: what to fix, one line per check
  const seen = new Set()
  for (const [kind, ex] of Object.entries(EXERCISES)) {
    for (const c of ex.checks) {
      if (seen.has(lineKey(c.tip))) continue
      seen.add(lineKey(c.tip))
      add(`tip-${kind}-${slug(c.tip)}`, c.tip, 'Form tip after a rep: friendly coach, not a telling-off.')
    }
  }
  return L
}

/** [file, text, delivery note] for every line. */
export const VOICE_LINES = build()
