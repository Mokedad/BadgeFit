/* Hayden's chat by pass (BadgeFit): a question from someone with a paid pass is answered by
 * Claude, everyone else's by Gemini. The tier comes from the server's pass records, the keys
 * are the ones the admin saved, and without an Anthropic key a paid question falls back to
 * Gemini. While the passes are off, nothing is routed. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { tempData } from './helpers.mjs';

const dir = tempData();
process.env.PASSES_LIVE = '1';
const cfg = await import('../coach/config.js');
const passes = await import('../passes.js');
const FILE = path.join(dir, 'coach.json');

function onDisk(obj) {
  fs.writeFileSync(FILE, JSON.stringify(obj));
  cfg.reset();
  return cfg.load();
}
const key = (type, token) => ({ type, account: '', data: cfg.encrypt({ token }), connectedAt: '2026-12-11T00:00:00Z' });
const both = { anthropic: key('apikey', 'sk-ant-1'), gemini: key('apikey', 'AIza-1') };

test('a paid pass is answered by Claude, a free question by Gemini', () => {
  for (const provider of ['anthropic', 'gemini']) {
    const c = onDisk({ enabled: true, provider, auth: both });
    assert.equal(cfg.askProviderFor('pass', c), 'anthropic');
    assert.equal(cfg.askProviderFor('free', c), 'gemini');
  }
});

test('with no Anthropic key a paid question falls back to Gemini', () => {
  const c = onDisk({ enabled: true, provider: 'gemini', auth: { gemini: key('apikey', 'AIza-1') } });
  assert.equal(cfg.askProviderFor('pass', c), 'gemini');
});

test('with no Gemini key a free question stays on the chosen provider', () => {
  const c = onDisk({ enabled: true, provider: 'anthropic', auth: { anthropic: key('apikey', 'sk-ant-1') } });
  assert.equal(cfg.askProviderFor('free', c), 'anthropic');
});

test('nothing is routed without a tier, per profile, or onto a personal sign-in', () => {
  let c = onDisk({ enabled: true, provider: 'anthropic', auth: both });
  assert.equal(cfg.askProviderFor(null, c), 'anthropic');
  c = onDisk({ enabled: true, provider: 'anthropic', authMode: 'profile', auth: both });
  assert.equal(cfg.askProviderFor('free', c), 'anthropic');
  // A Gemini login that is someone's own, not an API key, is never borrowed.
  c = onDisk({ enabled: true, provider: 'anthropic', auth: { anthropic: key('apikey', 'sk-ant-1'), gemini: key('oauth', 'tok') } });
  assert.equal(cfg.askProviderFor('free', c), 'anthropic');
});

test('a routed question gets that provider\'s own key, under that provider\'s name', () => {
  onDisk({ enabled: true, provider: 'anthropic', auth: both });
  const cred = cfg.credentialFor('u1', 'gemini');
  assert.equal(cred.ok, true);
  assert.equal(cred.auth.token, 'AIza-1');
  const env = cfg.jobEnv('/tmp', cred, 'gemini');
  assert.ok(Object.values(env).includes('AIza-1'));
  assert.ok(!Object.values(env).includes('sk-ant-1'));
  // The default is still the chosen provider.
  assert.equal(cfg.credentialFor('u1').auth.token, 'sk-ant-1');
});

test('the tier comes from the pass records on the server', () => {
  const now = Date.parse('2026-12-11T00:00:00Z');
  fs.writeFileSync(path.join(dir, 'passes.json'), JSON.stringify({
    users: {
      paid: { token: 't1', purchases: [{ transactionId: '1', productKey: 'pct', purchasedAt: now - 86400000 }] },
      lapsed: { token: 't2', purchases: [{ transactionId: '2', productKey: 'pct', purchasedAt: now - 100 * 86400000 }] },
      refunded: { token: 't3', purchases: [{ transactionId: '3', productKey: 'pct', purchasedAt: now - 86400000, revokedAt: now }] },
    },
    claimed: {},
  }));
  passes.reset();
  assert.equal(passes.askTier('paid', { now }), 'pass');
  assert.equal(passes.askTier('lapsed', { now }), 'free');
  assert.equal(passes.askTier('refunded', { now }), 'free');
  assert.equal(passes.askTier('nobody', { now }), 'free');
  assert.equal(passes.askTier('guest-1', { guest: true, now }), 'free');
  assert.equal(passes.askTier('admin', { unlimited: true, now }), 'pass');
});
