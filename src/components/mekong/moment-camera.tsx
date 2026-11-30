import { useEffect, useRef, useState } from "react";
import { Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import type { HomePosition } from "@/lib/mekong/home-discovery";
import { useMekong } from "./context";
export function MomentCamera({ onCapture }: { onCapture: (file: File, position: HomePosition | null, time: string) => void }) {
  const { language } = useMekong(), en = language === "en";
  const [open, setOpen] = useState(false), [consent, setConsent] = useState(false), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const video = useRef<HTMLVideoElement>(null), stream = useRef<MediaStream | null>(null);
  useEffect(() => {
    if (!open) return; let active = true;
    void navigator.mediaDevices?.getUserMedia({ video: { facingMode: "environment" }, audio: false }).then(s => { if (!active) { s.getTracks().forEach(t => t.stop()); return; } stream.current = s; if (video.current) video.current.srcObject = s; }).catch(() => setError(en ? "Camera unavailable. Choose a photo instead." : "Chưa dùng được máy ảnh. Hãy chọn ảnh."));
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
  return <><Button type="button" variant="outline" onClick={() => { setError(""); setOpen(true); }}><Camera/>{en ? "Take photo" : "Chụp ảnh"}</Button><Dialog open={open} onOpenChange={setOpen}><DialogContent><DialogHeader><DialogTitle>{en ? "A moment, right now" : "Khoảnh khắc ngay lúc này"}</DialogTitle><DialogDescription>{en ? "Camera only; no audio or background recording." : "Chỉ máy ảnh; không thu âm hay ghi hình nền."}</DialogDescription></DialogHeader><video ref={video} autoPlay playsInline muted className="simple-camera-preview"/>{error && <p role="status">{error}</p>}<label className="evidence-row"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)}/>{en ? "Use GPS for this new capture only. Exact coordinates stay private." : "Dùng GPS chỉ cho ảnh chụp mới này. Tọa độ chính xác giữ riêng tư."}</label><Button onClick={() => void capture()} disabled={busy || !!error}><Camera/>{busy ? (en ? "Capturing…" : "Đang chụp…") : (en ? "Capture" : "Chụp")}</Button></DialogContent></Dialog></>;
}