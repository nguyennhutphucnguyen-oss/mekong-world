import { z } from "zod";
export const testCustomerLoginSchema = z.object({ code: z.string().min(1).max(512), target: z.enum(["owner", "test1", "test2"]) }).strict();
export const TEST_SESSION_MINUTES = 30;
export function testCustomerSlot(target: "test1" | "test2") { return target === "test1" ? 1 : 2; }
export function testCustomerExcluded(input: { isTest: boolean; piLinked: boolean; owner: boolean }) { return input.isTest || input.owner || !input.piLinked; }