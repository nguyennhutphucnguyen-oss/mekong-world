import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { getAdminAudit } from "@/lib/mekong/admin.functions";
import { useMekong } from "./context";
import { AdminPagination } from "./admin-pagination";
export function AdminAudit() {
  const { user, language } = useMekong();
  const en = language === "en";
  const [page, setPage] = useState(0);
  const [entity, setEntity] = useState<"all" | "member" | "posts" | "places" | "reports">("all");
  const fetchAudit = useServerFn(getAdminAudit);
  const query = useQuery({
    queryKey: ["private", "admin-audit", user?.id, page, entity],
    queryFn: () => fetchAudit({ data: { page, entity } }),
  });
  return (
    <>
      <div className="founder-filters">
        <select
          className="field-select"
          aria-label={en ? "Audit category" : "Loại nhật ký"}
          value={entity}
          onChange={(e) => {
            const value = e.target.value;
            if (
              value === "all" ||
              value === "member" ||
              value === "posts" ||
              value === "places" ||
              value === "reports"
            ) {
              setEntity(value);
              setPage(0);
            }
          }}
        >
          <option value="all">{en ? "All changes" : "Tất cả thay đổi"}</option>
          <option value="member">{en ? "Members & permissions" : "Thành viên & quyền"}</option>
          <option value="posts">{en ? "Community moderation" : "Kiểm duyệt cộng đồng"}</option>
          <option value="places">{en ? "Destinations" : "Điểm đến"}</option>
          <option value="reports">{en ? "Reports" : "Báo cáo"}</option>
        </select>
      </div>
      {query.isPending && (
        <p className="muted-note py-8">{en ? "Loading audit history…" : "Đang tải nhật ký…"}</p>
      )}
      {query.isError && (
        <div role="alert">
          <p>{en ? "Audit history could not be loaded." : "Không tải được nhật ký."}</p>
          <Button variant="outline" onClick={() => query.refetch()}>
            {en ? "Retry" : "Thử lại"}
          </Button>
        </div>
      )}
      {query.data?.logs.map((log) => (
        <article className="founder-audit-row" key={log.id}>
          <div>
            <span className="status-pill">{log.entity_type}</span>
            <h3>{log.action.replaceAll("_", " ")}</h3>
            <p>
              {en ? "Account" : "Tài khoản"}: {log.actor_id ?? "System"}
            </p>
            <p>
              {en ? "Record" : "Bản ghi"}: {log.entity_id}
            </p>
            <details>
              <summary>{en ? "Change details" : "Chi tiết thay đổi"}</summary>
              <pre>{JSON.stringify(log.details, null, 2)}</pre>
            </details>
          </div>
          <time dateTime={log.created_at}>
            {new Date(log.created_at).toLocaleString(en ? "en-GB" : "vi-VN")}
          </time>
        </article>
      ))}
      {query.data?.logs.length === 0 && (
        <p className="muted-note py-10">
          {en ? "No administrative changes recorded yet." : "Chưa có thay đổi quản trị."}
        </p>
      )}
      {query.data && (
        <AdminPagination
          page={page}
          total={query.data.total}
          onPage={setPage}
          pending={query.isFetching}
        />
      )}
    </>
  );
}
