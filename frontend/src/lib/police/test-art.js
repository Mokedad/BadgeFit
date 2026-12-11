// The picture on each PCT test screen: a grey, shaded figure on white with the muscles the test
// works shown in red, one still image per test. Drawn here from a pose (joints in a 320 x 200
// box) and round tapered limbs, so every picture is BadgeFit's own: nothing traced or copied from
// any other set of exercise pictures. artSvg(id) gives the SVG text; the screens and the mockup
// use the same drawing.

const W = 320, H = 200;

// Light from the top left: the lit side of a limb is the one facing this way.
const LIGHT = [-0.5, -0.86];
const TONES = {
  near: ['#f4f4f4', '#cfcfd1', '#8a8b8f'],
  far: ['#d9d9db', '#a9aaae', '#6c6d71'],
  red: ['#ff7a6b', '#dd3a2f', '#97201a'],
};

/**
 * Each pose: its joints, then the limbs in drawing order (far side first). A limb is
 * [from, to, radius at from, radius at to, 'near' | 'far', muscles], and a muscle is
 * [start, end (0 to 1 along the limb), side (+1 or -1 across it), how far off the middle,
 * how thick (both as a share of the limb's radius)].
 */
const POSES = {
  // Prone bridge: forearms and toes, one straight line.
  bridge: {
    j: { toe: [44, 179], ank: [54, 170], kne: [104, 158], hip: [152, 146], sho: [228, 130], elb: [230, 171], wri: [272, 173], hnd: [283, 173], nck: [242, 125], hed: [259, 116],
      fsho: [232, 127], felb: [236, 168], fwri: [276, 169], fhnd: [286, 169], fank: [58, 167], ftoe: [48, 176], fkne: [106, 155] },
    head: ['hed', 12],
    limbs: [
      ['fsho', 'felb', 8, 7, 'far'], ['felb', 'fwri', 6.5, 5, 'far'], ['fwri', 'fhnd', 5, 4, 'far'],
      ['hip', 'fkne', 11, 8, 'far'], ['fkne', 'fank', 8, 5, 'far'], ['fank', 'ftoe', 4.5, 3.5, 'far'],
      ['hip', 'sho', 17, 18, 'near', [[0.12, 0.8, 1, 0.5, 0.42]]],
      ['sho', 'nck', 8, 7, 'near'],
      ['hip', 'kne', 13, 9, 'near'], ['kne', 'ank', 9, 5.5, 'near'], ['ank', 'toe', 5, 3.5, 'near'],
      ['sho', 'elb', 9, 7, 'near', [[0, 0.42, -1, 0.15, 0.75]]], ['elb', 'wri', 7, 5, 'near'], ['wri', 'hnd', 5, 4, 'near'],
    ],
  },
  // Push-ups: the top of a push-up, arms straight, body in one line.
  pushups: {
    j: { toe: [42, 179], ank: [52, 170], kne: [102, 154], hip: [152, 138], sho: [232, 112], elb: [236, 145], wri: [238, 176], hnd: [251, 178], nck: [246, 106], hed: [262, 97],
      fsho: [236, 109], felb: [242, 142], fwri: [245, 173], fhnd: [257, 175], fkne: [104, 151], fank: [56, 167], ftoe: [46, 176] },
    head: ['hed', 12],
    limbs: [
      ['fsho', 'felb', 8.5, 7, 'far'], ['felb', 'fwri', 6.5, 5, 'far'], ['fwri', 'fhnd', 5, 4, 'far'],
      ['hip', 'fkne', 11, 8, 'far'], ['fkne', 'fank', 8, 5, 'far'], ['fank', 'ftoe', 4.5, 3.5, 'far'],
      ['hip', 'sho', 16, 18, 'near', [[0.62, 0.95, 1, 0.45, 0.5]]],
      ['sho', 'nck', 8, 7, 'near'],
      ['hip', 'kne', 13, 9, 'near'], ['kne', 'ank', 9, 5.5, 'near'], ['ank', 'toe', 5, 3.5, 'near'],
      ['sho', 'elb', 9.5, 7.5, 'near', [[0.05, 0.85, 1, 0.35, 0.6], [0, 0.3, -1, 0.2, 0.7]]], ['elb', 'wri', 7, 5, 'near'], ['wri', 'hnd', 5, 4, 'near'],
    ],
  },
  // Vertical jump: off the floor, both arms reaching up the wall.
  jump: {
    j: { toe: [180, 186], ank: [171, 177], kne: [167, 145], hip: [162, 112], sho: [163, 70], nck: [164, 62], hed: [166, 49], elb: [170, 44], wri: [176, 21], hnd: [178, 11],
      fsho: [161, 72], felb: [163, 46], fwri: [166, 22], fhnd: [167, 12], fkne: [159, 147], fank: [156, 178], ftoe: [166, 186] },
    head: ['hed', 11],
    wall: true,
    limbs: [
      ['fsho', 'felb', 7.5, 6, 'far'], ['felb', 'fwri', 6, 4.5, 'far'], ['fwri', 'fhnd', 4.5, 3.5, 'far'],
      ['hip', 'fkne', 11, 8, 'far', [[0.1, 0.85, -1, 0.35, 0.6]]], ['fkne', 'fank', 7.5, 5, 'far', [[0.08, 0.55, 1, 0.35, 0.6]]], ['fank', 'ftoe', 4.5, 3.5, 'far'],
      ['hip', 'sho', 15, 16, 'near', [[0, 0.22, -1, 0.4, 0.55]]],
      ['sho', 'nck', 7, 6.5, 'near'],
      ['hip', 'kne', 12.5, 8.5, 'near', [[0.1, 0.88, -1, 0.35, 0.62]]], ['kne', 'ank', 8.5, 5, 'near', [[0.08, 0.55, 1, 0.35, 0.62]]], ['ank', 'toe', 5, 3.5, 'near'],
      ['sho', 'elb', 8, 6.5, 'near'], ['elb', 'wri', 6.5, 4.5, 'near'], ['wri', 'hnd', 4.5, 3.5, 'near'],
    ],
  },
  // Illinois agility run: sprinting low and forward between the cones.
  illinois: {
    j: { hip: [150, 106], sho: [176, 62], nck: [181, 55], hed: [188, 43], kne: [184, 120], ank: [174, 154], toe: [187, 159], elb: [157, 82], wri: [163, 104], hnd: [165, 111],
      fsho: [178, 60], felb: [196, 76], fwri: [212, 62], fhnd: [219, 56], fkne: [140, 144], fank: [120, 177], ftoe: [131, 186] },
    head: ['hed', 11],
    cones: [[52, 186], [272, 186]],
    limbs: [
      ['fsho', 'felb', 7.5, 6, 'far'], ['felb', 'fwri', 6, 4.5, 'far'], ['fwri', 'fhnd', 4.5, 3.5, 'far'],
      ['hip', 'fkne', 11, 8, 'far', [[0.1, 0.85, 1, 0.35, 0.6]]], ['fkne', 'fank', 7.5, 5, 'far', [[0.08, 0.55, -1, 0.35, 0.6]]], ['fank', 'ftoe', 4.5, 3.5, 'far'],
      ['hip', 'sho', 15, 16, 'near'],
      ['sho', 'nck', 7, 6.5, 'near'],
      ['hip', 'kne', 12.5, 8.5, 'near', [[0.1, 0.88, -1, 0.35, 0.62]]], ['kne', 'ank', 8.5, 5, 'near', [[0.08, 0.55, 1, 0.35, 0.6]]], ['ank', 'toe', 5, 3.5, 'near'],
      ['sho', 'elb', 8, 6.5, 'near'], ['elb', 'wri', 6.5, 4.5, 'near'], ['wri', 'hnd', 4.5, 3.5, 'near'],
    ],
  },
  // Beep test: an upright run between the two lines 20 m apart.
  beep: {
    j: { hip: [160, 104], sho: [168, 56], nck: [171, 48], hed: [175, 35], kne: [190, 122], ank: [178, 154], toe: [191, 158], elb: [152, 78], wri: [158, 100], hnd: [159, 107],
      fsho: [170, 54], felb: [186, 72], fwri: [200, 58], fhnd: [206, 52], fkne: [148, 144], fank: [128, 172], ftoe: [138, 182] },
    head: ['hed', 11],
    lines: [36, 284],
    limbs: [
      ['fsho', 'felb', 7.5, 6, 'far'], ['felb', 'fwri', 6, 4.5, 'far'], ['fwri', 'fhnd', 4.5, 3.5, 'far'],
      ['hip', 'fkne', 11, 8, 'far', [[0.1, 0.85, 1, 0.35, 0.6]]], ['fkne', 'fank', 7.5, 5, 'far', [[0.08, 0.55, -1, 0.35, 0.6]]], ['fank', 'ftoe', 4.5, 3.5, 'far'],
      ['hip', 'sho', 15, 16, 'near'],
      ['sho', 'nck', 7, 6.5, 'near'],
      ['hip', 'kne', 12.5, 8.5, 'near', [[0.1, 0.88, -1, 0.35, 0.62]]], ['kne', 'ank', 8.5, 5, 'near', [[0.08, 0.55, 1, 0.35, 0.6]]], ['ank', 'toe', 5, 3.5, 'near'],
      ['sho', 'elb', 8, 6.5, 'near'], ['elb', 'wri', 6.5, 4.5, 'near'], ['wri', 'hnd', 4.5, 3.5, 'near'],
    ],
  },
  // Grip: standing tall, a heavy weight in each hand.
  grip: {
    j: { toe: [178, 186], ank: [166, 179], kne: [165, 141], hip: [163, 103], sho: [164, 54], nck: [165, 46], hed: [167, 32], elb: [166, 84], wri: [167, 111], hnd: [167, 119],
      fsho: [160, 56], felb: [157, 86], fwri: [153, 112], fhnd: [151, 120], fkne: [159, 142], fank: [156, 179], ftoe: [168, 186] },
    head: ['hed', 12],
    weights: [['fhnd', 'far'], ['hnd', 'near']],
    limbs: [
      ['fsho', 'felb', 8, 6.5, 'far'], ['felb', 'fwri', 6.5, 4.5, 'far', [[0.05, 0.75, 1, 0.25, 0.7]]], ['fwri', 'fhnd', 4.5, 4, 'far'],
      ['hip', 'fkne', 11, 8, 'far'], ['fkne', 'fank', 7.5, 5, 'far'], ['fank', 'ftoe', 4.5, 3.5, 'far'],
      ['hip', 'sho', 15, 17, 'near', [[0.82, 1, -1, 0.45, 0.5]]],
      ['sho', 'nck', 7.5, 7, 'near', [[0, 0.7, -1, 0.3, 0.6]]],
      ['hip', 'kne', 12.5, 8.5, 'near'], ['kne', 'ank', 8.5, 5, 'near'], ['ank', 'toe', 5, 3.5, 'near'],
      ['sho', 'elb', 8.5, 7, 'near'], ['elb', 'wri', 7, 4.5, 'near', [[0.05, 0.75, 1, 0.25, 0.7]]], ['wri', 'hnd', 4.5, 4, 'near'],
    ],
  },
};

