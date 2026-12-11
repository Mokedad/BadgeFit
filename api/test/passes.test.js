/* BadgeFit's passes (passes.js, coach/core/passes.js): App Store transactions believed only when
 * signed through the trusted root, kept to one account, and the Hayden question allowance.
 * The certificate chain in fixtures/apple-test-chain.json is made up for these tests. */
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { tempData } from './helpers.mjs';

tempData();
process.env.PASSES_LIVE = '1';
const passes = await import('../passes.js');
const core = await import('../coach/core/passes.js');
const chain = JSON.parse(fs.readFileSync(new URL('./fixtures/apple-test-chain.json', import.meta.url), 'utf8'));
const root = new crypto.X509Certificate(Buffer.from(chain.root, 'base64'));
const DAY = 86400000;
const T0 = Date.UTC(2026, 11, 14, 9); // a Monday

function sign(payload, { x5c = [chain.leaf, chain.intermediate, chain.root], key = chain.leafKey } = {}) {
  const h = Buffer.from(JSON.stringify({ alg: 'ES256', x5c })).toString('base64url');
  const p = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.sign('sha256', Buffer.from(h + '.' + p), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url');
  return `${h}.${p}.${sig}`;
}
const tx = (uid, over = {}) => ({
  transactionId: 't-' + Math.random().toString(36).slice(2), originalTransactionId: 'o1',
  bundleId: 'au.com.badgefit.app', productId: core.PRODUCTS.pct.appleId, purchaseDate: T0,
  type: 'Non-Renewing Subscription', environment: 'Sandbox', appAccountToken: passes.accountToken(uid), ...over,
});

test('a transaction signed through the trusted root is believed', () => {
  const v = passes.verifySignedTransaction(sign({ productId: 'x' }), { root });
  assert.equal(v.ok, true);
  assert.equal(v.tx.productId, 'x');
});

test('anything else is refused: no root, another root, a changed payload, a forged signature', () => {
  const good = sign({ productId: 'x' });
  assert.equal(passes.verifySignedTransaction(good, { root: null }).ok, false);
  const [h, , s] = good.split('.');
  const tampered = `${h}.${Buffer.from(JSON.stringify({ productId: 'y' })).toString('base64url')}.${s}`;
  assert.equal(passes.verifySignedTransaction(tampered, { root }).error, 'bad signature');
  const other = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey.export({ type: 'pkcs8', format: 'pem' });
  assert.equal(passes.verifySignedTransaction(sign({ productId: 'x' }, { key: other }), { root }).error, 'bad signature');
  // The leaf presented as its own root: the chain does not end at the trusted certificate.
  assert.equal(passes.verifySignedTransaction(sign({}, { x5c: [chain.leaf, chain.intermediate, chain.leaf] }), { root }).error, 'not signed by Apple');
  assert.equal(passes.verifySignedTransaction('a.b', { root }).ok, false);
});

test('a pass runs 12 weeks from the purchase; a second one starts where the first ends', () => {
  const ends = core.passEnds([
    { productKey: 'pct', purchasedAt: T0 },
    { productKey: 'pct', purchasedAt: T0 + 10 * DAY },
  ]);
  assert.equal(ends.pct, T0 + 168 * DAY);
  assert.equal(ends.academy, null);
  const both = core.activePasses([{ productKey: 'bundle', purchasedAt: T0 }], T0 + 100 * DAY);
  assert.equal(both.pct, T0 + 168 * DAY);
  assert.equal(both.academy, T0 + 168 * DAY);
  assert.equal(core.activePasses([{ productKey: 'academy', purchasedAt: T0 }], T0 + 85 * DAY).any, false);
  assert.equal(core.activePasses([{ productKey: 'pct', purchasedAt: T0, revokedAt: T0 + DAY }], T0 + 2 * DAY).any, false);
});

test('Hayden: 3 free questions a week, 25 a day with a pass, none counted for an admin', () => {
  let usage = null;
  for (let i = 0; i < 3; i++) usage = core.countQuestion(usage, T0 + i * DAY);
  assert.equal(core.haydenAllowance({ usage, now: T0 + 3 * DAY }).left, 0);
  assert.equal(core.haydenAllowance({ usage, now: T0 + 7 * DAY }).left, 3, 'a new week');
  assert.equal(core.haydenAllowance({ usage, pass: true, now: T0 + 2 * DAY }).left, 24);
  assert.equal(core.haydenAllowance({ unlimited: true }).unlimited, true);
});

test('a purchase is recorded once, for the account it was made for, and lifts the allowance', () => {
  const t = tx('alice');
  assert.deepEqual(passes.recordTransaction('alice', t), { ok: true, added: true });
  assert.deepEqual(passes.recordTransaction('alice', t), { ok: true, added: false }, 'a restore changes nothing');
  assert.equal(passes.recordTransaction('bob', { ...t, appAccountToken: passes.accountToken('bob') }).status, 409);
  assert.equal(passes.recordTransaction('bob', tx('alice')).status, 403, 'another account\'s token');
  assert.equal(passes.recordTransaction('alice', tx('alice', { bundleId: 'com.other' })).ok, false);
  assert.equal(passes.recordTransaction('alice', tx('alice', { productId: 'nope' })).ok, false);
  const s = passes.statusFor('alice', { now: T0 + DAY });
  assert.equal(s.passes.pct, T0 + 84 * DAY);
  assert.equal(s.passes.pctDays, 83);
  assert.equal(s.hayden.period, 'day');
});

test('the question gate: free members stop at 3 a week, admins never', () => {
  for (let i = 0; i < 3; i++) { assert.equal(passes.mayAsk('carol', { now: T0 }).ok, true); passes.countAsk('carol', { now: T0 }); }
  const no = passes.mayAsk('carol', { now: T0 });
  assert.equal(no.ok, false);
  assert.match(passes.allowanceLine(no.allowance), /3 free questions/);
  assert.equal(passes.mayAsk('carol', { unlimited: true, now: T0 }).ok, true);
  passes.recordTransaction('carol', tx('carol', { purchaseDate: T0 }));
  assert.equal(passes.mayAsk('carol', { now: T0 }).ok, true, 'a pass gives the day\'s allowance');
});

test('a refund takes the pass away', () => {
  const t = tx('dave');
  passes.recordTransaction('dave', t);
  passes.recordTransaction('dave', { ...t, revocationDate: T0 + DAY });
  assert.equal(passes.statusFor('dave', { now: T0 + 2 * DAY }).passes.pct, null);
});

test('the route takes signed transactions and answers the passes', async () => {
  const sent = [];
  const json = (res, code, obj) => sent.push({ code, obj });
  const routes = passes.passRoutes({ json, readBody: async req => req.body, readSession: req => req.user, isAdmin: () => false, root });
  const user = { id: 'erin' };
  await routes['GET /api/passes']({ user }, {});
  const token = sent.at(-1).obj.accountToken;
  assert.match(token, /^[0-9a-f-]{36}$/);
  const jws = sign(tx('erin', { purchaseDate: Date.now() }));
  await routes['POST /api/passes/apple']({ user, body: { transactions: [jws] } }, {});
  assert.equal(sent.at(-1).code, 200);
  assert.equal(sent.at(-1).obj.added, 1);
  assert.ok(sent.at(-1).obj.passes.pct > Date.now());
  await routes['POST /api/passes/apple']({ user, body: { transaction: 'junk' } }, {});
  assert.equal(sent.at(-1).code, 400);
  await routes['GET /api/passes']({ user: null }, {});
  assert.equal(sent.at(-1).code, 401);
});

test('the monthly runs to the end of each paid month, beside a 12-week pass', () => {
  const m = core.PRODUCTS.monthly;
  assert.equal(m.renews, true);
  // A renewal is a new transaction with a later end; the latest end counts.
  const ends = core.passEnds([
    { productKey: 'monthly', purchasedAt: T0, expiresAt: T0 + 30 * DAY },
    { productKey: 'monthly', purchasedAt: T0 + 30 * DAY, expiresAt: T0 + 60 * DAY },
  ]);
  assert.equal(ends.monthly, T0 + 60 * DAY);
  assert.equal(ends.pct, T0 + 60 * DAY);
  // It does not stack onto the 12 weeks: whichever ends later.
  const both = core.passEnds([{ productKey: 'pct', purchasedAt: T0 }, { productKey: 'monthly', purchasedAt: T0 + DAY, expiresAt: T0 + 31 * DAY }]);
  assert.equal(both.pct, T0 + 84 * DAY);
  // Lapsed: nothing running, so Hayden is back on the free tier.
  const a = core.activePasses([{ productKey: 'monthly', purchasedAt: T0, expiresAt: T0 + 30 * DAY }], T0 + 31 * DAY);
  assert.equal(a.any, false);
  assert.equal(a.monthly, null);
  // A monthly with no end date gives nothing.
  assert.equal(core.activePasses([{ productKey: 'monthly', purchasedAt: T0 }], T0 + DAY).any, false);
});

test('a monthly purchase is recorded with its end date, and answers the Hayden tier', () => {
  const m = core.PRODUCTS.monthly;
  assert.equal(passes.recordTransaction('mia', tx('mia', { productId: m.appleId, type: 'Auto-Renewable Subscription' })).ok, false, 'no end date');
  const r = passes.recordTransaction('mia', tx('mia', { productId: m.appleId, type: 'Auto-Renewable Subscription', expiresDate: T0 + 30 * DAY }));
  assert.equal(r.ok, true);
  const s = passes.statusFor('mia', { now: T0 + DAY });
  assert.equal(s.passes.monthly, T0 + 30 * DAY);
  assert.equal(s.passes.monthlyDays, 29);
  assert.equal(s.passes.any, true);
  assert.equal(passes.askTier('mia', { now: T0 + DAY }), 'pass');
  assert.equal(passes.askTier('mia', { now: T0 + 31 * DAY }), 'free');
});

test('the monthly is offered in the last two weeks of a 12-week pass, and not once it runs', () => {
  const pct = [{ productKey: 'pct', purchasedAt: T0 }];
  assert.equal(core.renewOffer(pct, T0 + 60 * DAY), null);
  assert.deepEqual(core.renewOffer(pct, T0 + 75 * DAY), { days: 9 });
  assert.equal(core.renewOffer(pct, T0 + 85 * DAY), null, 'ended: nothing to renew');
  assert.equal(core.renewOffer([...pct, { productKey: 'monthly', purchasedAt: T0 + 75 * DAY, expiresAt: T0 + 105 * DAY }], T0 + 76 * DAY), null);
  assert.equal(core.renewOffer([], T0), null);
});
