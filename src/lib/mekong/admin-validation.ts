import { z } from "zod";
export const memberActionSchema = z
  .object({
    user_id: z.uuid(),
    action: z.enum(["suspend", "restore", "grant_admin", "revoke_admin", "edit_profile"]),
    reason: z.string().trim().min(3).max(500),
    profile: z
      .object({
        username: z.string().trim().min(1).max(60),
        country: z.string().trim().min(1).max(100),
        bio: z.string().max(500),
      })
      .optional(),
  })
  .superRefine((value, ctx) => {
    if (value.action === "edit_profile" && !value.profile)
      ctx.addIssue({ code: "custom", message: "Profile required", path: ["profile"] });
  });
export const memberListSchema = z.object({
  search: z.string().trim().max(100),
  page: z.number().int().min(0).max(100000),
  filter: z.enum(["all", "active", "suspended", "admin"]),
});
export const memberSchema = z.object({
  id: z.uuid(),
  username: z.string(),
  country: z.string(),
  bio: z.string(),
  language: z.string(),
  email: z.string().nullable(),
  created_at: z.string(),
  last_sign_in_at: z.string().nullable(),
  suspended: z.boolean(),
  suspension_reason: z.string(),
  is_admin: z.boolean(),
  protected: z.boolean(),
});
export const membersResultSchema = z.object({ total: z.number(), members: z.array(memberSchema) });
export type ManagedMember = z.infer<typeof memberSchema>;
export type MemberAction = z.infer<typeof memberActionSchema>;
export function memberActionAllowed(
  founder: boolean,
  actorId: string,
  member: Pick<ManagedMember, "id" | "protected" | "suspended">,
  action: MemberAction["action"],
) {
  return (
    founder &&
    actorId !== member.id &&
    !member.protected &&
    !(action === "grant_admin" && member.suspended)
  );
}
