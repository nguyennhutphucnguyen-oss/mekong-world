import { createFileRoute } from "@tanstack/react-router";
import { PolicyPage } from "@/components/mekong/policies";
import { pageHead } from "@/lib/mekong/content";
export const Route = createFileRoute("/privacy")({
  head: () =>
    pageHead("Privacy policy", "Privacy policy for MEKONG WORLD community members and visitors."),
  component: Page,
});
function Page() {
  return <PolicyPage kind="privacy" />;
}