/** The tests that have a picture. */
export const ART_IDS = Object.freeze(Object.keys(POSES));

const f = n => Math.round(n * 10) / 10;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];

/** One round, tapered limb from a (radius ra) to b (radius rb): its outline and its shading line. */
export function capsule(a, b, ra, rb) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
  const u = [dx / d, dy / d], n = [-u[1], u[0]];
  const p = (c, r, s) => [c[0] + n[0] * r * s, c[1] + n[1] * r * s];
  const [p1, p2, p3, p4] = [p(a, ra, 1), p(b, rb, 1), p(b, rb, -1), p(a, ra, -1)];
  const d0 = `M${f(p1[0])} ${f(p1[1])}L${f(p2[0])} ${f(p2[1])}A${rb} ${rb} 0 0 0 ${f(p3[0])} ${f(p3[1])}L${f(p4[0])} ${f(p4[1])}A${ra} ${ra} 0 0 0 ${f(p1[0])} ${f(p1[1])}Z`;
  // Shade across the limb, lit side first.
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], r = (ra + rb) / 2, s = dot(n, LIGHT) >= 0 ? 1 : -1;
  return { d: d0, g: [p(m, r, s), p(m, r, -s)], n, u, len: d };
}

const grad = (id, [p, q], tone) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f(p[0])}" y1="${f(p[1])}" x2="${f(q[0])}" y2="${f(q[1])}">`
  + `<stop offset="0" stop-color="${tone[0]}"/><stop offset=".5" stop-color="${tone[1]}"/><stop offset="1" stop-color="${tone[2]}"/></linearGradient>`;

