/** The public handle is database-derived; the editable display name is separate. */
export function profileHandlePatch(current: { handle: string; public_handle: string; pi_username: string | null }, requested: string | undefined) {
  if (current.pi_username !== null) {
    if (requested !== undefined && requested !== current.public_handle) throw new Error("PI_USERNAME_READ_ONLY");
    return {};
  }
  return requested === undefined ? {} : { handle: requested };
}

export function initialDisplayName(displayName: string, piUsername: string | null) {
  return displayName.trim() && displayName !== "Explorer" ? displayName : piUsername ?? displayName;
}