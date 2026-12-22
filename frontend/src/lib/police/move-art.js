// BadgeFit's own moving exercise pictures: Hayden in training kit doing each lift of the plan, drawn
// here from a pose (a small skeleton in a 200 x 200 box), so nothing is traced or copied from any
// other set of exercise pictures. A move is a list of key poses; moveArt(id, t) gives the drawing at
// any moment between them, so the same data makes the still thumbnail and the moving picture.
//
// A side-on pose:  h [x, y] the hip; a how far the body leans (0 upright, 90 face down, -90 on the
// back); hd the head's own tilt; H and h2 the near and far hand [x, y]; F and f2 the near and far
// ankle [x, y]; eb, eb2, kb, kb2 which way each elbow and knee bends; toe, toe2 the foot's angle.
// Hands and feet are placed and the elbows and knees follow (two-bone reach), so limbs keep their
// length in every frame. A front-on move (view 'front') is drawn mirrored from one side.
// The muscles a move works are tinted, the way a coach would point at them.

const L = { torso: 43, neck: 6, head: 11.5, up: 22, fore: 21, thigh: 33, shin: 32, foot: 12 }
const C = {
  skin: ['#c9865c', '#efbd95'], skinF: ['#a96f4b', '#c99267'], shirt: ['#5f8fcb', '#9cc6f4'], shirtF: ['#4d78ad', '#6f9bd0'],
  short: ['#141d33', '#2b3a5f'], shortF: ['#0f1626', '#1c2740'], shoe: ['#c5ccd8', '#ffffff'], shoeF: ['#98a1b1', '#c3cad6'],
  work: '#f0573a', iron: '#1c2436', iron2: '#3a465f', steel: '#aab4c5', pad: '#25304a', pad2: '#3c4a6b', gold: '#ffc629', line: '#8d98ab',
}
const FLOOR = 184
const rad = d => d * Math.PI / 180
const n1 = v => Math.round(v * 10) / 10
const mix = (a, b, t) => a + (b - a) * t
const mix2 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)]
const add = (p, x, y) => [p[0] + x, p[1] + y]
const along = (p, q, t) => mix2(p, q, t)

/** The joint between two bones reaching from a to b, bending to one side or the other. */
export function reach(a, b, l1, l2, side = 1) {
  let dx = b[0] - a[0], dy = b[1] - a[1]
  let d = Math.hypot(dx, dy) || 0.001
  const max = (l1 + l2) * 0.999
  let end = b
  if (d > max) { end = [a[0] + dx / d * max, a[1] + dy / d * max]; dx = end[0] - a[0]; dy = end[1] - a[1]; d = max }
  if (d < Math.abs(l1 - l2) + 0.5) d = Math.abs(l1 - l2) + 0.5
  const m = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
  const h = Math.sqrt(Math.max(0, l1 * l1 - m * m)) * side
  const ux = dx / d, uy = dy / d
  return { mid: [a[0] + ux * m - uy * h, a[1] + uy * m + ux * h], end }
}

// --- drawing ---------------------------------------------------------------------------------
const seg = (a, b, ra, rb) => {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 0.001
  const nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d
  return `M${n1(a[0] + nx * ra)} ${n1(a[1] + ny * ra)}A${ra} ${ra} 0 0 1 ${n1(a[0] - nx * ra)} ${n1(a[1] - ny * ra)}L${n1(b[0] - nx * rb)} ${n1(b[1] - ny * rb)}A${rb} ${rb} 0 0 1 ${n1(b[0] + nx * rb)} ${n1(b[1] + ny * rb)}Z`
}
const p = (d, fill, extra = '') => `<path d="${d}" fill="${fill}"${extra}/>`
// A round limb: the dark side, then the lit side a little up and to the left.
const limb = (a, b, ra, rb, tone) => p(seg(a, b, ra, rb), tone[0])
  + p(seg(add(a, -ra * 0.16, -ra * 0.2), add(b, -rb * 0.16, -rb * 0.2), n1(ra * 0.76), n1(rb * 0.76)), tone[1])
const rect = (x, y, w, h, r, fill, extra = '') => `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" rx="${r}" fill="${fill}"${extra}/>`
const line = (a, b, w, col, extra = '') => `<path d="M${n1(a[0])} ${n1(a[1])}L${n1(b[0])} ${n1(b[1])}" stroke="${col}" stroke-width="${w}" stroke-linecap="round" fill="none"${extra}/>`
const plate = (c, r = 15) => `<circle cx="${n1(c[0])}" cy="${n1(c[1])}" r="${r}" fill="${C.iron}"/><circle cx="${n1(c[0])}" cy="${n1(c[1])}" r="${n1(r * 0.72)}" fill="none" stroke="${C.iron2}" stroke-width="${n1(r * 0.16)}"/><circle cx="${n1(c[0])}" cy="${n1(c[1])}" r="${n1(r * 0.24)}" fill="${C.steel}"/>`
// A dumbbell end on (side view) or lengthways (front view, or held upright).
const bell = (c, ang = 0) => `<g transform="translate(${n1(c[0])} ${n1(c[1])}) rotate(${ang})"><rect x="-9" y="-1.8" width="18" height="3.6" rx="1.6" fill="${C.steel}"/><rect x="-13" y="-6.5" width="6" height="13" rx="2" fill="${C.iron}"/><rect x="7" y="-6.5" width="6" height="13" rx="2" fill="${C.iron}"/><rect x="-12" y="-5.4" width="1.8" height="10.8" rx=".9" fill="${C.iron2}"/><rect x="8" y="-5.4" width="1.8" height="10.8" rx=".9" fill="${C.iron2}"/></g>`
const kettle = (c, ang = 0) => `<g transform="translate(${n1(c[0])} ${n1(c[1])}) rotate(${ang})"><path d="M-6 7C-7-3 7-3 6 7" fill="none" stroke="${C.iron}" stroke-width="3.4"/><circle cy="13" r="9.5" fill="${C.iron}"/><circle cx="-2.6" cy="10.4" r="3.4" fill="${C.iron2}"/></g>`
const star = (c, r = 3.2) => `<circle cx="${n1(c[0])}" cy="${n1(c[1])}" r="${r}" fill="#16305c"/><path transform="translate(${n1(c[0])} ${n1(c[1])}) scale(${n1(r / 3.4)})" d="M0-2.5l.75 1.5 1.7.25-1.2 1.2.3 1.7L0 1.3l-1.55.85.3-1.7-1.2-1.2 1.7-.25z" fill="${C.gold}"/>`

