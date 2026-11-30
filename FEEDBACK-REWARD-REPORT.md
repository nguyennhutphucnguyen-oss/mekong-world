# Scoped Feedback and business reward update

## Delivered
- Feedback contains place selection (prefilled from a place page), 1–5 stars, optional description/media and Publish review. Removed the requested extra fields and Create footer; posting dates continue to use the server timestamp.
- Debounced private Cloud drafts and account-scoped local recovery; restored text/stars after reload, with owner-only Profile readback and revision checks.
- Existing review dates, item prices, totals and evidence remain stored and displayed on historical records. Editing no longer overwrites those fields. Fiat / ≈ π conversion, reviews, statistics, menus and business QR implementation were not replaced.
- Protected Founder identity, business ownership and approved claims determine reward exclusion, never editable profile fields. Posting and interaction reward RPCs plus the existing ledger insertion trigger block all new earned Points, including other earning types. Server posting/share approval and share-claim requests verify recipient eligibility.
- Normal publication, likes, comments, shares and ranking flags are not suppressed because an account is excluded. Genuine-experience moderation and copyright/media checks remain internal; missing date/GPS/capture declaration is not evidence of fraud. New uploads do not manufacture capture or verified-visit evidence.
- Redemption and payouts remain disabled; configured reference remains 5000 Points = 1 Pi. No publication, paid API, or real Pi payment.

## Actual verification
- 44 focused automated tests passed across Feedback validation/moderation, server reward exclusion, reward amounts/reference, place links and device voice matching.
- Database rollback test passed: Founder and an isolated business owner received zero ledger entries for post/like/comment/share/other. All fixture ownership/data rolled back and ledger remained unchanged.
- Signed-in mobile (393×833): place-page prefill, optional inputs, automatic draft save, reload text/star restoration, owner Profile readback, posting date and cleanup; no overflow or runtime errors.
- Desktop (1280×900): compact English form and valid photo/video file selection options.
- Founder eligibility returned false; normal live like counter changed 1→0→1 and original state was restored without rewards.
- An explicitly labeled non-genuine test initially passed AI safety moderation. It was removed immediately. Added deterministic English/Vietnamese contradiction rejection and regression coverage, then verified submission → rejection → owner Profile readback → deletion. No test review remains.
- Latest preview build reports build OK. Existing content route metadata was retained.

## Remaining limitations
- Actual customer experiences cannot be proven automatically. Explicit English/Vietnamese contradictions are rejected; other deceptive claims rely on existing multilingual moderation, fraud review and human evidence.
- Positive publication of a genuine new customer review, photo/video upload in this new form, and physical-device voice audio were not tested: no genuine visit/media was supplied. Rating-only publication is covered with mocked moderation; real rejection was verified end-to-end.
- Business/Founder direct ledger exclusion was tested in rollback; full business-owner interaction browser flows and posting/share RPC replay were not exercised because no verified business-owner session was available and the SQL test role cannot call private auth/video helpers.
- Statistics keep their existing evidence-backed verified-visit criteria. A simple unverified rating does not automatically become a reliable rating, stamp or posting reward.
- Autosave requires the form to remain open long enough for upload/save; local recovery does not persist raw unsent File objects. Concurrent edits remain revision-checked rather than silently merged.
- Prior delivery/room/ride controls, business approval/evidence workflow, live-price positive actions and QR output were preserved, not newly end-to-end verified. This was not a full audit.
- One existing AI text check ran during verification; exact credit charge was not measured. Subsequent explicit-contradiction rejection used no AI call. No new service or paid API was introduced.