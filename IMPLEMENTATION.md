# MEKONG WORLD MVP

## Delivered
- Bilingual public Home, Explore, Community, Create Post, Profile and destination pages.
- Cloud email/password, Google and Lovable sign-in; email confirmation kept on.
- Profiles, photo/video moments, optional 1–5 ratings, VND prices, visit details and coordinates.
- Private media storage; approved moments shared with expiring signed URLs.
- Pending moderation, owner read-back and deletion including uploaded media, comments/replies, likes, favorites, sharing and reports.
- Secure role-based owner moderation, report resolution, destination detail editing and member directory.
- Passport summary from published contributions: 10 non-monetary points per published moment, distinct reviewed destinations as stamps.
- OSM map shows only stored coordinates. Demo collections intentionally have no unverified map pins.
- Clearly labeled demo destination guides; user photo for Sa Dec, generated illustrative food/café/river images. No seeded reviews or customers.
- Privacy, terms and community guidelines.

## Progressive modules / unfinished
- Pi SDK authentication, Pi Browser/PiNet verification, domain verification await actual public URL and official validation key.
- No `/validation-key.txt` placeholder is served. Supply the official value to create it.
- Automatic Vietnamese–English post translation, follows, avatar uploads, achievement badges and individual stamp gallery are not implemented.
- Business ownership claims, verified menu management, full region/category/event/banner administration, user suspension and analytics are not implemented.
- Advanced automated spam/fake-review detection is not implemented; authenticated first-hand declaration and pre-publication moderation are active.
- Member directory and moderation exist; no ability to read account emails from public profiles.
- Payments, advertisements, commercial vouchers and service bookings remain disabled.

## Owner
The specified owner email receives an admin role only after email confirmation. Create/sign in with that verified account to access `/admin`. Client metadata never assigns roles.

## Pi manual setup
1. Publish public HTTPS and register the exact application URL in the existing Testnet console.
2. Provide the official domain-validation text, then add `/validation-key.txt`.
3. Add official SDK authentication and backend token verification, then test in Pi Browser and follow current PiNet console requirements.
4. Store integration credentials only as private project secrets. Never collect wallet passphrases.

## Source and deployment
Changes are saved in the project repository. GitHub linking and public publication are user-controlled Lovable actions; neither is claimed complete automatically.

## Verification
Desktop and 390px phone discovery rendered without overflow or browser errors. A temporary account verified profile edits, photo/5-star/VND review persistence after reload, approval, media previews, likes, comments/replies, favorite storage, report resolution and owner deletion. Non-admin access was denied. Test content/media and temporary admin privileges were removed. Eight targeted tests passed. Pi and external OAuth round trips were not exercised.
