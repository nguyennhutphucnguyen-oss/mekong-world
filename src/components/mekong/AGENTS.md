# Adaptive discovery
- Follow lists use a separate two-tab route with 20-row pages, verified viewer privacy checks and the existing authenticated toggle; this avoids changing follows RLS.
- Test passwords reuse enabled founder slots, Cloud Auth, 30-minute leases and limits; customer origins never extend owner access.
- Keep hidden Translate panels in an unmounted module; read persisted TTS normally and load history recording only after translation, so hiding controls cannot reset preferences.
- Covers and listed official place photos use lazy local manifests; Home shuffles both without image repeats, country covers retain only their credit popover. Never enumerate unlisted photo files or alter source images.
- All country markers use CountryFlag with bundled SVGs and a globe fallback; emoji helpers are test-only, never UI output.
- Home starts transient GPS only through a once-asked, permission-aware lifecycle controller; foreground refresh is silent and unavailable GPS falls back to the owner-readable profile country, never writing that preference.
- HomeFeed is a six-post preview of the shared NewsFeedView/data functions; only /community uses infinite 10-item pages. Nearby/RecentMoments follow the preview, World Square is last (one sticky sidebar instance on wide desktop), and new-post polling never resets the publication cursor automatically.
- Keep current consented GPS in the shared transient discovery provider, separate from validated browsing URL filters; switching countries must never replace actual coordinates.
- Home uses existing public place/weather/safety queries and source-linked licensed photo records; missing evidence stays empty rather than becoming invented recommendations or weather.
- Keep the shared shell's five navigation destinations sourced from HOME_TABS so desktop and mobile do not diverge.

## Simple posting
- Use the shared media-first composer for new moments; InlinePostEditor owns in-place edits across cards/viewers/Flow with original IDs, revision guards and moderation.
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
- Weather alerts stay in the notification layer; covers contain no weather UI or effects. Weather details retain MET Norway attribution.

- Passport sheet renders existing Point balances/verified-visit stamps and the shared eight-rank Explorer progress without converting Points to rank check-ins. Trip collections live under /journey?view=quotes|saved|favorites; currency selection lives beside Country in profile editing.

- Founder Console UI is loaded lazily only after server owner-role verification; customer and business menus never import it. Owner Testnet/music tools live inside that workspace, while account Pi security remains available to members.

