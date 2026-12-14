import { beforeEach, describe, expect, it, vi } from 'vitest'

// BadgeFit's passes on the phone: the App Store sheet is played in memory, the server by a
// recorded api(). The phone never decides who holds a pass; it only hands receipts over.
const h = vi.hoisted(() => {
  vi.stubEnv('VITE_MOBILE', '1')
  return { calls: [], buy: { status: 'purchased', transaction: 'jws-new' }, owned: ['jws-old'] }
})

vi.mock('./tiers.js', () => ({ PASS_LIVE: true }))
vi.mock('../api.js', () => ({
  api: async (path, opts) => {
    h.calls.push([path, opts?.body ? JSON.parse(opts.body) : null])
    if (path === '/api/passes') return { accountToken: '6f1c2b8e-1d3a-4c55-9a7e-0b2f6c1d9e40', passes: {} }
    return { passes: { pct: 1, pctDays: 84 }, added: 1 }
  },
}))
vi.mock('@capacitor/core', () => ({
  registerPlugin: () => ({
    products: async ({ ids }) => ({ products: ids.slice(0, 2).map(id => ({ id, name: id, price: 'A$19.99' })) }),
    purchase: async arg => { h.calls.push(['purchase', arg]); return h.buy },
    restore: async () => ({ transactions: h.owned }),
    addListener: async () => ({ remove() {} }),
  }),
}))

const passes = await import('./passes.js')

describe('BadgeFit passes on the phone', () => {
  beforeEach(() => { h.calls.length = 0; h.buy = { status: 'purchased', transaction: 'jws-new' } })

  it('buys for this account and hands the receipt to the server', async () => {
    const r = await passes.buyPass('pct')
    expect(r.status).toBe('purchased')
    expect(r.passes.passes.pct).toBe(1)
    const buy = h.calls.find(c => c[0] === 'purchase')[1]
    expect(buy).toEqual({ id: 'au.com.badgefit.app.pass.pct', accountToken: '6f1c2b8e-1d3a-4c55-9a7e-0b2f6c1d9e40' })
    expect(h.calls.at(-1)).toEqual(['/api/passes/apple', { transactions: ['jws-new'] }])
  })

  it('sends nothing to the server when the buyer cancels', async () => {
    h.buy = { status: 'cancelled' }
    expect(await passes.buyPass('academy')).toEqual({ status: 'cancelled' })
    expect(h.calls.some(c => c[0] === '/api/passes/apple')).toBe(false)
  })

  it('restores every pass this Apple ID bought', async () => {
    await passes.restorePasses()
    expect(h.calls.at(-1)).toEqual(['/api/passes/apple', { transactions: ['jws-old'] }])
  })

  it('shows the App Store\'s own price, and only the passes the store has', async () => {
    const list = await passes.storeProducts()
    expect(list.map(p => p.key)).toEqual(['pct', 'academy'])
    expect(list[0].price).toBe('A$19.99')
  })

  it('sells nothing while the passes are off, or off the phone', () => {
    expect(passes.canBuy(false, true)).toBe(false)
    expect(passes.canBuy(true, false)).toBe(false)
    expect(passes.canBuy(true, true)).toBe(true)
  })

  it('refuses a pass that does not exist', async () => {
    await expect(passes.buyPass('gold')).rejects.toThrow()
  })

  it('says how long a pass has left', () => {
    expect(passes.passLine({ pct: 1, pctDays: 41, academy: 1, academyDays: 1 })).toBe('PCT Pass: 41 days left · Academy Pass: 1 day left')
    expect(passes.passLine(null)).toBe('')
    expect(passes.passLine({ pct: 1, pctDays: 30, academy: 1, academyDays: 30, monthly: 1, monthlyDays: 30 })).toBe('BadgeFit Monthly: paid up for 30 days')
  })

  it('offers the monthly near the end of a 12-week pass, and only where it can be bought', () => {
    expect(passes.renewPrompt({ renew: { days: 9 } }, true)).toEqual({ days: 9, product: 'monthly', text: 'Your pass ends in 9 days. Keep going month to month?' })
    expect(passes.renewPrompt({ renew: { days: 1 } }, true).text).toBe('Your pass ends in 1 day. Keep going month to month?')
    expect(passes.renewPrompt({ renew: null }, true)).toBe(null)
    expect(passes.renewPrompt({ renew: { days: 9 } }, false)).toBe(null)
    expect(passes.renewPrompt(null, true)).toBe(null)
  })
})
