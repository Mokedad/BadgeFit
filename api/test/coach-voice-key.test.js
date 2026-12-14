/* Hayden's voice with the Coach on Claude (BadgeFit): Claude has no voice, so the server voice
 * borrows the instance's saved Gemini API key, and only that: no key, a per-profile setup or a
 * personal sign-in means the phone's own voice. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { tempData } from './helpers.mjs';

const dir = tempData();
const cfg = await import('../coach/config.js');
const { geminiKey } = await import('../coach/tts.js');
const { visionKey } = await import('../coach/plan-reader.js');
const FILE = path.join(dir, 'coach.json');

function onDisk(obj) {
  fs.writeFileSync(FILE, JSON.stringify(obj));
  cfg.reset();
  return cfg.load();
}
const key = (type, token) => ({ type, account: '', data: cfg.encrypt({ token }), connectedAt: '2026-12-11T00:00:00Z' });

test('on Claude, the voice uses the saved Gemini key and photos go to Claude', () => {
  onDisk({ enabled: true, provider: 'anthropic', auth: { anthropic: key('apikey', 'sk-ant-1'), gemini: key('apikey', 'AIza-1') } });
  assert.deepEqual(geminiKey('u1'), { key: 'AIza-1', base: 'https://generativelanguage.googleapis.com' });
  assert.deepEqual(visionKey('u1'), { provider: 'anthropic', key: 'sk-ant-1', base: 'https://api.anthropic.com', model: 'claude-opus-5-5' });
});

test('on Claude with no Gemini key, the voice is the phone\'s', () => {
  onDisk({ enabled: true, provider: 'anthropic', auth: { anthropic: key('apikey', 'sk-ant-1') } });
  assert.equal(geminiKey('u1'), null);
});

test('a per-profile setup never borrows a shared Gemini key', () => {
  onDisk({ enabled: true, provider: 'anthropic', authMode: 'profile', auth: { gemini: key('apikey', 'AIza-1') } });
  assert.equal(geminiKey('u1'), null);
});

test('on Gemini, the voice and photos keep using its own key', () => {
  onDisk({ enabled: true, provider: 'gemini', auth: { gemini: key('apikey', 'AIza-2') } });
  assert.equal(geminiKey('u1').key, 'AIza-2');
  assert.equal(visionKey('u1').provider, 'gemini');
});

test('the model picked on the admin page is the one that reads photos', () => {
  onDisk({ enabled: true, provider: 'anthropic', models: { anthropic: 'claude-haiku-5-5' }, auth: { anthropic: key('apikey', 'sk-ant-1') } });
  assert.equal(visionKey('u1').model, 'claude-haiku-5-5');
});
