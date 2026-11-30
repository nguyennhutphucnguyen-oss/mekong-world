import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useMekong } from "@/components/mekong/context";
import { getAdminRecords } from "@/lib/mekong/admin.functions";
import { AdminPagination } from "./admin-pagination";
import { moderateMoment, resolveReport, updatePlace } from "@/lib/mekong/data.functions";
import { MomentMedia } from "@/components/mekong/media";
import { AdminCommunityReviews, ReviewActions } from "./admin-community-reviews";
import { setRewardEligibility } from "@/lib/mekong/moderation.functions";
import { readProvenance, postingRewardAllowed } from "@/lib/mekong/gallery-validation";
import { recheckPostMedia } from "@/lib/mekong/media-trust.functions";
import { MediaEvidenceActions } from "./admin-media-trust";
export function AdminModeration({ module, galleryOnly = false, forumOnly = false }: { module: "posts" | "media" | "reports" | "places"; galleryOnly?: boolean; forumOnly?: boolean }) {
  const { t, user, language } = useMekong();
  const tab = module === "media" ? "posts" : module;
  const [page, setPage] = useState(0);
  const [filter, setFilter] = useState<
    "all" | "pending" | "published" | "hidden" | "open" | "resolved"
  >(module === "reports" ? "open" : module === "places" ? "all" : "pending");
  const fetchRecords = useServerFn(getAdminRecords);
  const [editing, setEditing] = useState<string | null>(null);
  const client = useQueryClient();
  const moderate = useServerFn(moderateMoment);
  const resolve = useServerFn(resolveReport);
  const placeFn = useServerFn(updatePlace);
  const rewardFn = useServerFn(setRewardEligibility);
  const checkFn = useServerFn(recheckPostMedia);
  const recheck = useMutation({mutationFn:(id:string)=>checkFn({data:{id,retry:true}}),onSuccess:()=>client.invalidateQueries(),onError:e=>toast.error(e.message)});
  const reward = useMutation({ mutationFn: ({ id, eligible }: { id: string; eligible: boolean }) => rewardFn({ data: { id, eligible } }), onSuccess: () => client.invalidateQueries(), onError: (e) => toast.error(e.message) });
  const query = useQuery({
    queryKey: ["private", "admin-records", user?.id, module, page, filter, galleryOnly, forumOnly],
    queryFn: () => fetchRecords({ data: { page, module, filter, galleryOnly, forumOnly } }),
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
  return (
    <div>
      {module !== "places" && (
        <div className="founder-filters">
          <select
            className="field-select"
            aria-label={language === "en" ? "Moderation status" : "Trạng thái kiểm duyệt"}
            value={filter}
            onChange={(e) => {
              const value = e.target.value;
              if (
                value === "all" ||
                value === "pending" ||
                value === "published" ||
                value === "hidden" ||
                value === "open" ||
                value === "resolved"
              ) {
                setFilter(value);
                setPage(0);
              }
            }}
          >
            <option value="all">{language === "en" ? "All records" : "Tất cả"}</option>
            {module === "reports" ? (
              <>
                <option value="open">{language === "en" ? "Open reports" : "Báo cáo mở"}</option>
                <option value="resolved">
                  {language === "en" ? "Resolved reports" : "Đã xử lý"}
                </option>
              </>
            ) : (
              <>
                <option value="pending">{t.pending}</option>
                <option value="published">{t.published}</option>
                <option value="hidden">{t.hidden}</option>
              </>
            )}
          </select>
        </div>
      )}
      {query.isError && (
        <div role="alert">
          <p>{query.error.message}</p>
          <Button variant="outline" onClick={() => query.refetch()}>
            {language === "en" ? "Retry" : "Thử lại"}
          </Button>
        </div>
      )}
      {query.isPending && <p>{t.loading}</p>}
      {tab === "posts" &&
        query.data?.posts.map((post) => (
          <div className="admin-row" key={post.id}>
            <div>
              <small>
                {post.profiles?.username} · {post.status}
              </small>
              <p className="mt-2">{post.body}</p>
              <p className="muted-note">{post.moderation_decision} · {post.moderation_reason}</p>
              {(post.media_path || post.attachments !== null) && <small>{language === "en" ? "Media checks" : "Kiểm tra media"}: {post.media_review_state}</small>}
              {post.is_gallery || post.forum_country ? <small>{post.forum_country} · {readProvenance(post.photo_provenance)?.province} · {readProvenance(post.photo_provenance)?.credit} · {readProvenance(post.photo_provenance)?.license}</small> : <small>{post.business_name} · {post.rating ?? "—"}/5</small>}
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
              {post.status === "published" && <label className="evidence-row"><input type="checkbox" checked={post.reward_eligible} disabled={reward.isPending || !postingRewardAllowed(post)} onChange={(e) => reward.mutate({ id: post.id, eligible: e.target.checked })} />{postingRewardAllowed(post) ? (language === "en" ? "Reward eligible" : "Đủ điều kiện điểm") : (language === "en" ? "Sourced photo · no posting Points" : "Ảnh nguồn ngoài · không có Điểm đăng ảnh")}</label>}
              <Button
                size="sm"
                disabled={mutation.isPending || post.status === "published" || (!!post.media_path && post.media_review_state !== "approved") || (!!post.forum_country && !!post.media_path && !post.forum_media_checked)}
                onClick={() => mutation.mutate({ id: post.id, status: "published" })}
              >
                {t.approve}
              </Button>
              {post.status === "pending" && <Button size="sm" variant="outline" disabled={recheck.isPending} onClick={()=>{if(window.confirm(language === "en" ? "Run media checks? This may use existing Lovable AI credits." : "Chạy kiểm tra media? Có thể dùng tín dụng Lovable AI hiện có."))recheck.mutate(post.id);}}>{language === "en" ? "Check media" : "Kiểm tra media"}</Button>}
              {post.media_path && <MediaEvidenceActions id={post.id}/>}
              <Button
                size="sm"
                variant="outline"
                disabled={mutation.isPending || post.status === "hidden"}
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
              {report.comment_id && <><small>{language === "en" ? "Reported comment" : "Bình luận bị báo cáo"}</small><p>{report.comments?.body}</p></>}
              <small>
                {report.resolved
                  ? language === "en"
                    ? "Resolved"
                    : "Đã xử lý"
                  : language === "en"
                    ? "Open"
                    : "Chưa xử lý"}{" "}
                · {new Date(report.created_at).toLocaleDateString()}
              </small>
              <p className="mt-3">{report.posts?.business_name}</p>
              <p>{report.posts?.body}</p>
              {report.comment_id && <ReviewActions kind="comment" id={report.comment_id} />}
            </div>
            <Button
              size="sm"
              disabled={reportMutation.isPending || report.resolved}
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
      {query.data && (
        <AdminPagination
          page={page}
          total={query.data.total}
          onPage={setPage}
          pending={query.isFetching}
        />
      )}
      {!galleryOnly && !forumOnly && (module === "posts" || module === "reports") && <AdminCommunityReviews />}
    </div>
  );
}
