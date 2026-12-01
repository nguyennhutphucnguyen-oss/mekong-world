import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useEffect, useState } from "react";
import { Copy, Download, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { useRecordShare } from "./use-record-share";

/** Copy link, native share and a savable QR code for one public URL. */
export function ShareSheet({ open, onOpenChange, url, title, en, profileId }: { open: boolean; onOpenChange: (o: boolean) => void; url: string; title: string; en: boolean; profileId?: string }) {
 const uiCopy = useUiCopy();

  const record = useRecordShare(), shared = () => { if (profileId) record({ profile_id: profileId }); };
  const [qr, setQr] = useState(""), [canShare, setCanShare] = useState(false);
  useEffect(() => { setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function"); }, []);
  useEffect(() => { if (!open) return; let live = true; void import("qrcode").then(m => m.toDataURL(url, { width: 320, margin: 2, errorCorrectionLevel: "M" })).then(d => { if (live) setQr(d); }).catch(() => undefined); return () => { live = false; }; }, [open, url]);
  async function copy() { try { await navigator.clipboard.writeText(url); shared(); toast.success(en ? uiCopy.u_4ddf6f1d3e : uiCopy.u_4ddf6f1d3e); } catch { toast.error(en ? uiCopy.u_bf11f851c8 : uiCopy.u_bf11f851c8); } }
  async function native() { try { await navigator.share({ title, url }); shared(); } catch { /* cancelled */ } }
  return <Sheet open={open} onOpenChange={onOpenChange}><SheetContent side="bottom" className="max-h-[90vh] overflow-y-auto">
    <SheetHeader><SheetTitle>{en ? uiCopy.u_d0a31243bb : uiCopy.u_d0a31243bb}</SheetTitle><SheetDescription className="truncate">{url}</SheetDescription></SheetHeader>
    <div className="mt-4 grid gap-3">
      <Button type="button" variant="outline" className="justify-start" onClick={copy}><Copy />{en ? uiCopy.u_8607e0cea5 : uiCopy.u_8607e0cea5}</Button>
      {canShare && <Button type="button" variant="outline" className="justify-start" onClick={native}><Share2 />{en ? uiCopy.u_7ab974dac2 : uiCopy.u_7ab974dac2}</Button>}
      {qr && <figure className="grid justify-items-center gap-2"><img src={qr} width={200} height={200} alt={en ? uiCopy.u_77e1d4a061 : uiCopy.u_77e1d4a061} /><Button asChild variant="ghost" size="sm"><a href={qr} download="mekong-world-qr.png" onClick={shared}><Download />{en ? uiCopy.u_a4f5f8cc1c : uiCopy.u_a4f5f8cc1c}</a></Button></figure>}
    </div>
  </SheetContent></Sheet>;
}