/** The muscle on a limb: a shorter, thinner shape set to one side of it. */
function muscle(a, b, ra, rb, [t0, t1, side, off, thick]) {
  const at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const rAt = t => ra + (rb - ra) * t;
  const { n } = capsule(a, b, ra, rb);
  const shift = (c, t) => [c[0] + n[0] * side * off * rAt(t), c[1] + n[1] * side * off * rAt(t)];
  const s0 = Math.max(t0, 0), s1 = Math.min(t1, 1);
  return capsule(shift(at(s0), s0), shift(at(s1), s1), rAt(s0) * thick, rAt(s1) * thick);
}

/**
 * The picture for a test as SVG text, or '' for a test with no picture. `uid` keeps the shading
 * names apart when several pictures are on one screen (the big one and the row of small ones).
 */
export function artSvg(id, uid = id) {
  const P = POSES[id];
  if (!P) return '';
  const J = P.j, defs = [], body = [];
  let k = 0;
  const shape = (c, tone) => { const g = `${uid}-g${k++}`; defs.push(grad(g, c.g, tone)); body.push(`<path d="${c.d}" fill="url(#${g})"/>`); };
  // The floor and its shadow, then what stands on it.
  const floor = 188;
  body.push(`<ellipse cx="${f(J.hip[0] + 6)}" cy="${floor - 1}" rx="${id === 'bridge' || id === 'pushups' ? 125 : 58}" ry="5" fill="#000" opacity=".07"/>`);
  if (P.wall) body.push('<rect x="206" y="6" width="9" height="182" rx="2" fill="#ececee"/>', ...[30, 52, 74].map(y => `<rect x="200" y="${y}" width="15" height="2.5" rx="1" fill="#c7c8cc"/>`), '<circle cx="203" cy="15" r="3.5" fill="#dd3a2f"/>');
  if (P.lines) body.push(...P.lines.map(x => `<rect x="${x - 2}" y="150" width="4" height="40" rx="2" fill="#c7c8cc"/>`));
  if (P.cones) body.push(...P.cones.map(([x, y]) => `<path d="M${x - 9} ${y}L${x} ${y - 22}L${x + 9} ${y}Z" fill="#ffc629"/><rect x="${x - 12}" y="${y - 2}" width="24" height="3" rx="1.5" fill="#d9a400"/>`));
  for (const [from, to, ra, rb, tone, ms = []] of P.limbs) {
    const a = J[from], b = J[to];
    shape(capsule(a, b, ra, rb), TONES[tone]);
    for (const m of ms) shape(muscle(a, b, ra, rb, m), TONES.red);
  }
  // A kettlebell in each hand for the grip test.
  for (const [hand, tone] of P.weights || []) {
    const [x, y] = J[hand], g = `${uid}-g${k++}`;
    defs.push(`<radialGradient id="${g}" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="${tone === 'far' ? '#6b6d73' : '#8a8d94'}"/><stop offset="1" stop-color="#2b2d33"/></radialGradient>`);
    body.push(`<path d="M${x - 7} ${y + 4}Q${x} ${y - 8} ${x + 7} ${y + 4}" fill="none" stroke="#3a3c42" stroke-width="3.5"/><circle cx="${x}" cy="${y + 15}" r="11" fill="url(#${g})"/>`);
  }
  const [hx, hy] = J[P.head[0]], hr = P.head[1], hg = `${uid}-g${k++}`;
  defs.push(`<radialGradient id="${hg}" cx=".38" cy=".32" r=".7"><stop offset="0" stop-color="#f7f7f7"/><stop offset=".6" stop-color="#c9c9cc"/><stop offset="1" stop-color="#85868a"/></radialGradient>`);
  body.push(`<circle cx="${hx}" cy="${hy}" r="${hr}" fill="url(#${hg})"/>`);
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true"><defs>${defs.join('')}</defs>${body.join('')}</svg>`;
}

/** The pose's joints, for the tests: every limb has both its ends, and all of it is in the box. */
export function poseOf(id) {
  const P = POSES[id];
  return P ? { joints: P.j, limbs: P.limbs.map(([a, b, ra, rb]) => ({ a, b, ra, rb })), head: P.head } : null;
}
export const ART_BOX = Object.freeze({ w: W, h: H });
