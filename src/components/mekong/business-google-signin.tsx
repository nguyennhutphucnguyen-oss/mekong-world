import {useEffect, useState} from "react";
import {useNavigate} from "@tanstack/react-router";
import {useServerFn} from "@tanstack/react-start";
import {lovable} from "@/integrations/lovable";
import {completeBusinessGoogleSignIn} from "@/lib/mekong/business-signin.functions";
import {onboardingWords} from "@/lib/mekong/onboarding";
import {Button} from "@/components/ui/button";
import {useMekong} from "./context";

export function BusinessGoogleSignIn() {
  const {user,language} = useMekong(), copy = onboardingWords[language], navigate = useNavigate(), complete = useServerFn(completeBusinessGoogleSignIn);
  const [busy,setBusy] = useState(false), [error,setError] = useState("");
  useEffect(() => {
    if (!user || sessionStorage.getItem("mekong-business-oauth") !== "pending") return;
    sessionStorage.removeItem("mekong-business-oauth");
    void complete().then(result => navigate({to:result.business ? "/business" : "/profile"})).catch(() => setError(copy.businessError));
  },[user?.id]);
  async function google() {
    setBusy(true); setError(""); sessionStorage.setItem("mekong-business-oauth","pending");
    try {const r = await lovable.auth.signInWithOAuth("google",{redirect_uri:`${window.location.origin}/auth`}); if (r.error) throw r.error;}
    catch {sessionStorage.removeItem("mekong-business-oauth");setError(copy.businessError);}
    finally {setBusy(false);}
  }
  return <div><Button variant="link" className="w-full whitespace-normal h-auto min-h-11" disabled={busy} onClick={() => void google()}>{copy.business}</Button>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}</div>;
}