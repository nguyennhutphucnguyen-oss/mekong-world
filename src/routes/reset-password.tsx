import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useMekong } from "@/components/mekong/context";
import { pageHead } from "@/lib/mekong/content";
export const Route = createFileRoute("/reset-password")({
  head: () =>
    pageHead("Reset your password", "Securely set a new password for your MEKONG WORLD account."),
  component: Reset,
});
function Reset() {
  const { t, language } = useMekong();
  const [recovery, setRecovery] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (window.location.hash.includes("type=recovery")) setRecovery(true);
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
    });
    return () => subscription.unsubscribe();
  }, []);
  async function submit(form: FormData) {
    setBusy(true);
    try {
      if (!recovery)
        throw new Error(
          language === "en"
            ? "Open this page using the reset link in your email."
            : "Mở trang này bằng liên kết đặt lại trong email.",
        );
      const password = z.string().min(8).max(128).parse(form.get("password"));
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setMessage(language === "en" ? "Password updated." : "Đã cập nhật mật khẩu.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Unable to update password");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="page-width">
      <div className="auth-layout">
        <h1>{t.reset}</h1>
        <form
          className="form-panel"
          onSubmit={(e) => {
            e.preventDefault();
            submit(new FormData(e.currentTarget));
          }}
        >
          <div className="field">
            <label htmlFor="new-password">{t.newPassword}</label>
            <Input
              id="new-password"
              name="password"
              type="password"
              minLength={8}
              maxLength={128}
              required
            />
          </div>
          <Button className="w-full" disabled={busy}>
            {t.updatePassword}
          </Button>
          {message && (
            <p role="status" className="muted-note mt-4">
              {message}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
