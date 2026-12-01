/** Inputs are server-verified identity records, never editable user metadata. */
export function needsLegacyPiLink(hasGoogleIdentity: boolean, hasVerifiedPiLink: boolean) {
  return hasGoogleIdentity && !hasVerifiedPiLink;
}
export const SIGN_IN_PROVIDERS = ["pi"] as const;
/** Only a server-verified owner on an enabled development origin can defer linking. */
export function legacyPiLinkRequired(hasGoogleIdentity: boolean, hasVerifiedPiLink: boolean, isOwner: boolean, previewAccessAllowed: boolean) {
  return needsLegacyPiLink(hasGoogleIdentity, hasVerifiedPiLink) && !(isOwner && previewAccessAllowed);
}