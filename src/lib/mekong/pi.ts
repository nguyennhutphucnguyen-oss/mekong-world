import { z } from "zod";

export const PI_SDK_URL = "https://sdk.minepi.com/pi-sdk.js";
export const PI_IDENTITY_URL = "https://api.minepi.com/v2/me";
export const PI_SCOPES = ["username"] as const;
export const PI_SDK_OPTIONS = { version: "2.0", sandbox: true } as const;
export const PI_PAYMENTS_ENABLED = false;
export const piSettingsSchema = z.object({
  development_origin: z.string().url().max(300).refine(v => {
    const u = new URL(v);
    return u.protocol === "https:" && u.pathname === "/" && !u.search && !u.hash && !u.username && !u.password;
  }, "Use only the registered HTTPS origin, without a path or credentials."),
  registered_testnet: z.literal(true),
  enabled: z.boolean(),
});
export const piTokenSchema = z.string().min(8).max(4096).regex(/^[^\s\x00-\x1f\x7f]+$/);
export const piIdentitySchema = z.object({
  uid: z.string().min(1).max(200),
  username: z.string().min(1).max(100),
  credentials: z.object({
    scopes: z.array(z.string()).refine(v => v.includes("username")),
    valid_until: z.object({ timestamp: z.number().finite(), iso8601: z.string().datetime({ offset: true }) }),
  }),
});
export function validatedPiIdentity(value: unknown, now = Date.now()) {
  const identity = piIdentitySchema.parse(value);
  const expires = Date.parse(identity.credentials.valid_until.iso8601);
  const numeric = identity.credentials.valid_until.timestamp;
  const timestamp = numeric < 1e12 ? numeric * 1000 : numeric;
  if (expires <= now || Math.abs(expires - timestamp) > 5000) throw new Error("Pi identity authorization expired or invalid. Authenticate again in Pi Browser.");
  return { uid: identity.uid, username: identity.username, expires_at: new Date(expires).toISOString() };
}
export function piOriginAllowed(configured: string | null, enabled: boolean, origin: string) {
  return enabled && configured !== null && piSettingsSchema.shape.development_origin.safeParse(configured).success && new URL(configured).origin === origin;
}
export function piLinkAllowed(existingUid: string | null, verifiedUid: string, ownedByAnotherAccount: boolean) {
  return !ownedByAnotherAccount && (existingUid === null || existingUid === verifiedUid);
}
export function assertPiPaymentDisabled(): never {
  throw new Error("Pi payments, redemption and payouts are disabled. No transaction was created.");
}
export function passkeyOrigin(origin: string) {
  const u = new URL(origin);
  if (u.protocol !== "https:" && !(u.protocol === "http:" && u.hostname === "localhost")) throw new Error("Device verification needs a secure origin.");
  return { origin: u.origin, rpID: u.hostname };
}