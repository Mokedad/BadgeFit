/* BadgeFit's passes on the server (docs/dev/BADGEFIT_PASSES.md): App Store purchases checked and
 * kept per account, and Hayden's question allowance that a pass raises.
 *
 * Switched off unless PASSES_LIVE=1. Off, every route still answers (so the app can tell the
 * server has the feature), no purchase is accepted and nobody's questions are counted.
 *
 * A purchase arrives as the signed transaction StoreKit 2 hands the phone (a JWS). It is only
 * believed once its certificate chain ends at Apple's root certificate, which the owner downloads
 * from Apple and puts in the data folder (APPLE_ROOT_CA, default DATA_DIR/AppleRootCA-G3.cer).
 * Without it every purchase is refused: the check fails closed. A transaction counts for one
 * account only, and must carry the token this server gave that account (appAccountToken), so a
 * purchase cannot be copied onto someone else.
 *
 * Kept in DATA_DIR/passes.json, written temp-then-rename: purchases per account, which
 * transaction belongs to whom, and the Hayden question counts. */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { PRODUCTS, productForAppleId, activePasses, haydenAllowance, countQuestion, daysLeft, renewOffer } from './coach/core/passes.js';

const DATA = process.env.DATA_DIR || '/data';
export const PASSES_LIVE = /^(1|true|yes|on)$/i.test(process.env.PASSES_LIVE || '');
export const APPLE_BUNDLE_ID = process.env.APPLE_BUNDLE_ID || 'au.com.badgefit.app';
const ROOT_FILE = () => process.env.APPLE_ROOT_CA || path.join(DATA, 'AppleRootCA-G3.cer');

// The OIDs Apple puts on the certificates that sign App Store transactions.
const OID_LEAF = '1.2.840.113635.100.6.11.1';
const OID_INTERMEDIATE = '1.2.840.113635.100.6.2.1';

/** The DER bytes of an OID, to find it among a certificate's extensions. */
function oidBytes(oid) {
  const parts = oid.split('.').map(Number);
  const body = [40 * parts[0] + parts[1]];
  for (const n of parts.slice(2)) {
    const enc = [n & 0x7f];
    for (let v = n >>> 7; v; v >>>= 7) enc.unshift((v & 0x7f) | 0x80);
    body.push(...enc);
  }
  return Buffer.from([0x06, body.length, ...body]);
}
const hasOid = (cert, oid) => cert.raw.includes(oidBytes(oid));

/** Apple's root certificate from disk, or null. */
export function loadAppleRoot() {
  try {
    const raw = fs.readFileSync(ROOT_FILE());
    return new crypto.X509Certificate(raw);
  } catch { return null; }
}

/**
 * Checks a StoreKit 2 signed transaction and returns its payload: { ok: true, tx } or
 * { ok: false, error }. `root` is the trusted root certificate (Apple's, or a test one).
 */