- "Open in Pi Browser" targets VITE_PINET_URL, then VITE_PUBLIC_SITE_URL (pi:// deep link on phones, QR on desktop); never the preview or fallback origin, so unpublished builds say so honestly.
- Developer quick login uses server-checked preview origins, private atomic attempt reservations and the sole owner-role row, even before Pi linkage; missing secrets fail closed, and only a server-verified owner can defer legacy linking on enabled preview origins.
- Legacy account access gates use server-read provider identities and Pi links; linking preserves the same user ID behind a fresh-session, one-use origin-bound challenge rather than matching editable names or email.
- All full post reads reuse the browser-safe FK-qualified post selector; route errors share a Vietnamese retry boundary and log details rather than exposing them.
- LoginPoster uses /brand/login-bg.webp with the existing artwork as fallback; poster-coordinate controls track the image box and desktop has a centered 9:16 column with same-image blurred sides. Test passwords reuse protected slot sessions; Founder Console/System owns creation/reset/disable/cleanup. Manager return always uses the separate owner-code path, never stored owner sessions.
- TEMPORARY owner Google sign-in (`temp-owner-google.tsx`, flag TEMP_OWNER_GOOGLE_LOGIN, default on) renders only on preview hosts outside Pi Browser; the server accepts the session only for the owner role, others are signed out. Remove before competition submission.
- Chia sẻ posts are `posts.is_share` rows from one composer (`share-composer.tsx`) for Home/Profile/Create; pins live in `post_pins` (max 3), polls in `posts.poll` + `post_poll_votes`, so moment/feed triggers stay untouched.
- CountryChat serves ISO rooms and reserved ZZ World Square through one private broadcast/presence channel per room; text/emoji writes use free server filters and atomic rate/mute guards. Chat translation uses only visible-message browser Translator/LanguageDetector calls, never remote AI.
- Home is guest-readable; account/composer actions retain existing server authentication and Pi/owner guards. Post cards keep the top-right menu and an inline time/privacy/location row; public photo downloads reuse existing authorization.

## Removed by owner – do not re-add
- The paired gallery/create promotional links above Credits are retired; retain Credits and shared gallery/posting/source paths, which still serve current Moments.
- Comment AI/date attribution beneath the text is retired; show only the creation timestamp beside the badge, never wrapping it. Name truncation uses all available space; translation and moderation remain unchanged.
- Retired Home showcase and per-card Flow settings have no mounted consumers; remove their exclusive UI, rotation helper and styles, preserving shared Flow permission functions and cover rotation.
- Sign-in emblem/title/subtitle/tagline overlays and their scrims are retired; the owner poster supplies those texts. Keep real language/Pi controls, bottom security and temporary preview login links.
- Navigate-to-edit links and external member-link controls/previews are retired. Public text rejects links; official credits/safety/weather/place actions remain. Future private 1–1 links require confirmation, no auto-open and the red warning: “⚠️ Tuyệt đối không cung cấp 24 từ khoá bí mật (passphrase) của ví cho bất kỳ ai hay bất kỳ nền tảng nào.” Do not build private chat now.
- Photo tile avatar/official/location badges and stack icons are retired; only video-play remains. Viewer information uses a togglable bottom-left glass caption.
- White-card country/gallery/place viewers and profile photo sheets are retired; PhotoLightbox owns portal/full-screen photo viewing, while comment details keep their separate sheet.
- Card Directions, location/menu footer and stacked header-location column are retired. Location follows time/privacy in a pale-green chip; place Directions remain.
- Comment rank text and old blank footer/input spacing are retired. Comments reuse MemberIdentity in badge-only mode, existing translation/reaction/report paths and one shared card composer. Image attachments remain unavailable because the existing comment API is text-only.
- World Square's loose header, relative-time line, original-text labels, composer translation-status line and permanent oversized message menu are retired; country-room shared presentation remains intact.
- World Square uses a compact header/message/action/composer presentation inside CountryChat; retain real data and unchanged translation, realtime and moderation paths to avoid a second chat implementation.
- Separate-line member ranks, duplicate-heart/spread-out post actions, Home-bar Create navigation and the Home badge author line are retired. MemberIdentity owns name/badge/rank rows; ShareComposer expands inline; legal photo attribution stays in the credit popover and Photo credits page.
- Post-header shield controls, public-feed withdrawal selection and per-post download/repost toggle/footnote are retired. Owner privacy leads the post menu; public/private saves derive reuse permissions, while existing followers audiences remain preserve-only.
- Post-menu save/unsave, pin/follow/repost/copy/download entries are retired. The bookmark action remains; own menus contain privacy/edit/delete, other-member menus report/block, with shared icon rows.
- Composer followers selectors and duplicate audience sheets are retired; all composers and post controls use PostPrivacySheet/PostPrivacyPill and POST_PRIVACY_COPY. Preserve separate media rights and GPS consent, never infer them from public audience.
- The /world "Đề xuất từ vị trí của tôi" block (OpenStreetMap consent checkbox, "Dùng vị trí của tôi" button and © OpenStreetMap credit) is retired with its exclusive state, detect() helper, detectForumCountry server function, copy keys and styles; the profile-country suggestion chip and shared reverse-geocoding used by posting remain.
- The paired "Vẻ đẹp Mekong" / "World Forum" jump links are retired everywhere they were mounted (simple-moment composer nav, Community gallery button, Beauty page tab) with their exclusive nav styles and copy keys; in-page back links, Founder Console module buttons, /gallery and /world routes and all stored data remain.
- The Settings "Nguồn ảnh" entry (Support-group row and About-sheet button) is hidden; /photo-credits data, route and per-cover credit popover stay intact and the full list is reachable from the /world "Ghi công" section.
- Business registration keeps form state in memory only (business_drafts deprecated); a router blocker confirms exit and discards unsent own uploads. Location uses static per-country regions (public/geo/regions, ODbL) plus bundled VN 2025 ward catalog (public/geo/wards/VN, CC BY 4.0) or Overpass boundary lists elsewhere; full-address Nominatim geocode (house→street→ward) moves the pin, reverse fill only fills empty fields; codes in places.province_code/locality_code.
- Business address checks run only on tap (AI normalize → province-filtered OSM, 10/session); Continue needs explicit location confirmation.
