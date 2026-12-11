# BadgeFit: guest, member and a paid tier

The rules live in `frontend/src/lib/police/tiers.js`. Screens ask `can(tier, feature)` instead of
repeating `!user && !DEMO` with their own idea of what is locked.

| Tier | How you get it | What it holds |
| --- | --- | --- |
| Guest | Open the app | The BadgeFit beginner plan to your test, every test, the beep test, PCT Lite. Kept on the phone. |
| Member | Sign in (Google or Apple today) | Every plan (running focus, Hayden's own plan, Academy prep, intermediate), Community, sharing, Hayden's look, training saved to the account. |
| Pro | Not built | `PRO_LIVE = false`. Nothing is gated on it and no screen shows it. |

A locked feature opens `components/MembersSheet.jsx`, which compares the tiers and has one
"Sign up free" button.

## Paid tier: open questions for the owner

- **How it is sold.** On iPhone, anything unlocked inside the app has to be an App Store in-app
  purchase (a subscription or a one-off unlock); Google Play is the same with Play Billing. A
  website-only payment for features used in the app is not allowed by Apple.
- **What it holds.** The parts that cost money to run are the server AI (Hayden's chat and
  building plans, reading a program from a photo). Those are the natural paid features. Taking
  something members have today away and putting it behind Pro would upset existing members.
- **Before switching it on:** pick the features, add them to `FEATURES` with `'pro'`, read the
  purchase state into `tierOf({ pro })`, add the Pro card copy in `TIER_CARDS`, then set
  `PRO_LIVE = true`. Don't show a "coming soon" Pro card before then: App Review rejects
  placeholders for features that do not exist yet.
