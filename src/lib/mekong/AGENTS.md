# Weather and safety boundaries
- Keep weather and seasonal climate in shared coarse regional caches with durable leases, provider expiry, bounded request counts and last-good fallback; this protects free-service quotas without inventing data.
- Only fixed official feed adapters auto-publish source text; founder-reviewed local news and exact affected polygons require attributed evidence, so arbitrary URLs never become server fetch targets.
- Keep actual GPS consent short-lived and separate from browsing destinations; country advisories match planned countries, while point/polygon notices use relevant geography and dates.
- Keep push disabled at the application and database layers until the separately authorized delivery task validates targeting; a unique member/UTC-day record reserves at most one consolidated attempt, including failed sends.
- Use sourced route geometry for intersection checks only; never infer a real travel route from destination endpoints or modify saved itineraries.
- Use manual redirect handling for external requests and fail closed on 3xx; the published runtime rejects redirect mode error.

## Translation boundaries
- Translate only RLS-authorized public source records into a fingerprinted, service-only shared cache; reauthorize before each cache read so hidden or edited originals cannot leak stale text.
- Keep member language preferences owner-only and separate from legacy publication-language fields; navigation falls back honestly where authored interface strings are unavailable.
- Conversation translations use the existing zero-retention Gateway model with transient browser memory only; never persist text, transcripts or recordings, and require distinct browser-speech consent.
- Protect numeric/contact literals mechanically and fail closed on missing/duplicated tokens; AI text remains labeled and originals/source links remain available for safety-critical details.

## Flow boundaries
- Flow retains original post/reward IDs and owner-selected music; audience alone controls feed visibility (public for everyone, followers for followers only, private never). Explore is public-only; ignore deprecated discovery flags and preserve blocking/media safety.
- Authorize Flow candidate IDs with current private media evidence before public post reads; exclude suspended/fraud-ineligible sources and never treat capture dates as live conditions.
- Bound video checks to server-parsed H.264 MP4/AAC metadata and actual Gateway video input; all required modality evidence and revision/suspension checks must pass before publication.
- Keep music private and founder-reviewed with explicit license evidence and bounded author-selected playback; use no fabricated tracks when the library is empty.
- Mekong Mystery is retired: posts allow only public or hidden location; Mystery tables/functions are deprecated, revoked and backed up, never reused.

## Simple moments and country discovery
- Save simple moments through an authenticated server wrapper and service-only atomic RPC after metadata removal; keep capture suggestions owner-only and never overwrite media referenced by another post.
- Public country counts and Beauty rankings require current approved media evidence, valid metrics and unique non-duplicate photos; World Forum references original Beauty IDs, not copied content or rewards.
- Use the maintained ISO catalog for identity and world-countries geography for seven single-assignment continent groups, preserving all ISO territories.
- Author media visibility and download permission are separate from moderation; restrictive row access and shared public predicates exclude private/withdrawn originals without erasing prior evidence.
- Download/repost authorization rechecks current author opt-outs and carries credit/license; reposts remain external-source and ledger triggers reject duplicated media rewards.
- Keep previous policy prose as a versioned archive; updated prose and acknowledgements never rewrite earlier acceptance.
## Global Knowledge (Phase 1)
- Country guides and reference places come only from Wikidata (CC0), Wikipedia/Wikivoyage (CC BY-SA) and licence-checked Commons with exact-file-verified Openverse fallback via `knowledge.server.ts`, cached in the service-only location cache (7 days, 1 hour when partial); never fabricate ratings, prices or hours for reference places.
- Wikidata guide candidates use a bounded UNION batch with shared durable provider admission and one backoff retry; entity details use batches of at most 50, preventing cross-request rate bursts.
- Nearby references merge live Wikidata, saved `reference_places` and OSM Overpass (`osmNearby`, mail.ru mirror first) non-commercial attractions/heritage/nature only — restaurants, cafes, hotels and other commercial venues come only from approved registered partners, never external imports; OSM ids are `osm:<type><id>`, labelled ODbL; itineraries still accept only Wikidata ids.
- `reference-sync.server.ts` persists Wikidata+OSM Overpass reference places once per ~5 km cell (10 km radius, 30-day expiry, 1 h on partial) behind database cell/provider leases; Overpass failures are tolerated, dedupe links Wikidata id or same-name ≤75 m via canonical_ref, existing rows are never overwritten.
- Itinerary activities live on `journeys.activities` (Wikidata Q-id with its entity URL, or owner custom entries); costs are owner estimates only and the save RPC revalidates dates and sources.
- Smart Arrival keeps only a hashed locality key and ~11 km rounded point on the device, needs a previous locality plus ≥3 km movement, and never awards locality stamps from GPS.

