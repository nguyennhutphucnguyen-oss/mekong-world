import { UI_COPY } from "@/lib/mekong/ui-copy";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { PolicyPage } from "@/components/mekong/policies";
import { pageHead } from "@/lib/mekong/content";
export const Route = createFileRoute("/guidelines")({
  beforeLoad: () => { throw redirect({to: "/policies", search: {section: "guidelines"}, statusCode: 301}); },
  head: () =>
    pageHead(
      UI_COPY.en.u_93821ebf59,
      "Community guidelines for MEKONG WORLD community members and visitors.",
    ),
  component: Page,
});
function Page() {
  return <PolicyPage kind="guidelines" />;
}
