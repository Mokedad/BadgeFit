// BadgeFit: other members' Haydens, when they are nearby with BadgeFit open and both have "Meet
// bots nearby" on (api/nearby.js; off by default, members only). Hayden waves at the closest new
// one. The other bots stand in a row above the bar, in their own colours and gear:
//   tap        their card: first name and the three numbers they share (BotCardSheet)
//   double tap send a love; it pops up on their screen through their Hayden
//   hold       follow them (the bell, on Community); hold again to stop
//   flick      move them aside: they hang out in the corner until tapped (Hide for good is on the card)
// Where you are never shows: the server answers only "nearby", and forgets the rest in minutes.
import { useEffect, useRef, useState } from 'react'
import { create } from 'zustand'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { api } from '../lib/api.js'
import { botCard } from '../lib/police/bot-card.js'
import { swallowNextClick } from '../lib/swallow-click.js'
import { confirmSheet } from '../sheets.jsx'
import { botSvg } from './HaydenBot.jsx'
import { showCheers } from './CheerBubble.jsx'
import { useRun } from '../store/useRun.js'
import { useLocation } from 'react-router-dom'
import { nextScene, wander } from '../lib/police/bot-play.js'
import { isLite } from '../lib/app-flavour.js'
import Icon from './Icon.jsx'
import Say from './Say.jsx'

const EVERY_MS = 30000
export const useNearby = create(() => ({ near: [], said: {}, live: [], tucked: [] }))
// Flicked aside: they hang out together in the corner for now (not hidden, not unfollowed).
const tuck = b => useNearby.setState(s => ({ tucked: [...new Set([...s.tucked, b.id])] }))
const untuckAll = () => useNearby.setState({ tucked: [] })

/** Hayden on this phone reacts (components/HaydenBuddy.jsx listens): one symbol, one mood. */
export const haydenSays = (sym, mood = 'happy', ms = 1800) => window.dispatchEvent(new CustomEvent('hayden-react', { detail: { sym, mood, ms } }))

const post = (path, body) => api(path, { method: 'POST', body: JSON.stringify(body || {}) })
const toast = m => useUI.getState().toast(m)
const said = (id, sym) => { useNearby.setState(s => ({ said: { ...s.said, [id]: sym } })); setTimeout(() => useNearby.setState(s => { const n = { ...s.said }; delete n[id]; return { said: n } }), 1800) }

export async function sendCheer(b, kind = 'love') {
  try { await post('/api/nearby/cheer', { id: b.id, kind }); said(b.id, kind === 'love' ? '❤️' : '👍'); haydenSays(kind === 'love' ? '❤️' : '👍', 'love') }
  catch (e) { toast(e?.status === 429 ? 'One at a time' : `Could not reach ${b.name} right now`) }
}
export async function toggleFollow(b) {
  const on = !b.followed
  try {
    await post('/api/nearby/follow', { id: b.id, on })
    useNearby.setState(s => ({ near: s.near.map(x => (x.id === b.id ? { ...x, followed: on } : x)) }))
    said(b.id, on ? '🔔' : '👋'); toast(on ? `Following ${b.name}. They are at the top of Community` : `Stopped following ${b.name}`)
    return on
  } catch { toast(`${b.name} is not nearby any more`); return b.followed }
}
export const hideBot = b => confirmSheet({
  title: `Block ${b.name}?`, message: 'You will not see each other: not their bot, not their posts. Any follow between you ends.',
  confirmText: 'Block', danger: true,
  onConfirm: async () => {
    useNearby.setState(s => ({ near: s.near.filter(x => x.id !== b.id) }))
    try { await post('/api/nearby/hide', { id: b.id }) } catch { /* gone anyway */ }
  },
})

