import { useEffect } from "react";
import { useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { reportLovableError } from "@/lib/lovable-error-reporting";

export function RouteError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  useEffect(() => {
    console.error("MEKONG WORLD page error", error);
    reportLovableError(error, { boundary: "mekong_route_error" });
  }, [error]);
  return <div className="flex min-h-screen items-center justify-center bg-background px-4">
    <div className="max-w-md text-center" role="alert">
      <h1 className="text-xl font-semibold text-foreground">Chưa thể tải trang</h1>
      <p className="mt-2 text-sm text-muted-foreground">Đã xảy ra sự cố. Vui lòng thử lại sau ít phút.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Button onClick={async () => { await router.invalidate(); reset(); }}>Thử lại</Button>
        <Button variant="outline" asChild><a href="/">Về trang chủ</a></Button>
      </div>
    </div>
  </div>;
}