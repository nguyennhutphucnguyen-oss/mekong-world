export const TEST_LOGIN_COPY = {
  vi: { disabled:"Đăng nhập thử đang tắt", accountDisabled:"Tài khoản thử đang tắt – liên hệ quản trị", expired:"Tài khoản thử đã hết hạn", locked:"Tạm khoá 15 phút do nhập sai nhiều lần", code:"Sai mã", refused:"Không thể đăng nhập thử từ địa chỉ này", unavailable:"Máy chủ đang bận, vui lòng thử lại", credentials:"Sai tên đăng nhập hoặc mật khẩu", passwordLocked:"Tạm khóa do nhập sai nhiều lần, thử lại sau 10 phút" },
  en: { disabled:"Test sign-in is disabled", accountDisabled:"This test account is disabled – contact the administrator", expired:"This test account has expired", locked:"Temporarily locked for 15 minutes after repeated incorrect attempts", code:"Incorrect code", refused:"Test sign-in is not permitted from this address", unavailable:"The server is busy. Please try again", credentials:"Incorrect username or password", passwordLocked:"Temporarily locked after repeated incorrect attempts. Try again in 10 minutes" },
} as const;
export function testLoginError(error:unknown,en:boolean) {
  const message=error&&typeof error==="object"&&"message" in error&&typeof error.message==="string"?error.message:"",words=TEST_LOGIN_COPY[en?"en":"vi"];
  const minutes=/^TEST_PASSWORD_LOCKED:([1-9]|10)$/.exec(message)?.[1];
  if(minutes)return en?`Temporarily locked after repeated incorrect attempts. Try again in ${minutes} minutes`:`Tạm khóa do nhập sai nhiều lần, thử lại sau ${minutes} phút`;
  const codes:Record<string,keyof typeof words>={TEST_LOGIN_DISABLED:"disabled",TEST_ACCOUNT_DISABLED:"accountDisabled",TEST_SESSION_EXPIRED:"expired",TEST_LOGIN_LOCKED:"locked",TEST_LOGIN_CODE:"code",TEST_LOGIN_REFUSED:"refused",TEST_LOGIN_CREDENTIALS:"credentials",TEST_PASSWORD_LOCKED:"passwordLocked"};
  return words[codes[message]??"unavailable"];
}