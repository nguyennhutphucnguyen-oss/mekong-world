/** Inputs are server-verified identity records, never editable user metadata. */
export function needsLegacyPiLink(hasGoogleIdentity: boolean, hasVerifiedPiLink: boolean) {
  return hasGoogleIdentity && !hasVerifiedPiLink;
}
export const SIGN_IN_PROVIDERS = ["pi"] as const;