function headSide(c, a) {
  return `<g transform="translate(${n1(c[0])} ${n1(c[1])}) rotate(${n1(a)})"><ellipse rx="10" ry="11.4" fill="${C.skin[0]}"/><ellipse cx="-.6" cy="-1" rx="9.2" ry="10.2" fill="${C.skin[1]}"/>`
    + `<ellipse cx="10" cy="2" rx="2" ry="2.3" fill="${C.skin[1]}"/>`
    + '<path d="M9-4.5C8.5-12.500 1-14-4-12.300-11-10-12.300-2-9.600 4.600-8.600 5.600-6.800 4.600-6.600 2.600-6.400-1-5-3-1.500-3.200 3-3.400 6.500-5.500 9-4.500Z" fill="#3b2618"/><path d="M-1-11.800C3-13 7-10.500 8.300-6.500" fill="none" stroke="#5b3b26" stroke-width="1.600" stroke-linecap="round"/>'
    + `<ellipse cx="-3.400" cy="1.600" rx="2.200" ry="3" fill="${C.skin[0]}"/><circle cx="5.600" cy="0" r="1.350" fill="#1b1410"/><path d="M4 6.300Q6.400 7.200 8 5.600" fill="none" stroke="#8a4a35" stroke-width="1.300" stroke-linecap="round"/></g>`
}
const headFront = c => `<g transform="translate(${n1(c[0])} ${n1(c[1])})"><ellipse cx="-10" cy="1.500" rx="2" ry="3" fill="${C.skin[0]}"/><ellipse cx="10" cy="1.500" rx="2" ry="3" fill="${C.skin[0]}"/><ellipse rx="10" ry="11.400" fill="${C.skin[0]}"/><ellipse cx="-.6" cy="-.9" rx="9.300" ry="10.300" fill="${C.skin[1]}"/>`
  + '<path d="M-10 0C-11.500-9-6-13.500 1-13 8-12.800 11-7.500 10 0 9.200-3.500 8-5.500 5.500-6.200 2-5 -4-5.300-6.500-6.500-8.500-5-9.500-3-10 0Z" fill="#3b2618"/>'
  + '<circle cx="-3.700" cy="1" r="1.350" fill="#1b1410"/><circle cx="3.700" cy="1" r="1.350" fill="#1b1410"/><path d="M-3 6.200Q0 8 3 6.200" fill="none" stroke="#8a4a35" stroke-width="1.300" stroke-linecap="round"/></g>'

const tint = (a, b, ra, rb, from, to, off) => {
  const s = along(a, b, from), e = along(a, b, to), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  const nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d, r = mix(ra, rb, (from + to) / 2)
  return p(seg(add(s, nx * r * off, ny * r * off), add(e, nx * r * off, ny * r * off), n1(r * 0.5), n1(r * 0.42)), C.work, ' opacity=".82"')
}

/** Every joint of a side-on pose. */
export function joints(k) {
  const up = [Math.sin(rad(k.a)), -Math.cos(rad(k.a))]
  const hip = k.h, sho = add(hip, up[0] * L.torso, up[1] * L.torso)
  const ha = k.a + (k.hd || 0), hu = [Math.sin(rad(ha)), -Math.cos(rad(ha))]
  const head = add(sho, hu[0] * (L.neck + L.head), hu[1] * (L.neck + L.head))
  const arm = (s, t, side) => { const r = reach(s, t, L.up, L.fore, side); return { sho: s, elb: r.mid, wri: r.end } }
  const leg = (s, t, side) => { const r = reach(s, t, L.thigh, L.shin, side); return { hip: s, kne: r.mid, ank: r.end } }
  const near = arm(sho, k.H, k.eb ?? 1), far = arm(add(sho, 3, -1), k.h2 || add(k.H, 5, -2), k.eb2 ?? k.eb ?? 1)
  const nl = leg(hip, k.F, k.kb ?? -1), fl = leg(add(hip, 3, -1), k.f2 || add(k.F, 6, -2), k.kb2 ?? k.kb ?? -1)
  const foot = (an, ang) => ({ heel: add(an, Math.cos(rad(ang)) * -3 - Math.sin(rad(ang)) * 3.500, Math.sin(rad(ang)) * -3 + Math.cos(rad(ang)) * 3.500), toe: add(an, Math.cos(rad(ang)) * L.foot - Math.sin(rad(ang)) * 4, Math.sin(rad(ang)) * L.foot + Math.cos(rad(ang)) * 4) })
  return { hip, sho, head, ha, near, far, nl, fl, nf: foot(nl.ank, k.toe || 0), ff: foot(fl.ank, k.toe2 ?? k.toe ?? 0), up }
}

