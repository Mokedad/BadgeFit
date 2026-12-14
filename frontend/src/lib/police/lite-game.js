// The PCT Lite game layer: XP, a level and rank, a weekly streak, badges and the next mission,
// all read back from the saved test results ({ id, v, at }). Nothing new is stored: the same
// results always give the same rank, so a phone and the web always agree and a deleted result
// takes its XP with it. Pure, so it is tested beside this file.
//
// The streak counts weeks with a test, not days. The tests are hard efforts and a daily streak
// would nudge people to max out every day; a week is the honest pace for retesting. The weekly
// goal (three days with a test) and the daily challenge (beat one best) add XP the same way:
// read back from the results, never stored.
import { activeStandards, evaluate, scoreOf, standardById, DEFAULT_BEEP_TARGET } from './standards.js'
import { TEST_ORDER } from './test-day.js'

export const XP = { result: 50, pb: 25, pass: 100, daily: 40, week: 60 }
export const WEEK_GOAL = 3
export const XP_PER_LEVEL = 300
export const RANKS = ['Applicant', 'Trainee', 'Contender']
export const TOP_RANK = 'Recruit ready'

const SHORT = { bridge: 'Bridge', jump: 'Jump', pushups: 'Push-ups', illinois: 'Agility', beep: 'Beep', grip: 'Grip' }
export const shortName = id => SHORT[id] || standardById(id)?.name || id

const DAY = 86400000
const mondayOf = iso => {
  const t = Date.parse(iso + 'T00:00:00Z')
  if (!Number.isFinite(t)) return null
  const dow = (new Date(t).getUTCDay() + 6) % 7
  return new Date(t - dow * DAY).toISOString().slice(0, 10)
}
const dayNo = iso => Math.floor(Date.parse(iso + 'T00:00:00Z') / DAY)
const weekBefore = mon => new Date(Date.parse(mon + 'T00:00:00Z') - 7 * DAY).toISOString().slice(0, 10)

/** The rank for a level, or the top rank once every pass mark is met. */
export function rankOf(level, allPass = false) {
  if (allPass) return TOP_RANK
  return RANKS[Math.min(RANKS.length - 1, Math.floor((Math.max(1, level) - 1) / 2))]
}

/** Weeks in a row (Monday to Sunday) with at least one test, up to this week or last week. */
export function weekStreak(results, today) {
  const weeks = new Set()
  for (const r of results || []) { const m = r?.at && mondayOf(r.at); if (m) weeks.add(m) }
  let mon = mondayOf(today)
  if (!mon) return 0
  if (!weeks.has(mon)) mon = weekBefore(mon)
  let n = 0
  while (weeks.has(mon)) { n++; mon = weekBefore(mon) }
  return n
}

/**
 * Everything the game shows, from the results. Results are replayed in date order (then in the
 * order they were saved): each standard earns result XP once a day, a personal best adds a
 * little, and the first time a pass mark is met adds a lot and earns that test's badge.
 */
