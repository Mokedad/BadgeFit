// Hayden, BadgeFit's coach: a 3D-style cartoon officer-in-training (Ronald, 14 Dec 2026: "change
// the character like the image I've shown you"). Original artwork: a light blue shirt, a navy vest,
// a belt and a round shoulder patch of BadgeFit's own, never a real agency's insignia.
// His line colour is the member's own (collar, shoulder patch ring, shoe stripe) and his gear is
// what they earned (lib/police/bot-look.js); a guest's Hayden has gold and no gear.
//   eyes: open | happy | wide | determined | closed | look
//   pose: idle | wave | cheer | listen | think | fist | rest
//   talking: his mouth moves with his voice; head: only his head (small places: the bar, a card)
import { useMemo } from 'react'
import { useStore } from '../store/useStore.js'
import { DEMO } from '../lib/demo.js'
import { earnedGear, myColour } from '../lib/police/bot-look.js'

const SKIN = '#e9b48c', SKIN2 = '#cf9068', SKIN3 = '#b9774f', HAIR = '#3b2618', HAIR2 = '#5b3b26'
const SHIRT = '#8ab8ec', SHIRT2 = '#6a9ad6', VEST = '#222c44', VEST2 = '#161d31', PANTS = '#1d2840'
const IRIS = '#1b1410', MOUTH = '#7a2e22', EDGE = '#8f99aa', NAVY = '#16305c', GOLD = '#f2b81a'
// Kept for the gear that sat on the old shell: whistle, medal and cap colours.
const VISOR = '#0b1a36'

let uid = 0
const defs = id => `<defs>
  <radialGradient id="${id}s" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#f6cfae"/><stop offset=".6" stop-color="${SKIN}"/><stop offset="1" stop-color="${SKIN2}"/></radialGradient>
  <linearGradient id="${id}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${HAIR2}"/><stop offset="1" stop-color="${HAIR}"/></linearGradient>
  <linearGradient id="${id}t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a6cbf3"/><stop offset="1" stop-color="${SHIRT2}"/></linearGradient>
  <linearGradient id="${id}v" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#34405e"/><stop offset="1" stop-color="${VEST2}"/></linearGradient>
</defs>`

// The round shoulder patch: BadgeFit's own mark (a shield and star), in the member's colour.
const patch = (x, y, line) => `<g transform="translate(${x} ${y})"><circle r="8.5" fill="${NAVY}" stroke="${line}" stroke-width="2.2"/>`
  + `<path d="M0 -5 l4.4 1.8v3.2c0 3-2 4.8-4.4 5.8-2.4-1-4.4-2.8-4.4-5.8v-3.2z" fill="${GOLD}"/>`
  + `<path d="M0 -2.4l.8 1.6 1.8.2-1.3 1.2.3 1.8-1.6-.9-1.6.9.3-1.8-1.3-1.2 1.8-.2z" fill="${NAVY}"/></g>`

