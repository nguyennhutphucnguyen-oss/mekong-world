<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Application architecture
- InlinePostEditor edits all post types through the owner/revision-checked RPC and existing moderation, preserving IDs/interactions.
- All photo viewing uses PhotoLightbox at the document root with contained media, safe-area controls and shared zoom; member media keeps existing signed-read authorization.
- Shared foreground lifecycle owns notification reads; gate media/chat and hidden translation panels to avoid idle work.
- CommentThreads follows real parent order with three-level capped indentation; keep authenticated moderation and insert only published replies.
- Galleries merge lazy listed cover/place photos, authorized posts and official records; uploads stay blocked with public storage.
- EmojiPicker is one lazy device-only picker using bundled emoji-mart data, CLDR VI keywords and split local Noto fonts; Unicode overrides preserve legacy post/chat reactions, comment reactions award no Points, and existing RLS/reward paths remain authoritative.
- Native intros cache separately; full travel data stays intact. Shared badge assets use static WebP imports.
- Pi sign-in verifies /v2/me, resolves unique Pi links or server-provenance synthetic accounts, and redeems one-use admin links through an isolated client; never merge by name/email or expose link hashes. Existing-account linking and devices retain fresh-session guards to prevent takeover.
- Refresh original-post projections through the shared moment synchronization helper after writes and interactions; this keeps profile, Beauty, Flow, country counts and place feedback consistent without duplicating posts or rewards.
- Keep trips owner-only and revision-checked; sourced care/culture expire and guide claims are atomic; business insights expose aggregates only to verified owners/founder, never reward evidence.
- Use flat TanStack content routes with a shared Mekong provider and shell in the root; each route has its own metadata.
- Keep public discovery in loader-primed TanStack Query and validated authenticated writes in `src/lib/mekong/*.functions.ts`; this preserves SSR and secure account boundaries.
- Keep direct private-storage reads owner-only; authorize each post through public or member-scoped server functions before signing five-minute media URLs, preserving public approved photos and moderator previews without broad bucket access.
- Keep non-commercial flags and contribution calculation in shared validation; points require both publication and separately moderated reward eligibility, never editable profile fields.
- Founder account changes use authenticated transactional database RPCs with immutable audit records and protected founder/self targets; delegated administrators moderate content but cannot manage accounts.
- Enforce suspension in application middleware and restrictive database/storage write policies so existing sessions and direct requests cannot bypass account controls.
- Keep founder modules in a shared admin workspace with server-authorized paginated reads; upcoming modules remain explicitly unavailable rather than simulated.
- Store editable categories/regions in separate taxonomy tables linked additively to existing places; public discovery uses active database taxonomy rather than hardcoded lists.
- Place deletion is recoverable trash via deleted_at and publication state to preserve linked feedback and ownership history; public queries and catalog policies exclude trashed places.
- Keep place photos in a private bucket with uploader-only direct reads; sign cover/gallery URLs only after published-place or administrator authorization.
- Preserve original fiat catalog/review prices; display only validated real shared-cache conversion quotes with source timestamps, never fabricated rates or payment flows.
- Ownership approval uses a row-locked administrator RPC, separate private claims and one approved owner per place; editable public profile metadata cannot confer business verification.
- Profile photos live in private `profile-media` (uploader-only direct reads); avatars/covers are signed server-side for public post authors or the owner, so images sync without broad bucket access.
- Public handles use database-derived public_handle; verified Pi links sync exact names and block edits. Legacy handles and editable display names remain.
- Classify persisted pending posts/comments and images through the server-only Gateway SDK; only a service-role finalization RPC publishes AI-approved content after an atomic suspension recheck, so direct requests cannot bypass moderation.
- Keep videos, unavailable AI checks and uncertain decisions unpublished; store owner appeals separately and reuse administrator review/audit tools rather than automatically replaying unknown inference outcomes.

