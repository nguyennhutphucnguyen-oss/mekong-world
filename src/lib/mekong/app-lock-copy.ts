export const LOCK_COPY = {
  vi: { title: "Khoá ứng dụng", toggle: "Khoá ứng dụng", method: "Phương thức", bio: "Vân tay / Face ID", pin4: "Mã PIN 4 số", pin6: "Mã PIN 6 số", auto: "Tự khoá sau", now: "Ngay", m1: "1 phút", m5: "5 phút", m15: "15 phút",
    requireFor: "Yêu cầu xác minh khi", payments: "Thanh toán Pi", del: "Xoá bài/tài khoản", business: "Thay đổi doanh nghiệp", admin: "Quản trị ứng dụng", ownerAlways: "Luôn bật với chủ ứng dụng",
    helper: "Dữ liệu vân tay/khuôn mặt chỉ nằm trên điện thoại của bạn.", on: "Đang bật", off: "Đang tắt", setPin: "Đặt mã PIN", changePin: "Đổi mã PIN", backupPin: "Bạn cần mã PIN dự phòng cho vân tay / Face ID.",
    enterPin: "Nhập mã PIN", confirmPin: "Nhập lại mã PIN", mismatch: "Mã PIN không khớp", trivial: "Mã PIN quá dễ đoán", saved: "Đã lưu", devices: "Thiết bị đã đăng ký vân tay / Face ID", addDevice: "Thêm thiết bị này", noDevices: "Chưa có thiết bị nào.",
    unlockTitle: "Mở khoá MEKONG WORLD", useBio: "Dùng vân tay / Face ID", wrong: "Sai mã PIN · còn {0} lần", locked: "Thử lại sau {0}", forgot: "Quên mã PIN? Đăng nhập lại bằng Pi", piNeeded: "Đã nhập sai quá nhiều lần. Hãy đăng nhập lại bằng Pi.",
    resetPin: "Đặt lại mã PIN", verifyFirst: "Xác minh để tiếp tục", cancel: "Huỷ", del1: "Xoá", unsupported: "Thiết bị này không hỗ trợ vân tay / Face ID — dùng mã PIN." },
  en: { title: "App lock", toggle: "App lock", method: "Method", bio: "Fingerprint / Face ID", pin4: "4-digit PIN", pin6: "6-digit PIN", auto: "Lock after", now: "Immediately", m1: "1 minute", m5: "5 minutes", m15: "15 minutes",
    requireFor: "Require verification for", payments: "Pi payments", del: "Deleting posts/account", business: "Business changes", admin: "App administration", ownerAlways: "Always on for the app owner",
    helper: "Fingerprint/face data stays only on your phone.", on: "On", off: "Off", setPin: "Set PIN", changePin: "Change PIN", backupPin: "Fingerprint / Face ID needs a backup PIN.",
    enterPin: "Enter PIN", confirmPin: "Confirm PIN", mismatch: "PINs do not match", trivial: "PIN is too easy to guess", saved: "Saved", devices: "Devices with fingerprint / Face ID", addDevice: "Add this device", noDevices: "No devices yet.",
    unlockTitle: "Unlock MEKONG WORLD", useBio: "Use fingerprint / Face ID", wrong: "Wrong PIN · {0} tries left", locked: "Try again in {0}", forgot: "Forgot PIN? Sign in again with Pi", piNeeded: "Too many wrong attempts. Sign in again with Pi.",
    resetPin: "Reset PIN", verifyFirst: "Verify to continue", cancel: "Cancel", del1: "Remove", unsupported: "This device doesn't support fingerprint / Face ID — use a PIN." },
} as const;
