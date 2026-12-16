// Talk to Hayden, live (BadgeFit): voice only, no pop-up. Speak, Hayden answers out loud in an
// natural voice (lib/police/voice.js), then listens again, like a call. Nothing is shown as
// text and nothing is saved to the chat: the button that started the call shows what is happening
// (store/useJarvis.js, components/JarvisOrb.jsx). Speech recognition is the browser's own
// (lib/police/listen.js); where it is missing or blocked, a small card lets you type instead. The answer comes from the
// app's AI Coach (lib/coach-api.js askCoach), which answers as Hayden for a BadgeFit member
// (api/coach/prompts/ask.md). English only, like the BadgeFit hub.
import { pickRecognition } from '../lib/police/native-ear.js'
import { MOBILE } from '../lib/mobile.js'
import { useEffect, useRef, useState } from 'react'
import { askCoach, coachStatus, resolvePending, jobErrorText, isDeclined, disclosure, coachVia } from '../lib/coach-api.js'
import { consentTarget, allowAi } from '../lib/coach-consent.js'
import { hasConsent, emptyCoach, CONSENT_VERSION } from '../lib/coach.js'
import { useStore } from '../store/useStore.js'
import { say, stopSpeaking } from '../lib/police/voice.js'
import { useJarvis } from '../store/useJarvis.js'
import Icon from './Icon.jsx'
import { useUI } from '../store/useUI.js'
import { listenOnce } from '../lib/police/listen.js'
import { runCommand } from './jarvis-actions.js'
import { answerOffline } from '../lib/police/offline-jarvis.js'
import { policeBrief } from '../lib/police/brief.js'
import { todayISO } from '../lib/format.js'
import '../police.css'

// Apple's own recognition in the iPhone app, the browser's elsewhere (lib/police/native-ear.js).
const Recognition = pickRecognition()
const POLL_MS = 1500
// The server has no AI connected yet: say who can fix it and where.
const OFF_TEXT = 'Hayden is not switched on on this server yet. The admin opens Settings → Account → Admin dashboard → AI Coach, adds an AI key and taps Test.'
const MAX_WAIT_MS = 45000 // then Hayden answers from the plan rather than keep you waiting

/**
 * The Coach's go-ahead, asked once, the first time someone talks to Hayden: the app's own sheet
 * names the AI service and lists what goes there (components/CoachConsentSheet.jsx). One "Allow"
 * records both the provider consent and the Coach's own go-ahead (as the Coach's intake does), so
 * Hayden just works from then on. A model on the member's own network is no third party: no sheet.
 */
async function ensureJarvisConsent() {
  if (hasConsent(useStore.getState().S)) return true
  const target = consentTarget(await disclosure().catch(() => null), coachVia())
  if (target && !target.local) {
    const { askAiConsent } = await import('./CoachConsentSheet.jsx')
    if (!await askAiConsent(target)) return false
    await allowAi(target).catch(() => {})
  }
  useStore.getState().update(s => { s.coach = { ...(s.coach || emptyCoach()), consent: { agreedAt: new Date().toISOString(), version: CONSENT_VERSION } } })
  // The server checks the go-ahead in the saved copy, so it is sent now, not after the debounce.
  await useStore.getState().pushState?.()
  return true
}

/** Waits for the answer to the question just asked: the `ask` proposal, or the job's failure. */
async function waitForAnswer(cancelled) {
  const t0 = Date.now()
  let sawJob = false
  while (!cancelled() && Date.now() - t0 < MAX_WAIT_MS) {
    const s = await coachStatus().catch(() => null)
    if (s?.pending?.kind === 'ask' && !s.job) return { answer: String(s.pending.answer || ''), id: s.pending.id }
    if (s?.job) sawJob = true
    else if (sawJob || Date.now() - t0 > 6000) {
      const cls = s?.lastError?.errorClass || (s?.last?.outcome === 'failed' ? (s.last.errorClass || 'internal') : null)
      if (cls) return { error: jobErrorText(cls, s?.lastError?.detail) }
    }
    await new Promise(r => setTimeout(r, POLL_MS))
  }
  return cancelled() ? null : { error: 'Hayden took too long to answer. Try again in a moment.' }
}

/**
 * The call. Runs while `useJarvis().active`; shows nothing of its own (the button that started it
 * shows the phase) unless typing is needed, then a small card with a text box.
 */
