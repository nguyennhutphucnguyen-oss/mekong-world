# Verification — December 2

## Completed checks
- Final shared post cards: actual public posts at 390×844, 820×1180 and 1280×1800. Avatar 48px; caption 17px; location chip white with #e3e8e5 border; no footer or horizontal overflow. Real device-download action produced the original photo and retained credits. Other-member menu contains Report/Block.
- Shared photo viewer: Chile cover at 390×844, 820×1180, 1280×1800, 1920×1080. Portal, full-screen fixed bounds, contained/centred image, body scroll lock, hidden/inert page, Escape/close restoration. Also tablet landscape at 1180×820.
- Vietnam's existing five-photo set: touch next/previous and pinch at 390/820; arrows and keyboard at 1280/1920. Desktop double-click and wheel zoom passed. Touch downward dismissal passed.
- Clean country/gallery tiles and glass-caption hide/show: checked all four widths before the official placeholder avatar was removed; repeated phone/tablet afterward. Official credit/source remains in caption. Member gallery/post viewing reads authorized media.
- Inline owner editing: real signed-in Profile photo → Edit → focused textarea → Cancel without navigation. Temporary unpublished draft saved and read back after a full reload; draft deleted afterward. A rolled-back database check preserved post ID, likes/comments and revision-safe moderation reset.
- URL/domain rejection: shared text schemas and database guards; signed-in Create rejected example.com with the exact Vietnamese owner notice. No Link button remains in Home/Share/Create. Country chat warning renders at 11px in red. Official credits/weather/safety sources and existing place actions are retained as confirmed.
- 221 focused tests passed across 18 files; latest preview build was OK.
- Home covers: five distinct desktop targets and two distinct phone targets navigated correctly; remaining phone checks hit intermittent Home loading.
- Emoji: Chromium/Linux picker at 390/820/1280 supports flags, bilingual search, keep-open caret insertion, contained scrolling, category swipe and sheet resize. Local colour glyphs visibly render VN/KH/JP/US/FR. Picker payload measured earlier at approximately 828 KB raw / 163 KB gzip; 11 local unicode-range colour-font subsets total approximately 5.88 MiB and load on demand. Removed unused legacy font.

## Not verified / blocked
- Actual Windows, Safari, Firefox, Edge, physical iPad/phones and Pi Browser are not available in this sandbox. On-device translation support and a sent flag-containing chat message have not been confirmed on those devices.
- Populated inline save variants for every legacy post type, business approval and temporary customer cleanup have not all been driven through the UI. Shared edit guards/tests cover their validation; temporary customer access remains disabled pending audit.
- Public official-photo uploads/importer remain blocked by the public-bucket workspace setting; no workaround and no uploads.
- public/places/places.json is still absent; incoming repository WebP files are not renamed, re-encoded, deleted or wired without that manifest.
- The earlier three-button draft/autolocation composer request and full app-wide platform matrix remain queued.
- Nothing published; no private messaging implemented.
