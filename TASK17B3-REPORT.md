# Task 17B.3 — Automatic moment distribution

## Repaired
- The existing approved Founder photo was already a safe World Forum original but `is_gallery=false` excluded it from Beauty. Beauty now projects eligible personal photos using a shared identity predicate, without rewriting immutable flags, copying storage, changing moderation, or creating rewards.
- Public eligible photos appear in Profile and Beauty; known public country photos also appear in that country's World Forum. Photos feature in Flow only with valid per-photo permission and no account opt-out. Direct videos remain Profile/Flow originals, never Beauty photos.
- Legacy personal photos can expose owner-controlled reuse settings. Legacy Flow features retain the Beauty original link, attribution, and permission-controlled music behavior.
- New photos derive continent from the maintained ISO country catalog. Public locality remains author-selected or sourced from consented lookup; hidden/Mystery locations never enter public country counts.
- Consented file GPS is extracted server-side before sanitation into owner-only upload admission evidence, rather than unsuccessfully reparsing the stripped file. Caption-only edits preserve unchanged capture evidence.
- Private saves preserve informed reuse choices, but publication/draft checks prevent all public use. Restoring a photo reuses those choices without another consent dialog. One primary private checkbox remains.
- Original-path reuse by a second simple moment is rejected atomically. Original IDs, media paths, comments, likes, and rewards remain shared across surfaces.
- Founder Point earnings are suppressed by a database insert trigger, independently of content distribution. Existing Point history is untouched.
- Permission changes refresh all shared original projections; Flow signing cache is invalidated alongside feeds.

## Actual evidence
1. Read the live posts, current media evidence, permissions, feed definitions and visibility rules. The existing Founder photo had current-revision approved safety/authenticity and no duplicate. It now visibly opens in Beauty and remains in Vietnam's World Forum. Its absent legacy Flow permission was **not invented**.
2. A rights-cleared Eiffel Tower photo was uploaded through the actual Create form, saved privately, edited to France/Paris, and approved by real moderation. Its original ID appeared in Profile, Beauty and World Forum; continent was Europe. France's photo count increased by exactly one. Flow initially denied it without permission, then accepted the same original after an informed owner permission change.
3. An isolated five-second MP4 derived from the user-supplied photo, openly captioned as a test clip, passed the actual moderation path using current real cached video evidence plus new caption moderation. It appeared in Profile/Flow, not Beauty or World country photos. Browser playback reached readyState 4, width 360, advancing time, and paused=false.
4. A second rights-cleared photo was submitted with unknown location and Skip. Real moderation approved it; it appeared in Mystery and automatically in permissioned Flow, with no public country/continent/locality fabricated.
5. Photo/video privacy edits immediately removed public feed references and kept originals readable in the author's Profile. A different temporary signed-in member could not read the private video row, location, permissions, direct storage, or obtain public/member signed media links. Guest checks also denied private photos across public surfaces.
6. An approved real comment written from Flow appeared on the same previously-loaded Profile original without reloading. A member save stored one original reference and was removed afterward. A self-like was excluded from valid metrics; no false positive like-sync result is claimed.
7. Reposting a used original path through the actual submission wrapper was rejected before moderation and created no row. Privacy restoration retained the informed photo Flow choice.
8. All three isolated originals were deleted using the normal owner command. Read-back found no test posts, comments, photo permissions or posting earnings; Profile/Beauty/World/Flow no longer displayed them. The temporary member's save was also removed. Private moderation cache/admission history and audit records were not destructively erased.
9. **328 automated tests passed** across 34 files. The final edited synchronization subset passed 22 tests. The rollback-only database integration test independently proved that a Founder +17 earning insert creates no Points row. The current preview reported build OK.

Screenshots and reproducible browser scripts from this run are under `/tmp/browser/distribution/` in the current sandbox; they are temporary verification evidence, not permanent user files.

## Honest limitations
- A missing/uncertain/duplicate/unchecked media decision still excludes content. The existing pending photos were not force-approved or changed. Existing media without informed reuse permission remains out of Flow until the author authorizes it.
- No original file available in this run contained genuine GPS metadata, so the new pre-sanitation GPS preservation path was not positively exercised with a genuine capture-geotagged original. Manual sourced country classification, unknown-location handling, invalid-coordinate tests, historical capture guards and non-author evidence denial were exercised. Browser-converted WebP files lose metadata and need manual location confirmation.
- Capture GPS and EXIF are suggestions, not cryptographic proof of historical capture or verified visits. No current discovery/upload GPS is assigned to historical files. Selected/declared locality is not presented as an independently verified visit.
- Previously issued private-media URLs expire after up to five minutes; privacy changes deny new authorization but cannot retract bytes already downloaded or immediately revoke an existing signed link.
- The existing Profile owner read still limits to its latest 100 originals; older Profile pagination was not rebuilt in this targeted repair. Public feeds retain their existing pagination.
- AI/video/provider failures remain fail-closed. Unsupported video codecs and unchecked media are never made public just to satisfy a test.

No public deployment, paid provider activation, Pi payout, data reset, or unrelated task was performed.