export default function JarvisLive() {
  const phase = useJarvis(s => s.phase)
  const panel = useJarvis(s => s.panel)
  const setPhase = p => useJarvis.setState({ phase: p })
  const [note, setNote] = useState('')
  const [typed, setTyped] = useState('')
  const oneShot = useRef(false), rec = useRef(null), closed = useRef(false), phaseRef = useRef('idle'), stopRef = useRef(() => {})
  phaseRef.current = phase

  useEffect(() => {
    // A question heard hands-free (JarvisHandsFree) goes straight to the coach.
    const q = useJarvis.getState().question
    if (q) { useJarvis.setState({ question: null }); oneShot.current = true; ask(q) } else
    if (Recognition) listen() // opened with a tap: start listening straight away
    else useJarvis.setState({ panel: true })
    return () => { closed.current = true; rec.current?.cancel(); stopSpeaking() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // A problem is said out loud and shown for a moment; the call waits for a tap.
  const problem = text => { setNote(text); setPhase('idle'); useUI.getState().toast(text); say(text).then(() => { if (oneShot.current) useJarvis.getState().end() }) }

  const listen = async () => {
    if (!Recognition) return
    stopSpeaking()
    setNote('')
    setPhase('listening')
    const l = listenOnce(Recognition, {})
    rec.current = l
    const out = await l.done
    if (rec.current === l) rec.current = null
    if (closed.current) return
    if (out.error === 'not-allowed' || out.error === 'service-not-allowed') {
      setPhase('idle')
      setNote(MOBILE ? 'Microphone blocked. Allow the microphone and speech for BadgeFit in your phone’s Settings, or type.' : 'Microphone blocked. Allow it in Settings → Safari → Microphone, or type.')
      useJarvis.setState({ panel: true }); return
    }
    if (out.text) { ask(out.text); return }
    setPhase('idle') // nothing heard: rest until the next tap
    if (out.error) { setNote('Voice did not work just now. Type instead.'); useJarvis.setState({ panel: true }) }
  }

  // Mid-workout, the things you would otherwise tap are done at once, with no AI (jarvis-actions.js).
  const command = async text => {
    const line = await runCommand(text)
    if (line == null) return false
    setPhase('idle')
    if (line) { setPhase('speaking'); say(line).then(() => { if (!closed.current) setPhase('idle') }) }
    return true
  }

  const ask = async text => {
    setNote('')
    if (await command(text)) return
    setPhase('thinking')
    let answer = null
    try {
      if (!await ensureJarvisConsent()) { problem('Okay. Hayden will wait until you say yes.'); return }
      await askCoach(text)
      const r = await waitForAnswer(() => closed.current)
      if (!r || closed.current) return
      if (!r.error) { answer = r.answer; resolvePending({ accepted: ['ask'] }).catch(() => {}) }
    } catch (e) {
      if (isDeclined(e)) { setPhase('idle'); return }
      // The coach switched off on this server is the admin's to fix: say so once, quietly.
      if (e?.data?.code === 'off') useUI.getState().toast(OFF_TEXT)
      // A guest out of questions for today still gets Hayden's answer from the plan, below.
      if (e?.data?.code === 'cap' && !useStore.getState().user) useUI.getState().toast('That is today\'s free questions with Hayden. Sign up to keep asking.')
      // A member out of this week's free questions, or a pass's questions for today (api/passes.js).
      if (e?.data?.code === 'allowance' && e?.data?.error) useUI.getState().toast(e.data.error)
    }
    if (closed.current) return
    // The AI could not answer (the day's allowance, the service down, no signal): Hayden answers
    // from the plan instead, so he is never silent (lib/police/offline-jarvis.js).
    if (answer == null) answer = answerOffline(text, policeBrief(useStore.getState().S, todayISO()))
    setPhase('speaking')
    let stopped = false
    stopRef.current = () => { stopped = true }
    const spoke = await say(answer)
    if (closed.current) return
    if (!spoke && !stopped) useUI.getState().toast('Hayden answered but this phone did not play it. Turn the volume up (and the silent switch off), then tap him again.')
    // A question heard hands-free is one question: the call ends and hands-free listens again.
    if (oneShot.current) { useJarvis.getState().end(); return }
    if (Recognition && !useJarvis.getState().panel) listen(); else setPhase('idle')
  }


  // The button's tap while the call runs.
  useEffect(() => {
    useJarvis.setState({ tap: () => {
      const p = phaseRef.current
      if (p === 'listening') rec.current?.finish()
      else if (p === 'speaking') { stopRef.current(); stopSpeaking(); setPhase('idle') }
      else if (p === 'idle') listen()
    } })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (!panel) return null
  const label = { idle: 'Type to ask', listening: 'Listening…', thinking: 'Thinking…', speaking: 'Talking…' }[phase]
  return <div className="jl jl-v jl-t" role="dialog" aria-label="Type to Hayden">
    <div className="jl-top">
      <b>Hayden</b>
      {Recognition && <button className="jl-ic" onClick={() => useJarvis.setState({ panel: false })} aria-label="Back to voice" title="Back to voice"><Icon name="mic" /></button>}
      <button className="jl-ic" onClick={() => useJarvis.setState({ panel: false })} aria-label="Hide" title="Hide">–</button>
    </div>
    <div className="jl-state" aria-live="polite">{note || label}</div>
    <form className="jl-type" onSubmit={e => { e.preventDefault(); if (typed.trim() && phase !== 'thinking') { stopSpeaking(); rec.current?.cancel(); ask(typed.trim()); setTyped('') } }}>
      <input value={typed} onChange={e => setTyped(e.target.value)} placeholder="Ask Hayden…" aria-label="Your question" />
      <button type="submit" disabled={!typed.trim() || phase === 'thinking'}>Send</button>
    </form>
  </div>
}
