# Task 16 — supported Pi preparation and account security

**Status: supported preparation is implemented and tested; full Pi-only login and final hackathon readiness are not complete.**

## Working / prepared
- Loads the actual official `https://sdk.minepi.com/pi-sdk.js` only when requested, with SDK version **2.0**, **sandbox: true**, and **username-only** consent. It never requests payment or wallet permissions, creates a payment, or approves an incomplete transaction.
- Prepared server verification through the fixed official `https://api.minepi.com/v2/me` endpoint. Invalid, expired, incomplete or redirected identity responses fail closed. Pi access tokens are transient and are not saved to profiles, events, storage or browser persistence by this app.
- Pi links target only a currently authenticated existing profile, require explicit consent, a recent real account sign-in, a one-use owner/session/origin-bound challenge and a real Pi response. A refreshed old account token is not fresh sign-in evidence. A row-locked service-only operation and unique Pi UID prevent duplicate links and replacement/merging of different identities. Names do not confer roles, KYC, Trust, business ownership or reward eligibility.
- Added optional WebAuthn **device verification for an existing account session** using maintained SimpleWebAuthn libraries. The server verifies challenge, origin/RP ID, user presence/verification and signature. Public keys/counters are stored privately; raw biometric data, private keys and recordings are not. This is not independent passkey account login.
- Reused existing Cloud accounts for passwordless email-link access. Sign-in does not silently create an account; explicit signup remains separate. Existing Google/Lovable options remain available, with no Google/Apple expansion. The old recovery route now supports passwordless account recovery instead of collecting another password.
- Shared logout cancels pending reads, clears protected cached data, invokes native global session sign-out and replaces navigation with `/auth`. Native refresh sessions are revoked; already-issued access tokens can remain usable until expiration. No claim of instantaneous invalidation of every issued JWT is made.
- Added founder-only audited setup, owner device removal and private append-only security history. Pi activation remains **off** with no configured Development URL. Payments, wallet collection, redemption and payouts remain disabled; the existing configurable reference is still **5000 Points = 1 Pi**.

## Actual verification
- **306 tests passed across 32 files**, including 20 new Pi/session-binding tests; the final focused rerun passed all 39 tests. Latest preview compilation: **build OK**.
- Loaded the real official SDK in Chromium and successfully initialized sandbox v2: `init` and `authenticate` are actual SDK functions, not mocks. No successful Pi authentication is claimed.
- The real official `/v2/me` endpoint returned **HTTP 401** for an invalid test token.
- Founder browser flow registered a virtual browser authenticator, verified actual signatures server-side, rejected replay of the consumed challenge, reloaded the persisted key and removed it through the owner control. This checks real cryptography and application boundaries with simulated hardware—not physical Face ID/fingerprint/PIN.
- Separate temporary member could not access founder setup or directly call privileged Pi/device operations; private key records were not readable. Native global logout completed on that temporary member, persisted across reload and denied signed-out private reads. Guest browsing continued.
- English/Vietnamese security screens and 320px, 393px and 1440px layouts had no horizontal overflow. Five navigation destinations remain Home, Flow, Create, Translate and Profile. The founder's Vietnamese preference was restored. Successful browser flows had no runtime errors.
- Readback showed no stored Pi identity, no remaining test device key and unchanged disabled reward flags/reference. Existing profile/content/business/Points data was not reset. Only a temporary member was created for verification; prior test users were left untouched. Immutable security events remain.

## Configure the Development URL later
1. Open the Pi Developer Portal/Web Console (or `develop.pi` in Pi Browser) and choose the **existing draft Testnet application**, not Mainnet.
2. Candidate Development URL:

   `https://id-preview--d26d2101-edd2-4ec5-890a-d755d981059c.lovable.app/`

   First confirm that this URL loads in Pi Browser without needing a Lovable editor login. Preview reachability and Pi sandbox embedding have not been verified. If an access wall blocks it, a separately authorized reachable HTTPS host will be needed; nothing is published automatically.
3. Save that Development URL in the Pi portal. Open the sandbox URL the portal provides and follow its Pi Browser pairing/authentication instructions.
4. Sign into the existing MEKONG WORLD account using a fresh supported account sign-in. Open **Profile → Pi & account security**. As founder, enter the exact registered HTTPS **origin**, confirm that it is registered and enable official sandbox verification. No path, token or password belongs in that field.
5. Consent to linking and choose **Authenticate with official Pi** inside the registered sandbox. Confirm the real identity, re-verification, expired-token rejection and a conflicting-account denial without changing existing content or roles.
6. If the portal requests domain validation, supply its actual official value before any validation file is created. No placeholder validation key is served.

## Credentials and limitations
- SDK username authentication and `/v2/me` use the user's runtime Pi access token; they do **not** require a developer Server API Key. No Pi private credential was requested or invented. The official Developer Portal configuration remains a manual prerequisite.
- A future separately authorized Testnet payment implementation would require the applicable official Testnet server credentials and provider verification. They are not requested or used now, and all transaction creation remains blocked. Mainnet KYC/wallet are not required by the implemented Testnet preparation.
- Lovable Cloud does not support Pi as a native account provider. Current Pi Sign-in documentation describes OAuth implicit access tokens, not an OIDC provider. No unsupported provider workaround, synthetic email identity, fake Cloud session or automatic account merge was implemented. Therefore **standalone Pi login and standalone passkey login remain unavailable**.
- Real Pi Browser authentication, valid-token `/me` shape/expiry, final identity linking and positive concurrent-link behavior were not exercised with actual Pi identities. Guard logic and denied direct calls are tested; this does not replace that manual end-to-end check. `/me` does not independently attest a blockchain network or KYC; the Testnet label is the configured sandbox development boundary.
- Physical device support, cross-origin Pi sandbox passkey permissions and email-link delivery/callback are still manual checks. Changing the app origin requires a new origin-bound device registration.
- Current Pi Next registration states final submissions are **Mainnet Pi apps or SoloHost apps**, with the published deadline January 5, 2027, 23:59 PST. This Testnet-only work does not establish final eligibility. Mainnet/payment work was not activated.
- No new paid service or AI inference was used. Cloud usage was not measured. The app was not published and Task 17 was not started.

## Official sources checked
- [Pi authentication walkthrough](https://github.com/pi-apps/pi-platform-docs/blob/master/authentication.md)
- [Official SDK reference](https://github.com/pi-apps/pi-platform-docs/blob/master/SDK_reference.md)
- [Official Platform API and UserDTO](https://github.com/pi-apps/pi-platform-docs/blob/master/platform_API.md)
- [Current Pi Sign-in guide](https://github.com/pi-apps/pi-platform-docs/blob/master/pi-sign-in.md)
- [Pi Next registration and requirements](https://developers.minepi.com/hackathon)
- [Pi Next official information](https://minepi.com/pi-next/)