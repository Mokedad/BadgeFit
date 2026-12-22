// The climb on the beep test's run screen: one bar a level, taller as it gets faster, filling as the
// shuttles pass, with the pass mark's level outlined in gold. Shows at a glance how far there is to
// go. Always twelve bars; past level 12 they slide along.
export default function BeepClimb({ level = 1, frac = 0, mark = null, shown = 12 }) {
  const first = Math.max(1, level - shown + 1)
  return <div className="bc" aria-hidden="true">
    {Array.from({ length: shown }, (_, i) => {
      const n = first + i
      const fill = n < level ? 100 : n === level ? Math.round(Math.max(0, Math.min(1, frac)) * 100) : 0
      return <span key={n} className={(n === level ? 'on' : '') + (n === mark ? ' mk' : '')} style={{ height: 28 + i * 6.5 + '%' }}>
        <i style={{ height: fill + '%' }} /><b>{n}</b>
      </span>
    })}
  </div>
}
