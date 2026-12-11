// PCT Lite's results: where each test falls short, and a starter week of exercises aimed at the
// gaps, weakest first. Each exercise has what it is for, a dose and three cues, for the slide
// cards (components/ExerciseSlides.jsx). The full plan, by week and day up to the test date, is
// BadgeFit's own (programme.js); this is the bridge to it. Pure.

export const LITE_EXERCISES = {
  pushup: { name: 'Push-ups', icon: 'arm', for: 'Strength for the push-up test', dose: '4 sets, stop 2 short of your max', cues: ['Hands under your shoulders, body in one straight line.', 'Chest down to fist height every rep.', 'Lock your arms out at the top.'] },
  kneepush: { name: 'Knee push-ups', icon: 'arm', for: 'More reps when full ones run out', dose: '2 sets of 12 after the full ones', cues: ['Knees down, hips stay in line with your shoulders.', 'Same depth as a full push-up.', 'Move to full ones once 15 feel clean.'] },
  plank: { name: 'Plank hold', icon: 'stopwatch', for: 'Builds the prone bridge', dose: '3 holds, add 10 s a week', cues: ['Forearms flat, elbows under your shoulders.', 'Squeeze your glutes so your hips do not sag.', 'End the hold when your form breaks, not the clock.'] },
  sideplank: { name: 'Side plank', icon: 'stopwatch', for: 'Keeps the bridge steady', dose: '2 × 30 s each side', cues: ['Elbow under your shoulder.', 'Hips high, body in one line.', 'Breathe slowly through it.'] },
  squat: { name: 'Squats', icon: 'arrowUp', for: 'Leg drive for the jump and the turns', dose: '4 × 8 to 12', cues: ['Feet shoulder width, chest up.', 'Sit back and down to thigh level.', 'Drive up hard through your whole foot.'] },
  jumpsquat: { name: 'Jump squats', icon: 'arrowUp', for: 'Power for the vertical jump', dose: '4 × 6, full rest between', cues: ['Quarter squat and swing your arms.', 'Jump as high as you can.', 'Land soft and reset each rep.'] },
  cones: { name: 'Cone weave', icon: 'shuffle', for: 'Agility for the Illinois run', dose: '6 runs of the course, walk back', cues: ['Stay low around each cone.', 'Short, quick steps on the turns.', 'Practise the get-up from face down.'] },
  intervals: { name: 'Intervals', icon: 'speaker', for: 'Speed and fitness for the beep test', dose: '8 × 1 min fast, 1 min easy', cues: ['Fast means hard but steady, not a sprint.', 'Walk or jog the easy minute.', 'Add one round every two weeks.'] },
  shuttle: { name: 'Shuttle runs', icon: 'speaker', for: 'The 20 m turns of the beep test', dose: '3 rounds, level 5 up to your best + 1', cues: ['Touch the line with one foot.', 'Turn low and push off hard.', 'Pace it with the beep test in the app.'] },
  base: { name: 'Easy run', icon: 'figureRun', for: 'The fitness base the beep test sits on', dose: '30 to 40 min easy, once a week', cues: ['Easy enough to talk in full sentences.', 'Same pace from start to finish.', 'Add 5 minutes each fortnight.'] },
}

// The exercises that close each gap, most useful first.
export const LITE_FIX = {
  pushups: ['pushup', 'kneepush'],
  bridge: ['plank', 'sideplank'],
  jump: ['squat', 'jumpsquat'],
  illinois: ['cones', 'squat'],
  beep: ['intervals', 'shuttle', 'base'],
}

// The kind of work each test needs, in two or three words, for the results tab.
export const LITE_WORK = {
  pushups: 'Push strength',
  bridge: 'Core',
  jump: 'Leg power',
  illinois: 'Speed and turns',
  beep: 'Running fitness',
}

/**
 * Which test the results open on, from readiness() rows: the weakest one short of its mark,
 * else the first not tried yet, else the first. Null when there are no rows.
 */
export function liteTab(rows) {
  const list = rows || []
  const short = list.filter(r => r.ev && !r.ev.pass).sort((a, b) => a.ev.pct - b.ev.pct)[0]
  return (short || list.find(r => !r.ev) || list[0])?.std.id ?? null
}

// What keeps every mark once they are all reached.
const KEEP = ['pushup', 'plank', 'intervals', 'base']

/**
 * From readiness() rows ([{ std, latest, ev }]): what to show under the results.
 * { kind: 'empty' | 'keep' | 'gaps', gaps: [std ids, weakest first], untried: n, exercises: [ids] }
 */
export function litePlan(rows, max = 5) {
  const tested = (rows || []).filter(r => r.ev)
  const untried = (rows || []).length - tested.length
  if (!tested.length) return { kind: 'empty', gaps: [], untried, exercises: [] }
  const gaps = tested.filter(r => !r.ev.pass).sort((a, b) => a.ev.pct - b.ev.pct).map(r => r.std.id)
  if (!gaps.length) return { kind: 'keep', gaps, untried, exercises: KEEP.slice(0, max) }
  // The first exercise for each gap, weakest first, then the second ones, until the list is full.
  const out = []
  for (let round = 0; out.length < max && round < 3; round++) {
    for (const id of gaps) {
      const ex = (LITE_FIX[id] || [])[round]
      if (ex && !out.includes(ex) && out.length < max) out.push(ex)
    }
  }
  return { kind: 'gaps', gaps, untried, exercises: out }
}