export function botSvg({ eyes = 'open', pose = 'idle', gear = [], tilt = 0, line = GOLD, talking = false, head: headOnly = false, act = null } = {}) {
  if (act && ACTS[act]) { eyes = ACTS[act].eyes; tilt = ACTS[act].tilt || 0 }
  const g = new Set(gear)
  const id = 'hb' + (++uid)
  const S = `url(#${id}s)`
  const eye = x => {
    const ball = (rx, ry, ix = 0, iy = 0) => `<ellipse cx="${x}" cy="90" rx="${rx}" ry="${ry}" fill="#fff"/>`
      + `<ellipse cx="${x + ix}" cy="${91 + iy}" rx="${rx - 2.2}" ry="${ry - 1.6}" fill="${IRIS}"/>`
      + `<circle cx="${x + ix + 1.8}" cy="${87.5 + iy}" r="2" fill="#fff"/>`
    const inner = x < 100 ? 1 : -1
    return ({
      open: ball(7, 8.5),
      look: ball(7, 8.5, 2.6, -1.5),
      wide: ball(8, 10),
      happy: `<path d="M${x - 7.5} 92 Q${x} 82 ${x + 7.5} 92" fill="none" stroke="${IRIS}" stroke-width="3.6" stroke-linecap="round"/>`,
      determined: ball(7, 7.5) + `<path d="M${x - 9} 79 L${x + 9} 79 L${x + 9} ${inner > 0 ? 88 : 84} L${x - 9} ${inner > 0 ? 84 : 88} Z" fill="${SKIN}"/>`,
      closed: `<path d="M${x - 7.5} 90 Q${x} 96 ${x + 7.5} 90" fill="none" stroke="${IRIS}" stroke-width="3.2" stroke-linecap="round"/>`,
    })[eyes] || ball(7, 8.5)
  }
  const brow = x => {
    const inner = x < 100 ? 1 : -1, a = x - 9, b = x + 9
    const ys = ({ happy: [73, 70, 73], wide: [69, 65, 69], determined: inner > 0 ? [72, 74, 79] : [79, 74, 72],
      closed: [76, 74, 76], look: inner > 0 ? [75, 72, 75] : [71, 67, 71] })[eyes] || [75, 72, 75]
    return `<path d="M${a} ${ys[0]} Q${x} ${ys[1]} ${b} ${ys[2]}" fill="none" stroke="${HAIR}" stroke-width="4" stroke-linecap="round"/>`
  }
  const mouth = talking
    ? `<ellipse cx="100" cy="117" rx="7" ry="5.5" fill="${MOUTH}"/><path d="M94 114.5 Q100 113 106 114.5" fill="none" stroke="#fff" stroke-width="2"/>`
    : ({
      happy: `<path d="M86 111 Q100 129 114 111 Q100 116 86 111 Z" fill="${MOUTH}"/><path d="M88.5 112.2 Q100 115.6 111.5 112.2 L110 115 Q100 118 90 115 Z" fill="#fff"/>`,
      wide: `<ellipse cx="100" cy="118" rx="5.5" ry="6.5" fill="${MOUTH}"/>`,
      determined: `<path d="M89 116 Q100 121 111 115" fill="none" stroke="${MOUTH}" stroke-width="3.4" stroke-linecap="round"/>`,
      closed: `<path d="M93 116 Q100 120.5 107 116" fill="none" stroke="${MOUTH}" stroke-width="3" stroke-linecap="round"/>`,
      look: `<path d="M90 117 Q102 121 111 112" fill="none" stroke="${MOUTH}" stroke-width="3.4" stroke-linecap="round"/>`,
    })[eyes] || `<path d="M88 113 Q100 125 112 113 Q100 117 88 113 Z" fill="${MOUTH}"/>`
  // An arm: short blue sleeve, forearm and hand, turned at the shoulder.
  const arm = (side, kind) => {
    const sx = side === 'l' ? 62 : 138, flip = side === 'l' ? 1 : -1
    const rot = { down: 14, up: 155, ear: 140, chin: 120, fist: 165, droop: 6, wave: 140 }[kind] * flip
    const lift = kind === 'down' || kind === 'droop' ? 0 : -6
    return `<g transform="translate(${side === 'l' ? -4 : 4} ${lift}) rotate(${rot} ${sx} 146)"><g${kind === 'wave' ? ' class="hb-wave"' : ''}>`
      + `<rect x="${sx - 9}" y="158" width="18" height="30" rx="9" fill="${S}"/>`
      + `<circle cx="${sx}" cy="190" r="10" fill="${S}"/><ellipse cx="${sx + 6 * flip}" cy="185" rx="3.5" ry="5" fill="${SKIN2}" opacity=".6"/>`
      + `<rect x="${sx - 13}" y="140" width="26" height="26" rx="12" fill="url(#${id}t)"/><rect x="${sx - 13}" y="161" width="26" height="4" rx="2" fill="${SHIRT2}"/>`
      + (side === 'l' ? patch(sx, 150, line) : '')
      + (g.has('stripes') && side === 'r' ? `<path d="M${sx - 7} 147 l7 5 7-5 M${sx - 7} 154 l7 5 7-5" fill="none" stroke="${GOLD}" stroke-width="2.5" stroke-linejoin="round"/>` : '')
      + `</g></g>`
  }
  const low = k => k === 'down' || k === 'droop'
  const P = { idle: ['down', 'down', 0], wave: ['down', 'wave', -7], cheer: ['up', 'up', 0], listen: ['down', 'ear', 11],
    think: ['down', 'chin', -8], fist: ['down', 'fist', -4], rest: ['droop', 'droop', 9] }[pose] || ['down', 'down', 0]
  const body = headOnly ? '' : `
    <ellipse cx="100" cy="242" rx="${pose === 'rest' ? 46 : 40}" ry="6" fill="${EDGE}" opacity=".35"/>
    ${LEGS(line)}
    ${low(P[0]) ? arm('l', P[0]) : ''}
    ${torso(id, line)}
    ${g.has('badge') ? `<path d="M84 152 l8 3.2v5.6c0 5.6-3.6 8.8-8 10.4-4.4-1.6-8-4.8-8-10.4v-5.6z" fill="${GOLD}"/><path d="M84 156 l1.5 3 3.3.4-2.4 2.3.6 3.3-3-1.6-3 1.6.6-3.3-2.4-2.3 3.3-.4z" fill="${NAVY}"/>` : ''}
    ${g.has('whistle') ? `<path d="M90 140 L110 172" stroke="${GOLD}" stroke-width="1.8" fill="none"/><rect x="104" y="170" width="13" height="7" rx="3.5" fill="#c9d0da" stroke="#8a94a3"/>` : ''}
    ${g.has('medal') ? `<path d="M92 138 L100 170 M108 138 L100 170" stroke="${line}" stroke-width="3"/><circle cx="100" cy="176" r="7.5" fill="${GOLD}" stroke="#b8860b" stroke-width="1.5"/>` : ''}
    ${low(P[1]) ? arm('r', P[1]) : ''}`
  const head = `
    <g transform="rotate(${tilt || P[2]} 100 100)">
      <rect x="90" y="126" width="20" height="18" rx="6" fill="${SKIN2}"/>
      <ellipse cx="57" cy="97" rx="9" ry="12" fill="${S}"/><ellipse cx="58.5" cy="97" rx="4" ry="6.5" fill="${SKIN2}"/>
      <ellipse cx="143" cy="97" rx="9" ry="12" fill="${S}"/><ellipse cx="141.5" cy="97" rx="4" ry="6.5" fill="${SKIN2}"/>
      <ellipse cx="100" cy="94" rx="43" ry="46" fill="${S}"/>
      <ellipse cx="72" cy="108" rx="7" ry="4" fill="#ee8f78" opacity=".35"/><ellipse cx="128" cy="108" rx="7" ry="4" fill="#ee8f78" opacity=".35"/>
      <path d="M99 96 Q105 104 100 107" fill="none" stroke="${SKIN3}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M57 92 Q52 54 82 42 Q100 34 120 40 Q150 50 145 92 Q141 70 131 63 Q117 70 101 62 Q86 70 72 65 Q62 72 57 92 Z" fill="url(#${id}h)"/>
      <path d="M78 46 Q96 24 124 34 Q114 37 108 46 Q96 40 78 46 Z" fill="url(#${id}h)"/>
      <path d="M86 44 Q100 33 116 37" fill="none" stroke="${HAIR2}" stroke-width="2.5" stroke-linecap="round" opacity=".8"/>
      ${brow(82)}${brow(118)}
      <g class="hb-eyes">${eye(82)}${eye(118)}</g>
      <g class="hb-mouth${talking ? ' hb-talk' : ''}">${mouth}</g>
      ${g.has('santa') ? `<path d="M52 60 Q70 14 120 18 Q156 22 164 42 L150 54 Z" fill="#d42a2a"/><path d="M118 18 Q154 10 170 36" fill="none" stroke="#d42a2a" stroke-width="12" stroke-linecap="round"/><circle cx="172" cy="40" r="9" fill="#fff"/><rect x="50" y="52" width="104" height="14" rx="7" fill="#fff"/>` : ''}
      ${g.has('cap') && !g.has('santa') ? `<path d="M54 66 Q100 14 146 66 Z" fill="${VISOR}"/><path d="M50 64 Q100 74 150 64 L152 70 Q100 84 48 70 Z" fill="${NAVY}" stroke="${GOLD}" stroke-width="1.5"/><path d="M100 30 l3 6 6.5.9-4.7 4.6 1.1 6.5L100 45l-5.9 3 1.1-6.5-4.7-4.6 6.5-.9z" fill="${GOLD}"/>` : ''}
      ${g.has('headband') && !g.has('cap') && !g.has('santa') ? `<rect x="56" y="56" width="88" height="9" rx="4.5" fill="${line}"/>` : ''}
      ${g.has('bolt') ? `<path d="M160 34 l-10 16 h8 l-4 14 12-18 h-8 l6-12z" fill="${GOLD}"/>` : ''}
    </g>`
  if (act && ACTS[act]) return actSvg(act, { head, line, id })
  const front = headOnly ? '' : (low(P[0]) ? '' : arm('l', P[0])) + (low(P[1]) ? '' : arm('r', P[1]))
  return `<svg viewBox="${headOnly ? '30 22 140 128' : '0 0 200 250'}" xmlns="http://www.w3.org/2000/svg">${defs(id)}<g class="${headOnly ? '' : 'hb-float'}">${body}${head}${front}</g></svg>`
}

