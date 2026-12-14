// The colour of a finished test, as Ronald set it: green for a pass, yellow for close, red for
// further off. Close means the beep test missed by up to one level, push-ups fewer than 5 short,
// the Illinois run up to 5 s too slow, the jump within 10 cm, and (our pick) the bridge within
// 15 s and grip within 5 kg. A skipped test has no band; the screen shows it grey.
import { standardById, scoreOf, evaluate, parseBeep, beepShuttles, DEFAULT_BEEP_TARGET } from './standards.js'

export const NEAR = { pushups: 5, illinois: 5, jump: 10, bridge: 15, grip: 5 }

/** 'pass' | 'near' | 'fail' for a value against its standard, or null when there is no value. */
export function testBand(id, value, beepTarget = DEFAULT_BEEP_TARGET) {
  const ev = evaluate(id, value, beepTarget)
  if (!ev) return null
  if (ev.pass) return 'pass'
  const score = scoreOf(id, value)
  if (id === 'beep') {
    const t = parseBeep(beepTarget) || parseBeep(DEFAULT_BEEP_TARGET)
    const floor = t.level > 1 ? beepShuttles({ level: t.level - 1, shuttle: t.shuttle }) : 1
    return score >= floor ? 'near' : 'fail'
  }
  const std = standardById(id), d = NEAR[id] || 0
  if (std.better === 'lower') return score > 0 && score <= ev.target + d ? 'near' : 'fail'
  return score > ev.target - d ? 'near' : 'fail'
}
