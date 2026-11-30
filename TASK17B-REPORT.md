# Task 17B — implementation status

Date: 2026-11-30 UTC. **PARTIAL — not a completed readiness certification.** Nothing published; payments/redemption/payouts remain disabled; Task 17C not started.

## Delivered
- Owner-bound profile media writes/signing, self-review denial for comment rewards, self-scoped role checks, authenticated server-bound business events, author-only private moments, and canonical Beauty lookup eligibility.
- Shared server upload admission across four buckets; direct browser INSERT/UPDATE denied; two concurrent member/eight shared processing slots, technical byte/processing budgets, established-member allowance, exact duplicate admission check, supported metadata sanitation, audited founder stop/budget controls.
- Exactly five navigation destinations. Flow footer removed. Create has one primary private checkbox and distribution notice. Account reuse opt-outs and preserved existing per-photo Flow/cover permissions.
- Home uses hidden 10 km query/filter radius and real rating/count/distance ordering. Actual 30-minute visible-page cover timer; canonical permissioned internal candidates and licensed fallback photos. Weather/day-night behavior preserved. Compact area control replaces Near me/Change repetition.
- World directory uses bundled real flags, Malaysia correction, seven verified commercially permitted continent photographs and accessible attribution. No invented photo counts.
- Minimal Translate with automatic text-source detection, saved target language, correction/switch, microphone/playback/copy/fullscreen, contextual AI/speech consent and retained offline phrase download. Exact 30-language selector and RTL. **Not full 30-language localization.**
- Public 13-group EN/VI dated legal drafts, append-only owner acknowledgement records, Profile/footer access, contact and explicit legal/retention gaps.

## Evidence observed this turn
- Existing suite: 307 tests passed across 32 files. Added Task17B rules: 11 tests passed. Final focused run: 43 tests passed across five files. No assertion about exact/perceptual similarity or collusion beyond existing heuristic tests.
- Preview compilation/type checks: latest observed build OK at 08:34:54 UTC.
- Signed-in founder browser: Profile verified signed-in; Create one visible checkbox; Translate 30 options; all seven mobile screens retained five tabs; Flow had no footer; zero page errors and broken images; no horizontal overflow at 393 px, Create at 320 px, and Admin at 1280 px.
- Screenshots inspected: Profile, Create, Home Paris, World, Translate, Flow, Policies, narrow Create, desktop Admin. Five new continent originals visually inspected.
- Quick database security scan: one warning for intentionally public policy-version history; no other quick-scan finding. This is not proof of complete security.
- No production test posts, files, rewards or accounts created by this final verification. Additive migrations changed schema and initial configuration/version records only. No destructive reset.

## Remaining requirement status
| Area | Status | Remaining work / evidence gap |
|---|---|---|
| Four deep findings | PARTIAL | Code/database defenses implemented; fresh isolated exploit and end-to-end write proofs not completed. Findings remain active until independently verified. |
| Device step-up | PARTIAL | Recent-login middleware added. Purpose-bound fresh-auth grants and physical enrollment/removal/replay verification remain unproven. Issued bearer tokens last until expiry. |
| Media privacy | PARTIAL | New upload sanitation implemented. Existing files were not rewritten; metadata-derived location evidence is lost after sanitation and remains unverified. All legacy edit/private-route combinations need isolated tests. New links generally last 300 seconds; older links may persist longer; downloaded files cannot be recalled. |
| Anti-farming | PARTIAL | 1000 distinct-file budget simulated without AI; high-volume four-times allowance tested. Early perceptual duplicate admission, improved collusion detection and dedicated upload-hold appeal/release UI not implemented. Budgets constrain resources, not legitimate Points, but legitimate high-volume members may need founder review. |
| Cover selection/timer | PARTIAL | Deterministic index and interval value tested; real 30-minute browser elapsed timer and positive internal multi-cover flow not exercised. Internal catalog too sparse. No invented Michelin status. Continent fallbacks are labeled licensed inspiration, not matching-locality evidence. |
| Posting sync/private/rewards | PARTIAL | Shared invalidation and private access unit tests pass. Actual isolated upload/save/edit/privacy/delete/reward transaction through new uploader not exercised. FormData upload remains unverified end-to-end. Historic location/place edits need further verification. |
| 30 languages | PARTIAL | Exact selector/native names/RTL implemented and browser counted 30. Most screens, errors and 28 further policy translations lack reviewed localization; core navigation intentionally falls back. Offline phrases remain seven languages. |
| Policies | PARTIAL | Thirteen accessible versioned drafts and acknowledgement mechanism. Operator legal entity/address/jurisdiction, complete processors/contracts/retention schedule, legal review and material-change enforcement remain unresolved. No acceptance is inferred. |
| Guest/member/founder access | PARTIAL | Signed-in founder and mobile reads checked. Distinct member/guest exploit fixtures and founder-budget write roundtrip not executed. |
| Deep rescan | PENDING | Requested scan will run after code is saved; quick scan does not replace it. |
| External/data readiness | BLOCKED / UNTESTED | Pi-only auth, Development URL, Firebase, music rights library, routing, comprehensive travel/care data, backup inventory/restore and physical device/provider checks remain deferred. No backup snapshot verified. Admin banners/events/complete analytics remain unfinished. |

See TASK17B-REQUIREMENTS.csv for the original 91-check baseline with supplemental implementation evidence; original statuses are not silently promoted without full proof.
