// PCT Lite's badge: an original star badge drawn for BadgeFit (Ronald, 14 Dec 2026: "like an actual
// badge"). A seven-point gold star, a navy shield and BadgeFit's own star in the middle. It copies no
// real agency's crest: no crown, no motto, no agency name.
const point = (cx, cy, n, R, r) => Array.from({ length: n * 2 }, (_, i) => {
  const a = Math.PI / n * i - Math.PI / 2, d = i % 2 ? r : R
  return `${(cx + d * Math.cos(a)).toFixed(1)},${(cy + d * Math.sin(a)).toFixed(1)}`
}).join(' ')

let uid = 0
export function badgeSvg({ label = 'PCT' } = {}) {
  const k = 'bm' + (++uid)
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><defs>
    <linearGradient id="${k}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe38a"/><stop offset=".55" stop-color="#f2b81a"/><stop offset="1" stop-color="#b9820a"/></linearGradient>
    <linearGradient id="${k}n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a4a84"/><stop offset="1" stop-color="#0f2147"/></linearGradient></defs>
    <polygon points="${point(50, 50, 7, 48, 33)}" fill="url(#${k}g)" stroke="#9a6c06" stroke-width="1.2" stroke-linejoin="round"/>
    ${Array.from({ length: 7 }, (_, i) => { const a = Math.PI * 2 / 7 * i - Math.PI / 2; return `<circle cx="${(50 + 45 * Math.cos(a)).toFixed(1)}" cy="${(50 + 45 * Math.sin(a)).toFixed(1)}" r="3.2" fill="#ffe9a8" stroke="#9a6c06" stroke-width=".8"/>` }).join('')}
    <circle cx="50" cy="50" r="27" fill="#fff6d6" stroke="#9a6c06" stroke-width="1"/>
    <path d="M50 28 l17 6.5v12c0 11.5-7.5 18.5-17 22-9.5-3.5-17-10.5-17-22v-12z" fill="url(#${k}n)"/>
    <path d="M50 35.5 l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" fill="#f2b81a"/>
    <text x="50" y="62" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="8.5" font-weight="800" fill="#fff" letter-spacing=".6">${label}</text>
  </svg>`
}

export default function BadgeMark({ size = 64, label = 'PCT' }) {
  return <span className="bm" style={{ width: size, height: size }} aria-hidden="true" dangerouslySetInnerHTML={{ __html: badgeSvg({ label }) }} />
}
