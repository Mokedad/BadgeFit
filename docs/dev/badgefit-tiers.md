# BadgeFit tiers in the code: Guest, Member, Prep Pass

The rules live in `frontend/src/lib/police/tiers.js`. Screens ask `can(tier, feature)` instead of
repeating `!user && !DEMO` with their own idea of what is locked. The business side (prices, the
reverse trial, Pass days) is in [BADGEFIT_MONETISATION.md](BADGEFIT_MONETISATION.md); this note
is only how the code holds it.

| Tier | How you get it | What it holds today |
| --- | --- | --- |
| Guest | Open the app | The BadgeFit beginner plan to the test, every test, the beep test, PCT Lite. Kept on the phone. |
| Member | Sign in (Google or Apple today) | Every plan (running focus, Hayden's own plan, Academy prep, intermediate), Community, sharing, Hayden's look, training saved to the account. |
| Prep Pass | Not built | `PASS_LIVE = false`. Nothing is gated on it and no screen shows it. Members keep everything until payments go on. |

A locked feature opens `components/MembersSheet.jsx`, which compares the tiers and has one
"Sign up free" button.

## Switching the Pass on, when the owner decides

1. On iPhone the Pass has to be an App Store in-app purchase (the one-off 12-week block is a
   non-consumable or non-renewing purchase; the monthly one an auto-renewing subscription).
   Google Play is the same with Play Billing. Check receipts on the server.
2. Pick which features move to the Pass. The candidates from the monetisation note are already in
   `FEATURES` as `pass.*` and are not enforced. The ones that cost money to run are the server AI
   (Hayden's answers, plan from a photo).
3. Read the purchase into `tierOf({ pass })`, write the Pass card in `TIER_CARDS`, then set
   `PASS_LIVE = true`.
4. Don't show a "coming soon" Pass card before then: App Review rejects screens for features
   that are not there yet.
