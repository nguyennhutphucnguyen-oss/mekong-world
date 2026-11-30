# Task 10 — MEKONG Points & Rewards

## Delivered
- Existing append-only Passport ledger extended additively; no existing amounts, users or posts replaced and no legacy rewards reinserted.
- Valid likes earn **+1** once per member/post; unliking and reliking cannot earn again. Self-likes can remain social interactions but earn nothing.
- Published, moderation-approved comments earn **+2**. The same member's case/whitespace-normalized repeated comment text cannot earn again, including across posts. Unchecked, hidden, self and suspended-account comments earn nothing.
- Shares earn **+3 only after founder-reviewed evidence**. Browser share completion or copying a link is not proof and earns nothing. Claims are private, source-revision checked, unique per member/post and evidence URL, and cannot be self-reviewed. Public sharing remains available without sign-in.
- No daily Point cap or mandatory interaction cooldown added. Existing multilingual spam moderation and account suspension remain in force.
- Posting rewards retain the initial **10 Points**, are founder-configurable (including zero), and require checked original media, publication and separately approved reward eligibility. External/sourced media and text-only posts receive no new posting Points. Historical ledger rows remain unchanged.
- Lifetime earnings determine ranks; redeemable balance subtracts spending. Spending never changes lifetime rank.
- Member Passport includes paginated reward history, transaction IDs/details, share review history and a Rewards view.
- Founder Points/Pi workspace includes ledger-derived totals, paginated transaction/share/request/budget records, posting amount, reference-rate and planned-budget controls with audit reasons.
- Future redemption reference starts at **5000 Points = 1 Pi**. This is informational, not an exchange price or payout promise. Planned budgets are not deposited or independently verified funds.
- Redemption requests are blocked at both the callable function and insertion trigger. Payout and redemption flags are constrained false. No wallet, payment, passphrase collection or simulated Pi transaction added.
- Founder badge controls now edit English/Vietnamese names, lifetime eligibility, verified-business requirement and evidence criteria; member selection, award and revoke controls are present. **Both founding badges remain inactive**, so awards cannot be issued. No activation control added.
- Member history explicitly filters the signed-in user even when that user is the founder; founder-wide records appear only in authorized management screens.
- Share evidence retains its historical source identifier after source deletion; authorizing a reward still requires an existing published source.

## Actual verification
- **120 tests passed across 17 test files**, including 10 new reward rules. Existing moderation, pricing, gallery, forum, Passport, profile and security regressions passed.
- Database transaction integration tests actually recorded **+1 like, +2 approved comment, +3 founder-verified share, and a configured +17 original-media posting reward**. They read back balances and ledger rows, tested repeated likes/comments/shares/posts, self-reward denial, member configuration/award denial, owner privacy, direct mint denial and lifetime/redeemable separation. Test earnings and all fixtures rolled back deliberately; no fake users/posts/rewards remain as app content.
- Additional rolled-back tests verified suspension inside the reward transaction, immutable ledger updates/deletes and the payout flag constraint.
- Signed-in temporary member browser test: Passport Rewards showed **5000 Points = 1 Pi**, redemption button disabled; direct reward settings, badge configuration/award and Point mint attempts were denied, private settings invisible, and Admin access refused.
- Signed-in founder browser test: changed posting amount **10 → 17**, saved, reloaded and confirmed **17**, then restored **10**. Opened Transactions, Share reviews, Redemptions and Budget history. Saved an inactive badge without changing eligibility and confirmed its award button remained disabled. Audit records retained.
- Desktop **1158×889** and mobile **390×844** screens rendered without horizontal overflow or browser page errors. Member and founder screenshots inspected.
- Public browser checks returned no private ledger/share/redemption/budget/settings rows; only the safe reference configuration was visible.
- Current build telemetry reports **build OK**.
- Before work: **1 profile, 1 pending post, 0 ledger rows, 0 Points and 0 legacy eligible posts**. Temporary member used solely for testing. After rollback tests: original post/legacy ledger unchanged, zero Points, zero share/redemption requests, both badges inactive, posting reward restored to 10, reference 5000, planned budget zero, payouts/redemption false.

## Limitations and retained safeguards
- Shares require human founder evidence review; there is no external social-network API verification. Evidence review can be mistaken or falsified.
- Self/duplicate/replay, unpublished-content, suspension and repeated-text protection are implemented; they are **not a guarantee against multi-account collusion, coordinated farming, or all semantically reworded spam**. Existing AI moderation and founder account controls remain the available safeguards. No paid fraud/identity API added.
- Actual +1/+2/+3 ledger recording was verified in rolled-back database transactions, not by leaving rewarded test content in the live community. A production multi-user load/race stress test and genuine externally verified share were not performed.
- Legacy Points were zero, so nonzero legacy preservation is supported by additive SQL/no-backfill behavior rather than a live nonzero account example.
- Badge award/revoke success against a live active founding badge was not exercised because both must stay inactive and neither has an award; unauthorized/inactive award denial was exercised.
- Videos and unsupported media remain unpublished under Task 08's existing limitations; no moderation policy changed.
- Database advisor warnings remain for established privileged helper functions and the public-safe reference function; these functions enforce their own authorization or expose only safe public data. Existing extension/cleanup-helper warnings were not changed as unrelated to Task 10.
- No publication, Task 11, new AI inference, paid provider, funded redemption or Pi payout was performed.
