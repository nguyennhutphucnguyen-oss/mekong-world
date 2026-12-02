export const TEST_LOGIN_COPY = {
  vi: { disabled:"Đăng nhập thử đang tắt", locked:"Tạm khoá 15 phút do nhập sai nhiều lần", code:"Sai mã", refused:"Chỉ đăng nhập thử trong bản xem trước của ứng dụng", unavailable:"Chưa đăng nhập thử được. Vui lòng thử lại.", credentials:"Sai tên đăng nhập hoặc mật khẩu", passwordLocked:"Tạm khoá 10 phút do đăng nhập sai nhiều lần" },
  en: { disabled:"Test sign-in is disabled", locked:"Temporarily locked for 15 minutes after repeated incorrect attempts", code:"Incorrect code", refused:"Test sign-in is available only in this app’s preview", unavailable:"Test sign-in is unavailable. Please try again.", credentials:"Incorrect username or password", passwordLocked:"Temporarily locked for 10 minutes after repeated sign-in attempts" },
} as const;
export function testLoginError(error:unknown,en:boolean) {
  const message=error instanceof Error?error.message:"",words=TEST_LOGIN_COPY[en?"en":"vi"];
  const codes:Record<string,keyof typeof words>={TEST_LOGIN_DISABLED:"disabled",TEST_LOGIN_LOCKED:"locked",TEST_LOGIN_CODE:"code",TEST_LOGIN_REFUSED:"refused",TEST_LOGIN_CREDENTIALS:"credentials",TEST_PASSWORD_LOCKED:"passwordLocked"};
  return words[codes[message]??"unavailable"];
}