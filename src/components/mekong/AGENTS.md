# Adaptive discovery
- Keep current consented GPS in the shared transient discovery provider, separate from validated browsing URL filters; switching countries must never replace actual coordinates.
- Home uses existing public place/weather/safety queries and source-linked licensed photo records; missing evidence stays empty rather than becoming invented recommendations or weather.
- Keep the shared shell's five navigation destinations sourced from HOME_TABS so desktop and mobile do not diverge.

## Simple posting
- Use the shared media-first composer for new moments and dispatch legacy edits to their existing forms; optional privacy/source/place details stay collapsed without removing rights or moderation checks.
- Only the in-app camera may offer capture-time GPS; file uploads use explicitly consented metadata or manual labels, never the current discovery GPS.
## Speech and prices
- Translate speech uses on-device voices via `voice-match.ts`; a missing voice disables the speaker, never substitutes a language. Re-read voices at speak time and queue after cancel() with a short delay, because Chrome drops same-tick utterances.
- Pi estimates render as "Fiat / ≈ π" with source/time behind a tap; never imply Pi acceptance or mix with the Points reference.

## Place actions
- Contact, Order Food, Book Room, Directions and Book Ride render only from validated data (`place-links.ts`): delivery links must be official https storefront domains, rides prefill only where the provider documents it (Uber) and never book automatically.
- Settings and Pi security remain menus; Pi member sign-in replaces the retired developer setup screen without changing device-verification guards.
- Profile keeps two content tabs (Moments, Reviews); Passport, history, trips, business, saved content and authorized administration open from Settings.
- Registration orders photos before country/identity/location/contact/hours/payment/link fields; approved-owner management reuses the catalog and insights controls.
- Explorer ranks come from fixed thresholds in `explorer.ts` over verified unique place check-ins, independent of MK Point; reward indicators hide when `my_reward_visibility` is false (Founder/business).