## Smart Check-in
- Check-ins are written only by `record_explorer_checkin` into `explorer_checkins` (legacy `place_checkins` is read-only/deprecated): one-use nonce, ≤90 s fix, ≤150 m accuracy, ≤100 m + accuracy distance, unique per member and canonical place key (reference `canonical_ref` / listing `reference_id` / same-name ≤75 m); identity merges keep verified records and audit the rest; coordinates are never stored. Travel-speed/burst signals hold rather than reject, and founder review/appeals change status so ranks recalculate from verified rows.
- Reference places come only from Wikidata (CC0) or OpenStreetMap (ODbL) with source URLs; OSM duplicates of a Wikidata item point at it via `canonical_ref`; demo listings are never check-in targets.
- Country Guide displays use a compact cache/projection for all ISO territories: facts, cover, nature and heritage plus a separate 30-day native Wikipedia intro (two complete sentences, ≤240 characters, English fallback); no AI overlays. Full travel caches remain unchanged to preserve advice and itineraries.

- Global Knowledge caches use country/language/section/source-version fingerprints and entity-matched documentary licensing; localized-source and AI/original statuses remain distinct to prevent false translation claims.
- Country Guide scheduled enrichment is disabled and stale authenticated callbacks no-op; rate and safety schedules remain independent to preserve other travel features.

- Knowledge Agent tools reuse the service-only cache and translation engine: physical-type classification, qualifier-aware languages, exact entity/file image verification, and SVG selectors; free Openverse search is capped at one request per ten minutes and unverified search/social images never render.
- Country refresh acquires an atomic service-only lease, never invokes AI, and preserves previous content on source failures.

- Full travel-data consumers retain native-first, bounded AI section overlays keyed by SHA-256 revision/text; compact Country Guide reads use only sourced entity labels for retained locations, never prose translation or AI.
- `KNOWLEDGE_REVISION` in knowledge-quality.ts is the single guide revision; every cached guide (any older version) passes `revalidateGuide` on read and is treated as stale until rebuilt, so legacy content cannot bypass current rules. Bump it whenever a validation rule changes.
- Shared manual knowledge synchronization, provider backoff and independently cached source steps remain available; compact guide reads reuse existing full records without rewriting or deleting them.
- Smart Journey AI: one cached (7-day SHA-256 input key) gemini-3.8-flash call per design via journey-ai.server.ts, 5 new designs/user/day reserved atomically by service-only RPC (founder unlimited, released on failure); saved trips keep the plan in journeys.ai_plan and custom activities so the existing editor still works.

## Covers, notifications, prices, flight agents
- Country covers: `country-landmarks.ts` titles → Wikidata P18 → licensed Commons, 30-day shared cache; else `pickCountryCover` (never unlicensed).
- Alerts and Smart Arrival show only via the header bell (`notifications.tsx`), one banner per important item.
- Smart Journey origin = `pickOrigin` (GPS country → IP header → saved → VN, no coordinates stored); `planTotals` swaps flights for the chosen transport option.
- Prices render only via `Money`/`moneyText` (`money.ts`); π hides after 15 min without a fresh shared quote.
- Flight quotes: reads via RLS, writes only through `request_/reply_/respond_flight_quote` RPCs; Pi payment hook is `PI_PAYMENTS_ENABLED` in `flight-agents-ui.tsx`.
- Home nearby list: `rankNearby`/`shouldRefreshNearby` (nearby-businesses.ts); live point via watchPosition only while Home is open, coordinates sent per query, never stored.

