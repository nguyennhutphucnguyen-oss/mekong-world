/** Recover only confirmed invalid sessions; transient network failures never sign users out. */
export function sessionFailure(error:unknown): "expired" | "host" | "disabled" | "network" {
  if(error&&typeof error==="object"&&"status" in error&&error.status===401)return "expired";
  const message=error instanceof Error?error.message:"";
  if(["TEST_SESSION_EXPIRED","Test access expired or unavailable outside preview","Unauthorized","AUTH_SESSION_MISSING","JWT expired","Invalid Refresh Token: Refresh Token Not Found"].includes(message))return "expired";
  if(message==="TEST_HOST_REFUSED")return "host";
  if(message==="TEST_LOGIN_DISABLED")return "disabled";
  return "network";
}