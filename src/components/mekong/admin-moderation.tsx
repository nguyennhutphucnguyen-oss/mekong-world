import { MemberIdentity } from "./identity-badge";
import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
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
 const uiCopy = useUiCopy();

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
      toast.success(language === "en" ? uiCopy.u_0eb6091b1e : uiCopy.u_0eb6091b1e);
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
            aria-label={language === "en" ? uiCopy.u_d4f977214a : uiCopy.u_d4f977214a}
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
            <option value="all">{language === "en" ? uiCopy.u_f7a578dcbd : uiCopy.u_f7a578dcbd}</option>
            {module === "reports" ? (
              <>
                <option value="open">{language === "en" ? uiCopy.u_c107a02466 : uiCopy.u_c107a02466}</option>
                <option value="resolved">
                  {language === "en" ? uiCopy.u_500a2314e8 : uiCopy.u_500a2314e8}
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
            {language === "en" ? uiCopy.u_e353f2f3d3 : uiCopy.u_e353f2f3d3}
          </Button>
        </div>
      )}
      {query.isPending && <p>{t.loading}</p>}
      {tab === "posts" &&
        query.data?.posts.map((post) => (
          <div className="admin-row" key={post.id}>
            <div>
              <small>
                <MemberIdentity name={post.profiles?.username} userId={post.user_id}/> · {post.status}
              </small>
              <p className="mt-2">{post.body}</p>
              <p className="muted-note">{post.moderation_decision} · {post.moderation_reason}</p>
              {(post.media_path || post.attachments !== null) && <small>{language === "en" ? uiCopy.u_09e750dc28 : uiCopy.u_09e750dc28}: {post.media_review_state}</small>}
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
              {post.status === "published" && <label className="evidence-row"><input type="checkbox" checked={post.reward_eligible} disabled={reward.isPending || !postingRewardAllowed(post)} onChange={(e) => reward.mutate({ id: post.id, eligible: e.target.checked })} />{postingRewardAllowed(post) ? (language === "en" ? uiCopy.u_94e9d57ff6 : uiCopy.u_94e9d57ff6) : (language === "en" ? uiCopy.u_7de92d554f : uiCopy.u_7de92d554f)}</label>}
              <Button
                size="sm"
                disabled={mutation.isPending || post.status === "published" || (!!post.media_path && post.media_review_state !== "approved") || (!!post.forum_country && !!post.media_path && !post.forum_media_checked)}
                onClick={() => mutation.mutate({ id: post.id, status: "published" })}
              >
                {t.approve}
              </Button>
              {post.status === "pending" && <Button size="sm" variant="outline" disabled={recheck.isPending} onClick={()=>{if(window.confirm(language === "en" ? uiCopy.u_d04a621f70 : uiCopy.u_d04a621f70))recheck.mutate(post.id);}}>{language === "en" ? uiCopy.u_09e750dc28 : uiCopy.u_09e750dc28}</Button>}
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
              {report.comment_id && <><small>{language === "en" ? uiCopy.u_acea7a8319 : uiCopy.u_acea7a8319}</small><p>{report.comments?.body}</p></>}
              <small>
                {report.resolved
                  ? language === "en"
                    ? uiCopy.u_500a2314e8
                    : uiCopy.u_500a2314e8
                  : language === "en"
                    ? uiCopy.u_e154cdaaea
                    : uiCopy.u_e154cdaaea}{" "}
                · {new Date(report.created_at).toLocaleDateString(uiCopy.locale)}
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
          {language === "en" ? uiCopy.u_e0c80dc7d6 : uiCopy.u_e0c80dc7d6}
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
                              name: uiCopy.u_cc08b1cc73,
                              name_vi: uiCopy.u_8e6d8b4631,
                              address: uiCopy.u_7267927b61,
                              opening_hours: uiCopy.u_be5eb8d380,
                              contact: uiCopy.u_603522f107,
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
                  <label>{language === "en" ? uiCopy.u_7ee34367c0 : uiCopy.u_7ee34367c0}</label>
                  <Textarea name="description" defaultValue={place.description} maxLength={3000} />
                </div>
                <label className="evidence-row">
                  <input type="checkbox" name="featured" defaultChecked={place.featured} />
                  {language === "en" ? uiCopy.u_a1ac80082f : uiCopy.u_a1ac80082f}
                </label>
                <Button disabled={placeMutation.isPending}>
                  {language === "en" ? uiCopy.u_c05f72bd8c : uiCopy.u_c05f72bd8c}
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
              {language === "en" ? uiCopy.u_0963749f2c : uiCopy.u_0963749f2c}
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
