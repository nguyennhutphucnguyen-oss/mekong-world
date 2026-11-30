# Task 11 — MEKONG Smart Anti-Fraud

## Delivered
- Shared database-level reward checks run for every post, like, approved comment and verified-share ledger insert, including direct requests. Unique reward keys and locks preserve atomic, idempotent +1/+2/+3 rewards, with no daily cap or mandatory cooldown.
- Risk signals: repeated alphabetic comment templates despite number/punctuation changes; the same template across multiple accounts; concentrated reciprocal likes; exact media already used by a rewarded post; one external sharing identity used across members. These are review signals, not proof of bots or fake identities.
- Suspicious rewards are held separately from interactions. Founder-reviewed confirmed fraud excludes likes/comments from engagement counts and posts from Beauty/Forum lists and place feedback ratings. Clearing an appeal restores eligibility and releases a still-valid held reward exactly once. Existing earned transactions are not retrospectively removed.
- Founder Security workspace: private paginated cases, signals, appeals and audited decisions. Member Rewards: private cases, reasons, one appeal per case, resumable share ownership codes/checks. No automatic suspension based on risk scores.
- Public Bluesky share checking uses the free fixed public API, a per-claim ownership code and exact MEKONG link. Provider failures, unsupported providers and ambiguous/shared identities remain pending. Copied links and the browser share-success event alone earn nothing. No arbitrary URL fetch or paid service was added.
- Server timestamps cannot be changed by members. New future visit claims are rejected. Future/invalid capture metadata is supporting context only; missing metadata is not fraud. Independent receipt/business attestation/record categories are required for manual verified visits; upload GPS never verifies a historical location. Existing media hashes, near-duplicate checks and AI safety rules are reused.
- Flow must reference the original post and reward key; exact rewarded-media checks also guard a new posting reward. Flow itself was not implemented.

## Actual verification
- **129 tests passed across 18 files**; preview build OK.
- Separate verified founder and temporary member identities exercised real database transactions: 80 legitimate likes earned 80 Points without a cap or cooldown; repeated/self likes earned nothing extra; patterned comments remained available while rewards were held; appeals, confirmed metric exclusion and clearing with +2 release passed. Transactions rolled back completely.
- Reciprocal farming signal and reward hold passed. Trusted-share finalization recorded +3 and rejected repeat/unauthorized finalization in rollback-only simulated provider-evidence tests. This did not create or claim a real external share.
- Live browser: member submitted an appeal; founder read it and confirmed the simulated case; the decision read back through the UI. Member administration was denied. Mobile 390×844 had no horizontal overflow; desktop founder review rendered without page errors.
- Free Bluesky identity endpoint returned HTTP 200. A successful real public share ownership challenge was **not** exercised: no external account/public post was supplied. Private/unsupported providers require founder review.
- Temporary post, comments, cases and appeal removed; immutable test audit events retained. Existing ledger was empty before testing and is still empty afterward; no historical entries were rewritten.

## Detection limits
- This is behavioral risk detection, not comprehensive bot classification, device attestation, proof of unique human identity or global fraud intelligence. Sophisticated farming with varied content or larger account networks may evade the current heuristics. No IP/device fingerprint collection, network-only penalty or activity-only penalty was added.
- GPS, EXIF dates and platform-created timestamps can be manipulated. The app rejects future claims and records anomalies but cannot reliably determine GPS spoofing, historical presence or capture time from uploads. Independent evidence still needs human verification; no receipt authenticity integration exists.
- Confirmed fraudulent engagement is excluded prospectively from the displayed metrics; previously earned Points are not clawed back. No separate Beauty leaderboard or aggregate place-star system existed to modify.
- Near duplicates and AI authenticity remain probabilistic; no global reverse-image search. Exact rewarded-media duplication checks are implemented but were not independently exercised end-to-end with two uploaded originals during this task.
- Existing trusted video keyframe/audio inspection remains unavailable; unchecked videos stay unpublished. No new AI calls or paid APIs were needed for Task 11.
- No publishing, Pi payouts, redemption activation or Task 12 work.
