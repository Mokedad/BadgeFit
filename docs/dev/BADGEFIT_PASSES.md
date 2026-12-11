# BadgeFit passes: PCT Pass and Academy Pass

Built 11 December 2026, switched off. This note is how the passes work in the code and what the
owner has to do before they go on sale. The business side is in
[BADGEFIT_MONETISATION.md](BADGEFIT_MONETISATION.md); the tiers in [badgefit-tiers.md](badgefit-tiers.md).

## What is sold

| Pass | App Store product id | Runs | Suggested price | Gives |
| --- | --- | --- | --- | --- |
| PCT Pass | `au.com.badgefit.app.pass.pct` | 12 weeks from purchase | A$19 | The PCT plan changed every week to fit you, Hayden every day, the taper week |
| Academy Pass | `au.com.badgefit.app.pass.academy` | 12 weeks | A$29 | Academy prep changed every week, Hayden every day |
| Both | `au.com.badgefit.app.pass.bundle` | 24 weeks of each | A$39 | Both passes, straight from the PCT into the Academy |

Free (no pass): PCT Lite, the basic plan, Community, and **3 Hayden questions a week**. With a
pass, Hayden answers up to **25 questions a day** (the daily cap keeps the AI bill bounded). The
owner and admins are never counted. Buying a pass again while one runs adds its weeks after the
current end. The numbers live in `api/coach/core/passes.js`, which the server and the phone share.

The prices are suggestions only: the price a buyer sees is the one set in App Store Connect, in
their own currency, and the app shows what the App Store returns.

## Why non-renewing subscriptions

A pass is bought once and gives access for a fixed time. Apple's product type for that is the
**non-renewing subscription**: it never renews by itself, it can be bought again, and the app
decides when it ends. A non-consumable would be "forever", which a 12-week pass is not, and an
auto-renewing subscription would charge again without the buyer asking.

Apple does not restore non-renewing subscriptions across devices for us, so the server holds them:
each purchase is tied to the BadgeFit account it was bought for (StoreKit's `appAccountToken`),
and a member who signs in on a new phone has their pass. **Restore passes** on the sheet re-sends
every receipt the Apple ID has.

## How a purchase flows

1. The phone asks `GET /api/passes` for the member's `accountToken`.
2. `PassStorePlugin.swift` (StoreKit 2) shows Apple's own purchase sheet with that token.
3. The signed transaction goes to `POST /api/passes/apple`. The server (`api/passes.js`) believes
   it only when its certificate chain ends at Apple's root certificate, it is for this app's
   bundle id and a pass product, and its token is this account's. One purchase belongs to one
   account; sending it again changes nothing; a refund takes the pass away.
4. `POST /api/coach/ask` counts each Hayden question and answers 429 with `code: "allowance"`
   when the allowance is used up; the app then tells the member and answers from the plan.

## What the owner does before switching on

1. **App Store Connect:** create three in-app purchases of type *Non-Renewing Subscription* with
   exactly the product ids above, set their prices and descriptions, and submit them with the next
   build. Agreements, tax and banking must be complete for paid apps.
2. **Apple's root certificate on the server:** download *Apple Root CA - G3* from
   `https://www.apple.com/certificateauthority/` and put it in the server's data folder as
   `AppleRootCA-G3.cer` (or point `APPLE_ROOT_CA` at it). Without it the server refuses every
   purchase. It is a public certificate, not a secret.
3. **Switch on:** set `PASSES_LIVE=1` on the server and `PASS_LIVE = true` in
   `frontend/src/lib/police/tiers.js`, then ship a build. Before that, nothing is gated and no
   screen shows a pass (App Review rejects screens for things not on sale).
4. Test with a Sandbox Apple ID on a TestFlight build first; sandbox purchases are free.
5. Android is not built: Google Play would need Play Billing and its own receipt check.

## Not done yet

- Exercise pictures and videos: the paid app needs a licence for any media it shows that is not
  BadgeFit's own.
- Which existing member features move behind a pass is still the owner's call; `PASS_KIND` in
  `tiers.js` holds the current proposal and nothing is enforced until `PASS_LIVE`.
