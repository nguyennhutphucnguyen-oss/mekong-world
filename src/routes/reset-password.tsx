import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useMekong } from "@/components/mekong/context";
import { pageHead } from "@/lib/mekong/content";
export const Route = createFileRoute("/reset-password")({
  head: () =>
    pageHead("Recover account access", "Recover your MEKONG WORLD account with a secure email link, without entering a password or verification code."),
  component: Reset,
});
function Reset() {
  const { t, language, user, ready } = useMekong();
  return (
    <div className="page-width">
      <div className="auth-layout">
        <h1>{language === "en" ? "Recover account access" : "Khôi phục truy cập tài khoản"}</h1>
        <p role="status">{!ready ? t.loading : user ? (language === "en" ? "Your account session is available. No password change is required." : "Phiên tài khoản đã sẵn sàng. Không cần đổi mật khẩu.") : (language === "en" ? "Use a secure email sign-in link. No password or code is collected here." : "Dùng liên kết đăng nhập email an toàn. Không thu thập mật khẩu hay mã tại đây.")}</p>
        <Button asChild className="w-full" disabled={!ready}><Link to={user ? "/profile" : "/auth"}>{user ? t.profile : t.signIn}</Link></Button>
      </div>
    </div>
  );
}
