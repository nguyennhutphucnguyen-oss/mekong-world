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