// Light blue shirt with the member's collar, a navy vest with pouches, a belt with a silver buckle.
function torso(id, line) {
  return `<path d="M60 158 Q60 140 82 137 L118 137 Q140 140 140 158 L136 204 Q100 212 64 204 Z" fill="url(#${id}t)"/>
    <path d="M84 137 L100 152 L116 137 L111 135 L100 145 L89 135 Z" fill="${line}"/>
    <path d="M66 150 Q68 141 86 140 L100 160 L114 140 Q132 141 134 150 L132 202 Q100 209 68 202 Z" fill="url(#${id}v)"/>
    <rect x="73" y="170" width="20" height="12" rx="3" fill="${VEST2}"/><rect x="107" y="170" width="20" height="12" rx="3" fill="${VEST2}"/>
    <rect x="75" y="185" width="16" height="11" rx="3" fill="${VEST2}"/><rect x="109" y="185" width="16" height="11" rx="3" fill="${VEST2}"/>
    <rect x="63" y="198" width="74" height="10" rx="4" fill="#15181f"/><rect x="94" y="197" width="12" height="12" rx="2" fill="none" stroke="#c9d0da" stroke-width="2.4"/>
    <rect x="70" y="196" width="11" height="14" rx="3" fill="#2a2f3a"/><rect x="119" y="196" width="11" height="14" rx="3" fill="#2a2f3a"/>`
}
const shoe = (x, line) => `<path d="M${x - 14} 238 Q${x - 13} 227 ${x} 227 Q${x + 13} 227 ${x + 15} 238 Z" fill="#f2f3f0"/><rect x="${x - 14}" y="236" width="29" height="4" rx="2" fill="#c9ced6"/><path d="M${x - 6} 232 h10" stroke="${line}" stroke-width="2.4" stroke-linecap="round"/>`
const LEGS = line => `<rect x="75" y="200" width="23" height="32" rx="9" fill="${PANTS}"/><rect x="102" y="200" width="23" height="32" rx="9" fill="${PANTS}"/>${shoe(86, line)}${shoe(114, line)}`

