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
- Business ownership claims, verified menu management and full region/category/event/banner administration are not implemented. Founder account suspension and current operational counts are implemented; visitor tracking and historical analytics remain unfinished.
- Advanced automated spam/fake-review detection is not implemented; authenticated first-hand declaration and pre-publication moderation are active.
- Member directory and moderation exist; no ability to read account emails from public profiles.
- Payments, advertisements, commercial vouchers and service bookings remain disabled.

## Owner
The specified owner email receives an admin role only after email confirmation. Create/sign in with that verified account to access `/admin`. Client metadata never assigns roles.

## Founder management center
- Organized `/admin` workspace with all requested modules, desktop sidebar and phone selector. Unfinished modules are explicitly marked; Pi rewards remain disabled.
- Verified founder can search/filter/paginate members, edit display profiles, grant/revoke delegated administrator access, suspend/restore accounts, with required reasons and protected founder/self targets.
- Delegated administrators can moderate community posts, media and reports, edit existing destination guides and view management records. They cannot change accounts or permissions; account emails are returned only to the founder.
- Account suspension blocks application writes, direct database writes, media uploads and administrative access, including existing sessions. It deliberately does not ban sign-in or remove existing permitted reads.
- Member actions are transactional and recorded with before/after details. Moderator post/destination/report changes are recorded by database triggers. Audit records are read-only to all app users.
- Exact operational counts and current point totals are available. Points remain derived from published posts with no cash/Pi conversion; ranks, reward issuance, additional language editing and advanced analytics remain unfinished.

### Founder verification results
- Eighteen focused rule/media tests passed before end-to-end verification; full regression suite rerun before delivery.
- Signed in as the verified founder: member profile edits persisted after reload, delegated role grant/revocation persisted, suspension/restoration worked and all five member actions appeared in audit history.
- Ordinary and suspended accounts were denied management. A delegated administrator's direct account-management request was denied. Existing suspended sessions could not insert posts or upload media; founder self-suspension and direct audit insertion were denied.
- A temporary report was resolved and read back through the Reports screen; a temporary pending post was hidden and read back, with audit entries for both. No test post was published. Temporary post/report were deleted, temporary role revoked, temporary account restored; test-account cleanup is managed by the test-session tool. Clearly labeled verification audit entries remain intentionally preserved.
- Founder desktop (1158px) and phone (390px) views rendered without horizontal overflow or browser errors. Existing destination guides remained readable. Pi rewards showed disabled status.
- Database advisor reports five warnings for authenticated-callable security-definer helpers. These are intentional, narrowly granted helpers required for active-account checks and authorization; member listing checks administrator access and account mutations independently verify the confirmed founder. No warnings were ignored or marked fixed.
- No publication, data reset, account deletion, GitHub reconnection or real Pi payment activation was performed.

## Pi manual setup
1. Publish public HTTPS and register the exact application URL in the existing Testnet console.
2. Provide the official domain-validation text, then add `/validation-key.txt`.
3. Add official SDK authentication and backend token verification, then test in Pi Browser and follow current PiNet console requirements.
4. Store integration credentials only as private project secrets. Never collect wallet passphrases.

## Source and deployment
Changes are saved in the project repository. GitHub linking and public publication are user-controlled Lovable actions; neither is claimed complete automatically.

## Verification
Desktop and 390px phone discovery rendered without overflow or browser errors. A temporary account verified profile edits, photo/5-star/VND review persistence after reload, approval, media previews, likes, comments/replies, favorite storage, report resolution and owner deletion. Non-admin access was denied. Test content/media and temporary admin privileges were removed. Eight targeted tests passed. Pi and external OAuth round trips were not exercised.
