import { createFileRoute } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMekong } from "@/components/mekong/context";
import { pageHead } from "@/lib/mekong/content";
import { PiSecurityPanel, type SecuritySection } from "@/components/mekong/pi-security";
import { piSetupQuery } from "@/lib/mekong/pi.queries";
export const Route = createFileRoute("/integration")({
  head: () =>
    pageHead(
      "Pi Network readiness",
      "Official Pi Testnet identity verification, safe account linking, device verification and disabled payment safeguards for MEKONG WORLD.",
    ),
  validateSearch: (search: Record<string, unknown>): { section?: SecuritySection } => {
    const v = search["section"];
    return v === "pi" || v === "device" || v === "activity" || v === "sessions" || v === "developer" ? { section: v } : {};
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(piSetupQuery),
  component: Integration,
});
function Integration() {
  const { language } = useMekong(), en = language === "en";
  const { section } = Route.useSearch(), navigate = Route.useNavigate();
  const titles: Record<SecuritySection, string> = { overview: en ? "Pi & account security" : "Pi & bảo mật tài khoản", pi: en ? "Pi identity" : "Danh tính Pi", device: en ? "Device verification" : "Xác minh thiết bị", activity: en ? "Security activity" : "Hoạt động bảo mật", sessions: en ? "Sessions" : "Phiên đăng nhập", developer: en ? "Testnet developer setup" : "Cấu hình Testnet" };
  const current = section ?? "overview";
  return (
    <article className="page-width settings-page">
      <div className="settings-header">
        {section && <Button variant="ghost" size="icon" aria-label={en ? "Back" : "Quay lại"} onClick={() => void navigate({ to: ".", search: {} })}><ChevronLeft /></Button>}
        <h1>{titles[current]}</h1>
      </div>
      <PiSecurityPanel section={current} onOpen={(s) => void navigate({ to: ".", search: { section: s } })} />
      {current === "developer" && <div className="policy-page mt-6">
      <h2>{en ? "Manual setup required" : "Cần cấu hình thủ công"}</h2>
      <ul>
        <li>
          {en
            ? "In develop.pi, open the existing draft Testnet app and set its Development URL to the externally reachable preview URL. Open the sandbox URL shown by the portal in Pi Browser. No Mainnet KYC or Mainnet wallet is required for this supported preparation."
            : "Trong develop.pi, mở ứng dụng Testnet nháp hiện có và đặt Development URL bằng URL bản xem trước có thể truy cập bên ngoài. Mở URL sandbox do cổng cung cấp trong Pi Browser. Chuẩn bị được hỗ trợ này không yêu cầu KYC Mainnet hay ví Mainnet."}
        </li>
        <li>
          {en
            ? "Obtain the official domain validation value and provide it before /validation-key.txt is created. No placeholder key is served."
            : "Cung cấp giá trị xác minh miền chính thức trước khi tạo /validation-key.txt. Không sử dụng khóa mẫu."}
        </li>
        <li>
          {en
            ? "After registering the exact HTTPS origin, the founder can enable sandbox verification above. The official SDK uses version 2.0 and sandbox mode; only username consent is requested. Server verification uses Pi’s /v2/me, not client-supplied names or IDs."
            : "Sau khi đăng ký đúng origin HTTPS, founder có thể bật xác minh sandbox ở trên. SDK chính thức dùng phiên bản 2.0 và chế độ sandbox; chỉ xin quyền tên người dùng. Máy chủ xác minh qua /v2/me của Pi, không tin tên hay ID do trình duyệt gửi."}
        </li>
        <li>
          {en
            ? "Add any private integration credentials only through project secrets, never in a post or source file."
            : "Chỉ thêm thông tin tích hợp riêng tư trong cài đặt bảo mật, không đưa vào bài đăng hay mã nguồn."}
        </li>
      </ul>
      <h2>{en ? "Disabled in this MVP" : "Đang tắt trong MVP"}</h2>
      <p>
        {en
          ? "All Pi payments, wallet collection, Point redemption and Pi payouts remain disabled, including transaction creation. The founder’s configurable 5000 Points = 1 Pi reference remains a reference, not a payment promise."
          : "Mọi thanh toán Pi, thu thập ví, đổi Điểm và chi trả Pi đều đang tắt, kể cả tạo giao dịch. Tham chiếu 5000 Điểm = 1 Pi có thể cấu hình vẫn chỉ là tham chiếu, không phải cam kết thanh toán."}
      </p>
      </div>}
    </article>
  );
}