// Hayden doing the exercise (lib/police/bot-emotes.js exerciseAct): run, bench, squat, curl,
// pull (pulldown, row) and press, each a short loop. Drawn front on, except the bench (side on).
const ACTS = { run: { eyes: 'determined', tilt: 6 }, bench: { eyes: 'determined' }, squat: { eyes: 'determined' },
  curl: { eyes: 'determined' }, pull: { eyes: 'determined' }, press: { eyes: 'determined' },
  plank: { eyes: 'determined' }, pushup: { eyes: 'determined' } }
const limb = (id, sx, rot, len = 46, cls = '', hand = '') => `<g class="${cls}" style="transform-origin:${sx}px 146px"><g transform="rotate(${rot} ${sx} 146)">`
  + `<rect x="${sx - 9}" y="156" width="18" height="${Math.max(len - 14, 8)}" rx="9" fill="url(#${id}s)"/><circle cx="${sx}" cy="${144 + len - 4}" r="9.5" fill="url(#${id}s)"/>`
  + `<rect x="${sx - 13}" y="140" width="26" height="24" rx="12" fill="url(#${id}t)"/>${hand.replace(/HY/g, 144 + len - 4)}</g></g>`
const leg = (x, rot, cls, line) => `<g class="${cls}" style="transform-origin:${x}px 202px"><g transform="rotate(${rot} ${x} 202)">`
  + `<rect x="${x - 11.5}" y="200" width="23" height="32" rx="9" fill="${PANTS}"/>${shoe(x, line)}</g></g>`
