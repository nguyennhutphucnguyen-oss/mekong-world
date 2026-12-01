import { UI_COPY } from "@/lib/mekong/ui-copy";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { GalleryComposer } from "@/components/mekong/gallery-composer";
import { SimpleMomentComposer } from "@/components/mekong/simple-moment-composer";
import { pageHead } from "@/lib/mekong/content";
export const Route = createFileRoute("/gallery_/upload")({
  validateSearch: z.object({ edit: z.uuid().optional() }),
  head: () => pageHead(UI_COPY.en.u_091ec772b2, "Contribute original or legally attributed Mekong Delta photos with consented location and safety review."),
  component: Upload,
});
function Upload() { const {edit}=Route.useSearch();return edit?<GalleryComposer edit={edit}/>:<SimpleMomentComposer photoOnly/>; }