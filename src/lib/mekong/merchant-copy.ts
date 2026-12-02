/** Authored bilingual copy for the merchant centre, owner review, registration wizard and Pi payments. */
export const MERCHANT_COPY = {
  vi: {
    adminMode: "Chế độ quản trị", approve: "Duyệt", reject: "Từ chối", approveTitle: "Duyệt doanh nghiệp?", stillApprove: "Vẫn duyệt",
    unfinished: "Mục chưa hoàn thiện", allDone: "Hồ sơ đã đủ thông tin bắt buộc.", rejectTitle: "Từ chối doanh nghiệp", reasonLabel: "Lý do (gửi cho chủ doanh nghiệp)*",
    reasonHint: "Ít nhất 5 ký tự.", approved: "Đã duyệt", rejected: "Bị từ chối", cancel: "Huỷ", failed: "Không thực hiện được",
    testBadge: "THỬ NGHIỆM", profileDone: "Hoàn thiện hồ sơ", seeAll: "Xem tất cả", collapse: "Thu gọn",
    pendingHint: "Đang chờ chủ ứng dụng duyệt.", verifiedHint: "Doanh nghiệp đã được xác minh.", rejectedHint: "Cần chỉnh sửa trước khi gửi lại.", testHint: "Dữ liệu thử nghiệm — khách không nhìn thấy.",
    testPreview: "Chỉ xem trước", queue: "Chờ duyệt", queueEmpty: "Không có doanh nghiệp chờ duyệt.", open: "Mở",
    createTest: "Tạo doanh nghiệp thử nghiệm", deleteTest: "Xoá dữ liệu thử nghiệm", deleteConfirm: "Xoá toàn bộ doanh nghiệp thử nghiệm? Không thể hoàn tác.",
    created: "Đã tạo doanh nghiệp thử nghiệm", deleted: "Đã xoá {0} doanh nghiệp thử nghiệm", category: "Loại hình",
    payments: "Thanh toán π đã nhận", noPayments: "Chưa có thanh toán π nào.", sandbox: "Testnet",
    linkPi: "Liên kết Pi Network để nhận thưởng Pioneer",
  },
  en: {
    adminMode: "Admin mode", approve: "Approve", reject: "Reject", approveTitle: "Approve this business?", stillApprove: "Approve anyway",
    unfinished: "Unfinished items", allDone: "All required information is complete.", rejectTitle: "Reject business", reasonLabel: "Reason (sent to the business owner)*",
    reasonHint: "At least 5 characters.", approved: "Approved", rejected: "Rejected", cancel: "Cancel", failed: "Could not complete",
    testBadge: "TEST", profileDone: "Profile completion", seeAll: "See all", collapse: "Show less",
    pendingHint: "Waiting for the app owner's review.", verifiedHint: "This business is verified.", rejectedHint: "Edit before resubmitting.", testHint: "Test data — never visible to customers.",
    testPreview: "Preview only", queue: "Pending review", queueEmpty: "No businesses awaiting review.", open: "Open",
    createTest: "Create test business", deleteTest: "Delete test data", deleteConfirm: "Delete every test business? This cannot be undone.",
    created: "Test business created", deleted: "Deleted {0} test businesses", category: "Business type",
    payments: "Pi payments received", noPayments: "No Pi payments yet.", sandbox: "Testnet",
    linkPi: "Link Pi Network to earn Pioneer rewards",
  },
} as const;
export const WIZARD_COPY = {
  vi: {
    register: "Đăng ký doanh nghiệp", edit: "Chỉnh sửa doanh nghiệp", previous: "Nội dung cũ", hoursUnit: "giờ", step: "Bước {0}/4", back: "Quay lại", next: "Tiếp tục", saved: "Đã lưu nháp", saving: "Đang lưu nháp…",
    s1: "Loại hình", s2: "Thông tin chung", s3: "Thông tin theo ngành", s4: "Thanh toán & xác minh",
    name: "Tên cơ sở*", short: "Mô tả ngắn (≤160 ký tự)*", logo: "Logo", photos: "Ảnh bìa + ít nhất 3 ảnh*", photosHint: "Ảnh đầu tiên là ảnh bìa. Dùng mũi tên để sắp xếp.", addPhoto: "Thêm ảnh",
    country: "Quốc gia*", city: "Tỉnh/Thành phố*", address: "Địa chỉ (số nhà, đường)*", pin: "Xác nhận vị trí (Kiểm tra địa chỉ)*", pinConfirm: "Ghim đúng lối vào cơ sở", consent: "Cho phép dùng vị trí thiết bị một lần", useLocation: "Dùng vị trí hiện tại",
    phone: "Điện thoại/Zalo/WhatsApp*", email: "Email", website: "Website/Facebook", hours: "Giờ mở cửa", open24: "Mở 24h", closed: "Đóng cửa", openDay: "Mở cửa", languages: "Ngôn ngữ phục vụ",
    add: "Thêm", remove: "Xoá", currency: "Tiền tệ niêm yết", methods: "Phương thức thanh toán", piToggle: "Nhận thanh toán Pi", piSoon: "Sắp ra mắt · chỉ Testnet",
    licence: "Số giấy phép kinh doanh", licencePhoto: "Ảnh giấy phép", licenceHint: "Riêng tư: chỉ bạn và chủ ứng dụng xem được. Cần để có dấu “Đã xác minh”.", rep: "Người đại diện",
    terms: "Tôi đồng ý Điều khoản đối tác*", rights: "Tôi có quyền sử dụng các ảnh này*", preview: "Xem trước", submit: "Gửi duyệt", saveChanges: "Lưu thay đổi",
    required: "Vui lòng điền: {0}", minItems: "Cần ít nhất {0} mục", sent: "Đã gửi duyệt", yes: "Có", no: "Không", uploadFailed: "Tải ảnh thất bại", draftRestored: "Đã khôi phục bản nháp",
    cash: "Tiền mặt", card: "Thẻ", transfer: "Chuyển khoản", customerView: "Khách sẽ thấy như sau", pickType: "Chọn loại hình doanh nghiệp",
  },
  en: {
    register: "Register a business", edit: "Edit business", previous: "Previous text", hoursUnit: "h", step: "Step {0}/4", back: "Back", next: "Continue", saved: "Draft saved", saving: "Saving draft…",
    s1: "Business type", s2: "General information", s3: "Industry details", s4: "Payments & verification",
    name: "Business name*", short: "Short description (≤160 characters)*", logo: "Logo", photos: "Cover + at least 3 photos*", photosHint: "The first photo is the cover. Use the arrows to reorder.", addPhoto: "Add photos",
    country: "Country*", city: "Province / state*", address: "Address (number, street)*", pin: "Confirmed location (Check address)*", pinConfirm: "The pin marks the entrance", consent: "Allow one-time device location", useLocation: "Use current location",
    phone: "Phone/Zalo/WhatsApp*", email: "Email", website: "Website/Facebook", hours: "Opening hours", open24: "Open 24h", closed: "Closed", openDay: "Open", languages: "Languages spoken",
    add: "Add", remove: "Remove", currency: "Listing currency", methods: "Payment methods", piToggle: "Accept Pi payments", piSoon: "Coming soon · Testnet only",
    licence: "Business licence number", licencePhoto: "Licence photo", licenceHint: "Private: only you and the app owner can see it. Required for the “Verified” tick.", rep: "Legal representative",
    terms: "I accept the Partner Terms*", rights: "I have the right to use these photos*", preview: "Preview", submit: "Submit for review", saveChanges: "Save changes",
    required: "Please complete: {0}", minItems: "Add at least {0}", sent: "Submitted for review", yes: "Yes", no: "No", uploadFailed: "Upload failed", draftRestored: "Draft restored",
    cash: "Cash", card: "Card", transfer: "Bank transfer", customerView: "What customers will see", pickType: "Choose your business type",
  },
} as const;
export const PI_COPY = {
  vi: {
    notConfigured: "Chưa cấu hình giá π", updating: "Giá π đang cập nhật", attribution: "Tham khảo · CoinMarketCap · cập nhật {0}",
    pay: "Thanh toán bằng π", tip: "Ủng hộ MEKONG WORLD", tipNote: "Khoản ủng hộ nhỏ trên Pi Testnet.", openPi: "Mở bằng Pi Browser để thanh toán bằng π.",
    disabled: "Thanh toán π chưa được bật", paying: "Đang thanh toán…", paid: "Thanh toán thành công", cancelled: "Đã huỷ thanh toán", failed: "Thanh toán không thành công",
    quote: "Giá cố định trong 10 phút", testnet: "Testnet · không phải tiền thật",
  },
  en: {
    notConfigured: "Pi price not configured", updating: "Pi price updating", attribution: "Reference · CoinMarketCap · updated {0}",
    pay: "Pay with π", tip: "Support MEKONG WORLD", tipNote: "A small tip on Pi Testnet.", openPi: "Open in Pi Browser to pay with π.",
    disabled: "Pi payments are not enabled", paying: "Paying…", paid: "Payment completed", cancelled: "Payment cancelled", failed: "Payment failed",
    quote: "Price locked for 10 minutes", testnet: "Testnet · not real money",
  },
} as const;

export const REVENUE_COPY = {
  vi: { title: "Giá π (CoinMarketCap)", h24: "24 giờ", d7: "7 ngày", status: "Trạng thái nguồn", last: "Lần lấy gần nhất", calls: "Lượt gọi API", stale: "Nguồn giá π đã cũ hơn 30 phút", held: "Giá mới chênh >25%, đang chờ xác nhận", error: "Lỗi nguồn giá", payments: "Thanh toán Testnet (7 ngày)", completed: "Hoàn tất", tips: "Ủng hộ", keyMissing: "Chưa có khoá COINMARKETCAP_API_KEY", payOff: "Chưa có khoá PI_NETWORK_API_KEY — thanh toán đang tắt" },
  en: { title: "π price (CoinMarketCap)", h24: "24 hours", d7: "7 days", status: "Feed status", last: "Last fetch", calls: "API calls", stale: "π feed older than 30 minutes", held: "New price jumped >25%, awaiting confirmation", error: "Feed error", payments: "Testnet payments (7 days)", completed: "Completed", tips: "Tips", keyMissing: "COINMARKETCAP_API_KEY not set", payOff: "PI_NETWORK_API_KEY not set — payments disabled" },
} as const;
