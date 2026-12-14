// PCT Lite's badge is BadgeFit's own badge (Ronald, 14 Dec 2026: "the badge should be badgefit"):
// the navy shield with the gold rim and gold star, the same drawing as BadgeLogo, so PCT Lite reads
// as part of BadgeFit. As a string too, for the places that draw it as HTML.
export function badgeSvg() {
  return `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
    <path d="M24 3 41 9v13c0 11-7.3 19.2-17 23C14.3 41.2 7 33 7 22V9z" fill="#0d1b33" stroke="#ffc629" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M24 12.5l3.1 6.4 7 .9-5.1 4.9 1.3 6.9L24 28.3l-6.3 3.3 1.3-6.9-5.1-4.9 7-.9z" fill="#ffc629"/>
    <path d="M14 36.5c3 2.7 6.3 4.6 10 5.9 3.7-1.3 7-3.2 10-5.9" fill="none" stroke="#ffc629" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>
  </svg>`
}

export default function BadgeMark({ size = 64 }) {
  return <span className="bm" style={{ width: size, height: size }} aria-hidden="true" dangerouslySetInnerHTML={{ __html: badgeSvg() }} />
}
