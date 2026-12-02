import {useEffect,useState,type ReactNode} from "react";
import {useNavigate,useRouterState} from "@tanstack/react-router";
import {useQuery} from "@tanstack/react-query";
import {useServerFn} from "@tanstack/react-start";
import {getOnboardingState} from "@/lib/mekong/onboarding.functions";
import {onboardingTarget,onboardingRequiresProfileCheck} from "@/lib/mekong/onboarding";
import {useMekong} from "./context";
import {Header,Footer} from "./shell";
import {getLegacyPiAccess} from "@/lib/mekong/pi.functions";
import {PiSignInButton} from "./pi-signin";
import {PiSafetyCallout} from "./pi-browser-open";
import {Button} from "@/components/ui/button";
import {supabase} from "@/integrations/supabase/client";
import {AccountStatus} from "./account-status";
import {sessionFailure} from "@/lib/mekong/session-recovery";

export function FirstRunGate({children}:{children:ReactNode}) {
  const {user,ready,t,language} = useMekong(), path = useRouterState({select:s=>s.location.pathname}), navigate = useNavigate();
  const access = useServerFn(getLegacyPiAccess);
  const legacy = useQuery({queryKey:["private","legacy-pi-access",user?.id],queryFn:()=>access(),enabled:ready&&!!user,retry:false,staleTime:60000});
  const [checked,setChecked] = useState(false), get = useServerFn(getOnboardingState);
  // Policy documents must remain reachable while consent is still unchecked.
  const entry = onboardingRequiresProfileCheck(path);
  const q = useQuery({queryKey:["private","onboarding",user?.id],queryFn:()=>get(),enabled:!!user && entry,retry:false,staleTime:60000});
  const verificationError=legacy.error??q.error;
  const loginAgain=async()=>{await supabase.auth.signOut({scope:"local"});await navigate({to:"/welcome",search:{step:2},replace:true});};
  useEffect(()=>{if(user&&sessionFailure(verificationError)==="expired")void loginAgain();},[user?.id,verificationError]);
  useEffect(() => {
    if (!ready) return;
    if (user) localStorage.setItem("mekong-member-seen","1");
    if (!user && path === "/auth") {
      void navigate({to:"/welcome",search:{step:2},replace:true}); return;
    }
    if (user && legacy.data?.needsLink) { setChecked(true); return; }
    if (user && entry && q.data && legacy.isSuccess) {
      const target=onboardingTarget({validSession:true,returning:true,completed:!!q.data.onboarding_completed_at,existingProfile:!q.data.onboarding_required,business:q.data.account_type==="business"});
      if (target===3) {void navigate({to:"/welcome",search:{step:3},replace:true});return;}
      if (target==="business") {void navigate({to:"/business",replace:true});return;}
      if(path==="/auth") {void navigate({to:"/",replace:true});return;}
    }
    setChecked(true);
  },[ready,user?.id,path,q.data,legacy.data,legacy.isSuccess]);
  if(ready&&user&&(legacy.isPending||legacy.isError)) return <AccountStatus error={legacy.error??undefined} onRetry={()=>void legacy.refetch()} onLogin={()=>void loginAgain()}/>;
  if(ready&&user&&legacy.data?.needsLink) return <div className="page-width py-10"><section className="mx-auto grid max-w-md gap-4 text-center"><h1 className="text-2xl font-bold">{language==="en"?(legacy.data.business?"Your business account must link Pi Network to continue":"Link Pi Network to continue with your existing account"):(legacy.data.business?"Tài khoản doanh nghiệp cần liên kết Pi Network để tiếp tục":"Liên kết Pi Network để tiếp tục với tài khoản hiện có")}</h1><p className="text-sm text-muted-foreground">{language==="en"?"Your data stays in this account. Linking requires fresh, verified access; accounts are never matched by name or email.":"Dữ liệu vẫn được giữ trong tài khoản này. Liên kết cần quyền truy cập mới đã xác minh; không ghép tài khoản theo tên hoặc email."}</p><PiSignInButton linkExisting label={language==="en"?"Link and continue with Pi":"Liên kết và tiếp tục với Pi"}/><PiSafetyCallout/><Button variant="outline" onClick={()=>void supabase.auth.signOut()}>{language==="en"?"Sign out":"Đăng xuất"}</Button></section></div>;
  if(entry && (!ready || !checked || (user && q.isPending))) return <AccountStatus/>;
  if(entry && user && q.isError) return <AccountStatus error={q.error} onRetry={()=>void q.refetch()} onLogin={()=>void loginAgain()}/>;
  if(entry && user && q.data && onboardingTarget({validSession:true,returning:true,completed:!!q.data.onboarding_completed_at,existingProfile:!q.data.onboarding_required,business:q.data.account_type==="business"})===3) return <p className="page-width py-10" role="status">{t.loading}</p>;
  return <>{path!=="/welcome" && <Header/>}{children}{path!=="/welcome" && <Footer/>}</>;
}