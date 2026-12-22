// The BadgeFit share card: a picture of a finished session for a story or a message, made on the
// phone and handed to the phone's own share sheet (Instagram, Messages, WhatsApp, anything there).
// No account is linked and nothing is uploaded by BadgeFit. It carries no map and no place: what
// the session was, how long, and the countdown to the test.
import { testNameOf, testWordOf } from './test-name.js'
import { makeCanvas, toPng, shareImage } from '../share-image.js'
import { BRAND } from './brand.js'

/** The card's words, from a finished session. Pure. */
export function cardModel({ title, minutes = null, km = null, daysToTest = null, testName = null, week = null, weeks = null } = {}) {
  const facts = []
  if (minutes > 0) facts.push(`${Math.round(minutes)} min`)
  if (km > 0) facts.push(`${Math.round(km * 10) / 10} km`)
  const name = testWordOf({ testName: String(testName || '') })
  return {
    head: 'Session done',
    title: String(title || 'Training').trim().slice(0, 60),
    facts: facts.join('  ·  '),
    count: daysToTest != null && daysToTest >= 0 ? String(daysToTest) : null,
    countLabel: daysToTest === 0 ? `${testNameOf({ testName: String(testName || '') })} today` : daysToTest === 1 ? `day to my ${name}` : `days to my ${name}`,
    week: week && weeks ? `Week ${week} of ${weeks}` : null,
    foot: BRAND.site || 'badgefit.com.au',
  }
}

const NAVY = '#0c1730', GOLD = '#ffc629', FONT = '-apple-system, "SF Pro Display", "Segoe UI", Roboto, Helvetica, Arial, sans-serif'

/** Breaks a title into lines that fit `max` pixels. */
export function wrapLines(text, measure, max, limit = 3) {
  const out = []
  let line = ''
  for (const word of String(text).split(/\s+/)) {
    const next = line ? line + ' ' + word : word
    if (line && measure(next) > max) { out.push(line); line = word } else line = next
  }
  if (line) out.push(line)
  return out.slice(0, limit)
}

/** The card as a PNG (1080 × 1920, a story), or null where there is no canvas. */
export async function cardImage(model) {
  const W = 1080, H = 1920
  const c = makeCanvas(W, H, FONT)
  if (!c) return null
  const { ctx } = c
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, '#1b2e5c'); g.addColorStop(1, NAVY)
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
  // The shield (components/BadgeLogo.jsx), drawn from the same paths, 48 units wide.
  ctx.save()
  const s = 6.2; ctx.translate(W / 2 - 24 * s, 190); ctx.scale(s, s)
  ctx.lineJoin = 'round'; ctx.lineWidth = 2.6; ctx.strokeStyle = GOLD; ctx.fillStyle = '#0d1b33'
  const shield = new Path2D('M24 3 41 9v13c0 11-7.3 19.2-17 23C14.3 41.2 7 33 7 22V9z')
  ctx.fill(shield); ctx.stroke(shield)
  ctx.fillStyle = GOLD; ctx.fill(new Path2D('M24 12.5l3.1 6.4 7 .9-5.1 4.9 1.3 6.9L24 28.3l-6.3 3.3 1.3-6.9-5.1-4.9 7-.9z'))
  ctx.restore()
  ctx.textAlign = 'center'
  const text = (t, y, size, weight, color) => { ctx.font = `${weight} ${size}px ${FONT}`; ctx.fillStyle = color; ctx.fillText(t, W / 2, y) }
  // Badge in white, Fit in gold.
  ctx.font = `800 92px ${FONT}`
  const wb = ctx.measureText('Badge').width, wf = ctx.measureText('Fit').width
  ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.fillText('Badge', W / 2 - (wb + wf) / 2, 620)
  ctx.fillStyle = GOLD; ctx.fillText('Fit', W / 2 - (wb + wf) / 2 + wb, 620)
  ctx.textAlign = 'center'
  text(model.head.toUpperCase(), 790, 44, 700, GOLD)
  ctx.font = `800 96px ${FONT}`
  const lines = wrapLines(model.title, t => ctx.measureText(t).width, W - 160)
  let y = 920
  for (const l of lines) { text(l, y, 96, 800, '#fff'); y += 112 }
  if (model.facts) { text(model.facts, y + 20, 60, 600, 'rgba(255,255,255,.82)'); y += 90 }
  if (model.count != null) {
    text(model.count, Math.max(y + 300, 1480), 300, 800, GOLD)
    text(model.countLabel, Math.max(y + 300, 1480) + 86, 56, 600, '#fff')
  }
  if (model.week) text(model.week, 1730, 44, 600, 'rgba(255,255,255,.7)')
  text(model.foot, 1830, 44, 600, 'rgba(255,255,255,.6)')
  return toPng(c.canvas)
}

