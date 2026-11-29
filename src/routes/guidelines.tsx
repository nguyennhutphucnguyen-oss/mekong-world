import { createFileRoute } from "@tanstack/react-router";
import { PolicyPage } from "@/components/mekong/policies";
import { pageHead } from "@/lib/mekong/content";
export const Route = createFileRoute("/guidelines")({
  head: () =>
    pageHead(
      "Community guidelines",
      "Community guidelines for MEKONG WORLD community members and visitors.",
    ),
  component: Page,
});
function Page() {
  return <PolicyPage kind="guidelines" />;
}
