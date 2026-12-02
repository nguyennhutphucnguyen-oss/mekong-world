import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireActiveAccount } from "./account-middleware";
import { unicodeEmojiSchema } from "./emoji";

export const reactToComment = createServerFn({ method: "POST" }).middleware([requireActiveAccount])
  .inputValidator(input => z.object({ id: z.uuid(), reaction: unicodeEmojiSchema.nullable() }).parse(input))
  .handler(async ({ data, context }) => {
    const result = data.reaction
      ? await context.supabase.from("comment_reactions").upsert({ comment_id: data.id, user_id: context.userId, reaction: data.reaction })
      : await context.supabase.from("comment_reactions").delete().eq("comment_id", data.id).eq("user_id", context.userId);
    if (result.error) throw new Error("Không cập nhật được cảm xúc / Could not update reaction");
    return true;
  });