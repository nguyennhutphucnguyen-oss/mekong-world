import { createServerFn } from "@tanstack/react-start";
import { requireActiveAccount } from "./account-middleware";
import { ownerAccessAllowed } from "./owner-access";

export const getOwnerAccess = createServerFn({method: "GET"}).middleware([requireActiveAccount]).handler(async ({context}) => {
  return ownerAccessAllowed(await context.supabase.rpc("has_role", {_user_id: context.userId, _role: "owner"}));
});