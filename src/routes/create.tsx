import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { FeedbackComposer } from "@/components/mekong/feedback-composer";
import { pageHead } from "@/lib/mekong/content";
export const Route = createFileRoute("/create")({
  validateSearch: z.object({ place: z.string().optional(), name: z.string().optional(), edit: z.string().optional() }),
  head: () => pageHead("Mekong Feedback", "Share firsthand Mekong experiences with original captures, itemized prices and honest reviews."),
  component: Create,
});
function Create(){const search=Route.useSearch();return <FeedbackComposer {...search}/>;}