/** A member's card: who, their three numbers, and what you can do. Also used by the bell. */
export function BotCardSheet({ b, close, onChange }) {
  const [f, setF] = useState(!!b.followed)
  const tile = (n, label) => <div className="nb-tile"><b>{n}</b><span>{label}</span></div>
  return <div className="nb-card">
    <span className="nb-card-bot" style={{ '--line': b.colour }} dangerouslySetInnerHTML={{ __html: botSvg({ line: b.colour, gear: b.gear || [], eyes: 'happy', pose: 'wave' }) }} />
    <h3>{b.name}</h3>
    {b.active === false && <p className="muted small">Not training nearby right now</p>}
    {b.stats && <div className="nb-tiles">{tile(b.stats.week, 'this week')}{isLite() ? tile(b.stats.ready + '%', 'PCT ready') : null}{tile(b.stats.streak, b.stats.streak === 1 ? 'week in a row' : 'weeks in a row')}</div>}
    <div className="nb-acts">
      <button className="pf-go" onClick={() => { sendCheer(b, 'love'); close() }}><Icon name="heart" /> Love</button>
      <button className="btn" onClick={() => { sendCheer(b, 'like'); close() }}><Icon name="check" /> Like</button>
      <button className="btn" onClick={async () => { const on = await toggleFollow({ ...b, followed: f }); setF(on); onChange?.({ ...b, followed: on }) }}>{f ? 'Following' : 'Follow'}</button>
      <button className="btn ghost nb-hide" onClick={() => { close(); hideBot(b) }}>Block</button>
    </div>
  </div>
}
export const openBotCard = (b, onChange) => useUI.getState().openSheet(close => <BotCardSheet b={b} close={close} onChange={onChange} />)

// What a bot does by itself, now and then: a wave, a little dance, a cheer, a hello.
const LIFE = [{ pose: 'wave', eyes: 'happy', say: 'Hi!' }, { pose: 'cheer', eyes: 'happy', cls: 'nb-dance' }, { pose: 'fist', eyes: 'determined' }, { pose: 'wave', eyes: 'happy', cls: 'nb-hop' }]

function OtherBot({ b, said, act, at }) {
  const press = useRef(null), lastTap = useRef(0), holdT = useRef(0), tapT = useRef(0)
  const [dx, setDx] = useState(0)
  const down = e => {
    press.current = { x: e.clientX, y: e.clientY, held: false, moved: false }
    e.currentTarget.setPointerCapture?.(e.pointerId)
    clearTimeout(holdT.current)
    holdT.current = setTimeout(() => { if (!press.current || press.current.moved) return; press.current.held = true; try { navigator.vibrate?.(20) } catch { /* none */ } swallowNextClick(); toggleFollow(b) }, 500)
  }
  const move = e => {
    const p = press.current
    if (!p) return
    const d = e.clientX - p.x
    if (Math.abs(d) > 12 || Math.abs(e.clientY - p.y) > 12) { p.moved = true; clearTimeout(holdT.current) }
    if (p.moved) setDx(d)
  }
  const up = () => {
    const p = press.current; press.current = null
    clearTimeout(holdT.current)
    if (!p) return
    if (p.moved) { const out = Math.abs(dx) > 60; setDx(0); if (out) tuck(b); return }
    if (p.held) return
    const at = Date.now()
    if (at - lastTap.current < 320) { clearTimeout(tapT.current); lastTap.current = 0; sendCheer(b, 'love'); return }
    lastTap.current = at
    tapT.current = setTimeout(() => openBotCard(b), 330)
  }
  const look = act || { pose: 'idle', eyes: 'open' }
  return <button type="button" className={'nb-bot nb-free' + (look.cls ? ' ' + look.cls : '') + (b.training ? ' nb-training' : '')} style={{ left: (at?.x ?? 6) + '%', top: (at?.y ?? 60) + '%', transform: dx ? `translateX(${dx}px)` : undefined, opacity: dx ? Math.max(0.2, 1 - Math.abs(dx) / 160) : undefined }}
    onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { press.current = null; setDx(0) }} onContextMenu={e => e.preventDefault()}
    aria-label={`${b.name}${b.training ? ', training now' : ''}. Tap for their card, double tap to send love, hold to follow, flick to move aside`}>
    {(said || look.say) && <span className="hb-say nb-say" aria-hidden="true"><Say v={said || look.say} /></span>}
    {b.followed && <span className="nb-bell" aria-hidden="true"><Icon name="bell" /></span>}
    <span className="nb-svg" dangerouslySetInnerHTML={{ __html: botSvg({ line: b.colour, gear: b.gear || [], eyes: look.eyes, pose: look.pose, act: b.training ? 'run' : null }) }} />
    <small>{b.training ? 'Training' : b.name}</small>
  </button>
}

