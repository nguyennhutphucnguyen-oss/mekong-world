import {z} from "zod";
import {COUNTRY_CODES} from "./countries";
export const onboardingProfileSchema = z.object({
  name: z.string().trim().min(2).max(40),
  country: z.string().refine(code => COUNTRY_CODES.includes(code), "Choose a country"),
  language: z.enum(["vi","en"]), accepted: z.literal(true),
}).strict();
export type OnboardingProfile = z.infer<typeof onboardingProfileSchema>;
export type OnboardingField = "name" | "country" | "language" | "accepted";
export function onboardingRequiresProfileCheck(path:string) {
  return !["/welcome","/terms","/privacy","/policies","/guidelines","/business"].includes(path);
}
export function onboardingFieldErrors(input: {name:string;country:string;language:string;accepted:boolean}, locale:"vi"|"en") {
  const errors: Partial<Record<OnboardingField,string>> = {};
  const result=onboardingProfileSchema.safeParse(input);
  if(result.success)return errors;
  for(const issue of result.error.issues){
    const field=issue.path[0];
    if(field==="name")errors.name=locale==="vi"?"Vui lòng nhập tên hiển thị từ 2 đến 40 ký tự.":"Enter a display name of 2–40 characters.";
    if(field==="country")errors.country=locale==="vi"?"Vui lòng chọn quốc gia.":"Choose your country.";
    if(field==="language")errors.language=locale==="vi"?"Vui lòng chọn ngôn ngữ ứng dụng.":"Choose your app language.";
    if(field==="accepted")errors.accepted=locale==="vi"?"Vui lòng tích đồng ý với điều khoản và chính sách quyền riêng tư.":"Agree to the terms and privacy policy.";
  }
  return errors;
}
export function onboardingTarget(state: {validSession: boolean; returning: boolean; completed: boolean; existingProfile: boolean; business: boolean}): 1 | 2 | 3 | "home" | "business" {
  if (!state.validSession) return state.returning ? 2 : 1;
  if (state.business && !state.completed) return "business";
  return state.completed || state.existingProfile ? "home" : 3;
}
export const onboardingWords = {
  vi: {
    brand: "MEKONG WORLD", tagline: "From Mekong to the World",
    title: "Thế giới trong tầm tay bạn.", intro: "Khám phá thế giới. Kết nối cộng đồng. Lưu giữ những hành trình đáng nhớ.", start: "Bắt đầu hành trình", connect: "Kết nối tài khoản Pi", connectCopy: "Sử dụng tài khoản Pi Network của bạn để tham gia MEKONG WORLD.", identity: "Xác thực danh tính tài khoản", secure: "Kết nối an toàn, không cần mật khẩu", continuePi: "Tiếp tục với Pi Network", noSecrets: "Không yêu cầu mật khẩu hoặc passphrase ví Pi.", business: "Khách hàng và doanh nghiệp đăng nhập bằng Pi Network", profileTitle: "Tạo hồ sơ của bạn", displayName: "Tên hiển thị", country: "Quốc gia", language: "Ngôn ngữ app", consent: "Bằng việc tiếp tục, bạn đồng ý với", terms: "Điều khoản sử dụng", privacy: "Chính sách quyền riêng tư", finish: "Hoàn tất hồ sơ", welcome: "Chào mừng, {0}!", startingLevel: "Cấp độ khởi đầu", journeyStarts: "Mỗi chuyến đi là một câu chuyện mới. Hành trình của bạn bắt đầu từ hôm nay.", enter: "Vào MEKONG WORLD", back: "Quay lại", progress: "Tiến trình chào đón", saving: "Đang lưu…", loading: "Đang tải…", saveError: "Chưa hoàn tất được hồ sơ. Vui lòng thử lại.", retry: "Thử lại", piError: "Chưa đăng nhập được với Pi. Vui lòng thử lại trong Pi Browser.", piCancelled: "Bạn đã hủy đăng nhập Pi. Có thể thử lại khi sẵn sàng.", businessError: "Chưa đăng nhập được với Pi Network. Vui lòng thử lại.", imageUnavailable: "Chưa tải được ảnh điểm đến.", metadataTitle: "Chào mừng đến MEKONG WORLD", metadataDescription: "Bắt đầu hành trình MEKONG WORLD với danh tính Pi đã xác minh và hồ sơ riêng của bạn."
  },
  en: {
    brand: "MEKONG WORLD", tagline: "From Mekong to the World",
    title: "The world at your fingertips.", intro: "Explore the world. Connect with the community. Keep memorable journeys close.", start: "Start your journey", connect: "Connect your Pi account", connectCopy: "Use your Pi Network account to join MEKONG WORLD.", identity: "Verify your account identity", secure: "Secure connection, no password needed", continuePi: "Continue with Pi Network", noSecrets: "No Pi password or wallet passphrase required.", business: "Customers and businesses sign in with Pi Network", profileTitle: "Create your profile", displayName: "Display name", country: "Country", language: "App language", consent: "By continuing, you agree to the", terms: "Terms of use", privacy: "Privacy policy", finish: "Complete profile", welcome: "Welcome, {0}!", startingLevel: "Starting level", journeyStarts: "Every trip is a new story. Your journey begins today.", enter: "Enter MEKONG WORLD", back: "Back", progress: "Welcome progress", saving: "Saving…", loading: "Loading…", saveError: "Your profile could not be completed. Please try again.", retry: "Retry", piError: "Pi sign-in could not complete. Please try again in Pi Browser.", piCancelled: "Pi sign-in was cancelled. Retry when you are ready.", businessError: "Pi Network sign-in could not complete. Please try again.", imageUnavailable: "Destination photo is temporarily unavailable.", metadataTitle: "Welcome to MEKONG WORLD", metadataDescription: "Start your MEKONG WORLD journey with a verified Pi identity and your own profile."
  },
} as const;