/** Makes the card and opens the phone's share sheet with it. */
export async function shareSession(input, toast) {
  const blob = await cardImage(cardModel(input))
  if (!blob) { toast?.('Could not make the picture on this device.'); return false }
  return shareImage(blob, 'badgefit-session.png', 'BadgeFit', toast)
}


// PCT Lite's results card: a small square teaser, the score ring, the PCT Lite name and where to
// try it. It leaves the test-by-test numbers in the app on purpose, so the picture makes people
// curious rather than telling them everything. It goes out through the phone's own share sheet,
// so the person picks Facebook, a group, a chat or nothing at all; BadgeFit posts nothing
// itself. No name, place or result breakdown is on it.

/** The words of the PCT Lite card, from readiness() (standards.js). Pure. */
export function liteCardModel(ready, rank = null) {
  const rows = ready?.rows || []
  const passed = ready?.passed || 0, total = ready?.total || rows.length
  return {
    head: 'PCT Lite',
    rank: rank ? String(rank).slice(0, 24) : null,
    score: String(passed),
    total: String(total),
    pct: Math.max(0, Math.min(100, Math.round(ready?.pct || 0))),
    line: total && passed === total ? 'Every pass mark. Can you match it?' : 'pass marks so far. Can you beat it?',
    ready: rows.some(r => r.latest),
    cta: 'Try PCT Lite',
    foot: BRAND.site || 'badgefit.com.au',
  }
}

/** The PCT Lite card as a PNG (1080 × 1080, a square), or null where there is no canvas. */
export async function liteCardImage(model) {
  const W = 1080, H = 1080
  const c = makeCanvas(W, H, FONT)
  if (!c) return null
  const { ctx } = c
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, '#1b2e5c'); g.addColorStop(1, NAVY)
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
  const text = (t, x, y, size, weight, color, align = 'center') => { ctx.textAlign = align; ctx.font = `${weight} ${size}px ${FONT}`; ctx.fillStyle = color; ctx.fillText(t, x, y) }
  // The logo: the shield, then Badge in white and Fit in gold, centred together.
  ctx.font = `800 64px ${FONT}`
  const wb = ctx.measureText('Badge').width, wf = ctx.measureText('Fit').width
  const sh = 74, sw = sh * 48 / 46, gap = 20, lw = sw + gap + wb + wf, lx = W / 2 - lw / 2
  ctx.save()
  const s = sh / 46; ctx.translate(lx - 6 * s, 70); ctx.scale(s, s)
  ctx.lineJoin = 'round'; ctx.lineWidth = 2.6; ctx.strokeStyle = GOLD; ctx.fillStyle = '#0d1b33'
  const shield = new Path2D('M24 3 41 9v13c0 11-7.3 19.2-17 23C14.3 41.2 7 33 7 22V9z')
  ctx.fill(shield); ctx.stroke(shield)
  ctx.fillStyle = GOLD; ctx.fill(new Path2D('M24 12.5l3.1 6.4 7 .9-5.1 4.9 1.3 6.9L24 28.3l-6.3 3.3 1.3-6.9-5.1-4.9 7-.9z'))
  ctx.restore()
  text('Badge', lx + sw + gap, 132, 64, 800, '#fff', 'left')
  text('Fit', lx + sw + gap + wb, 132, 64, 800, GOLD, 'left')
  text(model.rank ? `${model.head}  ·  ${model.rank}`.toUpperCase() : model.head.toUpperCase(), W / 2, 250, 44, 800, GOLD)
  // The ring: gold for the share of the way to every mark, the count in the middle.
  const cx = W / 2, cy = 520, R = 190
  ctx.lineCap = 'round'; ctx.lineWidth = 30
  ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke()
  if (model.pct > 0) { ctx.strokeStyle = GOLD; ctx.beginPath(); ctx.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * model.pct / 100); ctx.stroke() }
  ctx.font = `800 180px ${FONT}`
  const ws = ctx.measureText(model.score).width
  ctx.font = `700 80px ${FONT}`
  const wt = ctx.measureText('/' + model.total).width
  const x0 = cx - (ws + wt) / 2
  text(model.score, x0, cy + 62, 180, 800, '#fff', 'left')
  text('/' + model.total, x0 + ws, cy + 62, 80, 700, 'rgba(255,255,255,.7)', 'left')
  text(model.line, W / 2, 800, 48, 700, '#fff')
  text(model.cta, W / 2, 920, 52, 800, GOLD)
  text(model.foot, W / 2, 990, 40, 600, 'rgba(255,255,255,.75)')
  return toPng(c.canvas)
}

/** Makes the PCT Lite card and opens the phone's share sheet with it. */
export async function shareLiteResults(ready, toast, rank = null) {
  const blob = await liteCardImage(liteCardModel(ready, rank))
  if (!blob) { toast?.('Could not make the picture on this device.'); return false }
  return shareImage(blob, 'badgefit-pct-lite.png', 'My PCT Lite score', toast)
}
