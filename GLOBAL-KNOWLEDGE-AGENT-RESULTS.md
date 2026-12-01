# MEKONG WORLD — Global Knowledge Agent results

Verified on 1 December 2026. Nothing published; no paid provider added; no destructive changes.

## Delivered
- Reused the existing country, reference-place, translation, image and private cache infrastructure. No duplicate database or translation engine.
- Added controlled licensed-image search and exact Commons-file verification through Openverse. Indexed social photos are search candidates only: they are not automatically displayed without verified entity identity and reuse evidence.
- Separated natural scenery from UNESCO heritage and museums. Scenery retrieval now samples national parks, mountains, beaches, lakes, forests, caves, waterfalls, mountain ranges and protected areas instead of returning forest-only lists.
- People uses demographics/society rather than tourist language instruction. Official-language claims distinguish unqualified and jurisdiction-qualified statements; qualified claims are not automatically called minority languages. Older unclassified caches remain explicitly unverified.
- Physical landmark queries exclude people, historical political entities and events. Obvious map, satellite, logo, flag and drawing filenames are excluded from new guide photography selection. Wikidata P18 identity, Commons attribution/licensing, and existing source links are preserved.
- Native-language sections and entity labels reuse shared caches. Existing cached AI translations can be read by guests; new AI translation requires a signed-in member's explicit Translate this section action. Page views and scheduled refreshes do not generate AI translations.
- Added shared provider admission, bounded retries, image-search cooldown, translation admission and a durable atomic refresh lease. Last-good country content survives source outages. Missing/expired countries are processed in bounded, fair resumable order.
- Replaced emoji-dependent country rendering with shared SVG flags and country selectors in the existing screens. All 249 bundled flag assets exist. The selector retains 249 countries plus the optional empty selection.
- Corrected a loading dependency that could otherwise prevent a valid full guide from loading after its basic facts request failed.

## Actual coverage and connectivity
| Area | Evidence | Result |
|---|---|---|
| Universal identity catalog | Shared Wikidata P297 catalog | 249 / 249 ISO entries |
| Selectable language targets | Existing validated language catalog | 30 / 30; not proof of reviewed translation coverage |
| SVG assets | Checked each ISO asset | 249 / 249 |
| Wikidata + Commons + Wikipedia/Wikivoyage | Live shared guide retrieval | Real source-linked content retrieved |
| UNESCO | UNESCO identities and official whc.unesco.org links from Wikidata | Source-linked heritage; no new independent UNESCO bulk import |
| Openverse direct probe | Public API, Atomium | 240 indexed matches; not 240 verified scenery records |
| Openverse integrated tool | Bounded licensed-photograph search | 8 CC BY Flickr candidates in 3.04 seconds; deliberately not auto-published |
| OpenStreetMap | Existing Sa Dec reference lookup | 4 source-backed fallback records; live Overpass request timed out |
| Official tourism | Existing permitted/verified links retained | No new universal tourism API or social-account authorization supplied |

Final v6 caches verified: Belgium 47 licensed images / 23 attraction records / 12 heritage records; Japan 46 / 24 / 20; Morocco 45 / 23 / 7. These are retrieved bounded records, not exhaustive national totals. Previous valid v4/v5 caches are retained, not deleted or counted as additional unique countries.

## Browser and language evidence
The initial mobile run opened Belgium, Japan, Morocco, United States, Brazil, Australia and Antarctica: authentic guide content, SVG flags, no horizontal overflow and no JavaScript page errors. Later final classification checks covered Belgium, Japan and Morocco. All three had zero Scenery/Heritage entity overlap; their first seven scenery images loaded. Off-screen lazy images were not all loaded or visually reviewed.

Final scenery counts: Belgium 11; Japan 12; Morocco 11. Belgium showed real park/lake photography; Japan included Mount Fuji, beaches and lakes rather than only forests. The real country selector navigated to `/explore?country=BE&page=0`, with 250 options including the empty selection. Japanese People displayed native nationality/population content after selecting Japanese through the actual language menu. French People and Vietnamese Scenery returned native localized source text through the server pipeline.

