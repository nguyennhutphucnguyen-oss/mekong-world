/** Only a successful server-validated owner-role result can authorize the console. */
export function ownerAccessAllowed(result: { data: unknown; error: unknown }): boolean {
  return result.error === null && result.data === true;
}