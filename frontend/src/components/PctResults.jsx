// PCT Lite's result (Ronald, 22 Dec 2026: the Test day tile "is the result mainly. but option to do
// the test"). The tile on the home grid says where you stand: how many of the five are at the mark,
// a plain verdict and a circle a test. Tapping it opens every score beside its mark, as tiles; the
// small button runs all five in a row. Both read the latest saved results, nothing is stored here.
import { useState } from 'react'
import Icon from './Icon.jsx'
import TestPic from './TestPic.jsx'
import { badgeSvg } from './BadgeMark.jsx'
import { DEFAULT_BEEP_TARGET, fmtResult } from '../lib/police/standards.js'
import { markOf, resultTally, resultsText } from '../lib/police/test-day.js'
import { copyText } from '../lib/clipboard.js'

// The names on the home tiles, short enough for one line beside the mark.
const NAME = { bridge: 'Bridge', jump: 'Jump', pushups: 'Push-ups', illinois: 'Illinois', beep: 'Beep' }
const nameOf = std => NAME[std.id] || std.name
const valueOf = r => (r.std.id === 'beep' ? `Level ${fmtResult('beep', r.latest.v)}` : fmtResult(r.std.id, r.latest.v))

export function ResultTile({ rows, openResults, openTest }) {
  const m = resultTally(rows)
  return <div className="lp3-tile lp3-res">
    <span className="lp3-wm" aria-hidden="true" dangerouslySetInnerHTML={{ __html: badgeSvg() }} />
    <button type="button" className="lp3-hit" onClick={openResults} aria-label={m.done ? `Your result: ${m.passed} of ${m.total} at the mark. ${m.word}. ${m.more}` : 'Your result: no tests done yet'} />
    <span className="lp3-rh"><small>Result</small>
      <button type="button" className="lp3-do" onClick={openTest} aria-label="Do the test, all five in a row"><Icon name="play" /><span><i>Do </i>test</span></button></span>
    {m.done
      ? <span className="lp3-rv"><b>{m.passed}<em>of {m.total}</em></b><span><strong>{m.word}</strong><span className="mo">{m.more}</span></span></span>
      : <span className="lp3-rv none"><b>{m.word}</b><span>Tap any test to start, or do all five.</span></span>}
    <span className="lp3-dots" aria-hidden="true">{rows.map(({ std, ev }) => <i key={std.id} className={ev ? (ev.pass ? 'at' : 'low') : ''}>{ev?.pass ? <Icon name="check" /> : nameOf(std)[0]}</i>)}</span>
  </div>
}

export function PctResults({ rows, target = DEFAULT_BEEP_TARGET, onClose, openTest, openOne }) {
  const m = resultTally(rows)
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    const sum = { rows: rows.map(r => ({ std: r.std, v: r.latest?.v ?? null, ev: r.ev })), passed: m.passed, tested: m.done }
    setCopied(await copyText(resultsText(sum, new Date().toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }), target)))
  }
  return <div className="rp rp-warm pct-r" role="dialog" aria-label="Your result">
    <div className="rp-top"><button type="button" className="rp-x" onClick={onClose} aria-label="Close"><Icon name="xmark" /></button><span>Your result</span><span /></div>
    <div className="pr-body">
      <h2>{m.done ? m.word : 'No results yet'}</h2>
      <p>{m.done ? `${m.passed} of ${m.total} at the mark${m.ready ? '' : `, ${m.more}`}` : 'Tap a test to do it, or do all five in a row.'}</p>
      <div className="pr-grid">
        {rows.map(r => <button key={r.std.id} type="button" className={'pr-cell' + (r.ev ? (r.ev.pass ? ' at' : ' low') : '')} onClick={() => openOne(r.std.id)}
          aria-label={`${r.std.name}: ${r.ev ? `${valueOf(r)}, ${r.ev.pass ? 'at the mark' : 'not yet at the mark'}` : 'not done'}. Mark ${markOf(r.std, target)}`}>
          <TestPic id={r.std.id} />
          <small>{nameOf(r.std)} · {markOf(r.std, target).replace(' reps', '')}</small>
          <b>{r.ev ? valueOf(r) : '–'}</b>
          <span className="pr-st">{r.ev ? (r.ev.pass ? 'At the mark' : 'Not yet') : 'Not done'}</span>
        </button>)}
        <button type="button" className="pr-cell pr-do" onClick={openTest}><span className="pr-gi"><Icon name="play" /></span><b>Do the test</b><small>All 5 in a row</small></button>
      </div>
      {m.done > 0 && <button type="button" className="td-copy" onClick={copy}><Icon name={copied ? 'check' : 'clipboard'} />{copied ? 'Copied' : 'Copy results'}</button>}
    </div>
  </div>
}