function side(k, m) {
  const j = joints(k), w = new Set(m.work || [])
  const legOf = (l, f, far) => {
    const sk = far ? C.skinF : C.skin, sh = far ? C.shortF : C.short, so = far ? C.shoeF : C.shoe
    return limb(l.kne, l.ank, 6.400, 4, sk) + limb(along(l.kne, l.ank, 0.1), along(l.kne, l.ank, 0.5), 5.800, 6, sk)
      + (w.has('calf') && !far ? tint(l.kne, l.ank, 6, 5, 0.12, 0.5, 0.5) : '')
      + limb(l.hip, l.kne, 9.800, 6.600, sk)
      + (w.has('quad') ? tint(l.hip, l.kne, 9.800, 6.600, 0.62, 0.92, -0.35) : '') + (w.has('ham') ? tint(l.hip, l.kne, 9.800, 6.600, 0.62, 0.92, 0.35) : '')
      + limb(l.hip, along(l.hip, l.kne, 0.56), 10.600, 9.200, sh)
      + (w.has('quad') && !far ? tint(l.hip, l.kne, 10, 8, 0.2, 0.55, -0.4) : '') + (w.has('ham') && !far ? tint(l.hip, l.kne, 10, 8, 0.2, 0.55, 0.45) : '')
      + limb(along(l.kne, l.ank, 0.88), l.ank, 4.400, 4.200, so) + limb(f.heel, f.toe, 4.300, 3.300, so)
      + line(add(f.heel, 0, 3.600), add(f.toe, 1, 3), 1.500, far ? '#7d8798' : C.gold)
  }
  const armOf = (r, far) => {
    const sk = far ? C.skinF : C.skin, sh = far ? C.shirtF : C.shirt
    return limb(r.sho, r.elb, 6.200, 4.700, sk) + limb(r.elb, r.wri, 4.900, 3.200, sk) + `<circle cx="${n1(r.wri[0])}" cy="${n1(r.wri[1])}" r="4.100" fill="${sk[1]}"/>`
      + limb(r.sho, along(r.sho, r.elb, 0.5), 7.400, 6.200, sh)
      + (w.has('sh') && !far ? p(seg(add(r.sho, -1, -2), along(r.sho, r.elb, 0.18), 5, 4.200), C.work, ' opacity=".85"') : '')
      + (w.has('bi') && !far ? tint(r.sho, r.elb, 6.500, 5, 0.45, 0.92, -0.35 * (k.eb ?? 1)) : '')
      + (w.has('tri') && !far ? tint(r.sho, r.elb, 6.500, 5, 0.3, 0.9, 0.35 * (k.eb ?? 1)) : '')
      + (w.has('fore') && !far ? tint(r.elb, r.wri, 5, 3.600, 0.1, 0.65, 0.2) : '')
      + (!far ? star(along(r.sho, r.elb, 0.22)) : '')
  }
  const eq = m.eq ? m.eq(j, k) : {}
  const chestDir = 1
  return (eq.back || '') + armOf(j.far, true) + legOf(j.fl, j.ff, true) + (eq.mid || '')
    + limb(along(j.sho, j.head, 0.1), along(j.sho, j.head, 0.6), 5, 4.800, C.skin)
    + limb(j.hip, along(j.hip, j.sho, 0.3), 10.200, 10.600, C.short)
    + limb(j.sho, along(j.sho, j.hip, 0.86), 11.200, 10.300, C.shirt)
    + (w.has('chest') ? tint(j.sho, j.hip, 11.500, 10, 0.06, 0.42, -0.42 * chestDir) : '')
    + (w.has('abs') ? tint(j.sho, j.hip, 11, 10, 0.5, 0.86, -0.42) : '')
    + (w.has('back') ? tint(j.sho, j.hip, 11.500, 10, 0.05, 0.6, 0.45) : '')
    + (w.has('glute') ? p(seg(add(j.hip, -j.up[1] * -4.500 + j.up[0] * 1, j.up[0] * -4.500), add(j.hip, -j.up[1] * -4.500 - j.up[0] * 5, j.up[0] * -4.500 - j.up[1] * 5), 5.600, 5), C.work, ' opacity=".8"') : '')
    + headSide(j.head, j.ha) + legOf(j.nl, j.nf, false) + (eq.under || '') + armOf(j.near, false) + (eq.front || '')
}

// Front on: one side given (x to the right of the middle), the other mirrored. y: the shoulder line.
function front(k, m) {
  const w = new Set(m.work || []), cx = 100, sy = k.y, hy = sy + 41
  const eq = m.eq ? m.eq(k) : {}
  let out = eq.back || ''
  for (const s of [-1, 1]) {
    const hip = [cx + s * 7, hy], an = [cx + s * k.F[0], k.F[1]]
    const l = k.seat ? { kne: [cx + s * 17, hy + 12], ank: an } : (() => { const r = reach(hip, an, L.thigh, L.shin, -s); return { kne: r.mid, ank: r.end } })()
    out += limb(l.kne, l.ank, 6.600, 4.200, C.skin) + limb(hip, l.kne, 9.400, 6.800, C.skin) + limb(hip, along(hip, l.kne, k.seat ? 0.8 : 0.56), 10, 9, C.short)
      + limb(add(l.ank, 0, 2), add(l.ank, s * 3, 6), 4.600, 4.400, C.shoe)
  }
  out += limb([cx, sy - 8], [cx, sy - 2], 5, 5.400, C.skin)
    + p(`M${cx - 15} ${n1(sy - 1)}Q${cx - 13} ${n1(sy - 6)} ${cx - 5} ${n1(sy - 6)}H${cx + 5}Q${cx + 13} ${n1(sy - 6)} ${cx + 15} ${n1(sy - 1)}L${cx + 11} ${n1(hy)}Q${cx} ${n1(hy + 5)} ${cx - 11} ${n1(hy)}Z`, C.shirt[0])
    + p(`M${cx - 14} ${n1(sy - 1)}Q${cx - 12} ${n1(sy - 5)} ${cx - 5} ${n1(sy - 5)}H${cx + 3}Q${cx + 9} ${n1(sy - 5)} ${cx + 10} ${n1(sy)}L${cx + 6} ${n1(hy - 1)}Q${cx - 2} ${n1(hy + 3)} ${cx - 10} ${n1(hy - 1)}Z`, C.shirt[1])
    + `<path d="M${cx - 10.500} ${n1(hy - 1)}Q${cx} ${n1(hy + 4)} ${cx + 10.500} ${n1(hy - 1)}" stroke="${C.short[0]}" stroke-width="3" fill="none"/>`
  if (w.has('chest')) for (const s of [-1, 1]) out += `<ellipse cx="${cx + s * 6}" cy="${n1(sy + 6)}" rx="5.500" ry="4.600" fill="${C.work}" opacity=".8"/>`
  if (w.has('back')) for (const s of [-1, 1]) out += p(`M${cx + s * 12} ${n1(sy + 6)}Q${cx + s * 12} ${n1(sy + 18)} ${cx + s * 7} ${n1(sy + 26)}Q${cx + s * 5} ${n1(sy + 14)} ${cx + s * 12} ${n1(sy + 6)}Z`, C.work, ' opacity=".85"')
  out += headFront([cx, sy - 20]) + (eq.mid || '')
  for (const s of [-1, 1]) {
    const sh = [cx + s * 15, sy + 1], r = reach(sh, [cx + s * k.H[0], k.H[1]], L.up, L.fore, s * (k.eb ?? 1))
    out += limb(sh, r.mid, 6.200, 4.700, C.skin) + limb(r.mid, r.end, 4.900, 3.200, C.skin) + limb(sh, along(sh, r.mid, 0.5), 7.200, 6.200, C.shirt)
      + (w.has('sh') ? p(seg(add(sh, 0, -2), along(sh, r.mid, 0.2), 5, 4.200), C.work, ' opacity=".85"') : '')
      + (s > 0 ? star(along(sh, r.mid, 0.26)) : '')
      + `<circle cx="${n1(r.end[0])}" cy="${n1(r.end[1])}" r="4.100" fill="${C.skin[1]}"/>`
  }
  return out + (eq.front || '')
}

