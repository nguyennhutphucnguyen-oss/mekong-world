import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";
import { developerHostAllowed } from "@/lib/mekong/developer-login";
import { isPiEnvironment } from "@/lib/mekong/pi-sdk";
import { tempOwnerGoogleAvailable, verifyTempOwnerGoogle } from "@/lib/mekong/temp-owner-google.functions";
import { useMekong } from "./context";
const MARK = "mekong-temp-owner-google";
function devHost() { return developerHostAllowed(location.href, import.meta.env["VITE_PUBLIC_SITE_URL"] as string | undefined) && !isPiEnvironment(); }
/** TEMPORARY: remove before contest submission. */
export function TempOwnerGoogleLink() {
  const { language } = useMekong(), en = language === "en";
  const [host, setHost] = useState(false);
  const check = useServerFn(tempOwnerGoogleAvailable);
  useEffect(() => setHost(devHost()), []);
  const q = useQuery({ queryKey: ["temp-owner-google"], queryFn: () => check(), enabled: host, retry: false, staleTime: 0 });
  if (!host || q.data !== true) return null;
  async function go() {
    localStorage.setItem(MARK, "1");
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: `${window.location.origin}/welcome?step=2` });
    if (r.error) { localStorage.removeItem(MARK); toast.error(en ? "Google sign-in failed" : "Đăng nhập Google thất bại"); }
  }
  return <button type="button" className="pi-admin-pill" onClick={() => void go()}>{en ? "Google sign-in (temporary – owner)" : "Đăng nhập Google (tạm thời – chủ app)"}</button>;
}
/** Signs out any Google session started from the temporary link that is not the owner. */
export function useTempOwnerGoogleGuard() {
  const { user } = useMekong();
  const verify = useServerFn(verifyTempOwnerGoogle);
  useEffect(() => {
    if (!user || localStorage.getItem(MARK) !== "1") return;
    localStorage.removeItem(MARK);
    void verify().then(r => r.ok, () => false).then(async ok => {
      if (ok) return;
      await supabase.auth.signOut();
      toast.error("Chỉ dành cho chủ ứng dụng");
    });
  }, [user?.id]);
}
