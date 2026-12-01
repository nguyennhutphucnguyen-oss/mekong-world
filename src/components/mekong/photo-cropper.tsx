import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
async function cropToBlob(src: string, area: Area, width: number): Promise<Blob> {
  const img = new Image();
  img.src = src;
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = Math.round((width * area.height) / area.width);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error(UI_COPY.en.u_b963f1da07);
  ctx.drawImage(img, area.x, area.y, area.width, area.height, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error(UI_COPY.en.u_69d0e41ba1))), "image/jpeg", 0.88),
  );
}
export function PhotoCropper({
  src,
  aspect,
  title,
  saveLabel,
  busy,
  onCancel,
  onSave,
}: {
  src: string;
  aspect: number;
  title: string;
  saveLabel: string;
  busy: boolean;
  onCancel: () => void;
  onSave: (blob: Blob) => void;
}) {
 const uiCopy = useUiCopy();

  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  return (
    <Dialog open onOpenChange={(o) => !o && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className="crop-area">
          <Cropper
            image={src}
            crop={crop}
            zoom={zoom}
            aspect={aspect}
            cropShape={aspect === 1 ? "round" : "rect"}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={(_, px) => setArea(px)}
          />
        </div>
        <input
          type="range"
          min={1}
          max={3}
          step={0.05}
          value={zoom}
          aria-label={uiCopy.u_8dc55c3d59}
          onChange={(e) => setZoom(Number(e.target.value))}
          className="w-full accent-[var(--primary)]"
        />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onCancel}>
            ✕
          </Button>
          <Button
            disabled={!area || busy}
            onClick={async () => area && onSave(await cropToBlob(src, area, aspect === 1 ? 512 : 1500))}
          >
            {saveLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