// --- the kit around the figure -----------------------------------------------------------------
const bench = (x1, x2, y) => rect(x1 + 10, y + 4, 5, FLOOR - y - 4, 1, C.pad) + rect(x2 - 16, y + 4, 5, FLOOR - y - 4, 1, C.pad) + rect(x1, y, x2 - x1, 8, 3.500, C.pad) + rect(x1 + 2, y + 1, x2 - x1 - 4, 2.600, 1.300, C.pad2)
const column = x => rect(x, 18, 9, FLOOR - 18, 2, C.pad) + rect(x + 2, 20, 2, FLOOR - 24, 1, C.pad2) + rect(x - 6, FLOOR - 6, 22, 6, 2, C.pad)
const topBar = (y, x1 = 40, x2 = 160) => rect(x1 + 4, y, 5, FLOOR - y, 1, C.pad) + rect(x2 - 9, y, 5, FLOOR - y, 1, C.pad) + rect(x1, y - 2, x2 - x1, 5, 2.500, C.steel)
const mid = j => [(j.near.wri[0] + j.far.wri[0]) / 2, (j.near.wri[1] + j.far.wri[1]) / 2]
const barHands = r => j => ({ under: line(add(j.near.wri, -1, 0), add(j.far.wri, 3, -1), 3.400, C.steel), back: plate(add(mid(j), 3, -1), r) })
const barFront = r => j => ({ front: plate(mid(j), r), back: '' })
const bells = (ang = 0) => j => ({ back: bell(j.far.wri, ang), front: bell(j.near.wri, ang) })
const join = (...f) => (j, k) => f.reduce((o, x) => { const y = x(j, k); for (const n in y) o[n] = (o[n] || '') + y[n]; return o }, {})
const still = s => () => ({ back: s })

// --- the moves ---------------------------------------------------------------------------------
const STAND = { h: [96, 114], a: 0, F: [94, 178], f2: [100, 177], kb: -1, eb: 1 }
const run = (lean, hi, arm = 1) => {
  // A stride: four poses, near leg through, over, back and up; arms swing against the legs.
  const f = [[126, 168, -18], [96, 178, 0], [62, 166, 48], [84, 150, 30]]
  const g = [[60, 164, 50], [82, 148, 32], [126, 166, -18], [98, 177, 0]]
  const ha = [[78, 112], [92, 116], [122, 96], [104, 112]], hb = [[122, 95], [104, 110], [78, 110], [92, 114]]
  return [0, 1, 2, 3].map(i => ({ h: [96, i % 2 ? 112 : 109], a: lean, F: [f[i][0], f[i][1] - (i === 3 ? hi : 0)], toe: f[i][2], f2: [g[i][0], g[i][1] - (i === 1 ? hi : 0)], toe2: g[i][2],
    H: [96 + (ha[i][0] - 96) * arm, ha[i][1]], h2: [96 + (hb[i][0] - 96) * arm, hb[i][1]], eb: 1, eb2: 1, kb: -1 }))
}
const walk = (y = 0) => [
  { h: [96, 114 - y], a: 3, F: [116, 176 - y], toe: -14, f2: [78, 174 - y], toe2: 26, H: [84, 126 - y], h2: [112, 122 - y], eb: 1 },
  { h: [96, 113 - y], a: 3, F: [97, 178 - y], toe: 0, f2: [92, 168 - y], toe2: 20, H: [97, 128 - y], h2: [100, 126 - y], eb: 1 },
  { h: [96, 114 - y], a: 3, F: [78, 174 - y], toe: 26, f2: [116, 176 - y], toe2: -14, H: [112, 122 - y], h2: [84, 126 - y], eb: 1 },
  { h: [96, 113 - y], a: 3, F: [92, 168 - y], toe: 20, f2: [97, 178 - y], toe2: 0, H: [100, 126 - y], h2: [97, 128 - y], eb: 1 },
]
const squat = (hands, deep = 151) => [{ h: [94, 115], a: 4, F: [96, 178], H: hands[0], eb: hands[2] ?? 1, kb: -1 }, { h: [74, deep], a: 36, hd: -26, F: [96, 178], H: hands[1], eb: hands[2] ?? 1, kb: -1 }]
const lie = (H0, H1) => [H0, H1].map(H => ({ h: [112, 128], a: -90, F: [140, 178], f2: [146, 176], H, h2: add(H, 5, -2), eb: 1, kb: -1 }))
const pushA = { h: [99, 153], a: 73, hd: -14, F: [38, 173], f2: [42, 172], toe: 62, H: [141, 180], h2: [147, 178], eb: 1, kb: 1 }
const pushB = { h: [100, 168], a: 86, hd: -20, F: [38, 174], f2: [42, 173], toe: 62, H: [141, 180], h2: [147, 178], eb: 1, kb: 1 }
const hinge = (H, a = 60, h = [74, 126]) => ({ h, a, hd: -28, F: [92, 178], H, eb: 1, kb: -1 })

