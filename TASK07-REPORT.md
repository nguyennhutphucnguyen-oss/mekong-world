# Task 07 — MEKONG ❤️ WORLD Forum

## Completed
- Public directory and individual forums for all 249 ISO 3166-1 countries and territories, backed by maintained `i18n-iso-countries` data. User-assigned XK is not treated as ISO. English/Vietnamese names, flags, accent-insensitive search and country codes are supported.
- Suggested country from an existing profile, or an explicitly consented free OpenStreetMap country lookup. Coordinates are not stored in posts or profiles by this lookup; visitors may choose any country, and composers allow manual country/locality correction.
- Discreet World Forum link near the homepage bottom; existing homepage sections and main navigation are unchanged.
- Original or legally sourced stories, photos and videos through existing posts and private community storage. Up to eight attachments, optional captions, 20 MB each using the existing bucket limits. Attribution, HTTPS original source and license/permission required for sourced content. One declaration covers the entire post; mixed media should carry all necessary credits in that attribution.
- Existing author avatars/handles, likes, moderated comments, sharing, saving, following, reporting, appeals, author edits and deletion. International posts are excluded from local discovery/Feedback and cannot become gallery photos.
- Real existing multilingual AI checks classify persisted stories, photo content and captions. Safe photos/stories can publish after approval; videos, failed checks and uncertain results remain private. Media-check markers are service-controlled, and edits reset publication, media safety and reward eligibility. Neither members nor moderators can publish unchecked media directly.
- Sourced posts earn no posting Points, enforced by shared calculation, server authorization and database guards. Original contributions require independently granted reward eligibility. No fixed interaction cooldown or daily Point cap was added.
- Existing founder World Forum module now opens its filtered moderation queue. Existing permissions, suspension enforcement and audit history are preserved.
- Future Flow hand-off is a reference to the existing post and attachments, not another upload or storage system. SHA-256 fingerprints and unchecked duplicate/synthetic markers prepare Task 08 without claiming detection.

## Verification
- **96 tests passed across 14 files**, including 13 new country/forum rules covering ISO catalog, localized search, suggestions, consent, attribution, rights, media publication, separate rewards, no daily cap and Flow references. Existing gallery, feedback, pricing, profile, moderation and access tests stayed green.
- Build log: **build OK** after the final application edits.
- Signed-in founder uploaded the actual user-supplied reference photograph as attributed external media; real AI approved the image and text. The public country forum displayed the actual photo, attribution and author. Like, save and a safely moderated comment persisted; share copied the country-specific URL. Temporary media fingerprints and `forum_media_checked=true` read back; reward eligibility stayed false.
- Temporary ordinary member followed the founder successfully; attempts to access another author's edit form/private media, attach another owner's media, read administration, finalize AI moderation, change forum identity, remove attribution, add ratings, set safety markers or self-publish were denied. Pending posts/videos were absent from signed-out public pages.
- A real temporary MP4 upload remained pending with the explicit video-safety limitation. Founder approval of this video and an edited/unchecked photo was denied, as was sourced-post reward eligibility and switching sourced material to original.
- Editing a previously approved photo reset publication and safety/rewards. Public discovery excluded international posts. Suspension blocked both the server function and a direct post insert using the member's already-existing session; the temporary account was restored afterward.
- Vietnamese country search and navigation worked. Consented location suggested Vietnam from the supplied Sa Dec coordinates. Public photo display and desktop/mobile layouts were verified; no horizontal overflow at 1158×889 or 390×844, and no observed page errors after correcting the catalog's CommonJS/browser import incompatibility.
- All three temporary posts and their media were removed; immutable verification audit records remain. The temporary member is managed by the test-account lifecycle. Existing data was not reset.

## Limitations and boundaries
- Video safety, active duplicate recognition and AI-generated-image detection remain for Task 08; unreviewed videos/media are not published. Photo AI safety checks do not constitute forensic authenticity or legal-rights verification.
- Legal rights, attribution and identity are user declarations, not independently certified. Flags use the device's regional-indicator glyph support.
- Country names are localized in the existing English/Vietnamese interface; stories remain in their authors' languages. No new automatic translation service was introduced.
- Free OpenStreetMap lookup availability and usage policies apply; lookup failure leaves manual selection available.
- Flow is preparation only; it has no new feed, automatic eligibility pipeline or copied media. No subsequent task was started.
- No paid API was activated, no payment feature was enabled, and the app was not published. Real checks reused the existing approved AI service.