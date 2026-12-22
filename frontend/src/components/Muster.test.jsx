// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useStore } from '../store/useStore.js'
import { installPlanIn } from '../lib/police/install-plan.js'
import { dayInfo } from '../lib/police/day-info.js'
import { addDays } from '../lib/police/road.js'
import { mondayOf } from '../lib/police/week-edit.js'
import { todayISO } from '../lib/format.js'
import Muster, { openMuster, useMuster } from './Muster.jsx'
import { useNearby } from './NearbyBots.jsx'
import CheerBubble, { showCheers, useCheers } from './CheerBubble.jsx'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
let host, root
const today = todayISO()

/** A member some weeks in, with a gym day put on today whatever weekday this runs on. */
function member() {
  const S = { ...useStore.getState().S, police: { name: 'Sam', age: 30 }, routines: [], week: {}, dayPlan: {}, workouts: [], bodyweight: [{ d: today, w: 84.4 }], exWeights: {}, active: null }
  const start = addDays(mondayOf(today), -14)
  installPlanIn(S, { level: 'beginner', date: addDays(start, 80), today: start, now: 1 })
  Object.assign(S.police, { start, joined: start })
  S.workouts = [{ id: 'w0', d: addDays(today, -8), start: 1, end: 2, entries: [] }]
  const gym = Array.from({ length: 7 }, (_, i) => addDays(mondayOf(today), i)).find(iso => dayInfo(S, iso).kind === 'gym')
  S.dayPlan = { [today]: dayInfo(S, gym).gym[0].id }
  return S
}

beforeEach(async () => {
  globalThis.fetch = vi.fn(async () => ({ ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => ({}), text: async () => '{}' }))
  host = document.body.appendChild(document.createElement('div'))
  root = createRoot(host)
  useStore.setState({ S: member(), user: { id: 'u', name: 'Sam' } })
  await act(async () => root.render(<MemoryRouter><Muster /><CheerBubble /></MemoryRouter>))
  await act(async () => openMuster())
})
afterEach(async () => {
  await act(async () => root.unmount())
  host.remove(); useMuster.setState({ open: false, seen: false }); useNearby.setState({ live: [] }); useCheers.setState({ queue: [] })
})

describe('BadgeFit’s menu', () => {
  it('opens on today’s session with its figures and one Start', () => {
    const day = host.querySelector('.mn-day')
    expect(day.dataset.state).toBe('gym')
    expect(day.querySelector('h2').textContent).toBe(dayInfo(useStore.getState().S, today).name)
    expect([...day.querySelectorAll('dt')].map(x => x.textContent)).toEqual(['min', 'exercises', 'sets'])
    expect(day.querySelectorAll('.mn-moves li')).toHaveLength(3)
    expect(host.querySelectorAll('.mn-go')).toHaveLength(1)
    expect(host.querySelector('.mn-go').textContent).toBe('Start')
  })
  it('has the week and a tile for each part of the app', () => {
    expect(host.querySelectorAll('.mn-week>span')).toHaveLength(7)
    expect([...host.querySelectorAll('.mn-t')].map(x => x.dataset.tile)).toEqual(['Plan', 'Runs', 'Community', 'Progress'])
  })
  it('has no cartoon on it and says nothing about the PCT', () => {
    expect(host.querySelector('.mn .hb, .mn [class*="hb-"]')).toBe(null)
    expect(host.querySelector('.mn').textContent).not.toMatch(/PCT|Hayden/)
  })
  it('says who is training on the Community tile, not in a bubble over the menu', async () => {
    await act(async () => { useNearby.setState({ live: [{ id: 'm', name: 'Marcus', training: true }] }); showCheers([{ kind: 'training', from: 'Marcus' }]) })
    expect(host.querySelector('[data-tile="Community"]').textContent).toContain('Marcus is training')
    expect(host.querySelector('.cheer-pop')).toBe(null)
    await act(async () => useMuster.setState({ open: false }))
    expect(host.querySelector('.cheer-pop')).toBe(null)
  })
  it('keeps a cheer until the menu is closed', async () => {
    await act(async () => showCheers([{ kind: 'follow', from: 'Dean' }]))
    expect(host.querySelector('.cheer-pop')).toBe(null)
    await act(async () => useMuster.setState({ open: false }))
    expect(host.querySelector('.cheer-pop').textContent).toContain('Dean')
  })
})
