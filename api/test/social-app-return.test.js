/* Sign in with Google from the BadgeFit phone app (?app=1): the return from Google goes straight
   to badgefit://pair with a pairing code the app redeems, or with ?error=, and closes the
   iPhone's sign-in sheet. A sign-in started on the website still comes back to the website.
   Real server.js in a child, Google's token endpoint mocked (google-token-mock.mjs). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { boundPort } from './helpers.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const API = path.join(HERE, '..');

async function startServer(t) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gym-social-'));
  const nonceFile = path.join(dataDir, 'nonce');
  const child = spawn(process.execPath, ['--import', path.join(HERE, 'google-token-mock.mjs'), 'server.js'], {
    cwd: API, stdio: ['ignore', 'pipe', 'pipe'],
    env: {
      ...process.env, PORT: '0', DATA_DIR: dataDir, ORIGIN: 'http://localhost:8080', RP_ID: 'localhost',
      GOOGLE_CLIENT_ID: 'cid.apps.googleusercontent.com', GOOGLE_CLIENT_SECRET: 'shh', PASSKEYS: '0', GOOGLE_MOCK_NONCE_FILE: nonceFile
    }
  });
  const h = { log: '', nonceFile };
  child.stdout.on('data', d => h.log += d);
  child.stderr.on('data', d => h.log += d);
  t.after(() => { child.kill('SIGKILL'); fs.rmSync(dataDir, { recursive: true, force: true }); });
  h.api = `http://127.0.0.1:${await boundPort(child, () => h.log)}`;
  return h;
}

// Start at /api/auth/google, then come back from "Google" with a code and the state it was given.
async function roundTrip(h, query = '', back = {}) {
  const start = await fetch(`${h.api}/api/auth/google${query}`, { redirect: 'manual' });
  assert.equal(start.status, 302);
  const to = new URL(start.headers.get('location'));
  assert.equal(to.origin + to.pathname, 'https://accounts.google.com/o/oauth2/v2/auth');
  fs.writeFileSync(h.nonceFile, to.searchParams.get('nonce'));
  const q = new URLSearchParams({ code: 'one-time', state: to.searchParams.get('state'), ...back });
  const cb = await fetch(`${h.api}/api/auth/google/callback?${q}`, { redirect: 'manual', headers: { Cookie: start.headers.get('set-cookie').split(';')[0] } });
  assert.equal(cb.status, 302);
  return cb;
}

test('the app\'s Google sign-in comes back to badgefit://pair with a code that signs the app in', async t => {
  const h = await startServer(t);
  const config = await (await fetch(`${h.api}/api/config`)).json();
  assert.equal(config.socialApp, true);

  const cb = await roundTrip(h, '?app=1');
  const loc = cb.headers.get('location');
  const m = /^badgefit:\/\/pair\?code=([A-Z2-9]{8})&new=1$/.exec(loc);
  assert.ok(m, loc);
  const redeem = await fetch(`${h.api}/api/pair/redeem`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: m[1] }) });
  assert.equal(redeem.status, 200, h.log);
  // One-shot: the same code does not work twice.
  const again = await fetch(`${h.api}/api/pair/redeem`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: m[1] }) });
  assert.notEqual(again.status, 200);

  // The same Google account again: the same profile, no longer new.
  const second = (await roundTrip(h, '?app=1')).headers.get('location');
  assert.match(second, /^badgefit:\/\/pair\?code=[A-Z2-9]{8}$/);
});

test('a refused or cancelled Google sign-in from the app goes back to the app with the reason', async t => {
  const h = await startServer(t);
  const cb = await roundTrip(h, '?app=1', { error: 'access_denied' });
  assert.equal(cb.headers.get('location'), 'badgefit://pair?error=cancelled');
});

test('a sign-in started on the website still comes back to the website, signed in', async t => {
  const h = await startServer(t);
  const cb = await roundTrip(h);
  assert.equal(cb.headers.get('location'), 'http://localhost:8080/?welcome=1#/police');
  assert.ok(cb.headers.getSetCookie().some(c => c.startsWith('gymsid=')), 'session cookie');
});