- Extend existing posts with atomic item/media JSON and a revision-checked AI finalization guard; owner edits reset publication/rewards and drafts stay private.
- Coordinate account-triggered and managed-cron rate refresh through one server-only helper and durable singleton lease; separate retry delays from actual check timestamps and preserve last-good snapshots on failures.
- Keep customer-local currency in the shared provider, inferred from profile country/browser region with an explicit persistent override; all price views reuse simultaneous fiat/Pi conversion to prevent inconsistent selections.
- Keep payment-method edits behind a founder/verified-owner RPC and database trigger; member corrections cannot alter verified business information.
- Store gallery photos as existing posts with immutable gallery identity and attributed provenance; reuse private media, revision-safe moderation and social actions, while database guards exclude external-photo rewards.
- Store World Forum on existing posts with ISO country identity, shared private attachments and service-controlled media safety; exclude international posts from local discovery, and keep Flow as references rather than copied storage. Keep the database ISO constraint aligned with the maintained country catalog (excluding user-assigned codes).
- Use shared server-computed SHA-256 and bounded JPEG/PNG difference hashes with private versioned AI evidence across post/place media; cache media-only safety/authenticity, recheck captions separately, and keep unsupported decoding/video private. Trust badges require audited administrator evidence rather than metadata or AI alone.
- Passport Points use append-only database transactions with unique reward keys; post/like/approved-comment triggers and founder-reviewed share RPCs validate eligibility atomically, while ranks use lifetime earnings only and all settings/badge management stay founder-only and audited.
- Reward budgets are planning records, not funding; redemption is blocked by both RPC and insert trigger, and enabling payouts requires a separately authorized implementation.
- Owner Passport history queries always include user_id even for founders; founder-wide transaction reads belong only in the authorized reward workspace.

- Gate reward candidates atomically through private fraud cases, leaving interactions intact; founder-reviewed eligibility controls metrics and appeals. Share automation requires public ownership challenges through a fixed provider API; GPS never substitutes for independent visit evidence. Flow must reference original post IDs and reward keys.

- Global Explore uses paginated country-scoped place RPCs; Connect submissions are revision-checked, service-moderated and never confer ownership. Evidence-backed quick ratings stay private until eligible, with one score per member/place. Shared coarse reverse-location caching and a durable provider lease preserve free-service limits.

- Admit media uploads through authenticated shared server budgets before decoding/storage, and deny direct browser writes; resource limits never alter legitimate Point rules.
- Bind profile signing to database-confirmed owner paths and treat draft moments as author-only; signed URLs expire rather than promising immediate recall.
- Combine per-photo informed reuse permissions with owner-only account opt-outs; preserve historical permissions and refresh original-post projections after permission changes.
- Keep policy versions and append-only owner acknowledgements separate from draft prose; never infer prior legal acceptance.
- Project eligible legacy personal photos with a shared Beauty identity predicate rather than changing immutable channel flags; current media evidence and owner reuse permissions still gate every public feed.
- Extract consented file GPS into owner-only admissions before sanitation; never use browsing/upload GPS as historical capture evidence. Founder and non-Pi-linked accounts never earn (account_reward_excluded); Pi-linked businesses earn.
- Compact Feedback writes only place/stars/text/media/draft fields; preserve legacy evidence and revision-safe moderation.
## Removed by owner – do not re-add
- Quote requests, saved posts and favorite places: removed from Profile screen only; keep access through My Trips.
- Navigate-to-edit post links and member link previews/buttons are retired; keep official credit/safety/weather/place source actions.
- White-box photo viewers and profile photo sheets are retired; use PhotoLightbox. Photo grids show photos/video-play only; identity/location/credits belong in its glass caption.
- Before submission remove temporary developer/Google owner logins and test-customer password/management/switch controls; revoke test leases and disable developer access, preserving real accounts and audit history.
- Post-card Directions, footer and stacked location column are retired; location follows time/privacy. Comment rank text is removed (badge remains); shared controls preserve existing APIs.
- Post-menu save/unsave and legacy extra actions; bookmark saving stays exclusively in the action row, owner menus are privacy/edit/delete and other-member menus report/block.
- Cover title/underline/subtitle/GPS/weather.
- Home area selector/Explore card/infinite/carousel inserts.
- Emoji/letter flags; country-cover badge/link.
- Bottom captions/separate reaction row; comment AI/date duplicate.

- Business address checks run only on the 'Kiểm tra địa chỉ' tap (AI normalize → province-filtered OSM, max 10/session); Continue requires explicit location confirmation and address edits reset it.