/**
 * In the app at all (no place needed): followers' bells show you about, or training now, and you
 * see who you follow is training. Someone starting to train pops up as Hayden's bubble.
 */
function usePresence(on) {
  // Both hooks every render: `a || useRun()` skipped the second once a workout started, and React
  // blanked the screen (a different number of hooks).
  const inWorkout = useStore(s => !!s.S.active)
  const inRun = useRun(s => !!s.run)
  const training = inWorkout || inRun
  const was = useRef(new Set())
  useEffect(() => {
    if (!on) { useNearby.setState({ live: [] }); return }
    let stop = false
    const ping = () => {
      if (stop || document.hidden) return
      const st = useStore.getState()
      post('/api/presence', { card: botCard(st.S, st.user, new Date(), training) }).then(r => {
        const live = r?.live || []
        const now = new Set(live.filter(b => b.training).map(b => b.id))
        const started = live.filter(b => b.training && !was.current.has(b.id))
        was.current = now
        useNearby.setState({ live })
        if (started.length) showCheers(started.map(b => ({ kind: 'training', from: b.name, colour: b.colour })))
      }).catch(() => {})
    }
    ping()
    const t = setInterval(ping, 60000)
    const back = () => { if (!document.hidden) ping() }
    document.addEventListener('visibilitychange', back)
    return () => { stop = true; clearInterval(t); document.removeEventListener('visibilitychange', back) }
  }, [on, training])
}

/** Who you follow and is training right now, as small rings (the Road's top row). A tap opens their page. */
export function LiveFriends() {
  const on = useNearby(s => s.live).filter(b => b.training).slice(0, 2)
  if (!on.length) return null
  return on.map(b => <button key={b.id} type="button" className="rd-live" onClick={() => import('../views/Community.jsx').then(m => m.openPerson(b.id))} aria-label={`${b.name} is training now`}>
    <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: botSvg({ line: b.colour, head: true, eyes: 'determined' }) }} />
  </button>)
}

