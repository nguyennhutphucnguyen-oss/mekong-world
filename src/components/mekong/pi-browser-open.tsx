import { useEffect, useState } from "react";
import { Copy, Loader2, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { PI_BROWSER_STORES, piBrowserTarget, piDeepLink } from "@/lib/mekong/pi-browser-link";
import { useMekong } from "./context";

const W = {
  vi: { warnTitle: "Cảnh báo an toàn", warnShort: "Không bao giờ chia sẻ mật khẩu hoặc passphrase ví Pi.", warn: "MEKONG WORLD không bao giờ yêu cầu mật khẩu hoặc cụm từ bí mật (passphrase) ví Pi của bạn. Không chia sẻ cho bất kỳ ai.", open: "Mở bằng Pi Browser", opening: "Đang mở Pi Browser…", install: "Cài Pi Browser", copy: "Sao chép liên kết", copied: "Đã sao chép liên kết", copyFail: "Chưa sao chép được", notInstalled: "Chưa mở được Pi Browser", notInstalledCopy: "Cài Pi Browser rồi mở lại, hoặc sao chép liên kết và dán vào Pi Browser.", scanTitle: "Mở trên điện thoại", scan: "Quét bằng Pi Browser trên điện thoại để đăng nhập", unpublished: "Ứng dụng chưa được phát hành – chưa thể mở bằng Pi Browser" },
  en: { warnTitle: "Security warning", warnShort: "Never share your Pi password or wallet passphrase.", warn: "MEKONG WORLD will never ask for your Pi password or wallet passphrase. Never share it with anyone.", open: "Open in Pi Browser", opening: "Opening Pi Browser…", install: "Install Pi Browser", copy: "Copy link", copied: "Link copied", copyFail: "Could not copy", notInstalled: "Pi Browser did not open", notInstalledCopy: "Install Pi Browser and try again, or copy the link and paste it into Pi Browser.", scanTitle: "Open on your phone", scan: "Scan with Pi Browser on your phone to sign in", unpublished: "The app is not published yet – it cannot open in Pi Browser" },
};

export function PiSafetyCallout() {
  const { language } = useMekong(), w = W[language === "en" ? "en" : "vi"];
  return <div className="pi-safety" role="note"><ShieldAlert size={20} aria-hidden="true" className="shrink-0" /><div><strong>{w.warnTitle}</strong><p>{w.warn}</p></div></div>;
}

export function PiSafetyLine() {
  const { language } = useMekong(), w = W[language === "en" ? "en" : "vi"], [open, setOpen] = useState(false);
  return <><button type="button" className="pi-safety-line" onClick={() => setOpen(true)}><ShieldAlert size={14} aria-hidden="true" className="shrink-0" /><span>{w.warnShort}</span></button>
    <Sheet open={open} onOpenChange={setOpen}><SheetContent side="bottom" className="rounded-t-2xl"><SheetHeader><SheetTitle className="flex items-center gap-2"><ShieldAlert size={18} aria-hidden="true" />{w.warnTitle}</SheetTitle><SheetDescription>{w.warn}</SheetDescription></SheetHeader></SheetContent></Sheet></>;
}

export function OpenInPiBrowser({ className, icon, label, ariaLabel }: { className?: string; icon?: React.ReactNode; label?: string | undefined; ariaLabel?: string | undefined }) {
  const { language } = useMekong(), w = W[language === "en" ? "en" : "vi"];
  const [target, setTarget] = useState<string | null>(null), [mobile, setMobile] = useState<"ios" | "android" | null>(null);
  const [sheet, setSheet] = useState<"fallback" | "qr" | null>(null), [busy, setBusy] = useState(false), [qr, setQr] = useState("");
  useEffect(() => {
    setTarget(piBrowserTarget(import.meta.env["VITE_PINET_URL"] as string | undefined, import.meta.env["VITE_PUBLIC_SITE_URL"] as string | undefined, location.pathname + location.search));
    const ua = navigator.userAgent; setMobile(/iPhone|iPad|iPod/i.test(ua) ? "ios" : /Android/i.test(ua) ? "android" : null);
  }, []);
  useEffect(() => { if (sheet !== "qr" || !target) return; let live = true; void import("qrcode").then(m => m.toDataURL(target, { width: 320, margin: 2 })).then(d => { if (live) setQr(d); }).catch(() => undefined); return () => { live = false; }; }, [sheet, target]);
  async function copy() { if (!target) return; try { await navigator.clipboard.writeText(target); toast.success(w.copied); } catch { toast.error(w.copyFail); } }
  function open() {
    if (!target) { toast.info(w.unpublished); return; }
    if (!mobile) { setSheet("qr"); return; }
    setBusy(true);
    const t = setTimeout(() => { setBusy(false); if (document.visibilityState === "visible") setSheet("fallback"); }, 1500);
    const left = () => { if (document.visibilityState === "hidden") { clearTimeout(t); setBusy(false); } };
    document.addEventListener("visibilitychange", left, { once: true });
    window.location.href = piDeepLink(target);
  }
  return <>
    <Button type="button" className={className} aria-label={ariaLabel} disabled={busy} onClick={open}>{busy ? <Loader2 className="animate-spin" /> : icon}<span className={className?.includes("pi-poster-hit") ? "sr-only" : undefined}>{busy ? w.opening : label ?? w.open}</span></Button>
    <Sheet open={sheet !== null} onOpenChange={o => { if (!o) setSheet(null); }}>
      <SheetContent side="bottom" className="max-h-[90vh] overflow-y-auto">
        <SheetHeader><SheetTitle>{sheet === "qr" ? w.scanTitle : w.notInstalled}</SheetTitle><SheetDescription>{sheet === "qr" ? w.scan : w.notInstalledCopy}</SheetDescription></SheetHeader>
        <div className="mt-4 grid gap-3">
          {sheet === "qr" && qr && <img src={qr} width={220} height={220} alt={w.scan} className="justify-self-center" />}
          {sheet === "fallback" && mobile && <Button asChild><a href={PI_BROWSER_STORES[mobile]} target="_blank" rel="noopener noreferrer">{w.install}</a></Button>}
          <Button type="button" variant="outline" onClick={copy}><Copy />{w.copy}</Button>
          <p className="truncate text-xs text-muted-foreground">{target}</p>
        </div>
      </SheetContent>
    </Sheet>
  </>;
}
