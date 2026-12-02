import {LoaderCircle,CircleAlert,LogIn,RotateCw} from "lucide-react";
import {Button} from "@/components/ui/button";
import {useMekong} from "./context";
import {sessionFailure} from "@/lib/mekong/session-recovery";
import dawn from "@/assets/mekong-profile-dawn.webp.asset.json";
import emblem from "@/assets/brand/mekong-world-emblem.webp";

export function AccountStatus({error,onRetry,onLogin}:{error?:unknown;onRetry?:()=>void;onLogin?:()=>void}) {
  const {language}=useMekong(),en=language==="en",kind=sessionFailure(error);
  const reason=kind==="expired"?(en?"Your session has expired. Returning to sign-in…":"Phiên đăng nhập đã hết hạn. Đang trở về đăng nhập…"):kind==="host"?(en?"Test accounts are only available in the approved preview.":"Tài khoản thử chỉ dùng được trong preview được cho phép."):kind==="disabled"?(en?"Test sign-in is currently disabled.":"Đăng nhập thử đang tắt."):(en?"Account verification could not be reached. Check your connection and retry.":"Chưa kết nối được để xác minh tài khoản. Hãy kiểm tra mạng và thử lại.");
  return <div className="onboarding-stage profile-onboarding-stage account-status-stage">
    <div className="profile-setup-scenery" aria-hidden="true"><img src={dawn.url} alt=""/></div>
    <header className="onboarding-header"><img src={emblem} alt=""/><div><strong>MEKONG WORLD</strong><small>From Mekong to the World</small></div></header>
    <section className="onboarding-form-panel profile-setup-panel account-status-panel" role={error?"alert":"status"}>
      {error?<CircleAlert className="text-destructive"/>:<LoaderCircle className="animate-spin text-primary"/>}
      <h1>{en?(error?"Account verification":"Connecting your journey"):(error?"Xác minh tài khoản":"Đang kết nối hành trình")}</h1>
      <p>{error?reason:(en?"Please wait a moment…":"Vui lòng chờ một chút…")}</p>
      {!!error&&<div className="flex flex-wrap justify-center gap-3">{onRetry&&<Button onClick={onRetry}><RotateCw/>{en?"Retry":"Thử lại"}</Button>}{onLogin&&<Button variant="outline" onClick={onLogin}><LogIn/>{en?"Sign in again":"Đăng nhập lại"}</Button>}</div>}
    </section>
  </div>;
}