export const MOVES = {
  squat: { box: [50, 40, 126], work: ['quad', 'glute'], key: 0.85, k: squat([[107, 76, 0], [113, 121, 0], 1]),
    eq: j => { const c = add(j.sho, j.up[1] * 9 + j.up[0] * 5, -j.up[0] * 9 + j.up[1] * 5); return { back: plate(c, 17) + line(c, add(c, 5, -1), 4, C.steel) } } },
  airsquat: { work: ['quad', 'glute'], key: 0.9, k: squat([[108, 112], [134, 112]]) },
  goblet: { work: ['quad', 'glute'], key: 0.85, k: squat([[112, 88], [118, 124]]), eq: j => ({ front: bell(add(j.near.wri, 2, 5), 90) }) },
  bench: { box: [30, 64, 150], work: ['chest', 'tri'], key: 0.15, k: lie([74, 87], [80, 113]), eq: join(still(bench(36, 128, 138)), barHands(16)) },
  dbbench: { work: ['chest', 'tri'], key: 0.15, k: lie([74, 87], [80, 113]), eq: join(still(bench(36, 128, 138)), bells(0)) },
  incline: { work: ['chest', 'sh'], key: 0.15, k: [[80, 78], [92, 106]].map(H => ({ h: [102, 148], a: -48, F: [138, 178], H, h2: add(H, 5, -2), eb: 1, kb: -1 })),
    eq: join(still(`<path d="M57 118L100 160L130 160" stroke="${C.pad}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none"/>` + rect(96, 160, 5, 24, 1, C.pad) + rect(72, 136, 5, 48, 1, C.pad)), bells(0)) },
  incbar: { work: ['chest', 'sh'], key: 0.15, k: [[80, 78], [92, 106]].map(H => ({ h: [102, 148], a: -48, F: [138, 178], H, h2: add(H, 5, -2), eb: 1, kb: -1 })),
    eq: join(still(`<path d="M57 118L100 160L130 160" stroke="${C.pad}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none"/>` + rect(96, 160, 5, 24, 1, C.pad) + rect(72, 136, 5, 48, 1, C.pad)), barHands(15)) },
  press: { view: 'front', work: ['sh'], key: 0.2, k: [{ y: 72, H: [17, 31], F: [12, 177], eb: 1 }, { y: 72, H: [30, 66], F: [12, 177], eb: 1 }], eq: k => ({ front: bell([100 - k.H[0], k.H[1]]) + bell([100 + k.H[0], k.H[1]]) }) },
  seatpress: { view: 'front', work: ['sh'], key: 0.2, k: [{ y: 92, H: [18, 52], F: [18, 176], eb: 1, seat: 1 }, { y: 92, H: [30, 86], F: [18, 176], eb: 1, seat: 1 }],
    eq: k => ({ back: rect(82, 88, 36, 52, 5, C.pad) + rect(76, 138, 48, 9, 4, C.pad) + rect(94, 146, 12, 38, 2, C.pad), front: bell([100 - k.H[0], k.H[1]]) + bell([100 + k.H[0], k.H[1]]) }) },
  pushpress: { box: [32, 20, 168], view: 'front', work: ['sh', 'quad'], key: 0.2, k: [{ y: 72, H: [23, 33], F: [12, 177], eb: 1 }, { y: 77, H: [24, 72], F: [12, 177], eb: 1 }],
    eq: k => ({ front: rect(34, k.H[1] - 1.700, 132, 3.400, 1.700, C.steel) + rect(38, k.H[1] - 14, 7, 28, 2.500, C.iron) + rect(47, k.H[1] - 10, 5, 20, 2, C.iron2) + rect(155, k.H[1] - 14, 7, 28, 2.500, C.iron) + rect(148, k.H[1] - 10, 5, 20, 2, C.iron2) }) },
  lateral: { view: 'front', work: ['sh'], key: 0.85, k: [{ y: 72, H: [22, 112], F: [10, 177], eb: -1 }, { y: 72, H: [56, 73], F: [10, 177], eb: -1 }], eq: k => { const a = k.H[0] > 40 ? 90 : 70; return { front: bell([100 - k.H[0], k.H[1]], a) + bell([100 + k.H[0], k.H[1]], -a) } } },
  pulldown: { box: [54, 6, 146], view: 'front', work: ['back'], key: 0.8, k: [{ y: 96, H: [38, 46], F: [18, 176], eb: 1, seat: 1 }, { y: 96, H: [36, 84], F: [18, 176], eb: 1, seat: 1 }],
    eq: k => ({ back: line([100, 12], [100, k.H[1] - 2], 1.800, C.line) + rect(60, 8, 80, 7, 3, C.pad) + rect(76, 138, 48, 9, 4, C.pad) + rect(94, 146, 12, 38, 2, C.pad), mid: line([62, k.H[1] + 5], [70, k.H[1]], 3.600, C.steel) + line([70, k.H[1]], [130, k.H[1]], 3.600, C.steel) + line([130, k.H[1]], [138, k.H[1] + 5], 3.600, C.steel) }) },
  pullup: { box: [38, 26, 162], view: 'front', work: ['back'], key: 0.8, k: [{ y: 71, H: [27, 31], F: [7, 176], eb: 1 }, { y: 47, H: [27, 31], F: [7, 152], eb: 1 }], eq: () => ({ back: topBar(29) }) },
  dbrow: { box: [36, 60, 172], work: ['back', 'bi'], key: 0.85, k: [[104, 146], [92, 118]].map(H => ({ h: [66, 116], a: 74, hd: -24, F: [58, 178], f2: [86, 178], H, h2: [120, 134], eb: 1, eb2: 1, kb: -1 })), eq: join(still(bench(94, 172, 138)), j => ({ front: bell(j.near.wri) })) },
  bentrow: { work: ['back'], key: 0.85, k: [hinge([110, 142], 64, [70, 120]), hinge([94, 118], 64, [70, 120])], eq: barHands(17) },
  pushup: { work: ['chest', 'tri'], key: 0.12, k: [pushA, pushB] },
  legraise: { box: [36, 20, 172], work: ['abs'], key: 0.8, k: [{ h: [98, 110], a: 0, F: [98, 174], f2: [102, 173], toe: 40, H: [102, 26], eb: 1, kb: -1 }, { h: [104, 108], a: -10, F: [164, 98], f2: [167, 98], toe: -50, H: [102, 26], eb: 1, kb: -1 }], eq: still(topBar(24)) },
  plank: { hold: 1, work: ['abs'], key: 0, k: [{ h: [95, 164], a: 82, hd: -10, F: [34, 173], f2: [38, 172], toe: 62, H: [158, 180], h2: [163, 178], eb: 1, kb: 1 }, { h: [95, 162], a: 81, hd: -10, F: [34, 173], f2: [38, 172], toe: 62, H: [158, 180], h2: [163, 178], eb: 1, kb: 1 }] },
  sideplank: { hold: 1, work: ['abs'], key: 0, k: [0, -2].map(d => ({ h: [94, 160 + d], a: 74, hd: -8, F: [34, 175], f2: [36, 171], toe: 20, H: [132, 107 + d], h2: [156, 180], eb: 1, eb2: 1, kb: 1 })) },
  legpress: { box: [20, 78, 178], work: ['quad', 'glute'], key: 0.8, k: [{ h: [70, 150], a: -52, F: [117, 106], f2: [121, 109], toe: -46, H: [78, 156], eb: 1, kb: -1 }, { h: [70, 150], a: -52, F: [94, 127], f2: [98, 130], toe: -46, H: [78, 156], eb: 1, kb: -1 }],
    eq: j => { const f = j.nl.ank, d = [f[0] + 9, f[1] - 7]; return { back: `<path d="M26 112L62 164L92 166" stroke="${C.pad}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="none"/>` + rect(50, 164, 34, 6, 2, C.pad) + rect(56, 168, 6, 16, 1, C.pad) + line([92, 172], [172, 92], 4, C.pad2) + rect(164, 92, 6, 92, 1, C.pad), mid: line([d[0] - 15, d[1] - 17], [d[0] + 15, d[1] + 15], 7, C.pad) + plate([d[0] + 15, d[1] - 13], 14) } } },
  split: { work: ['quad', 'glute'], key: 0.85, k: [{ h: [92, 124], a: 4, F: [124, 178], f2: [58, 172], toe2: 52, H: [92, 126], eb: 1, kb: -1 }, { h: [92, 149], a: 6, F: [124, 178], f2: [50, 173], toe2: 56, H: [92, 150], eb: 1, kb: -1 }], eq: bells(0) },
  lunge: { work: ['quad', 'glute'], key: 0.85, k: [{ ...STAND, H: [96, 126], eb: 1 }, { h: [94, 148], a: 4, F: [126, 178], f2: [52, 173], toe2: 56, H: [94, 150], eb: 1, kb: -1 }], eq: bells(0) },
  stepup: { box: [70, 14, 166], work: ['quad', 'glute'], key: 0.1, k: [{ h: [92, 118], a: 14, F: [124, 146], f2: [84, 178], H: [98, 128], eb: 1, kb: -1 }, { h: [120, 83], a: 2, F: [122, 146], f2: [136, 112], toe2: 10, H: [120, 96], eb: 1, kb: -1 }], eq: join(still(rect(104, 152, 60, 32, 4, C.pad) + rect(106, 154, 56, 4, 2, C.pad2)), bells(0)) },
  legcurl: { work: ['ham'], key: 0.8, k: [{ h: [84, 138], a: -12, F: [146, 128], f2: [149, 128], toe: -60, H: [98, 134], eb: 1, kb: -1 }, { h: [84, 138], a: -12, F: [106, 166], f2: [109, 166], toe: -10, H: [98, 134], eb: 1, kb: -1 }],
    eq: j => ({ back: `<path d="M70 96L80 148L114 148" stroke="${C.pad}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="none"/>` + rect(88, 150, 8, 34, 2, C.pad) + rect(70, 178, 48, 6, 2, C.pad) + line([117, 146], j.nl.ank, 4, C.pad2), front: `<circle cx="${n1(j.nl.ank[0] - 2)}" cy="${n1(j.nl.ank[1] + 7)}" r="5.500" fill="${C.pad}"/>` }) },
  legext: { work: ['quad'], key: 0.85, k: [{ h: [84, 138], a: -12, F: [110, 168], f2: [113, 168], toe: -10, H: [98, 134], eb: 1, kb: -1 }, { h: [84, 138], a: -12, F: [148, 132], f2: [151, 132], toe: -60, H: [98, 134], eb: 1, kb: -1 }],
    eq: j => ({ back: `<path d="M70 96L80 148L114 148" stroke="${C.pad}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="none"/>` + rect(88, 150, 8, 34, 2, C.pad) + rect(70, 178, 48, 6, 2, C.pad) + line([117, 146], j.nl.ank, 4, C.pad2), front: `<circle cx="${n1(j.nl.ank[0] + 3)}" cy="${n1(j.nl.ank[1] - 6)}" r="5.500" fill="${C.pad}"/>` }) },
  lyingcurl: { box: [20, 88, 160], work: ['ham'], key: 0.8, k: [{ h: [94, 134], a: 90, hd: -18, F: [30, 137], f2: [33, 136], toe: 80, H: [148, 158], eb: -1, kb: 1 }, { h: [94, 134], a: 90, hd: -18, F: [58, 104], f2: [61, 104], toe: 170, H: [148, 158], eb: -1, kb: 1 }], eq: join(still(bench(58, 158, 146))) },
  calf: { work: ['calf'], key: 0.9, k: [{ ...STAND, F: [96, 179], H: [110, 100], eb: 1 }, { h: [98, 106], a: 2, F: [96, 170], f2: [101, 169], toe: 38, H: [112, 92], eb: 1, kb: -1 }] },
  jump: { work: ['quad', 'calf'], key: 0.95, ease: 'jump', k: [{ h: [76, 148], a: 40, hd: -28, F: [96, 178], H: [70, 142], eb: 1, kb: -1 }, { h: [98, 100], a: 3, F: [94, 164], f2: [100, 162], toe: 46, H: [112, 16], h2: [118, 19], eb: 1, kb: -1 }] },
  swing: { work: ['glute', 'ham'], key: 0.95, k: [{ h: [72, 128], a: 60, hd: -30, F: [92, 178], H: [84, 148], eb: 1, kb: -1 }, { h: [96, 114], a: -2, F: [92, 178], H: [136, 84], eb: 1, kb: -1 }], eq: (j, k) => ({ front: kettle(j.near.wri, k.a > 30 ? 34 : k.a > 12 ? 0 : -72) }) },
  row: { box: [44, 60, 186], work: ['back', 'bi'], key: 0.85, k: [{ h: [78, 150], a: 14, hd: -8, F: [136, 148], f2: [140, 146], toe: -70, H: [128, 118], eb: 1, kb: -1 }, { h: [78, 150], a: -6, F: [136, 148], f2: [140, 146], toe: -70, H: [94, 124], eb: 1, kb: -1 }],
    eq: j => ({ back: column(172) + rect(48, 160, 74, 8, 3, C.pad) + rect(60, 166, 6, 18, 1, C.pad) + rect(140, 128, 6, 40, 2, C.pad2) + line(add(j.near.wri, 4, 0), [172, 118], 1.800, C.line), front: rect(j.near.wri[0] - 1, j.near.wri[1] - 7, 4, 14, 2, C.steel) }) },
  curl: { work: ['bi'], key: 0.8, k: [{ ...STAND, H: [102, 127], eb: 1 }, { ...STAND, H: [115, 86], eb: 1 }], eq: bells(0) },
  barcurl: { work: ['bi'], key: 0.8, k: [{ ...STAND, H: [104, 126], eb: 1 }, { ...STAND, H: [116, 86], eb: 1 }], eq: barHands(13) },
  hammer: { work: ['bi', 'fore'], key: 0.8, k: [{ ...STAND, H: [102, 127], eb: 1 }, { ...STAND, H: [115, 86], eb: 1 }], eq: (j, k) => { const a = mix(0, 62, Math.min(1, Math.max(0, (127 - k.H[1]) / 41))); return { back: bell(j.far.wri, a), front: bell(j.near.wri, a) } } },
  pushdown: { box: [70, 14, 160], work: ['tri'], key: 0.85, k: [{ h: [88, 114], a: 8, F: [86, 178], H: [116, 92], eb: 1, kb: -1 }, { h: [88, 114], a: 8, F: [86, 178], H: [108, 121], eb: 1, kb: -1 }],
    eq: j => ({ back: column(142) + rect(112, 18, 36, 6, 2, C.pad) + line([118, 24], add(j.near.wri, 1, -2), 1.800, C.line), front: rect(j.near.wri[0] - 6, j.near.wri[1] - 2, 14, 4, 2, C.steel) }) },
  dip: { box: [60, 36, 136], work: ['tri', 'chest'], key: 0.15, k: [{ h: [94, 108], a: 6, F: [70, 160], f2: [74, 160], toe: 70, H: [100, 106], eb: -1, kb: -1 }, { h: [92, 128], a: 22, hd: -10, F: [66, 176], f2: [70, 176], toe: 70, H: [100, 106], eb: -1, kb: -1 }], eq: () => ({ back: rect(76, 108, 60, 4, 2, C.line) + rect(82, 110, 4, 74, 1, C.pad) + rect(128, 110, 4, 74, 1, C.pad), under: rect(72, 109, 60, 4.500, 2, C.steel) }) },
  carry: { loop: 1, work: ['fore', 'back'], key: 0, k: walk().map(q => ({ ...q, H: [97, q.h[1] + 13], h2: [103, q.h[1] + 12] })), eq: bells(0) },
  flutter: { loop: 1, work: ['abs'], key: 0, k: [{ h: [102, 170], a: -84, hd: 22, F: [163, 146], f2: [166, 166], toe: -70, H: [106, 178], eb: 1, kb: -1 }, { h: [102, 170], a: -84, hd: 22, F: [165, 165], f2: [163, 146], toe: -70, H: [106, 178], eb: 1, kb: -1 }] },
  deadlift: { box: [50, 40, 126], work: ['ham', 'glute', 'back'], key: 0.1, k: [hinge([104, 160], 56, [72, 134]), { ...STAND, H: [102, 126], eb: 1 }], eq: barHands(18) },
  rdl: { work: ['ham', 'glute'], key: 0.1, k: [hinge([106, 148], 70, [72, 117]), { ...STAND, H: [102, 126], eb: 1 }], eq: barHands(16) },
  dbrdl: { work: ['ham', 'glute'], key: 0.1, k: [hinge([106, 148], 70, [72, 117]), { ...STAND, H: [102, 126], eb: 1 }], eq: bells(0) },
  burpee: { loop: 1, work: ['chest', 'quad'], key: 0.42, slow: 1.7, k: [{ ...STAND, H: [104, 118], eb: 1 }, { h: [82, 156], a: 62, hd: -26, F: [82, 178], H: [122, 180], eb: -1, kb: -1 }, pushA, { h: [82, 156], a: 62, hd: -26, F: [82, 178], H: [122, 180], eb: -1, kb: -1 }, { h: [98, 100], a: 2, F: [94, 164], f2: [100, 162], toe: 46, H: [112, 16], h2: [118, 19], eb: 1, kb: -1 }] },
  situp: { work: ['abs'], key: 0.75, k: [{ h: [96, 172], a: -86, hd: 8, F: [138, 178], H: [48, 160], eb: -1, kb: -1 }, { h: [96, 172], a: -14, hd: 10, F: [138, 178], H: [86, 116], eb: -1, kb: -1 }] },
  climber: { loop: 1, work: ['abs', 'quad'], key: 0, k: [{ ...pushA, F: [100, 176], toe: 40, f2: [40, 172], toe2: 62, kb: -1, kb2: 1 }, { ...pushA, F: [40, 173], toe: 62, f2: [102, 175], toe2: 40, kb: 1, kb2: -1 }] },
  invrow: { box: [38, 84, 182], work: ['back', 'bi'], key: 0.85, k: [{ h: [106, 166], a: -80, F: [168, 177], f2: [171, 176], toe: -70, H: [72, 113], eb: 1, kb: -1 }, { h: [108, 153], a: -66, hd: 6, F: [168, 177], f2: [171, 176], toe: -70, H: [82, 113], eb: 1, kb: -1 }], eq: still(topBar(110, 40, 172)) },
  bridge: { work: ['glute', 'ham'], key: 0.9, k: [{ h: [96, 172], a: -90, hd: 0, F: [132, 178], H: [94, 180], eb: 1, kb: -1 }, { h: [94, 150], a: -118, hd: 28, F: [130, 178], H: [94, 180], eb: 1, kb: -1 }] },
  run: { loop: 1, work: ['quad', 'calf'], key: 0, fast: 1, k: run(9, 0) },
  sprint: { loop: 1, work: ['quad', 'ham', 'calf'], key: 0, fast: 1.3, k: run(16, 8, 1.15) },
  highknee: { loop: 1, work: ['quad', 'abs'], key: 0, fast: 1, k: [{ h: [96, 112], a: 2, F: [118, 140], toe: 14, f2: [97, 178], H: [82, 112], h2: [116, 92], eb: 1, kb: -1 }, { h: [96, 109], a: 2, F: [102, 166], toe: 20, f2: [104, 164], toe2: 20, H: [98, 108], h2: [100, 108], eb: 1, kb: -1 }, { h: [96, 112], a: 2, F: [97, 178], f2: [118, 140], toe2: 14, H: [116, 92], h2: [82, 112], eb: 1, kb: -1 }, { h: [96, 109], a: 2, F: [104, 164], toe: 20, f2: [102, 166], toe2: 20, H: [100, 108], h2: [98, 108], eb: 1, kb: -1 }] },
  walk: { loop: 1, work: ['calf'], key: 0, k: walk() },
  incwalk: { box: [36, 30, 176], loop: 1, work: ['glute', 'calf'], key: 0, k: walk(12).map(q => ({ ...q, a: 9, F: [q.F[0], q.F[1] - (q.F[0] - 96) * 0.2], f2: [q.f2[0], q.f2[1] - (q.f2[0] - 96) * 0.2], toe: q.toe - 11, toe2: q.toe2 - 11 })), eq: still(`<path d="M40 184L156 160L158 168L44 190Z" fill="${C.pad}"/><path d="M42 182L156 158" stroke="${C.pad2}" stroke-width="4" stroke-linecap="round"/>` + line([150, 162], [160, 92], 5, C.pad) + rect(146, 86, 26, 7, 3, C.pad)) },
  agility: { box: [18, 36, 180], loop: 1, work: ['quad', 'calf'], key: 0, fast: 1, k: run(12, 4), eq: still([28, 168].map(x => `<path d="M${x - 7} 184L${x} 162L${x + 7} 184Z" fill="#f0873a"/><path d="M${x - 4.500} 176H${x + 4.500}" stroke="#fff" stroke-width="3"/>`).join('')) },
}

