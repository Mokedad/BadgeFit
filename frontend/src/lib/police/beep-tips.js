// Beep test tips (Ronald, 22 Dec 2026, from his own beep test coaching): short advice shown on the
// beep test screens, not spoken. The list sits under the start screen; while you run, one tip sits
// at the bottom edge and moves on at each new level (tap it for the next). The treadmill run has no
// lines or turns, so it only shows the tips that still apply there.
export const BEEP_TIPS = [
  { id: 'pace', icon: 'figureRun', title: 'Pace it',
    text: 'Cruise the early levels. Count about 8 seconds to the other line, then build your speed a little at a time, not too much. By levels 4 to 6 you will find your groove.' },
  { id: 'beat', icon: 'stopwatch', title: 'On the beat',
    text: 'Touch the line on the beep and push off on that same beat. For the first 4 to 5 metres, drive like you are pushing a 20 kg weight: steady, not flat out. Carrying your momentum beats stopping to wait for the beep.' },
  { id: 'legs', icon: 'legs', title: 'Use your legs',
    text: 'Your squat and explosive training is for this. Drive up off the line from your quads and thighs so they do not tire.' },
  { id: 'breath', icon: 'repeat', title: 'Breathing',
    text: 'A guide: two steps in through your nose, one step out through your mouth, up to level 5 or 6 if you can. When that gets hard, take a double breath in through your mouth and a big blow out. Get back to nose breathing if you can and you will go further.' },
  { id: 'switch', icon: 'swap', title: 'Switch legs',
    text: 'Change legs every now and then. If your right side is doing all the pushing off, turn off your left.' },
]

const TREADMILL = new Set(['legs', 'breath'])
export const tipsFor = (treadmill = false) => treadmill ? BEEP_TIPS.filter(t => TREADMILL.has(t.id)) : BEEP_TIPS

// The tip for a level while running: a new one each level, round the list. `skip` adds taps.
export function tipAt(level, treadmill = false, skip = 0) {
  const list = tipsFor(treadmill)
  const i = ((Math.max(1, level || 1) - 1 + skip) % list.length + list.length) % list.length
  return list[i]
}
