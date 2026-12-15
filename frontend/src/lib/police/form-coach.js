// The camera form coach (Ronald, 15 Dec 2026: "Build the full version"): the phone watches you
// side on, Apple's on-device body tracking (BodyPosePlugin.swift) finds your joints in each
// frame, and this file turns them into reps, the phase you are in, live numbers, a score for
// each rep out of 100 and one plain line on what to fix. Push-ups and squats first, then the
// main gym lifts. Pure: joints in, numbers out. Joints are { name: { x, y, c } } with x and y
// from 0 to 1 across and down the picture and c how sure the tracking is. Nothing is kept.

/** The lines drawn between joints: limbs, and the torso (drawn in its own colour). */
export const BONES = [
  ['leftShoulder', 'leftElbow'], ['leftElbow', 'leftWrist'], ['rightShoulder', 'rightElbow'], ['rightElbow', 'rightWrist'],
  ['leftHip', 'leftKnee'], ['leftKnee', 'leftAnkle'], ['rightHip', 'rightKnee'], ['rightKnee', 'rightAnkle'],
  ['leftShoulder', 'rightShoulder'], ['leftShoulder', 'leftHip'], ['rightShoulder', 'rightHip'], ['leftHip', 'rightHip'], ['neck', 'nose'],
]
export const TORSO_BONES = new Set(['leftShoulder-rightShoulder', 'leftShoulder-leftHip', 'rightShoulder-rightHip', 'leftHip-rightHip'])

const MIN_C = 0.2
const pt = (j, n) => (j && j[n] && (j[n].c ?? 1) >= MIN_C ? j[n] : null)

/** The angle at b, in degrees, between a and c. */
export function angle(a, b, c) {
  if (!a || !b || !c) return null
  const v1x = a.x - b.x, v1y = a.y - b.y, v2x = c.x - b.x, v2y = c.y - b.y
  const d = Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y)
  if (!d) return null
  return Math.acos(Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / d))) * 180 / Math.PI
}

/** The side of the body nearer the camera: the one the tracking is surer of. */
export function nearSide(j) {
  const sum = s => ['Shoulder', 'Elbow', 'Wrist', 'Hip', 'Knee', 'Ankle'].reduce((a, n) => a + (j?.[s + n]?.c ?? (j?.[s + n] ? 1 : 0)), 0)
  return sum('right') > sum('left') ? 'right' : 'left'
}

const joints = (j, s) => ({
  sh: pt(j, s + 'Shoulder'), el: pt(j, s + 'Elbow'), wr: pt(j, s + 'Wrist'),
  hip: pt(j, s + 'Hip'), kn: pt(j, s + 'Knee'), an: pt(j, s + 'Ankle'),
})
// How far the torso leans from upright, in degrees (0 standing tall, 90 flat).
const lean = (sh, hip) => (sh && hip ? Math.abs(Math.atan2(sh.x - hip.x, hip.y - sh.y) * 180 / Math.PI) : null)
const torsoLen = (sh, hip) => (sh && hip ? Math.hypot(sh.x - hip.x, sh.y - hip.y) || null : null)
const elbowOf = s => angle(s.sh, s.el, s.wr)
const kneeOf = s => angle(s.hip, s.kn, s.an)

/**
 * The exercises. signal: the one angle a rep is counted on. high: a rep starts with that angle
 * large (push-up: arms straight) and goes small, else the other way. count: past this the rep
 * counts at all; back: past this on the way back the rep is done. phases: start, going, at the far
 * end, coming back. track: other numbers kept for each frame. live: numbers shown as you move.
 * checks: what a good rep does, each with its weight in the score and the line said when it is missed.
 */