/** Which drawing each catalogue exercise uses. Only true matches: an exercise with no drawing of
 *  its own shows the muscle it works instead (components/Media.jsx). */
export const MOVE_OF = {
  '0025': 'bench', '0289': 'dbbench', '0314': 'incline', '0047': 'incbar', '0426': 'press', '0405': 'seatpress', '1200': 'pushpress', '0334': 'lateral',
  '1236': 'dbrow', '0292': 'dbrow', '0027': 'bentrow', '0662': 'pushup', '0472': 'legraise', '0463': 'plank', '1470': 'sideplank', '0715': 'sideplank',
  '0043': 'squat', '3948': 'airsquat', '1760': 'goblet', '0739': 'legpress', '2960': 'split', '0336': 'lunge', '1460': 'lunge', '0431': 'stepup',
  '0599': 'legcurl', '0586': 'lyingcurl', '0585': 'legext', '0605': 'calf', '0514': 'jump', '4254': 'jump', '0549': 'swing', '2291': 'pulldown', '2330': 'pulldown',
  '1323': 'row', '0861': 'row', '0294': 'curl', '0031': 'barcurl', '0313': 'hammer', '0201': 'pushdown', '0241': 'pushdown', '0814': 'dip', '0251': 'dip',
  '2133': 'carry', '1179': 'flutter', '0652': 'pullup', '0032': 'deadlift', '0085': 'rdl', '1459': 'dbrdl', '1160': 'burpee', '0736': 'situp', '0630': 'climber',
  '0499': 'invrow', '2471': 'bridge', '0685': 'run', '0684': 'run', '5216': 'sprint', '3701': 'highknee', '3556': 'highknee', '3004': 'walk', '3666': 'incwalk', '5974': 'agility',
}
export const hasMove = id => !!MOVE_OF[id]

