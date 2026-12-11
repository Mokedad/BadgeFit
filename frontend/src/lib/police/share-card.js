// The BadgeFit share card: a picture of a finished session for a story or a message, made on the
// phone and handed to the phone's own share sheet (Instagram, Messages, WhatsApp, anything there).
// No account is linked and nothing is uploaded by BadgeFit. It carries no map and no place: what
// the session was, how long, and the countdown to the test.
import { makeCanvas, toPng, shareImage } from '../share-image.js'
import { BRAND } from './brand.js'
import { SHORT, shownValue } from './ready-ring.js'

/** The card's words, from a finished session. Pure. */
export function cardModel({ title, minutes = null, km = null, daysToTest = null, testName = 'PCT', week = null, weeks = null } = {}) {
  const facts = []
  if (minutes > 0) facts.push(`${Math.round(minutes)} min`)
  if (km > 0) facts.push(`${Math.round(km * 10) / 10} km`)
  const name = String(testName || 'PCT').trim() || 'PCT'
  return {
    head: 'Session done',
    title: String(title || 'Training').trim().slice(0, 60),
    facts: facts.join('  ·  '),
    count: daysToTest != null && daysToTest >= 0 ? String(daysToTest) : null,
    countLabel: daysToTest === 0 ? `${name} today` : daysToTest === 1 ? `day to my ${name}` : `days to my ${name}`,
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


// PCT Lite's results card: the score on the board (how many pass marks reached), each test's
// latest number with a tick at the mark, and where to get the app. It goes out through the
// phone's own share sheet, so the person picks Facebook, a group, a chat or nothing at all;
// BadgeFit posts nothing itself. No name, place or date of birth is on it.
const LITE_UNIT = { kg: ' kg', s: ' s', cm: ' cm' }

/** The words of the PCT Lite card, from readiness() (standards.js). Pure. */
export function liteCardModel(ready) {
  const rows = (ready?.rows || []).map(({ std, latest, ev }) => ({
    name: SHORT[std.id] || String(std.name || '').replace(/ \(.*\)$/, ''),
    value: latest ? shownValue(std.id, latest.v) + (LITE_UNIT[std.unit] || '') : '–',
    pass: !!ev?.pass,
    tried: !!latest,
  }))
  const passed = ready?.passed || 0, total = ready?.total || rows.length
  return {
    head: 'PCT Lite',
    score: String(passed),
    total: String(total),
    pct: Math.max(0, Math.min(100, Math.round(ready?.pct || 0))),
    line: total && passed === total ? 'Every pass mark reached' : `${passed} of ${total} pass marks reached`,
    rows,
    ready: rows.some(r => r.tried),
    cta: 'Try PCT Lite free',
    foot: BRAND.site || 'badgefit.com.au',
  }
}

/** The PCT Lite card as a PNG (1080 × 1920, a story), or null where there is no canvas. */
export async function liteCardImage(model) {
  const W = 1080, H = 1920
  const c = makeCanvas(W, H, FONT)
  if (!c) return null
  const { ctx } = c
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, '#1b2e5c'); g.addColorStop(1, NAVY)
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
  // The shield and the name, smaller than on the session card: the score is the picture here.
  ctx.save()
  const s = 3.4; ctx.translate(W / 2 - 24 * s, 110); ctx.scale(s, s)
  ctx.lineJoin = 'round'; ctx.lineWidth = 2.6; ctx.strokeStyle = GOLD; ctx.fillStyle = '#0d1b33'
  const shield = new Path2D('M24 3 41 9v13c0 11-7.3 19.2-17 23C14.3 41.2 7 33 7 22V9z')
  ctx.fill(shield); ctx.stroke(shield)
  ctx.fillStyle = GOLD; ctx.fill(new Path2D('M24 12.5l3.1 6.4 7 .9-5.1 4.9 1.3 6.9L24 28.3l-6.3 3.3 1.3-6.9-5.1-4.9 7-.9z'))
  ctx.restore()
  ctx.font = `800 72px ${FONT}`
  const wb = ctx.measureText('Badge').width, wf = ctx.measureText('Fit').width
  ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.fillText('Badge', W / 2 - (wb + wf) / 2, 370)
  ctx.fillStyle = GOLD; ctx.fillText('Fit', W / 2 - (wb + wf) / 2 + wb, 370)
  ctx.textAlign = 'center'
  const text = (t, x, y, size, weight, color, align = 'center') => { ctx.textAlign = align; ctx.font = `${weight} ${size}px ${FONT}`; ctx.fillStyle = color; ctx.fillText(t, x, y) }
  text(model.head.toUpperCase(), W / 2, 470, 48, 800, GOLD)
  // The ring: gold for the share of the way to every mark, the count in the middle.
  const cx = W / 2, cy = 760, R = 210
  ctx.lineCap = 'round'; ctx.lineWidth = 34
  ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke()
  if (model.pct > 0) { ctx.strokeStyle = GOLD; ctx.beginPath(); ctx.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * model.pct / 100); ctx.stroke() }
  ctx.font = `800 200px ${FONT}`
  const ws = ctx.measureText(model.score).width
  ctx.font = `700 90px ${FONT}`
  const wt = ctx.measureText('/' + model.total).width
  const x0 = cx - (ws + wt) / 2
  text(model.score, x0, cy + 70, 200, 800, '#fff', 'left')
  text('/' + model.total, x0 + ws, cy + 70, 90, 700, 'rgba(255,255,255,.7)', 'left')
  text(model.line, W / 2, 1060, 52, 700, '#fff')
  // One row per test: the name, the number, a gold tick at the mark.
  const rows = model.rows.slice(0, 6)
  const top = 1150, step = 92, left = 150, right = W - 150
  rows.forEach((r, i) => {
    const y = top + i * step
    if (i) { ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fillRect(left, y - 62, right - left, 2) }
    text(r.name, left, y, 50, 600, r.tried ? '#fff' : 'rgba(255,255,255,.5)', 'left')
    text(r.value, right - 76, y, 50, 800, r.pass ? GOLD : r.tried ? '#fff' : 'rgba(255,255,255,.5)', 'right')
    ctx.beginPath(); ctx.arc(right - 22, y - 17, 22, 0, Math.PI * 2)
    if (r.pass) {
      ctx.fillStyle = GOLD; ctx.fill()
      ctx.strokeStyle = NAVY; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.lineJoin = 'round'
      ctx.beginPath(); ctx.moveTo(right - 33, y - 17); ctx.lineTo(right - 25, y - 9); ctx.lineTo(right - 11, y - 26); ctx.stroke()
    } else { ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 4; ctx.stroke() }
  })
  text(model.cta, W / 2, 1772, 50, 800, GOLD)
  text(model.foot, W / 2, 1846, 44, 600, 'rgba(255,255,255,.75)')
  return toPng(c.canvas)
}

/** Makes the PCT Lite card and opens the phone's share sheet with it. */
export async function shareLiteResults(ready, toast) {
  const blob = await liteCardImage(liteCardModel(ready))
  if (!blob) { toast?.('Could not make the picture on this device.'); return false }
  return shareImage(blob, 'badgefit-pct-lite.png', 'My PCT Lite results', toast)
}