export default function NearbyBots({ hidden = false }) {
  const member = useStore(s => !!s.user && !!s.S.police?.level)
  usePresence(member)
  const on = useStore(s => !!s.S.police?.nearbyOn && !!s.user)
  const near = useNearby(s => s.near)
  const saidMap = useNearby(s => s.said)
  const covered = useUI(s => s.sheets.length > 0)
  const greeted = useRef(new Set())
  useEffect(() => {
    if (!on || !navigator.geolocation) { useNearby.setState({ near: [] }); return }
    let stop = false, t = 0
    const tick = () => {
      if (stop) return
      if (document.hidden) { t = setTimeout(tick, EVERY_MS); return }
      navigator.geolocation.getCurrentPosition(async pos => {
        try {
          const st = useStore.getState()
          const r = await post('/api/nearby', { lat: pos.coords.latitude, lon: pos.coords.longitude, card: botCard(st.S, st.user, new Date(), !!st.S.active || !!useRun.getState().run) })
          const list = r?.near || []
          // Hayden waves at the closest one he has not met yet.
          const fresh = list.find(b => !greeted.current.has(b.id))
          list.forEach(b => greeted.current.add(b.id))
          if (fresh) { haydenSays('👋', 'happy'); said(fresh.id, '👋') }
          useNearby.setState({ near: list })
          // Anything sent to you (kept on the server, api/cheers.js) pops up as Hayden's bubble.
          showCheers(r?.inbox)
        } catch { /* offline: try again next time */ }
      }, () => { /* location refused or unavailable */ }, { enableHighAccuracy: false, maximumAge: 60000, timeout: 15000 })
      t = setTimeout(tick, EVERY_MS)
    }
    tick()
    const bye = () => { if (document.hidden) post('/api/nearby/leave').catch(() => {}) }
    document.addEventListener('visibilitychange', bye)
    return () => { stop = true; clearTimeout(t); document.removeEventListener('visibilitychange', bye); post('/api/nearby/leave').catch(() => {}); useNearby.setState({ near: [] }) }
  }, [on])
  // Who shows: bots nearby, and anyone you follow who is training now, wherever they are.
  const live = useNearby(s => s.live)
  const tucked = useNearby(s => s.tucked)
  // With a plan, the ones you follow who are training stand in the Road's top row (LiveFriends),
  // not on top of what you are reading. Bots nearby still wander: meeting them is the point.
  const calm = useStore(s => !!s.S.police?.start) && !isLite()
  const all = [...near, ...(calm ? [] : live).filter(b => b.training && !near.some(n => n.id === b.id))].map(b => ({ ...b, training: b.training || live.some(l => l.id === b.id && l.training) }))
  const out = all.filter(b => !tucked.includes(b.id)).slice(0, 3)
  const aside = all.filter(b => tucked.includes(b.id))
  const play = usePlay(out.map(b => b.id).join(','), out.length)
  const path = useLocation().pathname
  // Community shows the same people as bubbles at its top: no bots over the feed.
  if (path === '/community') hidden = true
  if (hidden || !all.length || covered) return null
  return <>
    {/* They wander the screen like Hayden and play together now and then (lib/police/bot-play.js). */}
    {out.length > 0 && <div className="nb-field" aria-label="Bots about">{out.map((b, i) => <OtherBot key={b.id} b={b} said={saidMap[b.id]} act={play.acts[i]} at={play.places[i]} />)}</div>}
    {/* Flicked aside: they hang out together in the corner. A tap brings them back. */}
    {aside.length > 0 && <button type="button" className="nb-corner" onClick={untuckAll} aria-label={`${aside.length} ${aside.length === 1 ? 'bot' : 'bots'} hanging out. Tap to bring them back`}>
      {aside.slice(0, 4).map(b => <span key={b.id} className="nb-svg" dangerouslySetInnerHTML={{ __html: botSvg({ line: b.colour, head: true, eyes: 'happy' }) }} />)}
    </button>}
  </>
}

/** Plays out scenes (wander, high five, chat, a game) one step every 1.5 s, a new one every few seconds. */
function usePlay(key, n) {
  const [st, setSt] = useState(() => ({ places: wander(n), acts: [] }))
  useEffect(() => {
    if (!n) return
    const timers = []
    let stop = false
    const run = () => {
      if (stop) return
      const sc = nextScene(n)
      setSt(x => ({ ...x, places: sc.places, acts: [] }))
      // Walk there first (1.6 s), then the steps.
      sc.steps.forEach((step, i) => timers.push(setTimeout(() => !stop && setSt(x => ({ ...x, acts: step })), 1700 + i * 1500)))
      timers.push(setTimeout(() => !stop && setSt(x => ({ ...x, acts: [] })), 1700 + sc.steps.length * 1500))
      timers.push(setTimeout(run, 1700 + sc.steps.length * 1500 + 4000 + Math.random() * 5000))
    }
    // Hello first, as they arrive.
    setSt({ places: wander(n), acts: Array.from({ length: n }, () => ({ pose: 'wave', eyes: 'happy', say: 'Hi!' })) })
    timers.push(setTimeout(run, 3000))
    return () => { stop = true; timers.forEach(clearTimeout) }
  }, [key, n])
  return st
}

