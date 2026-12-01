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
  const { language } = useMekong(), en = language === "en";
  const { section } = Route.useSearch(), navigate = Route.useNavigate();
  const titles: Record<SecuritySection, string> = { overview: en ? "Pi & account security" : "Pi & bảo mật tài khoản", pi: en ? "Pi identity" : "Danh tính Pi", device: en ? "Device verification" : "Xác minh thiết bị", activity: en ? "Security activity" : "Hoạt động bảo mật", sessions: en ? "Sessions" : "Phiên đăng nhập" };
  const current: SecuritySection = (section as SecuritySection | undefined) ?? "overview";
  return (
    <article className="page-width settings-page">
      <div className="settings-header">
        {section && <Button variant="ghost" size="icon" aria-label={en ? "Back" : "Quay lại"} onClick={() => void navigate({ to: ".", search: {} })}><ChevronLeft /></Button>}
        <h1>{titles[current]}</h1>
      </div>
      <PiSecurityPanel section={current} onOpen={(s) => void navigate({ to: ".", search: { section: s } })} />

    </article>
  );
}
