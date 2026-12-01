import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { UI_COPY } from "@/lib/mekong/ui-copy";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMekong } from "@/components/mekong/context";
import { pageHead } from "@/lib/mekong/content";
import { PiSecurityPanel, type SecuritySection } from "@/components/mekong/pi-security";
export const Route = createFileRoute("/integration")({
  head: () =>
    pageHead(
      "Pi Network readiness",
      "Official Pi sign-in, existing account identity linking, device verification and disabled payment safeguards for MEKONG WORLD.",
    ),
  validateSearch: (search: Record<string, unknown>): { section?: SecuritySection } => {
    const v = search["section"];
    return v === "pi" || v === "device" || v === "activity" || v === "sessions" ? { section: v } : {};
  },
  component: Integration,
});
function Integration() {
 const uiCopy = useUiCopy();

  const { language } = useMekong(), en = language === "en";
  const { section } = Route.useSearch(), navigate = Route.useNavigate();
  const titles: Record<SecuritySection, string> = { overview: en ? uiCopy.u_4d7c0bc5f0 : uiCopy.u_4d7c0bc5f0, pi: en ? uiCopy.u_63b3c66007 : uiCopy.u_63b3c66007, device: en ? uiCopy.u_ae176e3ff5 : uiCopy.u_ae176e3ff5, activity: en ? uiCopy.u_01e33f9773 : uiCopy.u_01e33f9773, sessions: en ? uiCopy.u_73a85507b1 : uiCopy.u_73a85507b1 };
  const current: SecuritySection = (section as SecuritySection | undefined) ?? "overview";
  return (
    <article className="page-width settings-page">
      <div className="settings-header">
        {section && <Button variant="ghost" size="icon" aria-label={en ? uiCopy.u_8a09e03d20 : uiCopy.u_8a09e03d20} onClick={() => void navigate({ to: ".", search: {} })}><ChevronLeft /></Button>}
        <h1>{titles[current]}</h1>
      </div>
      <PiSecurityPanel section={current} onOpen={(s) => void navigate({ to: ".", search: { section: s } })} />

    </article>
  );
}
