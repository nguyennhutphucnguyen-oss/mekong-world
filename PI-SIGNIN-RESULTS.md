# Feature-freeze Pi sign-in results

## Implemented
- Runtime sandbox selection: official sandbox referrer/ancestor or `?pi_sandbox=1`; otherwise production mode. Identity/payment scope consent does not enable any payment flow.
- Public `signInWithPi` verifies the token against the fixed official `/v2/me` endpoint before account access. Existing unique Pi links preserve their account/profile. New Pi accounts use synthetic addresses and server-owned provenance, profile initialization and the existing service-only identity-link RPC.
- A non-persisting, per-request client redeems a one-use admin-generated link. Only session tokens and verified username return with `Cache-Control: no-store`; link hashes and private credentials do not reach the browser.
- Suspension and atomic identity-link checks remain enforced. Interrupted/concurrent account creation may recover only an account with matching server-owned Pi provenance; preclaimed synthetic addresses cannot be redeemed. Concurrent magic-link attempts can invalidate each other's one-use link and may require a retry; they do not create a second Pi-linked identity.
- Pi-primary /auth, Profile and posting prompts; first-load automatic attempt in detected Pi environments; shared busy/error status. Existing sessions and logout remain intact. Normal member email/signup/social controls removed from /auth; small existing-Founder email link retained with `shouldCreateUser: false`.
- Developer setup screen removed from Settings. Existing challenge-bound account-linking/device functions and stored setup data retained; the new member sign-in flow has no Development URL or recent-email gates.
- Incomplete payment callbacks log only bounded identifiers on the server, marked unverified. No completion, approval, cancellation, redemption or payout added.
- App responses omit X-Frame-Options and permit the requested Pi ancestors/connect hosts, preserving other HTTPS/WSS services and existing CSRF middleware.

## Actual verification
- 29 focused tests passed: new/existing/invalid-token flow, suspension, identity conflict, server-owned recovery, synthetic-email collision defense, runtime sandbox selection, scopes, payment-disabled state and logout.
- Real Cloud integration check with an isolated mocked Pi identity: two independently verified real sessions resolved to one account/one Pi link; profile display name correct. The isolated account was removed afterward.
- Live Pi `/v2/me` rejected a deliberately invalid token. No genuine Pi access token was supplied or fabricated.
- Mobile browser: Pi-primary prompt; email hidden until Admin sign-in; Profile/Create prompts; production SDK options and specified scopes; invalid-token error; Sandbox first-load attempt exactly once; retired developer screen absent. No page errors.
- A second isolated real session was saved through browser `setSession`; Profile read back that account and sign-out returned to /auth. Test account and temporary session file removed.
- Local app response checked: requested CSP present, no X-Frame-Options. Preview build log reported build OK. No manual rebuild, publication, new pages/tables, or payment activation.

## External limits
- Genuine Pi Browser/Sandbox consent and token-to-session login remain untested: an authorized real Pi device/session is required. Tests intentionally mock the provider only where needed, not Cloud session issuance.
- Mainnet listing acceptance, domain validation and outer hosting/portal embedding cannot be certified by local app-header checks. Runtime sandbox=false is not a claim that Mainnet registration or payments are approved.
- Existing admin email capability is retained, not a provider-level ban on every legacy email credential. Only its ordinary member UI is removed; existing accounts/data are not destroyed.
