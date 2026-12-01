import {useEffect,useState,type ReactNode} from "react";
import {useNavigate,useRouterState} from "@tanstack/react-router";
import {useQuery} from "@tanstack/react-query";
import {useServerFn} from "@tanstack/react-start";
import {getOnboardingState} from "@/lib/mekong/onboarding.functions";
import {onboardingTarget} from "@/lib/mekong/onboarding";
import {useMekong} from "./context";
import {Header,Footer} from "./shell";

export function FirstRunGate({children}:{children:ReactNode}) {
  const {user,ready,t} = useMekong(), path = useRouterState({select:s=>s.location.pathname}), navigate = useNavigate();
  const [checked,setChecked] = useState(false), get = useServerFn(getOnboardingState);
  const entry = path === "/" || path === "/auth" || path === "/profile";
  const q = useQuery({queryKey:["private","onboarding",user?.id],queryFn:()=>get(),enabled:!!user && entry,retry:false,staleTime:60000});
  useEffect(() => {
    if (!ready) return;
    if (user) localStorage.setItem("mekong-member-seen","1");
    const recovery=path === "/auth" && new URLSearchParams(window.location.search).get("recovery")==="1";
    if (!user && !recovery && (path === "/" || path === "/auth")) {
      const introduced = localStorage.getItem("mekong-onboarding-introduced") === "1", returning = localStorage.getItem("mekong-member-seen") === "1";
      if (path === "/auth" || !introduced || returning) {void navigate({to:"/welcome",search:{step: path === "/auth" || introduced || returning ? 2 : 1},replace:true}); return;}
    }
    if (user && entry && q.data) {
      const target=onboardingTarget({validSession:true,returning:true,completed:!!q.data.onboarding_completed_at,existingProfile:!q.data.onboarding_required,business:q.data.account_type==="business"});
      if (target===3) {void navigate({to:"/welcome",search:{step:3},replace:true});return;}
      if (target==="business") {void navigate({to:"/business",replace:true});return;}
      if(path==="/auth" && sessionStorage.getItem("mekong-business-oauth")!=="pending") {void navigate({to:"/",replace:true});return;}
    }
    setChecked(true);
  },[ready,user?.id,path,q.data]);
  if(entry && (!ready || !checked)) return <p className="page-width py-10" role="status">{t.loading}</p>;
  return <>{path!=="/welcome" && <Header/>}{children}{path!=="/welcome" && <Footer/>}</>;
}