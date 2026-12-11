// BadgeFit's passes on the phone: the PCT Pass and the Academy Pass, each 12 weeks from one App
// Store payment, or both together, and BadgeFit Monthly, which renews each month until cancelled in
// the App Store (docs/dev/BADGEFIT_PASSES.md). The phone only asks the App Store
// for the sale (PassStorePlugin.swift) and hands the signed receipt to the server, which checks it
// and decides who holds what. Switched off until the owner sets PASS_LIVE (tiers.js) and
// PASSES_LIVE on the server; nothing here runs on the web or in a guest's app.
import { MOBILE } from '../mobile.js'
import { api } from '../api.js'
import { PASS_LIVE } from './tiers.js'
import { PRODUCTS, PRODUCT_KEYS, HAYDEN_FREE_PER_WEEK, HAYDEN_PASS_PER_DAY } from '../../../../api/coach/core/passes.js'

export { PRODUCTS, PRODUCT_KEYS, HAYDEN_FREE_PER_WEEK, HAYDEN_PASS_PER_DAY }

/** The App Store product ids, in the order the sheet shows them. */
export const APPLE_IDS = PRODUCT_KEYS.map(k => PRODUCTS[k].appleId)

let plugin = null
async function store() {
  if (!plugin) {
    const { registerPlugin } = await import('@capacitor/core')
    plugin = registerPlugin('PassStore')
  }
  return plugin
}

/** Whether passes can be bought here: the iPhone app, with the passes switched on. */
export const canBuy = (live = PASS_LIVE, mobile = MOBILE) => Boolean(live && mobile)

/** The member's passes and Hayden allowance from the server, or null when it can't say. */
export async function loadPasses() {
  try { return await api('/api/passes') } catch { return null }
}

/** The passes with the App Store's own prices (in the buyer's currency), or [] off the phone. */
export async function storeProducts() {
  if (!canBuy()) return []
  try {
    const { products = [] } = await (await store()).products({ ids: APPLE_IDS })
    const byId = Object.fromEntries(products.map(p => [p.id, p]))
    return PRODUCT_KEYS.filter(k => byId[PRODUCTS[k].appleId]).map(k => ({ ...PRODUCTS[k], price: byId[PRODUCTS[k].appleId].price }))
  } catch { return [] }
}

/** Hands signed transactions to the server; its answer is the passes as they now stand. */
async function record(transactions) {
  return api('/api/passes/apple', { method: 'POST', body: JSON.stringify({ transactions }) })
}

/**
 * Buys one pass ('pct', 'academy' or 'bundle'). Returns { status, passes? }: 'purchased' with the
 * server's answer, 'pending' (Ask to Buy, or the payment is still being checked), or 'cancelled'.
 * The App Store shows its own sheet with the price and asks the buyer to confirm.
 */
export async function buyPass(key) {
  const product = PRODUCTS[key]
  if (!product || !canBuy()) throw new Error('Passes are not on sale here.')
  const status = await loadPasses()
  if (!status?.accountToken) throw new Error('Sign in to buy a pass.')
  const r = await (await store()).purchase({ id: product.appleId, accountToken: status.accountToken })
  if (r.status !== 'purchased' || !r.transaction) return { status: r.status }
  return { status: 'purchased', passes: await record([r.transaction]) }
}

/** Gets back every pass this Apple ID bought (new phone, reinstall). Null when there were none. */
export async function restorePasses() {
  if (!canBuy()) return null
  const { transactions = [] } = await (await store()).restore({ ids: APPLE_IDS })
  return transactions.length ? record(transactions) : null
}

/** A purchase finished while the app was away (Ask to Buy approved later) goes to the server too. */
export async function listenForLatePurchases(onPasses) {
  if (!canBuy()) return () => {}
  const handle = await (await store()).addListener('transaction', async ({ transaction }) => {
    try { onPasses?.(await record([transaction])) } catch { /* the next restore picks it up */ }
  })
  return () => handle.remove()
}

const days = n => `${n} ${n === 1 ? 'day' : 'days'}`

/**
 * One line on what a pass holder has left, e.g. "PCT Pass: 41 days left". A monthly holder sees
 * the monthly alone: it covers both passes, so their own days would only repeat its date.
 */
export function passLine(passes) {
  if (!passes) return ''
  if (passes.monthly) return `BadgeFit Monthly: paid up for ${days(passes.monthlyDays)}`
  const parts = []
  if (passes.pct) parts.push(`PCT Pass: ${passes.pctDays} ${passes.pctDays === 1 ? 'day' : 'days'} left`)
  if (passes.academy) parts.push(`Academy Pass: ${passes.academyDays} ${passes.academyDays === 1 ? 'day' : 'days'} left`)
  return parts.join(' · ')
}

/**
 * Near the end of a 12-week pass the server offers the monthly (GET /api/passes `renew`). Returns
 * the words for that offer, or null when there is none or the passes can't be bought here.
 */
export function renewPrompt(status, buy = canBuy()) {
  const d = status?.renew?.days
  if (!buy || !Number.isFinite(d) || d < 1) return null
  return { days: d, product: 'monthly', text: `Your pass ends in ${days(d)}. Keep going month to month?` }
}