const BELL = `<rect x="-20" y="-5" width="40" height="10" rx="3" fill="${NAVY}"/><rect x="-24" y="-11" width="8" height="22" rx="2" fill="${NAVY}"/><rect x="16" y="-11" width="8" height="22" rx="2" fill="${NAVY}"/>`
const dumbbell = sx => `<g transform="translate(${sx} HY) rotate(90)">${BELL}</g>`
const barAt = (y, cable) => (cable ? `<line x1="100" y1="0" x2="100" y2="${y}" stroke="${EDGE}" stroke-width="2"/>` : '')
  + `<rect x="12" y="${y - 3}" width="176" height="6" rx="3" fill="${NAVY}"/><rect x="14" y="${y - 18}" width="12" height="36" rx="3" fill="${NAVY}"/><rect x="174" y="${y - 18}" width="12" height="36" rx="3" fill="${NAVY}"/>`
function actSvg(act, { head, line, id }) {
  const TORSO = torso(id, line)
  const shadow = w => `<ellipse cx="100" cy="242" rx="${w}" ry="6" fill="${EDGE}" opacity=".35"/>`
  const svg = (inner, cls) => `<svg viewBox="0 0 200 250" xmlns="http://www.w3.org/2000/svg">${defs(id)}<g class="hb-act hb-${cls}">${inner}</g></svg>`
  if (act === 'run') return svg(`${shadow(32)}
    <path d="M14 158h30M6 176h34M16 194h26" stroke="${EDGE}" stroke-width="4" stroke-linecap="round" opacity=".5"/>
    <g class="hb-runbob" style="transform-origin:100px 150px">
      ${leg(86, 0, 'hb-swing-b', line)}${leg(114, 0, 'hb-swing-a', line)}
      ${limb(id, 62, 30, 46, 'hb-swing-a')}${TORSO}${head}${limb(id, 138, -30, 46, 'hb-swing-b')}</g>`, 'run')
  if (act === 'bench') return svg(`
    <rect x="70" y="190" width="124" height="10" rx="4" fill="${NAVY}"/><rect x="84" y="198" width="8" height="40" fill="${NAVY}"/><rect x="176" y="198" width="8" height="40" fill="${NAVY}"/>
    <ellipse cx="132" cy="242" rx="56" ry="5" fill="${EDGE}" opacity=".35"/>
    <g transform="translate(0 4) rotate(-90 100 150)">${TORSO}${head}</g>
    <g class="hb-benchpress" style="transform-origin:116px 110px">
      <rect x="107" y="70" width="18" height="40" rx="9" fill="url(#${id}s)"/>
      <rect x="104" y="98" width="24" height="18" rx="9" fill="url(#${id}t)"/>
      <circle cx="116" cy="60" r="20" fill="${NAVY}"/><circle cx="116" cy="60" r="5" fill="${EDGE}"/></g>`, 'bench')
  // The prone bridge and push-ups: lying at a slope from head to feet, on forearms or on hands.
  if (act === 'plank' || act === 'pushup') {
    const push = act === 'pushup', rot = push ? -70 : -80, dy = push ? 52 : 60, sh = push ? 200 : 209
    const support = push
      ? `<rect x="88" y="${sh}" width="16" height="${236 - sh}" rx="8" fill="url(#${id}s)"/><ellipse cx="96" cy="237" rx="11" ry="5" fill="url(#${id}s)"/>`
      : `<rect x="88" y="${sh}" width="16" height="${236 - sh}" rx="8" fill="url(#${id}s)"/><rect x="64" y="226" width="38" height="13" rx="6.5" fill="url(#${id}s)"/>`
    return svg(`<ellipse cx="118" cy="242" rx="72" ry="5" fill="${EDGE}" opacity=".35"/>
      <g transform="translate(0 ${dy}) rotate(${rot} 100 150)">${LEGS(line)}${TORSO}${head}</g>${support}`, act)
  }
  if (act === 'curl') return svg(`${shadow(36)}${LEGS(line)}${TORSO}${head}
    ${limb(id, 62, 8, 46, 'hb-curl-a', dumbbell(62))}${limb(id, 138, -8, 46, 'hb-curl-b', dumbbell(138))}`, 'curl')
  const y = act === 'squat' ? 128 : 78
  const len = act === 'squat' ? 26 : 68
  const rot = act === 'squat' ? 150 : 168
  const legs = act === 'squat' ? `<g class="hb-squat-legs">${LEGS(line)}</g>` : LEGS(line)
  return svg(`${shadow(36)}${legs}<g class="hb-${act}-move">${barAt(y, act === 'pull')}${limb(id, 62, rot, len)}${limb(id, 138, -rot, len)}${TORSO}${head}</g>`, act)
}