const smooth = t => t * t * (3 - 2 * t)
const NUM = ['a', 'hd', 'toe', 'toe2', 'y']
const PT = ['h', 'H', 'h2', 'F', 'f2']
function blend(a, b, t) {
  const o = { ...(t < 0.5 ? a : b) }
  for (const n of NUM) if (a[n] != null || b[n] != null) o[n] = mix(a[n] ?? (n === 'toe2' ? a.toe : 0) ?? 0, b[n] ?? (n === 'toe2' ? b.toe : 0) ?? 0, t)
  for (const n of PT) {
    const dx = n === 'h2' ? 5 : 6
    const get = q => q[n] || (n === 'h2' && q.H ? add(q.H, dx, -2) : n === 'f2' && q.F ? add(q.F, dx, -2) : null)
    const x = get(a), y = get(b)
    if (x && y) o[n] = mix2(x, y, t)
  }
  return o
}

/** The pose of a move at t (0 to 1): there and back for a lift, round and round for a run. */
export function poseAt(m, t) {
  const k = m.k, n = k.length
  const u = ((t % 1) + 1) % 1
  if (m.loop) { const x = u * n, i = Math.floor(x) % n; return blend(k[i], k[(i + 1) % n], m.fast ? x - Math.floor(x) : smooth(x - Math.floor(x))) }
  const tri = u < 0.5 ? u * 2 : 2 - u * 2
  return blend(k[0], k[n - 1], smooth(tri))
}

