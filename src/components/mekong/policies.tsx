import { useMekong } from "./context";
const content = {
  privacy: {
    en: {
      title: "Privacy policy",
      intro:
        "MEKONG WORLD collects only the information needed to run community accounts and local discovery.",
      sections: [
        [
          "Your information",
          "We store your email for authentication and the profile information you choose to provide. Stories, reviews, ratings, comments and uploaded media are stored in Lovable Cloud. Never upload identity documents, passwords, wallet passphrases or another person’s private information.",
        ],
        [
          "Public and private",
          "Your display name, biography and published moments are public. Favorites and pending moments are private to you; administrators can review pending content and reports. Uploads are kept in private storage and approved moments use temporary access links.",
        ],
        [
          "Your choices",
          "You can edit your profile and sign out at any time. Account deletion and data export are not yet self-service in this MVP. Only submit content you are comfortable publishing.",
        ],
        [
          "Storage and cookies",
          "Account sessions use browser storage. We remember your chosen interface language. We do not sell your data or serve paid advertising in this version.",
        ],
      ],
    },
    vi: {
      title: "Chính sách quyền riêng tư",
      intro:
        "MEKONG WORLD chỉ thu thập thông tin cần thiết cho tài khoản cộng đồng và khám phá địa phương.",
      sections: [
        [
          "Thông tin của bạn",
          "Email dùng để đăng nhập; hồ sơ, câu chuyện, đánh giá, bình luận và ảnh được lưu trên Lovable Cloud. Không đăng giấy tờ tùy thân, mật khẩu, cụm từ ví hoặc thông tin riêng của người khác.",
        ],
        [
          "Công khai và riêng tư",
          "Tên hiển thị, tiểu sử và khoảnh khắc đã duyệt được công khai. Yêu thích và bài chờ duyệt riêng tư; quản trị viên có thể xem nội dung chờ duyệt và báo cáo. Ảnh được lưu riêng tư và chia sẻ bằng liên kết tạm thời.",
        ],
        [
          "Lựa chọn của bạn",
          "Bạn có thể sửa hồ sơ và đăng xuất. Xóa tài khoản và xuất dữ liệu chưa có chức năng tự phục vụ trong MVP. Chỉ đăng nội dung bạn đồng ý công khai.",
        ],
        [
          "Lưu trữ",
          "Phiên đăng nhập và ngôn ngữ được lưu trong trình duyệt. Phiên bản này không bán dữ liệu hoặc hiển thị quảng cáo trả phí.",
        ],
      ],
    },
  },
  terms: {
    en: {
      title: "Terms of service",
      intro: "By contributing to MEKONG WORLD, you agree to these community terms.",
      sections: [
        [
          "A community platform",
          "MEKONG WORLD is a discovery and community MVP. Demo guides are labeled, business details may be unverified, and generated supporting imagery is illustrative. Listings do not imply a partnership or verified ownership. Confirm prices, opening hours and travel conditions directly before visiting.",
        ],
        [
          "Your content",
          "You retain ownership of your contributions and permit MEKONG WORLD to display them. You must have rights to uploaded photos and videos and permission from identifiable people. Contributions may be reviewed, hidden or removed for safety and accuracy.",
        ],
        [
          "No financial value",
          "Passport points and badges are non-monetary. They cannot be redeemed or exchanged for Pi or cash. Payments, advertisements, paid vouchers and bookings are disabled. Merchants do not need Pi wallets.",
        ],
        [
          "Testnet integration",
          "Pi authentication is not active in this MVP. This app never asks for wallet passphrases. Future Pi integration requires official SDK configuration, verified application settings and public domain setup.",
        ],
      ],
    },
    vi: {
      title: "Điều khoản dịch vụ",
      intro: "Khi đóng góp cho MEKONG WORLD, bạn đồng ý các điều khoản cộng đồng này.",
      sections: [
        [
          "Nền tảng cộng đồng",
          "MEKONG WORLD là MVP khám phá và cộng đồng. Hướng dẫn mẫu được ghi rõ; thông tin doanh nghiệp có thể chưa xác minh; ảnh bổ sung tạo bằng AI mang tính minh họa. Kiểm tra giá, giờ mở cửa và điều kiện du lịch trước khi đi.",
        ],
        [
          "Nội dung của bạn",
          "Bạn giữ quyền sở hữu và cho phép MEKONG WORLD hiển thị nội dung. Bạn phải có quyền dùng ảnh, video và sự đồng ý của người xuất hiện. Nội dung có thể được duyệt, ẩn hoặc xóa vì an toàn và chính xác.",
        ],
        [
          "Không có giá trị tài chính",
          "Điểm và huy hiệu không có giá trị tiền tệ, không đổi thành Pi hay tiền mặt. Thanh toán, quảng cáo, voucher thương mại và đặt dịch vụ đang tắt. Người bán không cần ví Pi.",
        ],
        [
          "Tích hợp Testnet",
          "Đăng nhập Pi chưa hoạt động. Ứng dụng không yêu cầu cụm từ ví. Tích hợp Pi sau này cần SDK chính thức, cấu hình ứng dụng và tên miền công khai.",
        ],
      ],
    },
  },
  guidelines: {
    en: {
      title: "Community guidelines",
      intro: "Local stories are better when everyone feels welcome and every review is honest.",
      sections: [
        [
          "Share real experiences",
          "Review only places you personally visited. Include your actual visit date when known and distinguish your opinion from facts. Do not invent prices, experiences, transactions, reviews or partnerships. Disclose any business connection or incentive.",
        ],
        [
          "Respect people and places",
          "No harassment, hateful content, private personal information or unsafe travel advice. Ask permission before sharing recognizable faces and give credit to local makers.",
        ],
        [
          "Keep it useful",
          "Avoid duplicate posts, spam and promotional links. Write specific, constructive feedback rather than accusations. Ratings must be between 1 and 5 stars, prices are in VND.",
        ],
        [
          "Moderation",
          "New moments await administrator review before public display. Members can report published moments; moderators can hide content and resolve reports. This reduces abuse but does not guarantee every claim is accurate. Automated translation and advanced fake-review detection are not yet implemented.",
        ],
      ],
    },
    vi: {
      title: "Nguyên tắc cộng đồng",
      intro:
        "Câu chuyện địa phương đẹp hơn khi mọi người được chào đón và mọi đánh giá đều trung thực.",
      sections: [
        [
          "Trải nghiệm thật",
          "Chỉ đánh giá nơi bạn đã ghé. Ghi ngày thực tế nếu biết, phân biệt ý kiến với sự thật. Không bịa giá, trải nghiệm, giao dịch, đánh giá hoặc quan hệ đối tác. Công khai mối liên hệ với doanh nghiệp hay ưu đãi nhận được.",
        ],
        [
          "Tôn trọng",
          "Không quấy rối, thù ghét, tiết lộ thông tin riêng hoặc hướng dẫn không an toàn. Xin phép trước khi chia sẻ khuôn mặt và ghi công người địa phương.",
        ],
        [
          "Nội dung hữu ích",
          "Tránh bài trùng, spam và liên kết quảng cáo. Góp ý cụ thể, xây dựng. Đánh giá 1–5 sao, giá bằng VNĐ.",
        ],
        [
          "Kiểm duyệt",
          "Khoảnh khắc mới chờ quản trị duyệt. Thành viên có thể báo cáo; quản trị có thể ẩn nội dung. Điều này không đảm bảo mọi thông tin chính xác. Dịch tự động và phát hiện đánh giá giả nâng cao chưa được triển khai.",
        ],
      ],
    },
  },
};
export function PolicyPage({ kind }: { kind: keyof typeof content }) {
  const { language } = useMekong();
  const page = content[kind][language];
  return (
    <article className="page-width policy-page">
      <div className="page-heading">
        <h1>{page.title}</h1>
        <p>{page.intro}</p>
      </div>
      <p>
        {language === "en" ? "Last updated: 29 November 2026" : "Cập nhật: 29 tháng 11 năm 2026"}
      </p>
      {page.sections.map(([title, text]) => (
        <section key={title}>
          <h2>{title}</h2>
          <p>{text}</p>
        </section>
      ))}
    </article>
  );
}
