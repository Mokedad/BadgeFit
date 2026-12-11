# BadgeFit tiers in the code: Guest, Member, Pass

The rules live in `frontend/src/lib/police/tiers.js`. Screens ask `can(tier, feature)` instead of
repeating `!user && !DEMO` with their own idea of what is locked. The business side (prices, the
reverse trial, Pass days) is in [BADGEFIT_MONETISATION.md](BADGEFIT_MONETISATION.md); this note
is only how the code holds it.

| Tier | How you get it | What it holds today |
| --- | --- | --- |
| Guest | Open the app | The BadgeFit beginner plan to the test, every test, the beep test, PCT Lite. Kept on the phone. |
| Member | Sign in (Google or Apple today) | Every plan (running focus, Hayden's own plan, Academy prep, intermediate), Community, sharing, Hayden's look, training saved to the account. |
| Pass (PCT Pass, Academy Pass) | App Store purchase, 12 weeks ([BADGEFIT_PASSES.md](BADGEFIT_PASSES.md)) | Built, `PASS_LIVE = false`. Nothing is gated on it and no screen shows it. Members keep everything until payments go on. |

A locked feature opens `components/MembersSheet.jsx`, which compares the tiers and has one
"Sign up free" button.

## Switching the passes on, when the owner decides

The purchase, the receipt check and the Hayden allowance are built; the steps are in
[BADGEFIT_PASSES.md](BADGEFIT_PASSES.md). `can(tier, feature, passes)` takes the member's passes
from `GET /api/passes`, and `PASS_KIND` says which pass each `pass.*` feature needs. Don't show a
"coming soon" Pass card before it is on sale: App Review rejects screens for features that are not
there yet.