export const EXERCISES = {
  pushup: {
    name: 'Push-ups', phases: ['top', 'lower', 'bottom', 'push'], high: true, count: 130, back: 145,
    signal: s => elbowOf(s),
    track: s => ({ line: angle(s.sh, s.hip, s.an) }),
    live: (s, m) => [['Elbow', m.v, '°'], ['Body line', m.line, '°']],
    checks: [
      { id: 'depth', label: 'Chest down to the floor', w: 3, ok: r => r.far <= 95, tip: 'Go lower: chest down to a fist from the floor' },
      { id: 'top', label: 'Arms straight at the top', w: 2, ok: r => r.start >= 150, tip: 'Push all the way up' },
      { id: 'line', label: 'Body in one straight line', w: 3, ok: r => r.min('line') == null || r.min('line') >= 155, tip: 'Keep your hips up, body in one line' },
      { id: 'tempo', label: 'Lowered under control', w: 1, ok: r => r.awayTime >= 0.5, tip: 'Lower a little slower' },
    ],
  },
  squat: {
    name: 'Squats', phases: ['top', 'down', 'bottom', 'up'], high: true, count: 135, back: 150,
    signal: s => kneeOf(s),
    track: s => ({ lean: lean(s.sh, s.hip) }),
    live: (s, m) => [['Knee', m.v, '°'], ['Chest lean', m.lean, '°']],
    checks: [
      { id: 'depth', label: 'Thighs level or lower', w: 3, ok: r => r.far <= 100, tip: 'Sit lower: thighs level with the floor' },
      { id: 'top', label: 'Stand tall at the top', w: 1, ok: r => r.start >= 160, tip: 'Stand all the way up' },
      { id: 'chest', label: 'Chest up', w: 2, ok: r => r.atFar('lean') == null || r.atFar('lean') <= 50, tip: 'Keep your chest up as you sit' },
      { id: 'tempo', label: 'Lowered under control', w: 1, ok: r => r.awayTime >= 0.7, tip: 'Sit down a little slower' },
    ],
  },
  row: {
    name: 'Dumbbell row', phases: ['stretch', 'pull', 'squeeze', 'lower'], high: true, count: 125, back: 140,
    signal: s => elbowOf(s),
    track: (s, b) => {
      const L = torsoLen(s.sh, s.hip)
      return { torso: lean(s.sh, s.hip), hipY: s.hip && L ? s.hip.y / L : null, toHip: s.wr && s.hip && L ? (s.wr.y - s.hip.y) / L : null, base: b }
    },
    live: (s, m, base) => [['Elbow', m.v, '°'], ['Torso vs start', m.torso != null && base?.torso != null ? m.torso - base.torso : null, '°', true], ['Dumbbell vs hip', m.toHip != null ? m.toHip * 100 : null, '%', true]],
    checks: [
      { id: 'stretch', label: 'Full stretch at the bottom', w: 2, ok: r => r.start >= 150, tip: 'Let the arm hang long at the bottom' },
      { id: 'bent', label: 'Elbow bent at the top', w: 2, ok: r => r.far <= 90, tip: 'Pull higher: elbow past your side' },
      { id: 'hip', label: 'Dumbbell to the hip', w: 2, ok: r => r.atFar('toHip') == null || r.atFar('toHip') <= 0.25, tip: 'Pull the dumbbell to your hip, not your chest' },
      { id: 'torso', label: 'Torso still', w: 2, ok: r => r.range('torso') == null || r.range('torso') <= 12, tip: 'Keep your back still, no twisting' },
      { id: 'hips', label: 'Hips still', w: 1, ok: r => r.range('hipY') == null || r.range('hipY') <= 0.1, tip: 'Keep your hips still' },
      { id: 'squeeze', label: 'Squeeze at the top', w: 1, ok: r => r.holdTime >= 0.25, tip: 'Hold the squeeze at the top for a moment' },
      { id: 'lower', label: 'Lowering time', w: 1, ok: r => r.backTime >= r.awayTime * 0.8, tip: 'Lower slower than you pull' },
    ],
  },
  press: {
    name: 'Shoulder press', phases: ['rack', 'press', 'lockout', 'lower'], high: false, count: 140, back: 115,
    signal: s => elbowOf(s),
    track: s => ({ lean: lean(s.sh, s.hip) }),
    live: (s, m) => [['Elbow', m.v, '°'], ['Back lean', m.lean, '°']],
    checks: [
      { id: 'lock', label: 'Arms straight overhead', w: 3, ok: r => r.far >= 160, tip: 'Press all the way up' },
      { id: 'rack', label: 'Down to the shoulders', w: 2, ok: r => r.start <= 95, tip: 'Bring the dumbbells down to your shoulders' },
      { id: 'lean', label: 'No leaning back', w: 2, ok: r => r.range('lean') == null || r.range('lean') <= 10, tip: 'Brace and keep your back upright' },
      { id: 'lower', label: 'Lowered under control', w: 1, ok: r => r.backTime >= 0.6, tip: 'Lower a little slower' },
    ],
  },
  curl: {
    name: 'Biceps curl', phases: ['bottom', 'curl', 'squeeze', 'lower'], high: true, count: 100, back: 130,
    signal: s => elbowOf(s),
    track: s => { const L = torsoLen(s.sh, s.hip); return { torso: lean(s.sh, s.hip), elbowX: s.el && s.sh && L ? (s.el.x - s.sh.x) / L : null } },
    live: (s, m) => [['Elbow', m.v, '°'], ['Body sway', m.torso, '°']],
    checks: [
      { id: 'long', label: 'Arms straight at the bottom', w: 2, ok: r => r.start >= 150, tip: 'Straighten your arms at the bottom' },
      { id: 'full', label: 'Full curl', w: 2, ok: r => r.far <= 60, tip: 'Curl all the way up' },
      { id: 'elbows', label: 'Elbows by your sides', w: 2, ok: r => r.range('elbowX') == null || r.range('elbowX') <= 0.15, tip: 'Keep your elbows pinned to your sides' },
      { id: 'swing', label: 'No swinging', w: 2, ok: r => r.range('torso') == null || r.range('torso') <= 8, tip: 'Stand still, no swinging' },
      { id: 'lower', label: 'Lowered under control', w: 1, ok: r => r.backTime >= 0.8, tip: 'Lower slower' },
    ],
  },
  rdl: {
    name: 'Romanian deadlift', phases: ['top', 'hinge', 'bottom', 'stand'], high: true, count: 145, back: 158,
    signal: s => angle(s.sh, s.hip, s.kn),
    track: s => ({ knee: kneeOf(s) }),
    live: (s, m) => [['Hip', m.v, '°'], ['Knee', m.knee, '°']],
    checks: [
      { id: 'hinge', label: 'Hips back, chest down', w: 3, ok: r => r.far <= 115, tip: 'Push your hips further back' },
      { id: 'knees', label: 'Knees soft, not squatting', w: 2, ok: r => r.min('knee') == null || r.min('knee') >= 135, tip: 'Keep your knees soft, hinge at the hips' },
      { id: 'top', label: 'Stand tall at the top', w: 1, ok: r => r.start >= 160, tip: 'Stand all the way up' },
      { id: 'tempo', label: 'Lowered under control', w: 1, ok: r => r.awayTime >= 0.8, tip: 'Lower a little slower' },
    ],
  },
  lunge: {
    name: 'Lunges', phases: ['top', 'down', 'bottom', 'up'], high: true, count: 130, back: 150,
    signal: (s, j) => { const l = kneeOf(joints(j, 'left')), r = kneeOf(joints(j, 'right')); return l == null ? r : r == null ? l : Math.min(l, r) },
    track: s => ({ lean: lean(s.sh, s.hip) }),
    live: (s, m) => [['Front knee', m.v, '°'], ['Chest lean', m.lean, '°']],
    checks: [
      { id: 'depth', label: 'Front thigh level', w: 3, ok: r => r.far <= 100, tip: 'Go lower: back knee towards the floor' },
      { id: 'chest', label: 'Chest up', w: 2, ok: r => r.atFar('lean') == null || r.atFar('lean') <= 25, tip: 'Keep your chest up' },
      { id: 'top', label: 'Stand tall', w: 1, ok: r => r.start >= 160, tip: 'Stand all the way up between reps' },
      { id: 'tempo', label: 'Lowered under control', w: 1, ok: r => r.awayTime >= 0.6, tip: 'Lower a little slower' },
    ],
  },
}

