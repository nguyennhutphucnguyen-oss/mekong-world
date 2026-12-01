import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useEffect, useRef, useState } from "react";
import { Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import type { HomePosition } from "@/lib/mekong/home-discovery";
import { useMekong } from "./context";
export function MomentCamera({ onCapture }: { onCapture: (file: File, position: HomePosition | null, time: string) => void }) {
 const uiCopy = useUiCopy();

  const { language } = useMekong(), en = language === "en";
  const [open, setOpen] = useState(false), [consent, setConsent] = useState(false), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const video = useRef<HTMLVideoElement>(null), stream = useRef<MediaStream | null>(null);
  useEffect(() => {
    if (!open) return; let active = true;
    void navigator.mediaDevices?.getUserMedia({ video: { facingMode: "environment" }, audio: false }).then(s => { if (!active) { s.getTracks().forEach(t => t.stop()); return; } stream.current = s; if (video.current) video.current.srcObject = s; }).catch(() => setError(en ? uiCopy.u_9f2a6d08dc : uiCopy.u_9f2a6d08dc));
    return () => { active = false; stream.current?.getTracks().forEach(t => t.stop()); stream.current = null; };
  }, [open, en]);
  async function capture() {
    const element = video.current; if (!element?.videoWidth) return;
    setBusy(true);
    let position: HomePosition | null = null;
    if (consent && navigator.geolocation) position = await new Promise(resolve => navigator.geolocation.getCurrentPosition(p => resolve({ latitude: p.coords.latitude, longitude: p.coords.longitude }), () => resolve(null), { maximumAge: 0, timeout: 10000, enableHighAccuracy: true }));
    const canvas = document.createElement("canvas"); const scale = Math.min(1, 2000 / Math.max(element.videoWidth, element.videoHeight)); canvas.width = Math.round(element.videoWidth * scale); canvas.height = Math.round(element.videoHeight * scale);
    const context = canvas.getContext("2d"); if (!context) { setBusy(false); return; }
    context.drawImage(element, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/jpeg", .92));
    if (blob) { onCapture(new File([blob], "capture.jpg", { type: "image/jpeg" }), position, new Date().toISOString()); setOpen(false); }
    setBusy(false);
  }
  return <><Button type="button" variant="outline" onClick={() => { setError(""); setOpen(true); }}><Camera/>{en ? uiCopy.u_9ad2e24311 : uiCopy.u_9ad2e24311}</Button><Dialog open={open} onOpenChange={setOpen}><DialogContent><DialogHeader><DialogTitle>{en ? uiCopy.u_27d6646e01 : uiCopy.u_27d6646e01}</DialogTitle><DialogDescription>{en ? uiCopy.u_2938f374ef : uiCopy.u_2938f374ef}</DialogDescription></DialogHeader><video ref={video} autoPlay playsInline muted className="simple-camera-preview"/>{error && <p role="status">{error}</p>}<label className="evidence-row"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)}/>{en ? uiCopy.u_72fb792205 : uiCopy.u_72fb792205}</label><Button onClick={() => void capture()} disabled={busy || !!error}><Camera/>{busy ? (en ? uiCopy.u_015fb9e90a : uiCopy.u_015fb9e90a) : (en ? uiCopy.u_bbd975ed1a : uiCopy.u_bbd975ed1a)}</Button></DialogContent></Dialog></>;
}