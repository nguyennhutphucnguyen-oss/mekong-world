import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useMekong, usePrivateData } from "@/components/mekong/context";
import { supabase } from "@/integrations/supabase/client";
import { moderateMoment, resolveReport, updatePlace } from "@/lib/mekong/data.functions";
import { MomentMedia } from "@/components/mekong/media";
import { pageHead } from "@/lib/mekong/content";
export const Route = createFileRoute("/admin")({
  head: () =>
    pageHead(
      "Administration",
      "Secure community moderation and destination management for MEKONG WORLD.",
    ),
  component: Admin,
});
function Admin() {
  const { t, user, language } = useMekong();
  const privateData = usePrivateData();
  const [tab, setTab] = useState("posts");
  const [editing, setEditing] = useState<string | null>(null);
  const client = useQueryClient();
  const moderate = useServerFn(moderateMoment);
  const resolve = useServerFn(resolveReport);
  const placeFn = useServerFn(updatePlace);
  const query = useQuery({
    queryKey: ["private", "admin", user?.id],
    enabled: privateData.data?.isAdmin === true,
    queryFn: async () => {
      const [posts, reports, places, profiles] = await Promise.all([
        supabase
          .from("posts")
          .select("*,profiles!posts_user_id_fkey(username)")
          .order("created_at", { ascending: false })
          .limit(100),
        supabase
          .from("reports")
          .select("*")
          .eq("resolved", false)
          .order("created_at", { ascending: false })
          .limit(100),
        supabase.from("places").select("*").order("name").limit(100),
        supabase.from("profiles").select("*").order("username").limit(100),
      ]);
      for (const result of [posts, reports, places, profiles])
        if (result.error) throw new Error(result.error.message);
      return {
        posts: posts.data ?? [],
        reports: reports.data ?? [],
        places: places.data ?? [],
        profiles: profiles.data ?? [],
      };
    },
  });
  const mutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "published" | "hidden" }) =>
      moderate({ data: { id, status } }),
    onSuccess: () => {
      client.invalidateQueries();
      toast.success(language === "en" ? "Moderation updated" : "Đã cập nhật kiểm duyệt");
    },
    onError: (e) => toast.error(e.message),
  });
  const reportMutation = useMutation({
    mutationFn: (id: string) => resolve({ data: id }),
    onSuccess: () => client.invalidateQueries(),
    onError: (e) => toast.error(e.message),
  });
  const placeMutation = useMutation({
    mutationFn: (form: FormData) =>
      placeFn({
        data: {
          id: String(form.get("id")),
          name: String(form.get("name")),
          name_vi: String(form.get("name_vi")),
          address: String(form.get("address")),
          description: String(form.get("description")),
          opening_hours: String(form.get("opening_hours")),
          contact: String(form.get("contact")),
          featured: form.get("featured") === "on",
        },
      }),
    onSuccess: () => {
      setEditing(null);
      client.invalidateQueries();
    },
    onError: (e) => toast.error(e.message),
  });
  if (!user)
    return (
      <div className="page-width py-16">
        <h1 className="section-title">{t.admin}</h1>
        <p className="muted-note my-4">
          {language === "en"
            ? "Sign in with your owner account."
            : "Đăng nhập bằng tài khoản chủ sở hữu."}
        </p>
        <Button asChild>
          <Link to="/auth">{t.signIn}</Link>
        </Button>
      </div>
    );
  if (privateData.isPending) return <div className="page-width py-16">{t.loading}</div>;
  if (!privateData.data?.isAdmin)
    return (
      <div className="page-width py-16">
        <h1 className="section-title">
          {language === "en" ? "Owner access required" : "Cần quyền chủ sở hữu"}
        </h1>
        <p className="muted-note mt-4">
          {language === "en"
            ? "Your signed-in account does not have moderation permissions."
            : "Tài khoản của bạn không có quyền kiểm duyệt."}
        </p>
      </div>
    );
  return (
    <div className="page-width">
      <div className="page-heading">
        <h1>{t.admin}</h1>
        <p>
          {language === "en"
            ? "Community content and local discovery."
            : "Nội dung cộng đồng và khám phá địa phương."}
        </p>
      </div>
      <div className="admin-tabs">
        {["posts", "reports", "places", "users"].map((key) => (
          <Button
            key={key}
            variant={tab === key ? "secondary" : "ghost"}
            onClick={() => setTab(key)}
          >
            {key === "posts"
              ? t.moderation
              : key === "reports"
                ? t.reports
                : key === "places"
                  ? t.list
                  : language === "en"
                    ? "Members"
                    : "Thành viên"}
          </Button>
        ))}
      </div>
      {query.isError && <p role="alert">{query.error.message}</p>}
      {query.isPending && <p>{t.loading}</p>}
      {tab === "posts" &&
        query.data?.posts.map((post) => (
          <div className="admin-row" key={post.id}>
            <div>
              <small>
                {post.profiles?.username} · {post.status}
              </small>
              <p className="mt-2">{post.body}</p>
              <small>
                {post.business_name} · {post.rating ?? "—"}/5
              </small>
              <div className="admin-media">
                <MomentMedia
                  postId={post.id}
                  path={post.media_path}
                  type={post.media_type}
                  alt={post.business_name || "Moment awaiting review"}
                />
              </div>
            </div>
            <div className="admin-row-actions">
              <Button
                size="sm"
                disabled={mutation.isPending}
                onClick={() => mutation.mutate({ id: post.id, status: "published" })}
              >
                {t.approve}
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={mutation.isPending}
                onClick={() => mutation.mutate({ id: post.id, status: "hidden" })}
              >
                {t.hide}
              </Button>
            </div>
          </div>
        ))}
      {tab === "posts" && query.data?.posts.length === 0 && (
        <p className="muted-note py-12">{t.noPosts}</p>
      )}
      {tab === "reports" &&
        query.data?.reports.map((report) => (
          <div className="admin-row" key={report.id}>
            <div>
              <p>{report.reason}</p>
              <small>{report.post_id}</small>
            </div>
            <Button
              size="sm"
              disabled={reportMutation.isPending}
              onClick={() => reportMutation.mutate(report.id)}
            >
              {t.resolve}
            </Button>
          </div>
        ))}
      {tab === "reports" && query.data?.reports.length === 0 && (
        <p className="muted-note py-12">
          {language === "en" ? "No open reports." : "Không có báo cáo chưa xử lý."}
        </p>
      )}
      {tab === "places" &&
        query.data?.places.map((place) => (
          <div className="admin-row" key={place.id}>
            {editing === place.id ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  placeMutation.mutate(new FormData(e.currentTarget));
                }}
              >
                <input type="hidden" name="id" value={place.id} />
                {(["name", "name_vi", "address", "opening_hours", "contact"] as const).map(
                  (key) => (
                    <div className="field" key={key}>
                      <label>
                        {language === "en"
                          ? key.replaceAll("_", " ")
                          : {
                              name: "Tên tiếng Anh",
                              name_vi: "Tên tiếng Việt",
                              address: "Địa chỉ",
                              opening_hours: "Giờ mở cửa",
                              contact: "Liên hệ",
                            }[key]}
                      </label>
                      <Input
                        name={key}
                        aria-label={key}
                        defaultValue={place[key]}
                        maxLength={key === "name" || key === "name_vi" ? 120 : 200}
                      />
                    </div>
                  ),
                )}
                <div className="field">
                  <label>{language === "en" ? "Description" : "Mô tả"}</label>
                  <Textarea name="description" defaultValue={place.description} maxLength={3000} />
                </div>
                <label className="evidence-row">
                  <input type="checkbox" name="featured" defaultChecked={place.featured} />
                  {language === "en" ? "Featured" : "Nổi bật"}
                </label>
                <Button disabled={placeMutation.isPending}>
                  {language === "en" ? "Save changes" : "Lưu thay đổi"}
                </Button>
              </form>
            ) : (
              <div>
                <p>{place.name}</p>
                <small>
                  {place.category} · {place.is_demo ? t.demo : t.communityListed}
                </small>
              </div>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditing(editing === place.id ? null : place.id)}
            >
              {language === "en" ? "Edit" : "Sửa"}
            </Button>
          </div>
        ))}
      {tab === "users" &&
        query.data?.profiles.map((profile) => (
          <div className="admin-row" key={profile.id}>
            <div>
              <p>{profile.username}</p>
              <small>
                {profile.country} · {profile.language}
              </small>
            </div>
          </div>
        ))}
      <p className="muted-note py-8">
        {language === "en"
          ? "MVP administration: moments, reports, destination details and member directory. Account suspension, events, banners, region management and analytics are not yet implemented."
          : "Quản trị MVP: khoảnh khắc, báo cáo, chi tiết địa điểm và danh sách thành viên. Khóa tài khoản, sự kiện, banner, khu vực và phân tích chưa được triển khai."}
      </p>
    </div>
  );
}