/** Which form check an exercise gets, from its catalogue name, or null. */
export function formKind(ex) {
  const n = String(ex?.n || ex?.name || '').toLowerCase()
  if (/\bpush[- ]?ups?\b/.test(n)) return 'pushup'
  if (/\brow\b/.test(n) && /dumbbell|one arm|single arm/.test(n)) return 'row'
  if (/romanian deadlift|\brdl\b|stiff leg/.test(n)) return 'rdl'
  if (/\blunges?\b/.test(n)) return 'lunge'
  if (/(shoulder|overhead|military) press/.test(n) && !/machine|smith/.test(n)) return 'press'
  if (/\bcurl\b/.test(n) && /biceps|dumbbell|barbell|hammer/.test(n) && !/leg|wrist|machine/.test(n)) return 'curl'
  if (/\bsquats?\b/.test(n) && !/\b(hold|wall sit|machine|smith|hack)\b/.test(n)) return 'squat'
  return null
}

const round = v => (v == null ? null : Math.round(v * 10) / 10)

/** A rep's numbers, with helpers the checks use: min, range and value at the far end of a tracked number. */
function repOf(frames, startV, farIdx, ex) {
  const vals = k => frames.map(f => f.m[k]).filter(v => v != null && Number.isFinite(v))
  const far = frames[farIdx].v
  const near = 8
  let hold = 0
  for (let i = 1; i < frames.length; i++) if (Math.abs(frames[i].v - far) <= near) hold += frames[i].t - frames[i - 1].t
  const t0 = frames[0].t, tFar = frames[farIdx].t, tEnd = frames[frames.length - 1].t
  const firstNear = frames.findIndex(f => Math.abs(f.v - far) <= near)
  const lastNear = frames.length - 1 - [...frames].reverse().findIndex(f => Math.abs(f.v - far) <= near)
  const r = {
    start: startV, far, farIdx,
    awayTime: (frames[firstNear < 0 ? farIdx : firstNear].t - t0) / 1000,
    holdTime: hold / 1000,
    backTime: (tEnd - frames[lastNear < 0 ? farIdx : lastNear].t) / 1000,
    totalTime: (tEnd - t0) / 1000,
    min: k => { const v = vals(k); return v.length ? Math.min(...v) : null },
    max: k => { const v = vals(k); return v.length ? Math.max(...v) : null },
    range: k => { const v = vals(k); return v.length ? Math.max(...v) - Math.min(...v) : null },
    atFar: k => frames[farIdx].m[k] ?? null,
  }
  const results = ex.checks.map(c => ({ id: c.id, label: c.label, ok: !!c.ok(r), tip: c.tip, w: c.w }))
  const total = results.reduce((a, c) => a + c.w, 0)
  const score = Math.round(100 * results.reduce((a, c) => a + (c.ok ? c.w : 0), 0) / total)
  const miss = results.filter(c => !c.ok).sort((a, b) => b.w - a.w)[0]
  const line = miss ? miss.tip : `${ex.phases[1][0].toUpperCase() + ex.phases[1].slice(1)} in ${round(r.awayTime)} s, clean and controlled`
  return { score, checks: results, line, start: round(startV), far: round(far), awayTime: round(r.awayTime), holdTime: round(r.holdTime), backTime: round(r.backTime), totalTime: round(r.totalTime) }
}