export function liteGame(results, today, beepTarget = DEFAULT_BEEP_TARGET) {
  const ids = activeStandards().map(s => s.id)
  const list = (results || [])
    .map((r, i) => ({ r, i }))
    .filter(({ r }) => r && ids.includes(r.id) && scoreOf(r.id, r.v) != null)
    .sort((a, b) => (a.r.at || '').localeCompare(b.r.at || '') || a.i - b.i)
    .map(({ r }) => r)
  let xp = 0, pbs = 0, dailies = 0, weeksMet = 0
  const best = {}, logged = new Set(), pbDays = new Set(), passed = new Set(), tried = new Set()
  const weekDays = {}, dailyDone = new Set()
  let today_ = null, before = {}, triedBefore = []
  for (const r of list) {
    const at = r.at || ''
    // A new day: the day's challenge is set from what was tried before it.
    if (at !== today_) { today_ = at; before = { ...best }; triedBefore = TEST_ORDER.filter(id => tried.has(id)) }
    if (at && !dailyDone.has(at)) {
      const ch = challengeFor(at, triedBefore)
      const s0 = scoreOf(r.id, r.v), std0 = standardById(r.id)
      const hit = ch.kind === 'any' || (r.id === ch.id && before[r.id] != null && (std0.better === 'lower' ? s0 < before[r.id] : s0 > before[r.id]))
      if (hit) { dailyDone.add(at); dailies++; xp += XP.daily }
    }
    const mon = at && mondayOf(at)
    if (mon) {
      const set = weekDays[mon] || (weekDays[mon] = new Set())
      const had = set.size
      set.add(at)
      if (had < WEEK_GOAL && set.size === WEEK_GOAL) { weeksMet++; xp += XP.week }
    }
    const std = standardById(r.id), s = scoreOf(r.id, r.v), day = `${r.id}@${r.at || ''}`
    if (!logged.has(day)) { logged.add(day); xp += XP.result }
    const prev = best[r.id]
    const better = prev != null && (std.better === 'lower' ? s < prev : s > prev)
    if (better) { pbs++; if (!pbDays.has(day)) { pbDays.add(day); xp += XP.pb } }
    if (prev == null || better) best[r.id] = s
    tried.add(r.id)
    if (!passed.has(r.id) && evaluate(r.id, r.v, beepTarget)?.pass) { passed.add(r.id); xp += XP.pass }
  }
  // Where each test stands now, by its latest result, as on the board.
  const now = ids.map(id => {
    let latest = null
    for (const r of list) if (r.id === id) latest = r
    return { id, ev: latest ? evaluate(id, latest.v, beepTarget) : null }
  })
  const passingNow = now.filter(x => x.ev?.pass).length
  const allPass = ids.length > 0 && passingNow === ids.length
  const level = Math.floor(xp / XP_PER_LEVEL) + 1
  const into = xp % XP_PER_LEVEL
  const streak = weekStreak(list, today)
  const badges = [
    { id: 'first', name: 'First test', icon: 'flag', earned: list.length > 0 },
    { id: 'all-tried', name: 'Tried them all', icon: 'target', earned: ids.every(id => tried.has(id)) },
    { id: 'first-pb', name: 'First best', icon: 'star', earned: pbs > 0 },
    { id: 'streak-3', name: '3 weeks running', icon: 'calendar', earned: streak >= 3 },
    { id: 'full-week', name: 'Full week', icon: 'calendar', earned: weeksMet > 0 },
    { id: 'daily-3', name: '3 daily challenges', icon: 'bolt', earned: dailies >= 3 },
    ...ids.map(id => ({ id: 'pass-' + id, name: shortName(id) + ' pass', icon: 'check', earned: passed.has(id) })),
    { id: 'all-pass', name: 'Every pass mark', icon: 'trophy', earned: allPass },
  ]
  return {
    xp, level, into, toNext: XP_PER_LEVEL - into, levelPct: Math.round((into / XP_PER_LEVEL) * 100),
    rank: rankOf(level, allPass), allPass, streak, pbs,
    badges, earned: badges.filter(b => b.earned).length,
    mission: missionOf(now, list),
    week: { days: weekDays[mondayOf(today)]?.size || 0, goal: WEEK_GOAL, met: (weekDays[mondayOf(today)]?.size || 0) >= WEEK_GOAL, xp: XP.week },
    daily: dailyOf(today, list, best, tried, dailyDone),
    bests: best, dailies,
  }
}

/**
 * One small challenge a day: beat one of your bests, a different test each day, from the
 * tests tried before that day. With nothing tried yet it is just to log a test.
 */
export function challengeFor(day, triedIds) {
  if (!triedIds.length) return { id: null, kind: 'any', text: 'Log any test today' }
  const n = dayNo(day)
  const id = triedIds[((Number.isFinite(n) ? n : 0) % triedIds.length + triedIds.length) % triedIds.length]
  return { id, kind: 'beat', text: `Beat your ${shortName(id).toLowerCase()} best today` }
}

