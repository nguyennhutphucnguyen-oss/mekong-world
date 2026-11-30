import { PI_IDENTITY_URL, piTokenSchema, validatedPiIdentity } from "./pi";

export async function verifyPiIdentity(token: string, request: typeof fetch = fetch) {
  const validToken = piTokenSchema.parse(token);
  const response = await request(PI_IDENTITY_URL, {
    headers: { Authorization: `Bearer ${validToken}`, Accept: "application/json" },
    redirect: "manual", signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error("Pi identity verification failed. Authenticate again in the official Pi Browser.");
  const text = await response.text();
  if (text.length > 16384) throw new Error("Pi identity response unavailable.");
  try { return validatedPiIdentity(JSON.parse(text)); }
  catch { throw new Error("Pi identity authorization is incomplete or expired. Authenticate again in Pi Browser."); }
}