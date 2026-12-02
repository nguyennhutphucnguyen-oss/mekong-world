import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { countryCodeSchema } from "./forum-validation";
import { postSelect } from "./post-select";

export const getCountryGallery = createServerFn({ method: "GET" })
  .inputValidator(input => z.object({ country: countryCodeSchema, page: z.number().int().min(0).max(100000).default(0) }).parse(input))
  .handler(async ({ data }) => {
    const url = process.env["SUPABASE_URL"], key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) throw new Error("Country photos unavailable");
    setResponseHeader("Cache-Control", "private, no-store");
    const { viewerDatabase } = await import("./public-db.server"); const db = await viewerDatabase(url, key);
    const [references, official] = await Promise.all([
      db.rpc("country_gallery_post_ids", { _country: data.country, _page: data.page }),
      db.from("official_place_photos").select("*").eq("country", data.country).order("created_at", { ascending: false }).order("id").range(data.page * 24, data.page * 24 + 23),
    ]);
    if (references.error || official.error) throw new Error("Country photos unavailable");
    const ids = references.data.map(row => row.post_id);
    const result = ids.length ? await db.from("posts").select(postSelect).in("id", ids).eq("status", "published").eq("audience", "public").eq("is_draft", false).order("created_at", { ascending: false }).order("id").limit(24) : { data: [], error: null };
    if (result.error) throw new Error("Country photos unavailable");
    const posts = result.data ?? [];
    const { signProfileMedia } = await import("./media.server");
    return { posts, official: official.data, more: references.data.length === 24 || official.data.length === 24, avatars: await signProfileMedia(posts.map(post => ({ ownerId: post.user_id, path: post.profiles?.avatar_path }))) };
  });