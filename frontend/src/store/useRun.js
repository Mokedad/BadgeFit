// The guided run in progress (BadgeFit), outside any one screen: leaving the screen does not end
// it. Full screen, or minimised to a bar with play, pause and end, like music
// (components/RunHost.jsx, components/RunPlayer.jsx).
import { create } from 'zustand'

// The sound for a run that starts itself after the count: a phone only lets sound start from a tap,
// so it is made in the tap that began the count and handed to the player.
let primed = null
export const primeRunSound = () => { try { primed = primed && primed.state !== 'closed' ? primed : new (window.AudioContext || window.webkitAudioContext)(); primed.resume?.() } catch { primed = null } }
export const takeRunSound = () => { const c = primed; primed = null; return c && c.state !== 'closed' ? c : null }

export const useRun = create(set => ({
  run: null,
  minimized: false,
  // `go`: already counted in (components/CountIn.jsx), so the run starts by itself, no second Start.
  go: false,
  open: (run, { go = false } = {}) => set(s => (s.run && s.run.id === run?.id ? { minimized: false } : { run, minimized: false, go })),
  minimize: () => set({ minimized: true }),
  restore: () => set({ minimized: false }),
  close: () => set({ run: null, minimized: false, go: false }),
}))
