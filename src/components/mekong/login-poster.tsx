import { useState } from "react";
import { Globe, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import bgPortrait from "@/assets/onboarding/signin-bg-portrait.webp";
import { useMekong } from "./context";
import { PiSignInButton } from "./pi-signin";
import { PiSafetyLine } from "./pi-browser-open";
import { DeveloperQuickLogin } from "./developer-quick-login";
import { TempOwnerGoogleLink } from "./temp-owner-google";
import { TestCustomerLogin } from "./test-customer-login";

/** Controls track percentage bounds in the owner's original 952x1652 poster. */
export function LoginPoster() {
  const { language, setLanguage } = useMekong(), en = language === "en";
  const [fallback, setFallback] = useState(false);
  const source = fallback ? bgPortrait : "/brand/login-bg.webp";
  return <div className={`pi-login-stage${fallback ? " is-fallback" : ""}`}>
    <img className="pi-login-side-fill" src={source} alt="" aria-hidden="true" onError={() => setFallback(true)} />
    <div className="pi-login">
      <div className="pi-login-image-box">
        <img className="pi-login-bg" src={source} width={952} height={1652} alt="" aria-hidden="true" fetchPriority="high" onError={() => setFallback(true)} />
        <Popover><PopoverTrigger asChild><Button variant="ghost" className="pi-login-lang" aria-label={en ? "Language" : "Ngôn ngữ"}><Globe size={16} aria-hidden="true" />{en ? "EN" : "VI"}</Button></PopoverTrigger>
          <PopoverContent align="end" className="w-44 p-1">{(["vi", "en"] as const).map(l => <Button key={l} variant="ghost" className="w-full justify-between" onClick={() => { setLanguage(l); localStorage.setItem("mekong-signin-language-pending", l); }}>{l === "vi" ? "Tiếng Việt" : "English"}{language === l && <Check size={16} aria-hidden="true" />}</Button>)}</PopoverContent>
        </Popover>
        <div className="pi-login-actions"><PiSignInButton poster={!fallback} label={en ? "Start your journey with Pi" : "Bắt đầu hành trình cùng Pi"} ariaLabel="Bắt đầu hành trình cùng Pi" /></div>
        <div className="pi-login-customer"><TestCustomerLogin signInLink /></div>
      </div>
      <div className="pi-login-admin"><DeveloperQuickLogin /><TempOwnerGoogleLink /></div>
      <div className="pi-login-foot"><PiSafetyLine /></div>
    </div>
  </div>;
}