/**
 * A coach for one exercise. feed(joints, timeMs) returns what to show for that frame:
 * { seen, phase, value, live: [[label, value, unit, signed]], rep } where rep is set on the
 * frame a rep ends ({ n, score, checks, line, ... }). reps holds every rep so far.
 */
export function formCoach(kind) {
  const ex = EXERCISES[kind] || EXERCISES.pushup
  const dir = ex.high ? 1 : -1 // + when the start is the large angle
  const past = (v, lim) => (ex.high ? v < lim : v > lim)
  const backPast = (v, lim) => (ex.high ? v > lim : v < lim)
  let state = 'start', smooth = null, prev = null, startPeak = null, frames = [], base = null, phase = ex.phases[0], startTrail = []
  const reps = []
  return {
    ex, reps,
    feed(j, t) {
      const s = joints(j, nearSide(j))
      const raw = ex.signal(s, j)
      if (raw == null) return { seen: false, phase, value: null, live: [], rep: null }
      smooth = smooth == null ? raw : smooth * 0.4 + raw * 0.6
      const v = smooth
      const m = ex.track(s, base)
      if (!base) base = { ...m }
      m.v = v
      const live = ex.live(s, m, base).map(([label, val, unit, signed]) => [label, val == null ? null : Math.round(val), unit, !!signed])
      let rep = null
      if (state === 'start') {
        if (startPeak == null || dir * (v - startPeak) > 0) startPeak = v
        // The frames since the top of the movement, so the rep's time starts where you left it.
        startTrail.push({ t, v, m })
        if (dir * (startPeak - v) <= 4) startTrail = [{ t, v, m }]
        phase = dir * (startPeak - v) > 6 ? ex.phases[1] : ex.phases[0]
        if (past(v, ex.count)) { state = 'away'; frames = startTrail.slice() }
      } else {
        frames.push({ t, v, m })
        const farIdx = frames.reduce((bi, f, i) => (dir * (f.v - frames[bi].v) < 0 ? i : bi), 0)
        const far = frames[farIdx].v
        phase = Math.abs(v - far) <= 8 ? ex.phases[2] : prev != null && dir * (v - prev) > 0 ? ex.phases[3] : ex.phases[1]
        if (backPast(v, ex.back)) {
          const r = repOf(frames, startPeak, farIdx, ex)
          rep = { n: reps.length + 1, ...r }
          reps.push(rep)
          state = 'start'; startPeak = v; startTrail = [{ t, v, m }]; phase = ex.phases[3]
        }
      }
      prev = v
      return { seen: true, phase, value: Math.round(v), live, rep }
    },
  }
}
