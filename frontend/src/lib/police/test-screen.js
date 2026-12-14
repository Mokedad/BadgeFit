// The PCT test screens, all laid out the same (components/TestDay.jsx): which test this is out of
// how many, one short line on what to do, a still photo, then the one big number and the one big
// button. The words and the photo for each test live here, so every screen reads alike.

/** One short line per test: what to do, never how it is scored. */
export const TEST_LINES = Object.freeze({
  bridge: 'Forearms and toes. Hold one straight line.',
  jump: 'Phone flat to your chest. Jump on the beep.',
  pushups: 'Chest down to fist height, arms straight at the top.',
  illinois: 'Lie face down at the start. Phone on the finish line.',
  beep: 'Reach the far line before each beep.',
  grip: 'Can you carry 35 kg in each hand for 30 seconds?',
});

/**
 * The still photo for each test, as a path under public/ (for example 'test-photos/pushups.jpg'),
 * or null to show BadgeFit's own drawing (lib/police/test-art.js). Only BadgeFit's own photos or
 * pictures it has made go here: no stock photos, nothing from openGym or the licensed exercise media.
 */
export const TEST_PHOTOS = Object.freeze({
  bridge: null, jump: null, pushups: null, illinois: null, beep: null, grip: null,
});

/** The line for a test, or '' for one this file does not know. */
export const testLine = id => TEST_LINES[id] || '';

/** The photo path for a test, or null for its drawing. */
export const testPhoto = (id, photos = TEST_PHOTOS) => photos[id] || null;

/** The short name for the top bar: "Beep test (20 m shuttle)" becomes "Beep test". */
export const shortName = name => String(name || '').replace(/ \(.*\)$/, '');

/** "Test 2 of 5", or just the name when it is the only test in the run. */
export function stepLabel(n, of, name = '') {
  if (!(of > 1) || !(n >= 1)) return shortName(name) || 'Test';
  return `Test ${Math.min(n, of)} of ${of}`;
}