## Share links
- Every shared/copied/QR link uses `siteUrl()` from `src/lib/mekong/site-url.ts` (VITE_PUBLIC_SITE_URL, else current origin, never a preview host); keeps shared links on the public domain.

## Notifications
- Notifications are created only by DB triggers/RPCs; `push_notification` skips self, suspended and muted types and groups by group_key within 24h; `/business` only links existing owner screens.
- Merchant centre (`/business`) reuses existing editors/insights; checklist/to-do/period rules live in `business-hub.ts`, publication stays gated by finalize_connect_place so pending owners edit privately.
- Founder Console analytics: app_events written only by triggers/`account_active_touch` (no coordinates/content); reads go through founder_guard() SECURITY DEFINER RPCs, so first-party metrics never leave the founder.

- Owner authorization uses the immutable sole owner row in user_roles and has_role(..., owner); legacy admin checks alias to owner, never old delegated admin rows. Profile country_code is nullable and normalized from retained legacy country text; unknown values require member selection, never list-order fallback.

- UI copy lives in ui-copy.ts and words; useUiCopy selects only vi/en. Translation-language preferences remain separate, and no interface lookup translates member content. Interface values use vi-VN/en-US; the shell is always LTR.

## Merchant, payments and check-in search
- `business-templates.ts` is the single source for registration categories, per-family zod schemas and required fields; the wizard, merchant checklist, owner approval sheet and public sections all read it so requirements never diverge.
- Owner approval/rejection goes only through `owner_review_business` (owner role, audit, merchant notification, approved claim for verification evidence); merchants never call it.
- Test businesses (`places.is_test`) are forced unpublished by trigger and hidden by restrictive RLS plus analytics filters, so customers and counts never see them.
- Pi/USD comes only from CoinMarketCap via the server key; >25% jumps are held until confirmed, values older than 30 minutes hide, and no key means no π number leaves the server.
- Pi Testnet payments: the server creates the order and π amount (10-minute quote), then verifies Pi's payment record (payer uid, amount, order metadata, Testnet, txid) before approve/complete; browser amounts are never trusted.
- Composer check-in search is country-first: Nominatim `countrycodes` + shared lease/cache, ranked app → city/region → landmark, shops/streets only for typed addresses; only short names are stored.

## App lock and business hours
- App lock is a second factor, never a login: PIN hashes (salted PBKDF2) and unlocks per session live in service-only tables; sensitive server functions call `requireAppLockVerification` (fresh <5 min) so the client cannot skip it.
- Business opening hours are stored as `general.hours_v2` (timezone, shifts, holidays) with the legacy `hours`/`opening_hours` derived for older readers; served languages are ISO codes in `general.served_languages`.
- Post guard triggers exclude privacy-only columns; privacy changes never reset moderation/revision.
- Composer audience is validated before writes and applied through the owner privacy RPC before moderation; omitted legacy edit fields preserve stored audiences, and new posts never offer followers-only creation.

## Profile identity and cover updates
- Profile username reads alias public_handle as handle; the legacy local handle is never overwritten, while the verified-link trigger and profile guard protect Pi names against direct client writes.
- Cover edits use the authenticated cover wrapper and admitted owner paths, compare the previous cover before saving, and remove only unreferenced owner media server-side; this includes service-uploaded objects without owner_id.
- Display currency defaults to the selected profile country unless explicitly overridden; catalog search and SVG representatives are device-only and never change exchange-rate calculations.
- Business registration reuses the /connect wizard and business_claims review path: each account holds at most one pending claim (partial unique index), approval stays founder-only and never self-approval, and the Settings row reads claim/managed-business state to show Chưa đăng ký, Đang chờ duyệt, Đã duyệt or Bị từ chối with the review note.