export function verifySignedTransaction(jws, { root, now = Date.now() } = {}) {
  if (!root) return { ok: false, error: 'the server has no Apple root certificate yet' };
  const parts = String(jws || '').split('.');
  if (parts.length !== 3) return { ok: false, error: 'not a signed transaction' };
  let header, payload;
  try {
    header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
  } catch { return { ok: false, error: 'not a signed transaction' }; }
  if (header.alg !== 'ES256' || !Array.isArray(header.x5c) || header.x5c.length !== 3) return { ok: false, error: 'unexpected signature' };
  let leaf, inter, top;
  try { [leaf, inter, top] = header.x5c.map(c => new crypto.X509Certificate(Buffer.from(c, 'base64'))); }
  catch { return { ok: false, error: 'unreadable certificates' }; }
  if (!top.raw.equals(root.raw)) return { ok: false, error: 'not signed by Apple' };
  const when = new Date(now);
  for (const c of [leaf, inter, top]) {
    if (new Date(c.validFrom) > when || new Date(c.validTo) < when) return { ok: false, error: 'certificate out of date' };
  }
  if (!leaf.verify(inter.publicKey) || !inter.verify(top.publicKey) || !leaf.checkIssued(inter) || !inter.checkIssued(top)) {
    return { ok: false, error: 'broken certificate chain' };
  }
  if (!hasOid(leaf, OID_LEAF) || !hasOid(inter, OID_INTERMEDIATE)) return { ok: false, error: 'not an App Store certificate' };
  const signed = crypto.verify('sha256', Buffer.from(parts[0] + '.' + parts[1]), { key: leaf.publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(parts[2], 'base64url'));
  if (!signed) return { ok: false, error: 'bad signature' };
  return { ok: true, tx: payload };
}

/* ---------- the store ---------- */

const FILE = () => path.join(DATA, 'passes.json');
let cache = null;
export function load() {
  if (cache) return cache;
  try { cache = JSON.parse(fs.readFileSync(FILE(), 'utf8')); } catch { cache = {}; }
  cache.users = cache.users && typeof cache.users === 'object' ? cache.users : {};
  cache.claimed = cache.claimed && typeof cache.claimed === 'object' ? cache.claimed : {};
  return cache;
}
function save() {
  const tmp = FILE() + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(cache, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, FILE());
}
export function reset() { cache = null; }
const rec = uid => {
  const s = load();
  if (!s.users[uid]) s.users[uid] = { token: crypto.randomUUID(), purchases: [], usage: null };
  return s.users[uid];
};

/** The token StoreKit puts on this account's purchases (appAccountToken, a UUID). */
export function accountToken(uid) {
  const r = rec(uid);
  if (!r.token) { r.token = crypto.randomUUID(); save(); }
  return r.token;
}

/**
 * Records a verified transaction for `uid`: { ok, added } or { ok: false, status, error }.
 * The same transaction sent again (a restore) changes nothing.
 */
export function recordTransaction(uid, tx) {
  const product = productForAppleId(tx.productId);
  if (!product) return { ok: false, status: 400, error: 'unknown product' };
  if (tx.bundleId !== APPLE_BUNDLE_ID) return { ok: false, status: 400, error: 'a purchase from another app' };
  if (!tx.appAccountToken || String(tx.appAccountToken).toLowerCase() !== accountToken(uid).toLowerCase()) {
    return { ok: false, status: 403, error: 'this purchase belongs to another account' };
  }
  const id = String(tx.transactionId || '');
  if (!id) return { ok: false, status: 400, error: 'no transaction id' };
  const s = load();
  if (s.claimed[id] && s.claimed[id] !== uid) return { ok: false, status: 409, error: 'this purchase belongs to another account' };
  const r = rec(uid);
  const existing = r.purchases.find(p => p.transactionId === id);
  const revokedAt = Number.isFinite(tx.revocationDate) ? tx.revocationDate : null;
  // The monthly is the one that renews: Apple signs when the paid period ends.
  const expiresAt = product.renews ? Number(tx.expiresDate) : null;
  if (product.renews && !Number.isFinite(expiresAt)) return { ok: false, status: 400, error: 'a subscription with no end date' };
  if (existing) {
    if (revokedAt && !existing.revokedAt) { existing.revokedAt = revokedAt; save(); }
    return { ok: true, added: false };
  }
  r.purchases.push({
    transactionId: id, productKey: product.key, purchasedAt: Number(tx.purchaseDate) || Date.now(),
    environment: tx.environment === 'Sandbox' ? 'Sandbox' : 'Production', revokedAt,
    ...(product.renews ? { expiresAt } : {}),
  });
  s.claimed[id] = uid;
  save();
  return { ok: true, added: !revokedAt };
}

/** What the app shows: the passes running and how many Hayden questions are left. */
export function statusFor(uid, { unlimited = false, now = Date.now() } = {}) {
  const r = load().users[uid] || null;
  const passes = activePasses(r ? r.purchases : [], now);
  return {
    live: PASSES_LIVE,
    products: Object.values(PRODUCTS).map(p => ({ key: p.key, appleId: p.appleId, name: p.name, weeks: p.weeks, gets: p.gets })),
    passes: { pct: passes.pct, academy: passes.academy, monthly: passes.monthly, any: passes.any || unlimited, pctDays: daysLeft(passes.pct, now), academyDays: daysLeft(passes.academy, now), monthlyDays: daysLeft(passes.monthly, now) },
    // Near the end of a 12-week pass: the app offers the monthly (null otherwise).
    renew: renewOffer(r ? r.purchases : [], now),
    hayden: haydenAllowance({ unlimited: unlimited || !PASSES_LIVE, pass: passes.any, usage: r ? r.usage : null, now }),
  };
}

/**
 * Before a Hayden question is sent: { ok: true } or { ok: false, allowance } when the allowance
 * is used up. With the passes off, or for the owner and admins, always yes.
 */
export function mayAsk(uid, { unlimited = false, now = Date.now() } = {}) {
  if (!PASSES_LIVE || unlimited) return { ok: true };
  const r = load().users[uid] || null;
  const allowance = haydenAllowance({ pass: activePasses(r ? r.purchases : [], now).any, usage: r ? r.usage : null, now });
  return allowance.left > 0 ? { ok: true, allowance } : { ok: false, allowance };
}

/**
 * Which tier a Hayden question is answered on: 'pass' (Claude) while a paid pass runs, or for
 * the owner and admins; 'free' (Gemini) otherwise. null while the passes are off, so the
 * admin's chosen provider answers everyone as before.
 */
export function askTier(uid, { unlimited = false, guest = false, now = Date.now() } = {}) {
  if (!PASSES_LIVE) return null;
  if (unlimited) return 'pass';
  if (guest) return 'free';
  const r = load().users[uid] || null;
  return activePasses(r ? r.purchases : [], now).any ? 'pass' : 'free';
}

/** Counts one question that was accepted. */
export function countAsk(uid, { unlimited = false, now = Date.now() } = {}) {
  if (!PASSES_LIVE || unlimited) return;
  const r = rec(uid);
  r.usage = countQuestion(r.usage, now);
  save();
}

/** The line a member sees when the allowance is used up. */
export function allowanceLine(allowance) {
  return allowance && allowance.period === 'day'
    ? `That's your ${allowance.limit} questions to Hayden for today. Ask again tomorrow.`
    : `That's your ${allowance ? allowance.limit : 3} free questions to Hayden this week. A PCT or Academy Pass lets you ask him every day.`;
}

/* ---------- routes ---------- */

export function passRoutes({ json, readBody, readSession, isAdmin, root = null }) {
  const trusted = () => root || loadAppleRoot();
  const signedIn = (req, res) => {
    const user = readSession(req);
    if (!user) { json(res, 401, { error: 'not signed in' }); return null; }
    return user;
  };
  return {
    'GET /api/passes': async (req, res) => {
      const user = signedIn(req, res); if (!user) return;
      json(res, 200, { ...statusFor(user.id, { unlimited: isAdmin(user) }), accountToken: accountToken(user.id) });
    },
    // One or more signed transactions from StoreKit 2: a purchase just made, or a restore.
    'POST /api/passes/apple': async (req, res) => {
      const user = signedIn(req, res); if (!user) return;
      if (!PASSES_LIVE) return json(res, 503, { error: 'passes are not on sale yet', code: 'off' });
      const body = await readBody(req);
      const list = (Array.isArray(body.transactions) ? body.transactions : [body.transaction]).filter(t => typeof t === 'string' && t.length < 20000).slice(0, 50);
      if (!list.length) return json(res, 400, { error: 'no transaction' });
      const results = list.map(jws => {
        const v = verifySignedTransaction(jws, { root: trusted() });
        if (!v.ok) return { ok: false, status: 400, error: v.error };
        return recordTransaction(user.id, v.tx);
      });
      const failed = results.find(r => !r.ok);
      if (failed && !results.some(r => r.ok)) return json(res, failed.status || 400, { error: failed.error });
      json(res, 200, { ...statusFor(user.id, { unlimited: isAdmin(user) }), added: results.filter(r => r.ok && r.added).length });
    },
  };
}
