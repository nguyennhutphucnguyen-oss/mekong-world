import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { getAdminAudit } from "@/lib/mekong/admin.functions";
import { useMekong } from "./context";
import { AdminPagination } from "./admin-pagination";
export function AdminAudit() {
 const uiCopy = useUiCopy();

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
          aria-label={en ? uiCopy.u_9f1ecce35b : uiCopy.u_9f1ecce35b}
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
          <option value="all">{en ? uiCopy.u_050b02eb94 : uiCopy.u_050b02eb94}</option>
          <option value="member">{en ? uiCopy.u_7e0b8b708c : uiCopy.u_7e0b8b708c}</option>
          <option value={"posts"}>{en ? uiCopy.u_1295192737 : uiCopy.u_1295192737}</option>
          <option value={"places"}>{en ? uiCopy.u_8dc001232f : uiCopy.u_8dc001232f}</option>
          <option value={"reports"}>{en ? uiCopy.u_7013ca8bfd : uiCopy.u_7013ca8bfd}</option>
        </select>
      </div>
      {query.isPending && (
        <p className="muted-note py-8">{en ? uiCopy.u_ebb4ad3499 : uiCopy.u_ebb4ad3499}</p>
      )}
      {query.isError && (
        <div role="alert">
          <p>{en ? uiCopy.u_71d8ec591e : uiCopy.u_71d8ec591e}</p>
          <Button variant="outline" onClick={() => query.refetch()}>
            {en ? uiCopy.u_e353f2f3d3 : uiCopy.u_e353f2f3d3}
          </Button>
        </div>
      )}
      {query.data?.logs.map((log) => (
        <article className="founder-audit-row" key={log.id}>
          <div>
            <span className="status-pill">{log.entity_type}</span>
            <h3>{log.action.replaceAll("_", " ")}</h3>
            <p>
              {en ? uiCopy.u_4a60abe525 : uiCopy.u_4a60abe525}: {log.actor_id ?? "System"}
            </p>
            <p>
              {en ? uiCopy.u_e97b776067 : uiCopy.u_e97b776067}: {log.entity_id}
            </p>
            <details>
              <summary>{en ? uiCopy.u_a13e220404 : uiCopy.u_a13e220404}</summary>
              <pre>{JSON.stringify(log.details, null, 2)}</pre>
            </details>
          </div>
          <time dateTime={log.created_at}>
            {new Date(log.created_at).toLocaleString(uiCopy.locale)}
          </time>
        </article>
      ))}
      {query.data?.logs.length === 0 && (
        <p className="muted-note py-10">
          {en ? uiCopy.u_7ff77b4b72 : uiCopy.u_7ff77b4b72}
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