/** How long one go of the move takes, in ms. */
export const moveMs = m => (m.hold ? 3600 : m.loop ? (m.fast ? 760 / m.fast : 1300) * (m.slow || 1) * (m.k.length > 4 ? 1.900 : 1) : m.ease === 'jump' ? 1500 : 2600)

// The square a move needs: everything it reaches in any frame, the floor in view, a little air.
const boxes = new Map()
export function moveBox(name) {
  if (boxes.has(name)) return boxes.get(name)
  const m = MOVES[name], xs = [], ys = [FLOOR + 5]
  for (let i = 0; i < 8; i++) {
    const k = poseAt(m, i / 8)
    if (m.view === 'front') { xs.push(100 - Math.max(24, k.H[0] + 14), 100 + Math.max(24, k.H[0] + 14)); ys.push(Math.min(k.y - 34, k.H[1] - 14)); continue }
    const j = joints(k)
    for (const q of [j.head, j.near.wri, j.near.elb, j.hip, j.nl.kne, j.nl.ank, j.fl.ank, j.nf.toe, j.ff.toe]) { xs.push(q[0] - 12, q[0] + 12); ys.push(q[1] - (q === j.head ? 15 : 9)) }
  }
  if (m.box) { xs.push(m.box[0], m.box[2]); ys.push(m.box[1]) }
  const x1 = Math.max(0, Math.min(...xs)), x2 = Math.min(200, Math.max(...xs)), y1 = Math.max(0, Math.min(...ys)), y2 = Math.max(...ys)
  const size = Math.min(200, Math.max(x2 - x1, y2 - y1) + 12), cx = (x1 + x2) / 2
  const y = Math.min(200 - size, y2 - size + (size - (y2 - y1)) * 0.36)
  const out = [n1(cx - size / 2), n1(y), n1(size)]
  boxes.set(name, out)
  return out
}

// The shadow on the floor, inside the move's own square so its ends never look cut off.
const ground = name => { const [x, , s] = moveBox(name); return `<ellipse cx="${n1(x + s / 2)}" cy="186" rx="${n1(Math.min(82, s * 0.42))}" ry="${n1(Math.min(5, s * 0.026))}" fill="#0d1b33" opacity=".1"/>` }
/** The drawing inside the box at time t (0 to 1), as SVG text. */
export function moveArt(name, t = 0) {
  const m = MOVES[name]
  if (!m) return ''
  const k = poseAt(m, t)
  return ground(name) + (m.view === 'front' ? front(k, m) : side(k, m))
}
/** The still: the moment that says most about the move. A lift's key is a share of the way there. */
export const stillAt = m => (m.loop ? m.key || 0 : (m.key || 0) / 2)
export const viewBox = name => { const [x, y, s] = moveBox(name); return `${x} ${y} ${s} ${s}` }
const cache = new Map()
export function moveStill(id) {
  const name = MOVE_OF[id] || (MOVES[id] ? id : null)
  if (!name) return ''
  if (!cache.has(name)) cache.set(name, `<svg viewBox="${viewBox(name)}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${moveArt(name, stillAt(MOVES[name]))}</svg>`)
  return cache.get(name)
}
