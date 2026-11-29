import { createFileRoute } from "@tanstack/react-router";
import { useMekong } from "@/components/mekong/context";
import { pageHead } from "@/lib/mekong/content";
export const Route = createFileRoute("/integration")({
  head: () =>
    pageHead(
      "Pi Network readiness",
      "Testnet integration status, manual setup and disabled commercial features for MEKONG WORLD.",
    ),
  component: Integration,
});
function Integration() {
  const { language } = useMekong();
  return (
    <article className="page-width policy-page">
      <div className="page-heading">
        <h1>Pi Network · Testnet</h1>
        <p>
          {language === "en"
            ? "Integration status and next steps"
            : "Trạng thái tích hợp và bước tiếp theo"}
        </p>
      </div>
      <h2>{language === "en" ? "Not connected yet" : "Chưa kết nối"}</h2>
      <p>
        {language === "en"
          ? "Public browsing and Cloud accounts work independently of Pi. Official Pi authentication and payments are not enabled. This page does not claim successful SDK authentication, PiNet registration, domain verification or a transaction."
          : "Khách có thể khám phá và dùng tài khoản Cloud mà không cần Pi. Đăng nhập và thanh toán Pi chưa bật. Trang này không xác nhận đăng nhập SDK, đăng ký PiNet, xác minh miền hay giao dịch thành công."}
      </p>
      <h2>{language === "en" ? "Manual setup required" : "Cần cấu hình thủ công"}</h2>
      <ul>
        <li>
          {language === "en"
            ? "Publish a public HTTPS app and register its exact URL in the existing Pi Testnet developer application."
            : "Xuất bản ứng dụng HTTPS công khai và đăng ký URL chính xác trong ứng dụng Pi Testnet."}
        </li>
        <li>
          {language === "en"
            ? "Obtain the official domain validation value and provide it before /validation-key.txt is created. No placeholder key is served."
            : "Cung cấp giá trị xác minh miền chính thức trước khi tạo /validation-key.txt. Không sử dụng khóa mẫu."}
        </li>
        <li>
          {language === "en"
            ? "Configure the official Pi SDK and verify access tokens on the server before linking Pi identities. Test inside Pi Browser; confirm PiNet requirements in the developer console."
            : "Cấu hình Pi SDK chính thức và xác minh token trên máy chủ trước khi liên kết danh tính Pi. Kiểm thử trong Pi Browser; kiểm tra yêu cầu PiNet trong bảng điều khiển."}
        </li>
        <li>
          {language === "en"
            ? "Add any private integration credentials only through project secrets, never in a post or source file."
            : "Chỉ thêm thông tin tích hợp riêng tư trong cài đặt bảo mật, không đưa vào bài đăng hay mã nguồn."}
        </li>
      </ul>
      <h2>{language === "en" ? "Disabled in this MVP" : "Đang tắt trong MVP"}</h2>
      <p>
        {language === "en"
          ? "Real payments, advertising, commercial vouchers, service bookings and wallet collection. Passport points have no Pi or cash value."
          : "Thanh toán thật, quảng cáo, voucher thương mại, đặt dịch vụ và thu thập ví. Điểm hộ chiếu không có giá trị Pi hay tiền mặt."}
      </p>
    </article>
  );
}
