import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { ForumComposer } from "@/components/mekong/forum-composer";
import { countryCodeSchema } from "@/lib/mekong/forum-validation";
import { pageHead } from "@/lib/mekong/content";
export const Route = createFileRoute("/world_/compose")({ validateSearch: z.object({ country: countryCodeSchema.optional(), edit: z.uuid().optional() }), head: () => pageHead("Share a World Forum story", "Share original or legally attributed photos, videos and stories with MEKONG WORLD’s global community."), component: Compose });
function Compose() { const { country, edit } = Route.useSearch(); return <ForumComposer country={country} edit={edit}/>; }