/** This member's look: their line colour and earned gear (a guest: gold, and the kit they earned). */
export function useBotLook() {
  const user = useStore(s => s.user)
  const S = useStore(s => s.S)
  const guest = !user && !DEMO
  // A guest's Hayden is BadgeFit gold; a member's is the colour they picked (or their own).
  return useMemo(() => ({ line: guest ? GOLD : myColour(S.police, user?.id || 'demo'), gear: earnedGear(S) }), [user?.id, guest, S.workouts, S.police]) // eslint-disable-line react-hooks/exhaustive-deps
}

export default function HaydenBot({ size = 120, className = '', label = '', extraGear = [], ...look }) {
  const mine = useBotLook()
  const svg = botSvg({ line: mine.line, ...look, gear: [...(look.gear || mine.gear), ...extraGear] })
  return <span className={'hb ' + className} style={{ width: size }} role={label ? 'img' : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : true}
    dangerouslySetInnerHTML={{ __html: svg }} />
}

/** Hayden's head, small, wherever his mark goes (cards, bubbles, the bar). */
export const HaydenMark = ({ size = 26, ...look }) => <HaydenBot size={size} head {...look} className="hb-mark" />

/**
 * Hayden's six moods (lib/police/road.js moodOf), each a face and the body that goes with it:
 * ready (muster), proud (a session done), sleepy (rest day), focused (test week), fired up (a PB
 * or the crew's cheers), cap on (passed).
 */
export const MOOD_LOOK = {
  ready: { eyes: 'open', pose: 'wave' },
  proud: { eyes: 'happy', pose: 'cheer' },
  sleepy: { eyes: 'closed', pose: 'rest' },
  focused: { eyes: 'determined', pose: 'fist' },
  fired: { eyes: 'wide', pose: 'cheer' },
  cap: { eyes: 'happy', pose: 'wave', gear: ['cap'] },
}
export function HaydenMood({ mood = 'ready', size = 64, head = false, className = '', label = '' }) {
  const l = MOOD_LOOK[mood] || MOOD_LOOK.ready
  return <HaydenBot size={size} head={head} eyes={l.eyes} pose={l.pose} extraGear={l.gear || []} className={className + ' hb-' + mood} label={label} />
}
