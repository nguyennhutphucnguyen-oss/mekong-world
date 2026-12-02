import { z } from "zod";
export const testUsernameSchema=z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,32}$/);
export const testPasswordSchema=z.string().min(8).max(256);
export const testCustomerLoginSchema=z.object({username:testUsernameSchema,password:z.string().min(1).max(256)}).strict();
export const manageTestCustomerSchema=z.discriminatedUnion("action",[
  z.object({action:z.literal("create"),username:testUsernameSchema,password:testPasswordSchema}).strict(),
  z.object({action:z.literal("password"),slot:z.number().int().min(1).max(32767),username:testUsernameSchema,password:testPasswordSchema}).strict(),
  z.object({action:z.literal("enabled"),slot:z.number().int().min(1).max(32767),enabled:z.boolean()}).strict(),
]);
export const TEST_SESSION_MINUTES = 30;
export const TEST_PASSWORD_ATTEMPTS=5;
export const TEST_PASSWORD_WINDOW_MINUTES=10;
export function testCustomerExcluded(input: { isTest: boolean; piLinked: boolean; owner: boolean }) { return input.isTest || input.owner || !input.piLinked; }