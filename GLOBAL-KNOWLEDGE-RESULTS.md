# Global Knowledge root-cause fix — actual results

Verified 30 November 2026. No publication, destructive migration, external commercial imports or new paid provider.

## Implemented
- Wikidata P948/P18 country images and entity-ID-matched documentary photos through per-file Commons licence metadata. Documentary eligibility supports portrait JPEG, PNG and WebP; Home hero rules remain separate.
- Existing guide sections now show attributed photo records for scenery/attractions, heritage, cuisine and festivals. Missing images remain missing, never substituted with unrelated photos.
- Guides now use the actual 30-language preference instead of the legacy English/Vietnamese display setting. Native Wikipedia/Wikivoyage overview content is preferred; other sections use the existing translation engine for signed-in active members. Guests receive native content where available or explicitly labelled original English. Country/language/section/content fingerprints isolate caches. Source links remain intact.
- Currently applicable currency statements exclude deprecated/ended claims; heritage is canonical-ID-deduplicated and requires both UNESCO designation and a recorded UNESCO identifier. These are Wikidata-backed classifications, not an independent UNESCO certification.
- Replaced nine sequential source queries with a bounded candidate batch and entity API batches of at most 50. Removing global sorting and transitive class walks made Belgium's fresh retrieval approximately 10 seconds instead of repeated timeouts. Shared provider admission, request deduplication, bounded retry and durable last-good merging protect existing data.
- Prepared source-linked basic country identity records for 249/249 territories. Resumable enrichment reuses existing storage and preserves partners and existing guide records.

## Representative live retrieval
These are bounded available records, not exhaustive inventories. Image counts can include multiple documentary images per entity.

| Country/territory | Licensed images | Attractions | Heritage | Cities | Cuisine | Festivals | Text blocks | Fresh/cached service time |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| Belgium | 47 | 23 | 11 | 10 | 10 | 0 | 29 | fresh 9.97 s; cached 0.85 s |
| Vietnam | 48 | 28 | 6 | 6 | 9 | 9 | 25 | fresh 12.87 s |
| Japan | 46 | 35 | 23 | 10 | 11 | 0 | 33 | fresh 30.35 s |
| Morocco | 38 | 19 | 7 | 12 | 8 | 0 | 25 | fresh 30.06 s |
| United States | 46 | 19 | 19 | 12 | 12 | 0 | 26 | fresh 8.15 s |
| Brazil | 48 | 30 | 19 | 11 | 6 | 0 | 24 | fresh 10.42 s |
| Australia | 46 | 25 | 14 | 12 | 3 | 0 | 23 | fresh 9.28 s |
| Antarctica | 3 | 0 | 0 | 0 | 0 | 0 | 19 | fresh 6.54 s |

In-worker repeat reads were 0–2 ms in this sample; this is not network/page load time. Belgium's browser navigation to visible cached photos took approximately 8 seconds. Poland separately returned PLN, 14 unique heritage records and licensed documentary images; a 429 response exercised the preserved-source fallback. Earlier experimental heavy queries timed out or returned 502 before the final lighter batch was adopted.

## Browser and source verification
- Belgium: mobile country photos loaded; all 11 heritage-card images loaded; no horizontal overflow at 393×852.
- Poland: 14 heritage cards with 14 unique names; current currency PLN; photographs visibly rendered.
- Belgium French: switched using the real selector, displayed French Wikipedia text with localized-source status, then returned to English.
- Native overview retrieval separately verified for French/Belgium, Vietnamese/Vietnam and Japanese/Japan.
- No browser page errors in the focused English heritage checks.
- 18 focused tests passed across image eligibility, currency dates, canonical deduplication, source parsers and existing journey/check-in reference helpers.

## Accuracy measurement
Compared capitals and currency sets for BE, VN, JP, MA, US, BR, AU and PL against the independently maintained `world-countries` dataset. All eight currency sets matched; seven capital strings matched exactly, with Washington differing only in punctuation. This small consistency sample does **not** establish 99% independently measured global factual accuracy. Population/area recency, UNESCO completeness, every coordinate and translation quality remain outside a completed independent audit.

## Refresh and remaining limitations
- The authenticated refresh callback returned HTTP 200, persisted 249 basic records and enriched the next missing country. An unauthenticated request returned HTTP 401.
- A managed hourly schedule is configured at minute 20 (24 attempts/day, one country per attempt). **Automatic delivery was not verified:** no new scheduled receipt was observed independently of the manual callback. Do not confuse configuration or a manually executed callback with successful automatic execution.
- Full enrichment remains incomplete: the last verified receipt had 238 countries still due for enrichment. Basic identity coverage is 249/249; full guide/image coverage is not 249/249.
- All 30 languages are accepted and isolated in caches, but only three native-language samples were live-verified. AI fallback and all-language linguistic quality were not end-to-end verified in this run. AI fallback preserves the existing active-account boundary and consumes the existing translation service's credits; there is no automatic 249×30 translation sweep.
- Localized source extraction currently maps native overview leads; other guide sections fall back to faithful translation rather than assuming English heading names match foreign-language headings. Some displayed entity names and section labels remain source-English outside Vietnamese/English.
- Candidate retrieval is bounded and exact-type-based; sparse types, missing country claims, provider timeouts/429 and missing licence/image records reduce coverage. Empty festival/scenery lists are not claims that such subjects do not exist.
- Existing OSM retrieval/check-in services were preserved, not rebuilt or retested worldwide in this image-focused run. External restaurants/cafes/hotels remain excluded; only approved partners may supply commercial listings.
- No independently verified official-tourism adapters were added. No fabricated images, coordinates, businesses or ratings were introduced.
