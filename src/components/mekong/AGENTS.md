# Adaptive discovery
- Keep current consented GPS in the shared transient discovery provider, separate from validated browsing URL filters; switching countries must never replace actual coordinates.
- Home uses existing public place/weather/safety queries and source-linked licensed photo records; missing evidence stays empty rather than becoming invented recommendations or weather.
- Keep the shared shell's five navigation destinations sourced from HOME_TABS so desktop and mobile do not diverge.

## Simple posting
- Use the shared media-first composer for new moments and dispatch legacy edits to their existing forms; optional privacy/source/place details stay collapsed without removing rights or moderation checks.
- Only the in-app camera may offer capture-time GPS; file uploads use explicitly consented metadata or manual labels, never the current discovery GPS.
## Speech and prices
- Translate speech uses on-device voices via `voice-match.ts`; a missing voice shows a toast (never a dead or hidden button) and never substitutes a language. Re-read voices at speak time and queue after cancel() with a short delay, because Chrome drops same-tick utterances.
- Pi estimates render as "Fiat / ≈ π" with source/time behind a tap; never imply Pi acceptance or mix with the Points reference.

## Place actions
- Contact, Order Food, Book Room, Directions and Book Ride render only from validated data (`place-links.ts`): delivery links must be official https storefront domains, rides prefill only where the provider documents it (Uber) and never book automatically.
- Settings and Pi security remain menus; Pi member sign-in replaces the retired developer setup screen without changing device-verification guards.
- Profile keeps two content tabs (Moments, Reviews); Passport, history, trips, business, saved content and authorized administration open from Settings.
- Registration orders photos before country/identity/location/contact/hours/payment/link fields; approved-owner management reuses the catalog and insights controls.
- Explorer ranks come from fixed thresholds in `explorer.ts` over verified unique place check-ins, independent of MK Point; reward indicators hide when `my_reward_visibility` is false (Founder/business).

## Post cards
- Emoji reactions live on `likes.reaction` (one row per member/post, default love); add/remove still go through `set_reward_like` so counts, rankings and rewards are unchanged; only the reaction column is member-updatable.
- Flow visibility follows post audience, never historical discovery/Flow toggles; music remains separately consented. Post cards never show per-post Flow/mood controls.
- Rank emblems are the owner-approved port in `rank-emblem.tsx` (RANK_THEMES also tone the profile via --rank-* vars). Identity badges come only from `public_identity_badges` (founder → verified-owner business → explorer rank from verified check-ins), batched via `identity-badge.tsx`; never derive from editable profile fields.
- Home weather is one hero chip (`live-weather-chip.tsx`): ~0.1° anchors, refresh on >5 km or 30 min while visible, hidden when older than 3 h; `/weather` stays reachable by URL but unlinked.

- Passport sheet renders existing Point balances/verified-visit stamps and the shared eight-rank Explorer progress without converting Points to rank check-ins. Trip collections live under /journey?view=quotes|saved|favorites; currency selection lives beside Country in profile editing.

- Founder Console UI is loaded lazily only after server owner-role verification; customer and business menus never import it. Owner Testnet/music tools live inside that workspace, while account Pi security remains available to members.

- "Open in Pi Browser" targets VITE_PINET_URL, then VITE_PUBLIC_SITE_URL (pi:// deep link on phones, QR on desktop); never the preview or fallback origin, so unpublished builds say so honestly.
- Developer quick login uses server-checked preview origins, private atomic attempt reservations and the sole owner-role row, even before Pi linkage; missing secrets fail closed, and only a server-verified owner can defer legacy linking on enabled preview origins.
- Legacy account access gates use server-read provider identities and Pi links; linking preserves the same user ID behind a fresh-session, one-use origin-bound challenge rather than matching editable names or email.
- All full post reads reuse the browser-safe FK-qualified post selector; route errors share a Vietnamese retry boundary and log details rather than exposing them.
- Portrait sign-in layers full-width contained artwork above a blurred fill; landscape retains cover, with fixed image ratios preventing layout shift.
- TEMPORARY owner Google sign-in (`temp-owner-google.tsx`, flag TEMP_OWNER_GOOGLE_LOGIN, default on) renders only on preview hosts outside Pi Browser; the server accepts the session only for the owner role, others are signed out. Remove before competition submission.
- Chia sẻ posts are `posts.is_share` rows from one composer (`share-composer.tsx`) for Home/Profile/Create; pins live in `post_pins` (max 3), polls in `posts.poll` + `post_poll_votes`, so moment/feed triggers stay untouched.
- Country chat rows are inserted only by the server after AI moderation; anyone reads, realtime INSERT per country plus shared presence topic.
