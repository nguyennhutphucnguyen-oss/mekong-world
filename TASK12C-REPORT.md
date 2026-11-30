# Task 12C — Weather & Smart Alert

## Working integrations
- **MET Norway Locationforecast:** real worldwide model forecasts, hourly detail, derived daily temperature ranges and sunny/cloudy/rain/snow states. Local day/night uses solar position and coordinate timezone, not browser time. Founder accepted current terms and supplied public request contact. CC BY 4.0; commercial use permitted; no API fee.
- **NASA POWER:** real historical monthly temperature/precipitation climatology, with its returned reference period and version. Historical seasonal averages are explicitly not current weather or warnings. U.S. Government public data with NASA attribution; no API fee.
- **GDACS:** live UN/European Commission RSS ingestion of current Orange/Red disaster events, original descriptions, source times and article links. Events without verified footprints target only within **50 km** of the official event point; the interface explicitly says the footprint is unknown. Green low-impact events are not surfaced as warnings. No bounding-box footprint is invented. European Union CC BY 4.0 reuse.
- **FCDO/GOV.UK:** live official travel-advice update feed, matched to ISO country names. These are country-advisory updates, not invented specific incidents or city warnings. They match selected/planned destinations, not a global GPS broadcast. Open Government Licence v3.0 reuse.
- **OpenStreetMap Nominatim:** user-submitted multilingual country/city/locality search, explicit submission rather than autocomplete, shared cache and existing global location lease. Commercially permitted ODbL data under public-service usage limits. Real Poland search succeeded.

## Experience and targeting
- Discreet Weather & safety access from Explore and My Trip; no new main navigation category and no Home redesign.
- Separate actual consented GPS and browsing destinations; one-shot GPS only. Optionally saved coarse actual coordinates expire after two hours and can be forgotten. Expired coordinates are not returned as current GPS and are physically cleared during the daily maintenance run.
- Relevant point and verified-polygon alerts, planned destination dates, original sources/names, publication/check/expiry timestamps and readable stale/unavailable states.
- In-app data refreshes while open every five minutes; new verified updates appear without push. Original article links are deduplicated. Expired/retired records leave user views but remain available to founder history.
- Country advice uses a seven-day in-app relevance TTL. GDACS uses its event end or a 72-hour freshness window for instantaneous events. These are app display expiry policies, not assertions that danger ends then.
- Journey editing displays destination warnings without replacing selected stops. Shared route intersection logic requires real, current source-linked route geometry; no straight line between stops is presented as a road route.
- Existing Culture Guide remains hidden and its atomic planning/arrival acknowledgement remains unchanged; no mass or repeated prompts were introduced.
- Founder can add approved manual sources, edit active sources, inspect request counts/status/errors, independently review local news and affected polygons, maintain bilingual summaries, hide expired/duplicate alerts and inspect notification history. Settings and review actions use founder-authorized revision checks and existing immutable audit history.

## Push, schedule and costs
- **Push intentionally disabled for Task 17.** No Firebase connection, worker, permission prompt, simulated delivery or push message was introduced.
- Prepared private notification history, service-only reservation and a unique member/UTC-day constraint. At most one consolidated attempt per day, including failed attempts. Database constraint forbids enabling push. Task 17 must add and test the actual sender and server targeting before lifting that restriction.
- One consolidated managed daily source update at **04:17 UTC**, with typical delivery spread around 30 seconds. Up to roughly 24 hours between scheduled checks; this is not an emergency real-time warning service. The initial refresh was exercised through founder controls; the scheduler's next autonomous delivery was not observed during this turn.
- Shared forecasts obey provider Expires and exact Last-Modified headers, minimum hourly refresh, durable per-region leases, one-second global request spacing and a 2,000-request/day application ceiling. NASA climate refreshes monthly per coarse region, capped at 500/day. Provider failures preserve last-good data, mark it outdated and back off.
- **No new paid APIs or AI calls.** Provider charges for connected public services are $0; Cloud compute, storage and bandwidth still consume the existing project allowance and are not measured by provider request counters. No promise of zero hosting cost or unlimited provider quotas.

## Actual verification
- **202 tests passed across 22 files**, including 40 new weather/safety rules and service-failure tests. Cases include 49/51 km boundaries, affected polygons, planned-date expiry, duplicate removal, source-host validation, unsupported XML/entities, sunny/cloudy/rain/snow, local solar day/night, no route fabrication, stale/no-data failure paths, shared caching and daily notification logic.
- **Rollback-only live database checks passed:** duplicate same-day attempt rejected even after a failed attempt; next-day record accepted; push-off constraint present; member/visitor grants denied; no notification test rows persisted. Managed test connection cannot update private preferences, so push-off verification combined an observed denied update with inspection of the actual constraint.
- **Founder browser:** connected-source refresh succeeded (initially one GDACS event and nine FCDO updates), real Vietnam weather and NASA seasonality displayed; source setting saved and reread through founder controls; Poland's exact official advisory summary received a faithful Vietnamese translation with independent evidence and was read back publicly. Source/alert audit records intentionally retained.
- **Separate member browser:** consented GPS saved and reread; forget-GPS cleared it; direct source writes/refresh/reservation and push enabling denied; only that member's private preference row visible; Admin denied. Temporary test user is platform-managed; no fabricated places or alerts were added.
- **Guest/mobile:** real consented GPS forecast, real location search and selected Poland advisory; no horizontal overflow at 393×852; unauthorized scheduled callback returned HTTP 401; no observed browser errors. Desktop and Vietnamese views inspected. Latest preview build passed.

## Limitations — not represented as complete coverage
- Official feeds provide real information, **not an exhaustive worldwide safety catalogue**. GDACS does not cover wars/riots/terrorism or every local disruption; FCDO change summaries may mention those topics but do not supply complete historical advice or precise incident boundaries. Unknown coverage is not proof of safety.
- Reputable local news is supported via founder-approved sources and independently reviewed notices; **no unapproved paid news API, generic scraped-news classifier or automatic worldwide local-news ingestion** was added.
- Multilingual summaries can be maintained in founder controls; the genuine Poland advisory was verified in English/Vietnamese. Other untranslated source summaries retain original language with an explicit unavailable-translation notice. No costly unapproved automatic translation pipeline.
- Live reliable routing/alternative-route data is unavailable, so only tested geometry compatibility and destination warnings are supplied. No route, fare, booking or itinerary mutation is invented.
- Real planned-trip warning UI with a genuine affected catalog destination was not exercised: no genuine non-demo affected destinations currently exist. Geographic/date/route rules were tested concretely; founder/member private paths were verified separately.
- Provider availability/accuracy and scheduled delivery are not guaranteed. Weather is a model forecast, not a current measurement; seasonality is historical coarse-grid data. No medical advice, emergency response guarantee, continuous GPS, payment activation, publication or Task 13 work.

## Sources and reuse references
- https://api.met.no/doc/TermsOfService
- https://api.met.no/doc/FAQ
- https://api.met.no/doc/License
- https://api.met.no/weatherapi/locationforecast/2.0/
- https://power.larc.nasa.gov/docs/referencing/
- https://data.gdacs.org/feed_reference.aspx
- https://www.gdacs.org/xml/rss.xml
- https://www.gov.uk/foreign-travel-advice.atom
- https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/
- https://operations.osmfoundation.org/policies/nominatim/