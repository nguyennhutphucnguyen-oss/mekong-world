import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { FounderFlowMusic } from "./founder-flow-music";
import { OwnerTestnet } from "./owner-testnet";
import { AdminUploadControls } from "@/components/mekong/admin-upload-controls";
import { AdminTravelReferences } from "@/components/mekong/admin-travel-references";
import { AdminSafety } from "@/components/mekong/admin-safety";
import { AdminRatingReviews } from "@/components/mekong/admin-rating-reviews";
import { FraudReviews } from "@/components/mekong/fraud-reviews";
import { AdminCheckins } from "@/components/mekong/admin-checkins";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowUpRight,
  RefreshCw,
  ShieldCheck,
  LockKeyhole,
  Clock3,
  Users,
  MapPin,
  MessageSquare,
  Flag,
  Image,
  ChevronRight,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMekong, usePrivateData } from "@/components/mekong/context";
import { AdminUsers } from "@/components/mekong/admin-users";
import { AdminModeration } from "@/components/mekong/admin-moderation";
import { AdminChatReports } from "@/components/mekong/admin-chat-reports";
import { AdminAudit } from "@/components/mekong/admin-audit";
import { AdminMediaTrust } from "@/components/mekong/admin-media-trust";
import { AdminPlaces } from "@/components/mekong/admin-places";
import { AdminBusinessQueue } from "@/components/mekong/admin-business-queue";
import { AdminPiRevenue } from "@/components/mekong/admin-pi-revenue";
import { AdminTaxonomy } from "@/components/mekong/admin-taxonomy";
import { AdminPassport } from "@/components/mekong/admin-passport";
import { AdminRewards } from "@/components/mekong/admin-rewards";
import { adminModules, adminGroups, type AdminModuleId } from "@/components/mekong/admin-modules";
import { FounderConsole, type ConsoleSection } from "@/components/mekong/founder-console";
import { getAdminOverview } from "@/lib/mekong/admin.functions";
import { LANGUAGES } from "@/lib/mekong/languages";
export default function AdminWorkspace() {
 const uiCopy = useUiCopy();

  const { user, ready, language } = useMekong();
  const en = language === "en";
  const privateData = usePrivateData();
  const [module, setModule] = useState<AdminModuleId>("overview");
  const fetchOverview = useServerFn(getAdminOverview);
  const overview = useQuery({
    queryKey: ["private", "admin-overview", user?.id],
    enabled: privateData.data?.isAdmin === true,
    queryFn: () => fetchOverview(),
    staleTime: 15_000,
  });
  const founderView = overview.data?.isFounder === true;
  const modules = adminModules.filter((item) => !("founderOnly" in item) || founderView);
  const current = modules.find((item) => item.id === module) ?? modules.find((item) => item.id === "overview") ?? adminModules[0];
  const consoleOf: Partial<Record<AdminModuleId, ConsoleSection>> = { "user-insights": "users", "content-insights": "content", "business-insights": "business", "travel-ai": "travel", revenue: "revenue", system: "system" };
  function statusLabel(status: string) {
    return status === "upcoming"
      ? en
        ? uiCopy.u_f3d1cbaa64
        : uiCopy.u_f3d1cbaa64
      : status === "disabled"
        ? en
          ? uiCopy.u_e149b2f3ed
          : uiCopy.u_e149b2f3ed
        : status === "readonly"
          ? en
            ? uiCopy.u_dd27363cc2
            : uiCopy.u_dd27363cc2
          : en
            ? uiCopy.u_ad939f0450
            : uiCopy.u_ad939f0450;
  }
  if (!ready || (user && privateData.isPending))
    return (
      <div className="page-width py-16" aria-busy="true">
        {en ? uiCopy.u_5a6b61f508 : uiCopy.u_5a6b61f508}
      </div>
    );
  if (!user)
    return (
      <div className="page-width py-16">
        <LockKeyhole className="text-primary mb-4" />
        <h1 className="section-title">
          {en ? uiCopy.u_4930f48a95 : uiCopy.u_4930f48a95}
        </h1>
        <p className="muted-note my-4">
          {en
            ? uiCopy.u_7fd35a2f6e
            : uiCopy.u_7fd35a2f6e}
        </p>
        <Button asChild>
          <Link to="/auth">{en ? uiCopy.u_1d5caf099f : uiCopy.u_1d5caf099f}</Link>
        </Button>
      </div>
    );
  if (privateData.isError)
    return (
      <div className="page-width py-16" role="alert">
        <h1 className="section-title">
          {en ? uiCopy.u_88cf0a9ec0 : uiCopy.u_88cf0a9ec0}
        </h1>
        <Button className="mt-4" variant="outline" onClick={() => privateData.refetch()}>
          {en ? uiCopy.u_e353f2f3d3 : uiCopy.u_e353f2f3d3}
        </Button>
      </div>
    );
  if (!privateData.data?.isAdmin)
    return (
      <div className="page-width py-16">
        <ShieldCheck className="text-primary mb-4" />
        <h1 className="section-title">
          {en ? uiCopy.u_247ea9d911 : uiCopy.u_247ea9d911}
        </h1>
        <p className="muted-note mt-4">
          {en
            ? uiCopy.u_d66bc9426d
            : uiCopy.u_d66bc9426d}
        </p>
      </div>
    );
  if (overview.isError)
    return (
      <div className="page-width py-16" role="alert">
        <h1 className="section-title">
          {en ? uiCopy.u_c82edeba06 : uiCopy.u_c82edeba06}
        </h1>
        <p className="muted-note my-4">
          {en
            ? uiCopy.u_240bfcd567
            : uiCopy.u_240bfcd567}
        </p>
        <Button
          variant="outline"
          onClick={() => {
            privateData.refetch();
            overview.refetch();
          }}
        >
          {en ? uiCopy.u_e353f2f3d3 : uiCopy.u_e353f2f3d3}
        </Button>
      </div>
    );
  const data = overview.data;
  return (
    <div className="founder-shell">
      <aside className="founder-sidebar">
        <div className="founder-sidebar-brand">
          <ShieldCheck />
          <div>
            <strong>{uiCopy.u_ad6016449d}</strong>
            <small>{en ? uiCopy.u_84a1598177 : uiCopy.u_84a1598177}</small>
          </div>
        </div>
        <nav aria-label={en ? uiCopy.u_ac55e53ed7 : uiCopy.u_ac55e53ed7}>
          {adminGroups.map((group) => (
            <div className="founder-nav-group" key={group.id}>
              <h2>{group[language]}</h2>
              {modules
                .filter((item) => item.group === group.id)
                .map((item) => (
                  <Button
                    variant="ghost"
                    className={`founder-nav-item ${module === item.id ? "founder-nav-active" : ""}`}
                    aria-current={module === item.id ? "page" : undefined}
                    onClick={() => setModule(item.id)}
                    key={item.id}
                  >
                    <item.icon size={17} />
                    <span>{item[language]}</span>
                    {item.status === "upcoming" ? (
                      <Clock3 size={12} aria-label={statusLabel(item.status)} />
                    ) : item.status === "disabled" ? (
                      <LockKeyhole size={12} aria-label={statusLabel(item.status)} />
                    ) : null}
                  </Button>
                ))}
            </div>
          ))}
        </nav>
        <div className="founder-sidebar-footer">
          <LockKeyhole size={14} />
          {en ? uiCopy.u_b724395141 : uiCopy.u_b724395141}
        </div>
      </aside>
      <main className="founder-main">
        <header className="founder-heading">
          <div>
            <p className="founder-eyebrow">
              {en ? uiCopy.u_11f585dac5 : uiCopy.u_11f585dac5}
            </p>
            <h1>{current[language]}</h1>
          </div>
          <div className="founder-heading-actions">
            <span className="status-pill">
              <ShieldCheck size={13} />
              {data?.isFounder
                ? en
                  ? uiCopy.u_da2f12bafc
                  : uiCopy.u_da2f12bafc
                : en
                  ? uiCopy.u_2aeb825cbf
                  : uiCopy.u_2aeb825cbf}
            </span>
            <Button
              size="icon"
              variant="outline"
              aria-label={en ? uiCopy.u_21e8ac25ee : uiCopy.u_21e8ac25ee}
              title={en ? uiCopy.u_61b0561227 : uiCopy.u_61b0561227}
              disabled={overview.isFetching}
              onClick={() => overview.refetch()}
            >
              <RefreshCw className={overview.isFetching ? "animate-spin" : ""} />
            </Button>
            <Button asChild variant="outline" className="founder-view-site">
              <Link to="/">
                {en ? "View site" : "Xem trang"}
                <ArrowUpRight />
              </Link>
            </Button>
          </div>
        </header>
        <div className="founder-mobile-nav">
          <div className="founder-group-tabs" role="group" aria-label={en ? uiCopy.u_ce7eab0a1e : uiCopy.u_ce7eab0a1e}>
            {adminGroups.filter((g) => modules.some((m) => m.group === g.id)).map((g) => (
              <button key={g.id} type="button" aria-pressed={current.group === g.id} onClick={() => { const first = modules.find((m) => m.group === g.id); if (first) setModule(first.id); }}>{g[language]}</button>
            ))}
          </div>
          <label htmlFor="management-module">{en ? uiCopy.u_ac55e53ed7 : uiCopy.u_ac55e53ed7}</label>
          <select
            className="field-select"
            id="management-module"
            value={module}
            onChange={(e) => {
              const selected = adminModules.find((item) => item.id === e.target.value);
              if (selected) setModule(selected.id);
            }}
          >
            {modules.filter((item) => item.group === current.group).map((item) => (
              <option key={item.id} value={item.id}>
                {item[language]}
                {item.status !== "live" ? ` · ${statusLabel(item.status)}` : ""}
              </option>
            ))}
          </select>
        </div>
        <div className="founder-module-meta">
          <span className={`founder-module-status founder-module-${current.status}`}>
            {statusLabel(current.status)}
          </span>
          <span>{en ? uiCopy.u_d86c44b0f7 : uiCopy.u_d86c44b0f7}</span>
        </div>
        {!data && (
          <p className="muted-note py-10" aria-busy="true">
            {en ? uiCopy.u_e6b5848548 : uiCopy.u_e6b5848548}
          </p>
        )}
        {data && (
          <>
            {module === "testnet" && data.isFounder && <OwnerTestnet/>}
            {module === "overview" && data.isFounder && <FounderConsole section="overview" go={setModule} />}
            {consoleOf[module] && data.isFounder && <FounderConsole key={module} section={consoleOf[module] ?? "overview"} go={setModule} />}
            {((module === "overview" && !data.isFounder) || module === "analytics") && (
              <>
                <div className="founder-stats">
                  {[
                    {
                      label: en ? uiCopy.u_cd264c4a8f : uiCopy.u_cd264c4a8f,
                      value: data.members,
                      icon: Users,
                      target: "users" as const,
                      tone: "primary",
                    },
                    {
                      label: en ? uiCopy.u_8dc001232f : uiCopy.u_8dc001232f,
                      value: data.places,
                      icon: MapPin,
                      target: "places" as const,
                      tone: "river",
                    },
                    {
                      label: en ? uiCopy.u_4d9ff5523c : uiCopy.u_4d9ff5523c,
                      value: data.pending,
                      icon: MessageSquare,
                      target: "posts" as const,
                      tone: "lotus",
                    },
                    {
                      label: en ? uiCopy.u_c107a02466 : uiCopy.u_c107a02466,
                      value: data.reports,
                      icon: Flag,
                      target: "reports" as const,
                      tone: "gold",
                    },
                  ].map(({ label, value, icon: Icon, target, tone }) => (
                    <article className={`founder-stat founder-stat-${tone}`} key={target}>
                      <div>
                        <Icon size={19} />
                        <Button
                          size="icon"
                          variant="ghost"
                          title={label}
                          aria-label={label}
                          onClick={() => setModule(target)}
                        >
                          <ArrowUpRight size={16} />
                        </Button>
                      </div>
                      <strong>{value.toLocaleString(uiCopy.locale)}</strong>
                      <p>{label}</p>
                    </article>
                  ))}
                </div>
                <section className="founder-section">
                  <div className="founder-section-title">
                    <h2>{en ? uiCopy.u_74da7d1f26 : uiCopy.u_74da7d1f26}</h2>
                    <span className="muted-note">
                      {en ? uiCopy.u_72fac97307 : uiCopy.u_72fac97307}
                    </span>
                  </div>
                  <div className="founder-health">
                    {[
                      { label: en ? uiCopy.u_8bd9485840 : uiCopy.u_8bd9485840, value: data.published },
                      { label: en ? uiCopy.u_3352b356a4 : uiCopy.u_3352b356a4, value: data.pending },
                      { label: en ? uiCopy.u_c7e627a984 : uiCopy.u_c7e627a984, value: data.hidden },
                    ].map((item) => (
                      <div key={item.label}>
                        <span>{item.label}</span>
                        <meter
                          min={0}
                          max={Math.max(1, data.published + data.pending + data.hidden)}
                          value={item.value}
                        />
                        <strong>{item.value}</strong>
                      </div>
                    ))}
                  </div>
                </section>
                <section className="founder-section">
                  <h2>{en ? uiCopy.u_22f4bd8f06 : uiCopy.u_22f4bd8f06}</h2>
                  <div className="founder-queue">
                    {[
                      {
                        label: en ? uiCopy.u_db0eba627b : uiCopy.u_db0eba627b,
                        value: data.pending,
                        icon: MessageSquare,
                        target: "posts" as const,
                      },
                      {
                        label: en ? uiCopy.u_1a9aa6607f : uiCopy.u_1a9aa6607f,
                        value: data.media,
                        icon: Image,
                        target: "media" as const,
                      },
                      {
                        label: en ? uiCopy.u_b7cacdbcc7 : uiCopy.u_b7cacdbcc7,
                        value: data.reports,
                        icon: Flag,
                        target: "reports" as const,
                      },
                      {
                        label: en ? uiCopy.u_990787f2a4 : uiCopy.u_990787f2a4,
                        value: data.suspended,
                        icon: Users,
                        target: "users" as const,
                      },
                    ].map(({ label, value, icon: Icon, target }) => (
                      <Button key={target} variant="ghost" onClick={() => setModule(target)}>
                        <Icon size={18} />
                        <span>{label}</span>
                        <strong>{value}</strong>
                        <ChevronRight size={16} />
                      </Button>
                    ))}
                  </div>
                </section>
                {module === "overview" ? (
                  <section className="founder-section">
                    <h2>{en ? uiCopy.u_de99a15afd : uiCopy.u_de99a15afd}</h2>
                    <AdminAudit />
                  </section>
                ) : (
                  <p className="founder-notice">
                    <Clock3 size={16} />
                    {en
                      ? uiCopy.u_1803365af1
                      : uiCopy.u_1803365af1}
                  </p>
                )}
              </>
            )}
            {module === "users" && <AdminUsers founder={data.isFounder} />}
            {module === "beauty" && <><Button asChild variant="outline" className="mb-5"><Link to="/gallery">{en ? uiCopy.u_f76a4636ae : uiCopy.u_f76a4636ae} →</Link></Button><AdminModeration module={"posts"} galleryOnly/></>}
            {module === "forum" && <><Button asChild variant="outline" className="mb-5"><Link to="/world">{en ? uiCopy.u_b6df13a9af : uiCopy.u_b6df13a9af} →</Link></Button><AdminModeration module={"posts"} forumOnly/></>}
            {(module === "posts" || module === "media" || module === "reports") && (
              <AdminModeration key={module} module={module} />
            )}
            {module === "media" && <AdminMediaTrust/>}
            {module === "reports" && data.isFounder && <AdminChatReports/>}
            {module === "businesses" && data.isFounder && <AdminBusinessQueue />}
            {module === "revenue" && data.isFounder && <AdminPiRevenue />}
            {(module === "places" || module === "businesses") && (
              <><AdminPlaces key={module} businesses={module === "businesses"} />{data.isFounder&&<AdminRatingReviews/>}</>
            )}
            {(module === "categories" || module === "regions") && (
              <AdminTaxonomy key={module} module={module} founder={data.isFounder} />
            )}
            {module === "places" && data.isFounder && <AdminTravelReferences/>}
            {module === "weather" && (data.isFounder ? <AdminSafety/> : <p>{en ? uiCopy.u_d95e2b1e13 : uiCopy.u_d95e2b1e13}</p>)}
            {module === "audit" && <AdminAudit />}
            {module === "security" && (
              <>
                {data.isFounder && <><FraudReviews admin/><AdminCheckins en={en}/></>}
                <section className="founder-section">
                  <h2>{en ? uiCopy.u_4de786fe87 : uiCopy.u_4de786fe87}</h2>
                  <div className="founder-permissions">
                    {[
                      [
                        en ? uiCopy.u_d1559c24ce : uiCopy.u_d1559c24ce,
                        en
                          ? uiCopy.u_6a20271dc9
                          : uiCopy.u_6a20271dc9,
                      ],
                      [
                        en ? uiCopy.u_2aeb825cbf : uiCopy.u_2aeb825cbf,
                        en
                          ? uiCopy.u_e1d3535c24
                          : uiCopy.u_e1d3535c24,
                      ],
                      [
                        en ? uiCopy.u_cd264c4a8f : uiCopy.u_cd264c4a8f,
                        en
                          ? uiCopy.u_25a2233bb1
                          : uiCopy.u_25a2233bb1,
                      ],
                      [
                        en ? uiCopy.u_990787f2a4 : uiCopy.u_990787f2a4,
                        en
                          ? uiCopy.u_ff2574c55f
                          : uiCopy.u_ff2574c55f,
                      ],
                    ].map(([role, permissions]) => (
                      <div key={role}>
                        <ShieldCheck size={18} />
                        <strong>{role}</strong>
                        <p>{permissions}</p>
                      </div>
                    ))}
                  </div>
                </section>
                <section className="founder-section">
                  <h2>{en ? uiCopy.u_6493aff87b : uiCopy.u_6493aff87b}</h2>
                  <ul className="founder-safeguards">
                    {[
                      en
                        ? uiCopy.u_952b07a125
                        : uiCopy.u_952b07a125,
                      en
                        ? uiCopy.u_5ee89c0b96
                        : uiCopy.u_5ee89c0b96,
                      en ? uiCopy.u_39b5888ecc : uiCopy.u_39b5888ecc,
                      en
                        ? uiCopy.u_dbc246e598
                        : uiCopy.u_dbc246e598,
                      en
                        ? uiCopy.u_dc52db1e17
                        : uiCopy.u_dc52db1e17,
                      en ? uiCopy.u_00911e6faf : uiCopy.u_00911e6faf,
                    ].map((label) => (
                      <li key={label}>
                        <Check size={16} />
                        {label}
                      </li>
                    ))}
                  </ul>
                </section>
                <section className="founder-section">
                  <h2>{en ? uiCopy.u_24196d83c3 : uiCopy.u_24196d83c3}</h2>
                  <AdminAudit />
                </section>
              </>
            )}
            {module === "security" && data.isFounder && <AdminUploadControls/>}
            {module === "music" && data.isFounder && <FounderFlowMusic/>}
            {module === "passport" && <AdminPassport en={en} isFounder={data.isFounder} />}
            {(module === "points" || module === "pi") && <AdminRewards key={module} en={en} isFounder={data.isFounder} />}
            {module === "languages" && (
              <section className="founder-section">
                <h2>{en ? uiCopy.u_09845e5ee6 : uiCopy.u_09845e5ee6}</h2>
                <div className="founder-language-row">
                  {LANGUAGES.map(l=><LanguagesLabel key={l.code} label={l.name} code={l.code.toUpperCase()}/>)}
                </div>
                <p className="founder-notice">
                  <Clock3 size={16} />
                  {en
                    ? uiCopy.u_3e4bf110e1
                    : uiCopy.u_3e4bf110e1}
                </p>
              </section>
            )}
            {(current.status === "upcoming" || (current.status === "disabled" && module !== "pi" && module !== "revenue")) && (
              <section className="founder-unfinished">
                <current.icon size={42} />
                <span className="founder-module-status">{statusLabel(current.status)}</span>
                <h2>{current[language]}</h2>
                <p>
                  {module === "pi"
                    ? en
                      ? uiCopy.u_4b1f0e536d
                      : uiCopy.u_4b1f0e536d
                    : en
                      ? uiCopy.u_e14d49843a
                      : uiCopy.u_e14d49843a}
                </p>
              </section>
            )}
          </>
        )}
        <footer className="founder-workspace-footer">
          <ShieldCheck size={14} />
          <span>
            {en
              ? uiCopy.u_b16a67f230
              : uiCopy.u_b16a67f230}
          </span>
          {overview.dataUpdatedAt > 0 && (
            <time>
              {en ? uiCopy.u_8f92d9663d : uiCopy.u_8f92d9663d}{" "}
              {new Date(overview.dataUpdatedAt).toLocaleTimeString(uiCopy.locale, {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </time>
          )}
        </footer>
      </main>
    </div>
  );
}
function LanguagesLabel({ label, code }: { label: string; code: string }) {
 const uiCopy = useUiCopy();

  const { language } = useMekong();
  return (
    <div>
      <strong>{code}</strong>
      <span>{label}</span>
      <span className="status-pill">{language === "en" ? uiCopy.u_ad939f0450 : uiCopy.u_ad939f0450}</span>
    </div>
  );
}
