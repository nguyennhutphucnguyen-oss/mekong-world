/** Token refresh and duplicate signed-in events are not identity transitions. */
export function refreshForAuthEvent(event: string, previousId: string | null, nextId: string | null) {
  return event === "USER_UPDATED" || (event === "SIGNED_IN" && previousId !== nextId);
}