23 focused tests passed, covering documentary licensing, current currencies, canonical deduplication, category separation, People mapping, language qualifiers, physical subjects, native headings, photography exclusions and existing itinerary/arrival regressions. The latest automatic compilation result was successful.

## Loading and accuracy
- Warm Belgium server retrieval: 0.83 seconds.
- Fresh final Belgium retrieval: 48.60 seconds; Japan: 15.40 seconds. These include actual provider work and cannot be promised for other destinations.
- Earlier seven-country mobile navigation ranged from 2.11 to 26.06 seconds with mixed cold/warm caches; not a benchmark for every country.
- Measured structural checks: 249/249 identities and flag assets, 30 target identifiers, and 0 category overlaps in the three final browser samples.
- **99% independent factual accuracy has NOT been established.** No representative independent fact-checking sample or complete image-relevance review was performed. Source identity and licensing checks do not establish factual accuracy or perfect visual relevance.

## Automatic refresh: tested mechanism, unresolved delivery
The managed hourly schedule remains active at minute 20, with authenticated caller checks. An unauthorized POST returned 401. Concurrent real server refresh calls produced one completed country and one skipped overlapping run, confirming the database lease. Manual and scheduled receipts are now distinguishable; failed-country attempts are retained to prevent starvation.

**No receipt proving automatic execution of the new code was observed.** Earlier receipt data lacked trigger provenance and cannot prove this new job ran automatically. There is no published app, and publishing was explicitly prohibited. Cold source retrieval can also exceed the managed scheduler's short callback window; no unsupported detached execution was introduced. Production delivery and a supported long-running continuation remain unverified. The current one-country/hour schedule needs about 10.4 days for 249 cold countries, longer than the seven-day full-guide freshness window, so it cannot guarantee simultaneous fresh full enrichment for all 249. This limitation is not concealed by the 249 identity count.

## Operating costs and controls
- No new paid provider or AI inference was used by these verification runs. Native source text and licensed free API search were exercised; paid AI translation itself was not tested.
- Openverse: at most one app search per ten minutes globally (144/day), including failures; each search returns at most eight candidates.
- New guide AI translation: one existing-engine request per section, at most one uncached section per five minutes globally; request/section size limits and existing output budget remain in place. This is a technical usage cap, not a guaranteed monetary spending ceiling.
- Provider admission uses durable shared slots and at most one short admission retry. Wikidata/Overpass existing daily limits remain; country caches normally last seven days and source failures preserve prior content.
- Recorded project runtime usage from midnight to 02:06 UTC: 0.154838400 requested credits for two database instance-hours and 0.000016439 requested storage credits. These are whole-project partial-window figures, not this feature's attributable cost or cash paid. Build usage is separate. Ongoing per-user and monthly operating costs remain unmeasured.

## Remaining blockers / limitations
1. Full fresh enrichment of all 249 countries and exhaustive 30-language/native-section coverage are incomplete. The shared engine accepts all 30, but many native headings and source articles are unavailable or unmatched; guests keep originals when neither native content nor cached translation exists.
2. New automatic scheduled execution, long-running callback completion and adequate all-country refresh throughput are not verified; no publication was performed to resolve them.
3. Openverse connectivity works, but the eight social-photo candidates have not been independently matched to the requested entity; they remain undisplayed. Restricted-account scraping and unauthorized social access are not implemented.
4. Source image type/title/identity checks are conservative, not a substitute for independent visual review. Missing or unsuitable images remain absent.
5. Heritage/Scenery are distinct, but source class coverage, multi-site UNESCO entries, national/regional language legal status and classification quality still need independent review.
6. Overpass timed out during Sa Dec verification; existing sourced records remained available. Earlier continent imagery was tested before the final diversification patch; the final browser run covered three continents, not all seven after every last edit.

The Background and batch AI jobs safeguards shaped the implementation: no automatic AI sweep, bounded work, durable admission, deduplication and explicit user-triggered translation.
