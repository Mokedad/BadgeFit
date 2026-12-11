/* Reading a plan from a photo (coach/plan-reader.js): Gemini only, bounded, the photo kept nowhere. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { makePlanReader, cleanLines, PER_DAY } from '../coach/plan-reader.js';

const img = Buffer.from('fake image').toString('base64');
const answer = text => async () => ({ ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) });

test('a photo comes back as plain plan lines', async () => {
  let sent = null;
  const r = makePlanReader({ keyFor: () => ({ key: 'k', base: 'https://g' }), fetchImpl: async (url, o) => { sent = JSON.parse(o.body); return answer('```\nMonday: Legs\nBack squat 4x8\n```')(); } });
  const out = await r.read('u1', { image: img, mime: 'image/jpeg' });
  assert.deepEqual(out, { ok: true, text: 'Monday: Legs\nBack squat 4x8' });
  assert.equal(sent.contents[0].parts[0].inline_data.data, img);
});

test('refuses what is not a photo, not a plan, too much, or with no Gemini', async () => {
  const ok = { keyFor: () => ({ key: 'k', base: 'https://g' }), fetchImpl: answer('NOT A PLAN') };
  assert.equal((await makePlanReader(ok).read('u1', { image: img, mime: 'text/html' })).status, 400);
  assert.equal((await makePlanReader(ok).read('u1', { image: img, mime: 'image/png' })).status, 422);
  assert.equal((await makePlanReader({ keyFor: () => null }).read('u1', { image: img, mime: 'image/png' })).status, 501);
  const r = makePlanReader({ ...ok, fetchImpl: answer('Day 1: A\nPlank 3x45s') });
  for (let i = 0; i < PER_DAY; i++) assert.equal((await r.read('u2', { image: img, mime: 'image/png' })).ok, true);
  assert.equal((await r.read('u2', { image: img, mime: 'image/png' })).status, 429);
});

test('cleans the lines', () => {
  assert.equal(cleanLines('  Run   20 min \n\n\u0007x'), 'Run 20 min\nx');
});

test('a machine photo comes back as up to three exercise names, or a no', async () => {
  const { makeMachineReader, machineNames } = await import('../coach/plan-reader.js');
  let sent = null;
  const r = makeMachineReader({ keyFor: () => ({ key: 'k', base: 'https://g' }), fetchImpl: async (url, o) => { sent = JSON.parse(o.body); return answer('1. Seated cable row\n- "Lat pulldown"\nStraight arm pulldown\nFace pull')(); } });
  assert.deepEqual(await r.read('u1', { image: img, mime: 'image/jpeg' }), { ok: true, names: ['Seated cable row', 'Lat pulldown', 'Straight arm pulldown'] });
  assert.match(sent.contents[0].parts[1].text, /gym equipment/);
  const no = makeMachineReader({ keyFor: () => ({ key: 'k', base: 'https://g' }), fetchImpl: answer('NOT EQUIPMENT') });
  assert.equal((await no.read('u1', { image: img, mime: 'image/png' })).status, 422);
  assert.deepEqual(machineNames('Leg press\n\nNOT EQUIPMENT'), ['Leg press']);
});

test('with the Coach on Claude, a photo goes to the Messages API as an image block', async () => {
  let url = null, sent = null, headers = null;
  const r = makePlanReader({
    keyFor: () => ({ provider: 'anthropic', key: 'sk-ant-k', base: 'https://a', model: 'claude-opus-5-5' }),
    fetchImpl: async (u, o) => {
      url = u; headers = o.headers; sent = JSON.parse(o.body);
      return { ok: true, status: 200, json: async () => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: 'Monday: Legs\nBack squat 4x8' }] }) };
    }
  });
  assert.deepEqual(await r.read('u1', { image: img, mime: 'image/jpeg' }), { ok: true, text: 'Monday: Legs\nBack squat 4x8' });
  assert.equal(url, 'https://a/v1/messages');
  assert.equal(headers['x-api-key'], 'sk-ant-k');
  assert.equal(sent.model, 'claude-opus-5-5');
  assert.deepEqual(sent.messages[0].content[0], { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: img } });
  assert.match(sent.messages[0].content[1].text, /training plan/);
});

test('with the Coach on Claude: no HEIC, a refusal or a NOT A PLAN is a no', async () => {
  const key = () => ({ provider: 'anthropic', key: 'k', base: 'https://a', model: 'm' });
  const reply = body => async () => ({ ok: true, status: 200, json: async () => body });
  assert.equal((await makePlanReader({ keyFor: key, fetchImpl: reply({}) }).read('u1', { image: img, mime: 'image/heic' })).status, 400);
  assert.equal((await makePlanReader({ keyFor: key, fetchImpl: reply({ stop_reason: 'refusal', content: [] }) }).read('u1', { image: img, mime: 'image/png' })).status, 502);
  assert.equal((await makePlanReader({ keyFor: key, fetchImpl: reply({ content: [{ type: 'text', text: 'NOT A PLAN' }] }) }).read('u1', { image: img, mime: 'image/png' })).status, 422);
  const bad = makePlanReader({ keyFor: key, fetchImpl: async () => ({ ok: false, status: 401, json: async () => ({ error: { message: 'invalid x-api-key' } }) }) });
  assert.equal((await bad.read('u1', { image: img, mime: 'image/png' })).status, 502);
});
