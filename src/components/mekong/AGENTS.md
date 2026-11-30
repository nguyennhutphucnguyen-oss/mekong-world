# Adaptive discovery
- Keep current consented GPS in the shared transient discovery provider, separate from validated browsing URL filters; switching countries must never replace actual coordinates.
- Home uses existing public place/weather/safety queries and source-linked licensed photo records; missing evidence stays empty rather than becoming invented recommendations or weather.
- Keep the shared shell's five navigation destinations sourced from HOME_TABS so desktop and mobile do not diverge.

## Simple posting
- Use the shared media-first composer for new moments and dispatch legacy edits to their existing forms; optional privacy/source/place details stay collapsed without removing rights or moderation checks.
- Only the in-app camera may offer capture-time GPS; file uploads use explicitly consented metadata or manual labels, never the current discovery GPS.
## Speech and prices
- Translate speech uses on-device voices via `voice-match.ts`; a missing voice disables the speaker, never substitutes a language.
- Pi estimates render as "Fiat / ≈ π" with source/time behind a tap; never imply Pi acceptance or mix with the Points reference.
