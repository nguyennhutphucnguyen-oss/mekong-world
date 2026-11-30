import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { Camera, Star, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useMekong } from "@/components/mekong/context";
import { createMoment } from "@/lib/mekong/data.functions";
import { momentSchema } from "@/lib/mekong/validation";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/mekong/content";
export const Route = createFileRoute("/create")({
  validateSearch: z.object({ place: z.string().optional(), name: z.string().optional() }),
  head: () =>
    pageHead(
      "Share a moment",
      "Contribute an authentic photo, travel story or local review to MEKONG WORLD.",
    ),
  component: Create,
});
function Create() {
  const { t, user, language, ready } = useMekong();
  const search = Route.useSearch();
  const [rating, setRating] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [outcome, setOutcome] = useState<{ status: string; reason: string } | null>(null);
  const fn = useServerFn(createMoment);
  const client = useQueryClient();
  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const mutation = useMutation({
    mutationFn: async (form: FormData) => {
      if (!user) throw new Error(t.authNeeded);
      const numeric = (key: string) => {
        const val = String(form.get(key) ?? "");
        return val ? Number(val) : null;
      };
      let path: string | null = null;
      let type: "image" | "video" | null = null;
      const values = momentSchema.parse({
        body: String(form.get("body") ?? ""),
        business_name: String(form.get("business") ?? ""),
        food_name: String(form.get("food") ?? ""),
        address: String(form.get("address") ?? ""),
        rating: rating || null,
        price_vnd: numeric("price"),
        visit_date: String(form.get("date") ?? "") || null,
        latitude: numeric("latitude"),
        longitude: numeric("longitude"),
        media_path: null,
        media_type: null,
        place_id: search.place ?? null,
        language,
        evidence: form.get("evidence") === "on",
      });
      if (file) {
        if (file.size > 20 * 1024 * 1024) throw new Error(t.photoNote);
        const mime = ["image/jpeg", "image/png", "image/webp", "video/mp4", "video/webm"];
        if (!mime.includes(file.type)) throw new Error("JPEG, PNG, WebP, MP4 or WebM required");
        const extensions: Record<string, string> = {
          "image/jpeg": "jpg",
          "image/png": "png",
          "image/webp": "webp",
          "video/mp4": "mp4",
          "video/webm": "webm",
        };
        path = `${user.id}/${crypto.randomUUID()}.${extensions[file.type]}`;
        type = file.type.startsWith("video/") ? "video" : "image";
        const upload = await supabase.storage
          .from("community-media")
          .upload(path, file, { contentType: file.type });
        if (upload.error) throw new Error(upload.error.message);
      }
      try {
        return await fn({ data: { ...values, media_path: path, media_type: type } });
      } catch (e) {
        if (path) await supabase.storage.from("community-media").remove([path]);
        throw e;
      }
    },
    onSuccess: (result) => {
      setOutcome(result);
      setSuccess(true);
      client.invalidateQueries({ queryKey: ["private"] });
      client.invalidateQueries({ queryKey: ["discovery"] });
      toast(result.status === "published" ? t.published : result.reason);
    },
    onError: (e) => setError(e.message),
  });
  if (!ready) return <div className="page-width py-16">{t.loading}</div>;
  if (!user)
    return (
      <div className="page-width">
        <div className="auth-layout">
          <Camera className="mx-auto text-primary mb-5" size={35} />
          <h1>{t.share}</h1>
          <p>{t.authNeeded}</p>
          <Button asChild className="w-full">
            <Link to="/auth">{t.signIn}</Link>
          </Button>
        </div>
      </div>
    );
  if (success)
    return (
      <div className="page-width">
        <div className="auth-layout">
          <CheckCircle2 className="mx-auto text-primary mb-5" size={40} />
          <h1>{outcome?.status === "published" ? t.published : outcome?.status === "hidden" ? (language === "en" ? "Not published" : "Chưa được đăng") : t.pending}</h1>
          <p>{outcome?.reason}</p>
          <Button asChild className="w-full">
            <Link to="/profile">{t.posts}</Link>
          </Button>
          <Button
            variant="ghost"
            className="w-full mt-2"
            onClick={() => {
              setSuccess(false);
              setFile(null);
              setRating(0);
            }}
          >
            {t.share}
          </Button>
        </div>
      </div>
    );
  return (
    <div className="page-width">
      <div className="form-layout">
        <div className="page-heading">
          <h1>{t.share}</h1>
          <p>{t.momentsCopy}</p>
        </div>
        <form
          className="form-panel"
          onSubmit={(e) => {
            e.preventDefault();
            setError("");
            mutation.mutate(new FormData(e.currentTarget));
          }}
        >
          <div className="field">
            <label htmlFor="body">{t.story}</label>
            <Textarea
              id="body"
              name="body"
              placeholder={t.body}
              minLength={10}
              maxLength={3000}
              rows={5}
              required
            />
          </div>
          <div className="upload-zone">
            <Camera size={27} />
            <label htmlFor="media">{file ? file.name : t.upload}</label>
            <input
              className="sr-only"
              type="file"
              id="media"
              accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            <small>{t.photoNote}</small>
            {preview &&
              (file?.type.startsWith("video") ? (
                <video src={preview} controls className="upload-preview" />
              ) : (
                <img src={preview} alt="Selected upload" className="upload-preview" />
              ))}
          </div>
          <div className="field-row mt-5">
            <div className="field">
              <label htmlFor="business">{t.business}</label>
              <Input
                id="business"
                name="business"
                maxLength={120}
                defaultValue={search.name ?? ""}
              />
            </div>
            <div className="field">
              <label htmlFor="food">{t.foodName}</label>
              <Input id="food" name="food" maxLength={120} />
            </div>
          </div>
          <div className="field">
            <label htmlFor="address">{t.address}</label>
            <Input id="address" name="address" maxLength={300} />
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="price">{t.price}</label>
              <Input id="price" name="price" type="number" min="0" max="2147483647" step="1" />
            </div>
            <div className="field">
              <label htmlFor="date">{t.date}</label>
              <Input
                id="date"
                name="date"
                type="date"
                max={new Date().toISOString().slice(0, 10)}
              />
            </div>
          </div>
          <div className="field">
            <label>{t.rating}</label>
            <div className="rating-control">
              {[1, 2, 3, 4, 5].map((n) => (
                <Button
                  type="button"
                  key={n}
                  variant="ghost"
                  size="icon"
                  className={n <= rating ? "filled" : ""}
                  onClick={() => setRating(n === rating ? 0 : n)}
                  aria-label={`${n} ${language === "en" ? "stars" : "sao"}`}
                  aria-pressed={n === rating}
                >
                  <Star />
                </Button>
              ))}
            </div>
          </div>
          <p className="muted-note mb-3">{t.coordinates}</p>
          <div className="field-row">
            <div className="field">
              <label htmlFor="latitude">{t.latitude}</label>
              <Input type="number" step="any" min="-90" max="90" id="latitude" name="latitude" />
            </div>
            <div className="field">
              <label htmlFor="longitude">{t.longitude}</label>
              <Input
                type="number"
                step="any"
                min="-180"
                max="180"
                id="longitude"
                name="longitude"
              />
            </div>
          </div>
          <label className="evidence-row">
            <input type="checkbox" name="evidence" required />
            {t.evidence}
          </label>
          <p className="muted-note">{t.pendingNote}</p>
          {error && (
            <p role="alert" className="form-errors">
              {error}
            </p>
          )}
          <Button className="w-full mt-5" disabled={mutation.isPending}>
            <Camera />
            {mutation.isPending ? (language === "en" ? "Checking safety…" : "Đang kiểm tra an toàn…") : t.post}
          </Button>
        </form>
      </div>
    </div>
  );
}
