import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { FlaskConical, ArrowLeftRight, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { developerHostAllowed } from "@/lib/mekong/developer-login";
import { testCustomerHostAllowed } from "@/lib/mekong/test-customer-access";
import { testLoginError } from "@/lib/mekong/test-login-copy";
import { preserveTestPassword } from "@/lib/mekong/test-login-errors";
import { developerLoginAvailable, developerQuickLogin } from "@/lib/mekong/developer-login.functions";
import { loginTestCustomer, getTestCustomerState } from "@/lib/mekong/test-customer.functions";
import { isPiEnvironment } from "@/lib/mekong/pi-sdk";
import { supabase } from "@/integrations/supabase/client";
import { useMekong } from "./context";

/** TEMPORARY: customer passwords never grant manager access; returning uses the separately verified owner code. */
export function TestCustomerLogin({ inProfile = false, signInLink = false }: { inProfile?: boolean; signInLink?: boolean }) {
  const { user, language } = useMekong(), en = language === "en", client=useQueryClient();
  const [host,setHost]=useState(false),[open,setOpen]=useState(false),[username,setUsername]=useState(""),[password,setPassword]=useState(""),[show,setShow]=useState(false),[manager,setManager]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
  const check=useServerFn(developerLoginAvailable),login=useServerFn(loginTestCustomer),ownerLogin=useServerFn(developerQuickLogin),state=useServerFn(getTestCustomerState);
  useEffect(()=>setHost(testCustomerHostAllowed(location.href,import.meta.env["VITE_PUBLIC_SITE_URL"] as string|undefined)),[]);
  const available=useQuery({queryKey:["developer-login-available"],queryFn:()=>check(),enabled:host&&inProfile,retry:false,staleTime:0});
  const status=useQuery({queryKey:["private","test-customer-state",user?.id],queryFn:()=>state(),enabled:host&&!!user,retry:false});
  const owner=useQuery({queryKey:["private","test-switch-owner",user?.id],queryFn:async()=>(await supabase.rpc("is_founder")).data===true,enabled:inProfile&&!!user,retry:false});
  if(!host||(inProfile&&!status.data?.isTest&&!owner.data))return null;
  const managerAvailable=available.data===true&&developerHostAllowed(location.href,import.meta.env["VITE_PUBLIC_SITE_URL"] as string|undefined)&&!isPiEnvironment();
  const label=signInLink ? en ? "Test account sign-in" : "Đăng nhập tài khoản thử nghiệm" : inProfile?en?status.data?.isTest?"Return to manager / Switch test customer":"Switch to test customer":status.data?.isTest?"Về tài khoản quản lý / Chuyển khách thử":"Chuyển sang khách thử nghiệm":en?"Test customer login":"Đăng nhập khách thử nghiệm";
  function clear(){setPassword("");setShow(false);setError("");}
  async function submit(){setBusy(true);setError("");try{
    const session=manager?await ownerLogin({data:{code:password}}):await login({data:{username,password}});
    await client.cancelQueries();client.clear();const result=await supabase.auth.setSession(session);if(result.error)throw result.error;setPassword("");setShow(false);setOpen(false);window.location.assign("/");
  }catch(caught){if(manager||!preserveTestPassword(caught))setPassword("");setShow(false);setError(testLoginError(caught,en));}finally{setBusy(false);}}
  return <><Button type="button" variant="ghost" className={signInLink ? "pi-customer-login-link" : inProfile?"settings-row":"pi-admin-pill test-customer-pill"} onClick={()=>{clear();setManager(false);setOpen(true);}}>{!signInLink && <FlaskConical size={16}/>}<span>{label}</span></Button>
    <Sheet open={open} onOpenChange={value=>{setOpen(value);clear();}}><SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto"><SheetHeader><SheetTitle>{label}</SheetTitle></SheetHeader><form className="grid gap-4 mt-4" onSubmit={event=>{event.preventDefault();void submit();}}>
      {inProfile&&status.data?.isTest&&managerAvailable&&<div className="flex flex-wrap gap-2"><Button type="button" variant={manager?"outline":"secondary"} onClick={()=>{clear();setManager(false);}} aria-pressed={!manager}>{en?"Test customer":"Khách thử nghiệm"}</Button><Button type="button" variant={manager?"secondary":"outline"} onClick={()=>{clear();setManager(true);}} aria-pressed={manager}>{en?"Return to manager":"Về tài khoản quản lý"}</Button></div>}
      {!manager&&<label className="grid gap-2"><span>{en?"Username":"Tên đăng nhập"}</span><Input autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={32} value={username} onChange={event=>setUsername(event.target.value)} required/></label>}
      <label className="grid gap-2"><span>{manager?en?"Developer passcode":"Mã truy cập nhà phát triển":en?"Password":"Mật khẩu"}</span><div className="flex items-center gap-2"><Input type={show&&!manager?"text":"password"} autoComplete={manager?"off":"current-password"} maxLength={manager?512:256} value={password} onChange={event=>setPassword(event.target.value)} required/>{!manager&&<Button type="button" variant="ghost" size="icon" aria-label={show?en?"Hide password":"Ẩn mật khẩu":en?"Show password":"Hiện mật khẩu"} title={show?en?"Hide password":"Ẩn mật khẩu":en?"Show password":"Hiện mật khẩu"} onClick={()=>setShow(value=>!value)}>{show?<EyeOff size={20}/>:<Eye size={20}/>}</Button>}</div></label>
      {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" disabled={busy||(manager&&!managerAvailable)}><ArrowLeftRight size={18}/>{busy?en?"Signing in…":"Đang đăng nhập…":manager?en?"Continue":"Tiếp tục":en?"Sign in":"Đăng nhập"}</Button>
    </form></SheetContent></Sheet></>;
}