function dailyOf(today, list, best, tried, dailyDone) {
  // Today's challenge is set from what was tried before today, as in the replay.
  const earlier = new Set(list.filter(r => (r.at || '') < today).map(r => r.id))
  const ch = challengeFor(today, TEST_ORDER.filter(id => earlier.has(id)))
  const target = ch.id ? bestBefore(list, ch.id, today) : null
  return { ...ch, xp: XP.daily, done: dailyDone.has(today), target }
}

function bestBefore(list, id, day) {
  const std = standardById(id)
  let b = null
  for (const r of list) {
    if (r.id !== id || (r.at || '') >= day) continue
    const s = scoreOf(id, r.v)
    if (b == null || (std.better === 'lower' ? s < b : s > b)) b = s
  }
  return b
}

/** The one thing to do next: a test not tried yet, then the furthest from its pass mark. */
function missionOf(now, list) {
  const order = TEST_ORDER.filter(id => now.some(x => x.id === id))
  const untried = order.find(id => !now.find(x => x.id === id).ev)
  if (untried) return { id: untried, kind: 'try', text: `Try the ${shortName(untried).toLowerCase()} test`, xp: XP.result }
  const behind = now.filter(x => !x.ev.pass).sort((a, b) => a.ev.pct - b.ev.pct)[0]
  if (behind) return { id: behind.id, kind: 'pass', text: `Reach the ${shortName(behind.id).toLowerCase()} pass mark`, xp: XP.pass }
  // Every mark met: beat the best that was set longest ago.
  const last = {}
  for (const r of list) last[r.id] = r.at || ''
  const oldest = order.slice().sort((a, b) => (last[a] || '').localeCompare(last[b] || ''))[0]
  return oldest ? { id: oldest, kind: 'beat', text: `Beat your ${shortName(oldest).toLowerCase()} best`, xp: XP.pb } : null
}

/**
 * What changed between two snapshots of the results, for one short cheer after a save:
 * { xp, pbs, badges, levelUp, rankUp, daily, weekMet, celebrate, line }. line is '' when nothing
 * was earned; celebrate is the one moment to show big, or null.
 */
export function gains(before, after, today, beepTarget = DEFAULT_BEEP_TARGET) {
  const a = liteGame(before, today, beepTarget), b = liteGame(after, today, beepTarget)
  const had = new Set(a.badges.filter(x => x.earned).map(x => x.id))
  const badges = b.badges.filter(x => x.earned && !had.has(x.id)).map(x => x.name)
  const xp = Math.max(0, b.xp - a.xp)
  const pbs = Math.max(0, b.pbs - a.pbs)
  const levelUp = b.level > a.level ? b.level : null
  const rankUp = b.rank !== a.rank ? b.rank : null
  const daily = !a.daily.done && b.daily.done
  const weekMet = !a.week.met && b.week.met
  // The one moment worth a short celebration on screen, biggest first.
  const celebrate = rankUp ? { kind: 'rank', title: rankUp, sub: 'New rank' }
    : levelUp ? { kind: 'level', title: `Level ${levelUp}`, sub: 'Level up' }
    : pbs ? { kind: 'pb', title: 'New best', sub: `+${xp} XP` }
    : daily ? { kind: 'daily', title: 'Challenge done', sub: `+${xp} XP` }
    : weekMet ? { kind: 'week', title: 'Weekly goal', sub: `+${xp} XP` }
    : badges.length ? { kind: 'badge', title: badges[0], sub: 'Badge earned' }
    : null
  const parts = []
  if (xp) parts.push(`+${xp} XP`)
  if (pbs) parts.push(pbs > 1 ? `${pbs} new bests` : 'New best')
  if (rankUp) parts.push(`Rank up: ${rankUp}`)
  else if (levelUp) parts.push(`Level ${levelUp}`)
  if (daily) parts.push('Daily challenge done')
  if (weekMet) parts.push('Weekly goal met')
  if (badges.length) parts.push(`Badge: ${badges.join(', ')}`)
  return { xp, pbs, badges, levelUp, rankUp, daily, weekMet, celebrate, line: parts.join('  ·  ') }
}
