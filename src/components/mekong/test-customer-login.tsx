import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { FlaskConical, ArrowLeftRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { developerHostAllowed } from "@/lib/mekong/developer-login";
import { developerLoginAvailable } from "@/lib/mekong/developer-login.functions";
import { loginTestCustomer, getTestCustomerState } from "@/lib/mekong/test-customer.functions";
import { isPiEnvironment } from "@/lib/mekong/pi-sdk";
import { supabase } from "@/integrations/supabase/client";
import { useMekong } from "./context";

/** TEMPORARY preview testing; returning to owner always requires the code again. */
export function TestCustomerLogin({ inProfile = false }: { inProfile?: boolean }) {
  const { user, language } = useMekong(), en = language === "en", client=useQueryClient();
  const [host,setHost]=useState(false),[open,setOpen]=useState(false),[code,setCode]=useState(""),[target,setTarget]=useState<"owner"|"test1"|"test2">("test1"),[busy,setBusy]=useState(false);
  const check=useServerFn(developerLoginAvailable),login=useServerFn(loginTestCustomer),state=useServerFn(getTestCustomerState);
  useEffect(()=>setHost(developerHostAllowed(location.href,import.meta.env["VITE_PUBLIC_SITE_URL"] as string|undefined)&&!isPiEnvironment()),[]);
  const available=useQuery({queryKey:["developer-login-available"],queryFn:()=>check(),enabled:host,retry:false});
  const status=useQuery({queryKey:["private","test-customer-state",user?.id],queryFn:()=>state(),enabled:host&&!!user,retry:false});
  const owner=useQuery({queryKey:["private","test-switch-owner",user?.id],queryFn:async()=>(await supabase.rpc("is_founder")).data===true,enabled:inProfile&&!!user,retry:false});
  if(!host||available.data!==true||(inProfile&&!status.data?.isTest&&!owner.data))return null;
  const label=inProfile?en?status.data?.isTest?"Return to manager / Switch test customer":"Switch to test customer":status.data?.isTest?"Về tài khoản quản lý / Chuyển khách thử":"Chuyển sang khách thử nghiệm":en?"Test customer login":"Đăng nhập khách thử nghiệm";
  async function submit(){setBusy(true);try{const session=await login({data:{code,target}});setCode("");await client.cancelQueries();client.clear();const result=await supabase.auth.setSession(session);if(result.error)throw result.error;setOpen(false);window.location.assign("/");}catch{setCode("");toast.error(en?"Test login unavailable or verification failed":"Chưa đăng nhập thử được hoặc mã không hợp lệ");}finally{setBusy(false);}}
  return <><Button type="button" variant="ghost" className={inProfile?"settings-row":"pi-admin-pill test-customer-pill"} onClick={()=>setOpen(true)}><FlaskConical size={16}/>{label}</Button>
    <Sheet open={open} onOpenChange={value=>{setOpen(value);setCode("");}}><SheetContent side="bottom"><SheetHeader><SheetTitle>{label}</SheetTitle></SheetHeader><form className="grid gap-4 mt-4" onSubmit={event=>{event.preventDefault();void submit();}}>
      <div className="flex flex-wrap gap-2" role="group" aria-label={en?"Test account":"Tài khoản thử"}>{(["test1","test2",...(inProfile?["owner" as const]:[])] as const).map(value=><Button key={value} type="button" variant={target===value?"secondary":"outline"} onClick={()=>setTarget(value)} aria-pressed={target===value}>{value==="owner"?en?"Manager":"Quản lý":en?`Test customer ${value==="test1"?1:2}`:`Khách thử ${value==="test1"?1:2}`}</Button>)}</div>
      <Input type="password" autoComplete="off" maxLength={512} value={code} onChange={event=>setCode(event.target.value)} aria-label={en?"Developer passcode":"Mã truy cập nhà phát triển"} required/>
      <Button type="submit" disabled={busy}><ArrowLeftRight size={18}/>{en?"Continue":"Tiếp tục"}</Button>
    </form></SheetContent></Sheet></>;
}