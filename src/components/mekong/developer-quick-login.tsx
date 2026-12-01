import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { developerLoginAvailable, developerQuickLogin } from "@/lib/mekong/developer-login.functions";
import { developerHostAllowed } from "@/lib/mekong/developer-login";
import { isPiEnvironment } from "@/lib/mekong/pi-sdk";
import { supabase } from "@/integrations/supabase/client";
import { useMekong } from "./context";
export function DeveloperQuickLogin() {
  const {language} = useMekong(), en = language === "en";
  const [host,setHost] = useState(false), [open,setOpen] = useState(false), [code,setCode] = useState(""), [busy,setBusy] = useState(false);
  const check = useServerFn(developerLoginAvailable), login = useServerFn(developerQuickLogin);
  useEffect(()=>{setHost(developerHostAllowed(location.href,import.meta.env["VITE_PUBLIC_SITE_URL"] as string | undefined)&&!isPiEnvironment());},[]);
  const available = useQuery({queryKey:["developer-login-available"],queryFn:()=>check(),enabled:host,retry:false,staleTime:0});
  if (!host || available.data !== true) return null;
  const label = en ? "Quick login (developer)" : "Đăng nhập nhanh (nhà phát triển)";
  const text = en ? "Manage" : "Quản lý";
  async function submit() {
    setBusy(true);
    try { const session = await login({data:{code}}); setCode(""); const saved = await supabase.auth.setSession(session); if(saved.error)throw saved.error; setOpen(false); }
    catch {setCode("");toast.error(en?"Quick login unavailable or temporarily locked":"Chưa đăng nhập nhanh được hoặc đã tạm khóa");}
    finally {setBusy(false);}
  }
  return <><button type="button" className="pi-admin-pill" onClick={()=>setOpen(true)} aria-label={label}><KeyRound size={15} aria-hidden="true"/><span>{text}</span></button><Sheet open={open} onOpenChange={value=>{setOpen(value);setCode("");}}><SheetContent side="bottom"><SheetHeader><SheetTitle>{label}</SheetTitle><SheetDescription>{en?"Owner-only development access":"Quyền phát triển chỉ dành cho chủ ứng dụng"}</SheetDescription></SheetHeader><form className="grid gap-4 mt-4" onSubmit={event=>{event.preventDefault();void submit();}}><Input type="password" autoComplete="off" value={code} onChange={event=>setCode(event.target.value)} aria-label={en?"Developer passcode":"Mã truy cập nhà phát triển"} maxLength={512} required/><Button disabled={busy}>{en?"Continue":"Tiếp tục"}</Button></form></SheetContent></Sheet></>;
}