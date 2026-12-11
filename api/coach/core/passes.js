/* BadgeFit's passes, described once for the server and the phone (docs/dev/BADGEFIT_PASSES.md).
 *
 * A pass is bought once in the App Store and runs a fixed number of weeks from the purchase. It
 * does not renew: Apple calls this a non-renewing subscription, and the app (here) decides when
 * it ends. Buying the same pass again while one runs adds its weeks after the current end, so a
 * retest block never eats into the weeks already paid for.
 *
 *   pct      PCT Pass      the PCT plan, adapted by Hayden week to week
 *   academy  Academy Pass  the Academy intake plan with Hayden
 *   bundle   both, for twice the weeks: straight from the PCT into the Academy
 *
 * Prices live in App Store Connect, never here: the app shows the price the store returns, in
 * the buyer's own currency. The suggested prices below are notes for setting them up.
 *
 * Pure and dependency-free: the server (api/passes.js) and the phone (lib/police/passes.js) both
 * import this file, so the two never disagree on what a pass gives or when it ends.
 */

export const DAY_MS = 86400000;
export const PASS_WEEKS = 12;

/** The App Store product ids. Placeholders until the owner creates them in App Store Connect,
 *  as non-renewing subscriptions with exactly these ids. */
export const PRODUCTS = Object.freeze({
  pct: Object.freeze({
    key: 'pct', appleId: 'au.com.badgefit.app.pass.pct', name: 'PCT Pass', weeks: PASS_WEEKS,
    grants: Object.freeze(['pct']), suggestedPrice: 'A$19',
    gets: Object.freeze(['The 12-week PCT plan, changed every week to fit you', 'Hayden every day, adjusting your plan as you improve', 'The easy week before your test']),
  }),
  academy: Object.freeze({
    key: 'academy', appleId: 'au.com.badgefit.app.pass.academy', name: 'Academy Pass', weeks: PASS_WEEKS,
    grants: Object.freeze(['academy']), suggestedPrice: 'A$29',
    gets: Object.freeze(['The 12-week Academy intake plan, for after you pass', 'Hayden every day, adjusting your plan as you improve']),
  }),
  bundle: Object.freeze({
    key: 'bundle', appleId: 'au.com.badgefit.app.pass.bundle', name: 'PCT and Academy Passes', weeks: PASS_WEEKS * 2,
    grants: Object.freeze(['pct', 'academy']), suggestedPrice: 'A$39',
    gets: Object.freeze(['Both passes, 24 weeks, straight from the PCT into the Academy', 'Hayden every day, adjusting your plan as you improve']),
  }),
});

export const PRODUCT_KEYS = Object.freeze(Object.keys(PRODUCTS));
export const PASS_KINDS = Object.freeze(['pct', 'academy']);

/** The product for an App Store product id, or null. */
export const productForAppleId = id => Object.values(PRODUCTS).find(p => p.appleId === id) || null;

/** Hayden questions: a taste for free, a daily allowance with a pass (it keeps AI costs bounded). */
export const HAYDEN_FREE_PER_WEEK = 3;
export const HAYDEN_PASS_PER_DAY = 25;

/**
 * When each pass ends, from the purchases on record: { pct: ms|null, academy: ms|null }.
 * `purchases` are { productKey, purchasedAt (ms), revokedAt? (ms) }. A refunded (revoked)
 * purchase gives nothing. Purchases are taken oldest first, and one bought while the same pass
 * still runs starts where it ends.
 */
export function passEnds(purchases = []) {
  const ends = { pct: null, academy: null };
  const list = (Array.isArray(purchases) ? purchases : [])
    .filter(p => p && PRODUCTS[p.productKey] && Number.isFinite(p.purchasedAt) && !p.revokedAt)
    .sort((a, b) => a.purchasedAt - b.purchasedAt);
  for (const p of list) {
    const product = PRODUCTS[p.productKey];
    for (const kind of product.grants) {
      const start = Math.max(p.purchasedAt, ends[kind] || 0);
      ends[kind] = start + product.weeks * 7 * DAY_MS;
    }
  }
  return ends;
}

/** The passes running at `now`: { pct: until|null, academy: until|null, any: boolean }. */
export function activePasses(purchases, now = Date.now()) {
  const ends = passEnds(purchases);
  const out = { any: false };
  for (const kind of PASS_KINDS) {
    out[kind] = ends[kind] && ends[kind] > now ? ends[kind] : null;
    if (out[kind]) out.any = true;
  }
  return out;
}

/** Whole days left on a pass ending at `until` (0 once it has ended). */
export const daysLeft = (until, now = Date.now()) => (until && until > now ? Math.ceil((until - now) / DAY_MS) : 0);

/** The Monday (UTC) of the week holding `ms`, as YYYY-MM-DD: the free allowance resets then. */
export function weekOf(ms) {
  const d = new Date(ms);
  const back = (d.getUTCDay() + 6) % 7;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - back)).toISOString().slice(0, 10);
}
export const dayOf = ms => new Date(ms).toISOString().slice(0, 10);

/**
 * How many Hayden questions this person may still ask: { limit, used, left, period } with
 * period 'week' (free) or 'day' (a pass), or { unlimited: true } for the owner and admins.
 * `usage` is { week, weekCount, day, dayCount } as the server keeps it.
 */
export function haydenAllowance({ unlimited = false, pass = false, usage = null, now = Date.now() } = {}) {
  if (unlimited) return { unlimited: true, period: null, limit: null, used: 0, left: null };
  const u = usage || {};
  if (pass) {
    const used = u.day === dayOf(now) ? (u.dayCount || 0) : 0;
    return { unlimited: false, period: 'day', limit: HAYDEN_PASS_PER_DAY, used, left: Math.max(0, HAYDEN_PASS_PER_DAY - used) };
  }
  const used = u.week === weekOf(now) ? (u.weekCount || 0) : 0;
  return { unlimited: false, period: 'week', limit: HAYDEN_FREE_PER_WEEK, used, left: Math.max(0, HAYDEN_FREE_PER_WEEK - used) };
}

/** The usage record after one more question at `now`: both counters, so a pass ending mid-week
 *  carries on from what was really asked that week. */
export function countQuestion(usage, now = Date.now()) {
  const u = usage || {};
  const week = weekOf(now), day = dayOf(now);
  return {
    week, weekCount: (u.week === week ? (u.weekCount || 0) : 0) + 1,
    day, dayCount: (u.day === day ? (u.dayCount || 0) : 0) + 1,
  };
}
