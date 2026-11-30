# Task 05 — Feedback and global pricing

## Delivered
- Existing posts now support firsthand reviews with 1–5 stars, a visit date, original-capture declaration, captions, up to eight private photo/video attachments, and consented GPS.
- Itemized food/product/service prices preserve original ISO fiat currencies; totals remain separate per currency. Catalog prices also offer indicative conversion.
- Confirmed matches reuse public places; proposed new names are attached to reviews without automatically inserting duplicate destinations.
- Owners can save private drafts, edit, delete and save reviews. Every content edit resets publication and reward eligibility; all photos and captions pass the existing AI check. Checked revisions cannot approve a later edit. Drafts are excluded from routine moderation queues.
- Video reviews stay unpublished, including attempted manual publication, until video safety is available in Task 08.
- Founder and verified owners manage accepted payment information; owner changes lose founder-verification status. Members submit private corrections; only the founder resolves them. Management is available from the existing Admin place editor and business details.
- Shared durable rate snapshots use a single refresh lease, a founder-configurable interval starting at 60 seconds, provider-backoff handling, last-good data, source timestamps and stale/unavailable indicators. No fictional exchange rates or payments.

## Sources, costs and limits
- Frankfurter public API: no API key or paid subscription; official-source reference FX, **not live trading/spot FX**. VND, USD, CAD, EUR and other returned ISO fiat currencies are supported. A shorter refresh does not make daily reference quotes intraday market quotes.
- CoinGecko public API: no paid subscription; Pi Network market quote in USD, **indicative only**, no wallet, checkout or real Pi transfer. Public provider availability and quotas can change; failures keep last-good quotes visibly stale/unavailable.
- At the 60-second setting, active signed-in demand can cause at most one refresh pair per minute across users (up to 1,440 requests/day to each provider while continuously active). Refresh is on demand, not an unattended schedule. Signed-out visitors read shared snapshots without triggering external calls.
- Photo checks use the project's existing Lovable AI credits; cost varies with text and number of photos. No additional paid service was connected.
- **Remaining blocker:** true live market fiat pricing needs a provider approved by the owner and any required credentials. Free reference FX is explicitly labeled rather than presented as live market pricing.
- Google Maps directions are outbound links. Google Maps rendering/live behavior is not agent-tested; validate the links on an authorized deployed origin when publication is independently requested.
- Original capture ownership is a member declaration, not forensic proof of camera provenance. Place matching supplements discovery with bounded public-name/address searches across existing listings; suggested places require founder review before becoming listings.

## Verification
- 62 regression tests: original totals, ISO currency validation, consent, limits, absent/invalid quotes, all-photo/caption checks, video/draft safeguards, revision fail-closed behavior and existing account/moderation rules.
- Signed-in founder: two-photo draft save, repeated save, automatic real-AI publication of an honest negative review, edit back to private draft, edited-review AI reapproval, original VND/USD readback, founder payment-method edit and correction resolution.
- Temporary member: save/read a published review, video submission remains pending, own verified-business payment edit loses founder verification, other-review edit denied, direct publication finalizer denied, business-method changes denied to nonowners and rate tampering denied.
- Suspension with an existing session: feedback edit, verified-owner payment edit, correction submission, rate refresh and direct review edit all denied; test account restored afterwards.
- Public: both authorized photo attachments loaded; real Pi conversion and timestamps read back through the UI. Confirmed place matching and GPS consent verified. No horizontal overflow at 390×844 or 1188×889; no observed page errors.
- Temporary reviews, uploads, business and correction records removed. Existing data preserved; security audit events intentionally retained. No publication, payments or later task activation.
