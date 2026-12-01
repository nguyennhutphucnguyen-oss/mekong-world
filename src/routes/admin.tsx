import { AdminUploadControls } from "@/components/mekong/admin-upload-controls";
import { AdminTravelReferences } from "@/components/mekong/admin-travel-references";
import { AdminSafety } from "@/components/mekong/admin-safety";
import { AdminRatingReviews } from "@/components/mekong/admin-rating-reviews";
import { FraudReviews } from "@/components/mekong/fraud-reviews";
import { AdminCheckins } from "@/components/mekong/admin-checkins";
import { createFileRoute, Link } from "@tanstack/react-router";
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
import { AdminAudit } from "@/components/mekong/admin-audit";
import { AdminMediaTrust } from "@/components/mekong/admin-media-trust";
import { AdminPlaces } from "@/components/mekong/admin-places";
import { AdminTaxonomy } from "@/components/mekong/admin-taxonomy";
import { AdminPassport } from "@/components/mekong/admin-passport";
import { AdminRewards } from "@/components/mekong/admin-rewards";
import { adminModules, adminGroups, type AdminModuleId } from "@/components/mekong/admin-modules";
import { FounderConsole, type ConsoleSection } from "@/components/mekong/founder-console";
import { getAdminOverview } from "@/lib/mekong/admin.functions";
import { pageHead } from "@/lib/mekong/content";
import { LANGUAGES } from "@/lib/mekong/languages";
export const Route = createFileRoute("/admin")({
  head: () =>
    pageHead(
      "Founder management center",
      "Secure MEKONG WORLD founder management, community moderation, member permissions and administrative audit history.",
    ),
  component: Admin,
});
function Admin() {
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
        ? "Upcoming"
        : "Sắp có"
      : status === "disabled"
        ? en
          ? "Disabled"
          : "Tắt"
        : status === "readonly"
          ? en
            ? "Read-only"
            : "Chỉ xem"
          : en
            ? "Live"
            : "Hoạt động";
  }
  if (!ready || (user && privateData.isPending))
    return (
      <div className="page-width py-16" aria-busy="true">
        {en ? "Checking management access…" : "Đang kiểm tra quyền quản lý…"}
      </div>
    );
  if (!user)
    return (
      <div className="page-width py-16">
        <LockKeyhole className="text-primary mb-4" />
        <h1 className="section-title">
          {en ? "Founder management center" : "Trung tâm quản lý sáng lập"}
        </h1>
        <p className="muted-note my-4">
          {en
            ? "Sign in with an authorized management account."
            : "Đăng nhập bằng tài khoản được cấp quyền quản lý."}
        </p>
        <Button asChild>
          <Link to="/auth">{en ? "Sign in" : "Đăng nhập"}</Link>
        </Button>
      </div>
    );
  if (privateData.isError)
    return (
      <div className="page-width py-16" role="alert">
        <h1 className="section-title">
          {en ? "Access could not be checked" : "Không kiểm tra được quyền"}
        </h1>
        <Button className="mt-4" variant="outline" onClick={() => privateData.refetch()}>
          {en ? "Retry" : "Thử lại"}
        </Button>
      </div>
    );
  if (!privateData.data?.isAdmin)
    return (
      <div className="page-width py-16">
        <ShieldCheck className="text-primary mb-4" />
        <h1 className="section-title">
          {en ? "Administrator access required" : "Cần quyền quản trị"}
        </h1>
        <p className="muted-note mt-4">
          {en
            ? "This account does not have active management permissions."
            : "Tài khoản này không có quyền quản lý đang hoạt động."}
        </p>
      </div>
    );
  if (overview.isError)
    return (
      <div className="page-width py-16" role="alert">
        <h1 className="section-title">
          {en ? "Management is unavailable" : "Không tải được quản lý"}
        </h1>
        <p className="muted-note my-4">
          {en
            ? "Your permissions may have changed. No management data has been loaded."
            : "Quyền của bạn có thể đã thay đổi. Chưa tải dữ liệu quản lý."}
        </p>
        <Button
          variant="outline"
          onClick={() => {
            privateData.refetch();
            overview.refetch();
          }}
        >
          {en ? "Retry" : "Thử lại"}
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
            <strong>MEKONG WORLD</strong>
            <small>{en ? "Management center" : "Trung tâm quản lý"}</small>
          </div>
        </div>
        <nav aria-label={en ? "Management modules" : "Mục quản lý"}>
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
          {en ? "Pi payments disabled" : "Thanh toán Pi đã tắt"}
        </div>
      </aside>
      <main className="founder-main">
        <header className="founder-heading">
          <div>
            <p className="founder-eyebrow">
              {en ? "FOUNDER MANAGEMENT CENTER" : "TRUNG TÂM QUẢN LÝ SÁNG LẬP"}
            </p>
            <h1>{current[language]}</h1>
          </div>
          <div className="founder-heading-actions">
            <span className="status-pill">
              <ShieldCheck size={13} />
              {data?.isFounder
                ? en
                  ? "Founder"
                  : "Sáng lập"
                : en
                  ? "Administrator"
                  : "Quản trị viên"}
            </span>
            <Button
              size="icon"
              variant="outline"
              aria-label={en ? "Refresh dashboard" : "Làm mới quản lý"}
              title={en ? "Refresh dashboard" : "Làm mới"}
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
          <div className="founder-group-tabs" role="group" aria-label={en ? "Groups" : "Nhóm"}>
            {adminGroups.filter((g) => modules.some((m) => m.group === g.id)).map((g) => (
              <button key={g.id} type="button" aria-pressed={current.group === g.id} onClick={() => { const first = modules.find((m) => m.group === g.id); if (first) setModule(first.id); }}>{g[language]}</button>
            ))}
          </div>
          <label htmlFor="management-module">{en ? "Module" : "Mục quản lý"}</label>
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
          <span>{en ? "MEKONG WORLD / Management" : "MEKONG WORLD / Quản lý"}</span>
        </div>
        {!data && (
          <p className="muted-note py-10" aria-busy="true">
            {en ? "Loading management records…" : "Đang tải dữ liệu…"}
          </p>
        )}
        {data && (
          <>
            {module === "overview" && data.isFounder && <FounderConsole section="overview" go={setModule} />}
            {consoleOf[module] && data.isFounder && <FounderConsole key={module} section={consoleOf[module]!} go={setModule} />}
            {((module === "overview" && !data.isFounder) || module === "analytics") && (
              <>
                <div className="founder-stats">
                  {[
                    {
                      label: en ? "Members" : "Thành viên",
                      value: data.members,
                      icon: Users,
                      target: "users" as const,
                      tone: "primary",
                    },
                    {
                      label: en ? "Destinations" : "Điểm đến",
                      value: data.places,
                      icon: MapPin,
                      target: "places" as const,
                      tone: "river",
                    },
                    {
                      label: en ? "Pending posts" : "Bài chờ duyệt",
                      value: data.pending,
                      icon: MessageSquare,
                      target: "posts" as const,
                      tone: "lotus",
                    },
                    {
                      label: en ? "Open reports" : "Báo cáo mở",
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
                      <strong>{value.toLocaleString()}</strong>
                      <p>{label}</p>
                    </article>
                  ))}
                </div>
                <section className="founder-section">
                  <div className="founder-section-title">
                    <h2>{en ? "Community health" : "Tình hình cộng đồng"}</h2>
                    <span className="muted-note">
                      {en ? "Current records" : "Dữ liệu hiện tại"}
                    </span>
                  </div>
                  <div className="founder-health">
                    {[
                      { label: en ? "Published" : "Đã đăng", value: data.published },
                      { label: en ? "Awaiting review" : "Chờ duyệt", value: data.pending },
                      { label: en ? "Hidden" : "Đã ẩn", value: data.hidden },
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
                  <h2>{en ? "Needs attention" : "Cần xử lý"}</h2>
                  <div className="founder-queue">
                    {[
                      {
                        label: en ? "Community posts awaiting review" : "Bài cộng đồng chờ duyệt",
                        value: data.pending,
                        icon: MessageSquare,
                        target: "posts" as const,
                      },
                      {
                        label: en ? "Photos & videos awaiting review" : "Ảnh và video chờ duyệt",
                        value: data.media,
                        icon: Image,
                        target: "media" as const,
                      },
                      {
                        label: en ? "Unresolved community reports" : "Báo cáo cộng đồng chưa xử lý",
                        value: data.reports,
                        icon: Flag,
                        target: "reports" as const,
                      },
                      {
                        label: en ? "Suspended accounts" : "Tài khoản tạm khóa",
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
                    <h2>{en ? "Recent administrative changes" : "Thay đổi quản trị gần đây"}</h2>
                    <AdminAudit />
                  </section>
                ) : (
                  <p className="founder-notice">
                    <Clock3 size={16} />
                    {en
                      ? "Operational counts only. Visitor tracking, revenue analytics and historical trend reports are not implemented."
                      : "Chỉ có số liệu hoạt động. Chưa có theo dõi khách truy cập, doanh thu và xu hướng lịch sử."}
                  </p>
                )}
              </>
            )}
            {module === "users" && <AdminUsers founder={data.isFounder} />}
            {module === "beauty" && <><Button asChild variant="outline" className="mb-5"><Link to="/gallery">{en ? "Open Mekong Beauty" : "Mở Vẻ đẹp Mekong"} →</Link></Button><AdminModeration module="posts" galleryOnly/></>}
            {module === "forum" && <><Button asChild variant="outline" className="mb-5"><Link to="/world">{en ? "Open World Forum" : "Mở Diễn đàn thế giới"} →</Link></Button><AdminModeration module="posts" forumOnly/></>}
            {(module === "posts" || module === "media" || module === "reports") && (
              <AdminModeration key={module} module={module} />
            )}
            {module === "media" && <AdminMediaTrust/>}
            {(module === "places" || module === "businesses") && (
              <><AdminPlaces key={module} businesses={module === "businesses"} />{data.isFounder&&<AdminRatingReviews/>}</>
            )}
            {(module === "categories" || module === "regions") && (
              <AdminTaxonomy key={module} module={module} founder={data.isFounder} />
            )}
            {module === "places" && data.isFounder && <AdminTravelReferences/>}
            {module === "weather" && (data.isFounder ? <AdminSafety/> : <p>{en ? "Founder permission required" : "Cần quyền nhà sáng lập"}</p>)}
            {module === "audit" && <AdminAudit />}
            {module === "security" && (
              <>
                {data.isFounder && <><FraudReviews admin/><AdminCheckins en={en}/></>}
                <section className="founder-section">
                  <h2>{en ? "Access permissions" : "Quyền truy cập"}</h2>
                  <div className="founder-permissions">
                    {[
                      [
                        en ? "Verified founder" : "Chủ sáng lập đã xác minh",
                        en
                          ? "Manage members, roles and suspensions; moderate all content; view audit history."
                          : "Quản lý thành viên, quyền, khóa tài khoản; kiểm duyệt nội dung; xem nhật ký.",
                      ],
                      [
                        en ? "Administrator" : "Quản trị viên",
                        en
                          ? "Moderate posts, media and reports; edit destinations; view management records. No account or permission changes."
                          : "Kiểm duyệt bài, ảnh/video, báo cáo; sửa điểm đến; xem dữ liệu. Không thay đổi tài khoản hay quyền.",
                      ],
                      [
                        en ? "Member" : "Thành viên",
                        en
                          ? "Manage own profile and contributions. No administration access."
                          : "Quản lý hồ sơ và đóng góp của mình. Không có quyền quản trị.",
                      ],
                      [
                        en ? "Suspended account" : "Tài khoản tạm khóa",
                        en
                          ? "Sign-in and existing read access remain available. Contributions, uploads and administrative actions are blocked."
                          : "Vẫn đăng nhập và xem dữ liệu được phép. Chặn đóng góp, tải lên và thao tác quản trị.",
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
                  <h2>{en ? "Enforced safeguards" : "Biện pháp bảo vệ"}</h2>
                  <ul className="founder-safeguards">
                    {[
                      en
                        ? "Server-side authorization on every management request"
                        : "Kiểm tra quyền trên máy chủ cho mọi yêu cầu",
                      en
                        ? "Founder and self-account protections"
                        : "Bảo vệ tài khoản sáng lập và tài khoản hiện tại",
                      en ? "Read-only administrative audit history" : "Nhật ký quản trị chỉ đọc",
                      en
                        ? "Private, owner-only direct media access; authorized expiring previews"
                        : "Tệp riêng tư chỉ chủ sở hữu truy cập trực tiếp; bản xem được cấp phép có thời hạn",
                      en
                        ? "Public discovery limited to published records"
                        : "Khám phá công khai chỉ gồm dữ liệu đã xuất bản",
                      en ? "Real Pi payments remain disabled" : "Thanh toán Pi thật vẫn bị tắt",
                    ].map((label) => (
                      <li key={label}>
                        <Check size={16} />
                        {label}
                      </li>
                    ))}
                  </ul>
                </section>
                <section className="founder-section">
                  <h2>{en ? "Audit history" : "Nhật ký quản trị"}</h2>
                  <AdminAudit />
                </section>
              </>
            )}
            {module === "security" && data.isFounder && <AdminUploadControls/>}
            {module === "passport" && <AdminPassport en={en} isFounder={data.isFounder} />}
            {(module === "points" || module === "pi") && <AdminRewards key={module} en={en} isFounder={data.isFounder} />}
            {module === "languages" && (
              <section className="founder-section">
                <h2>{en ? "Current languages" : "Ngôn ngữ hiện tại"}</h2>
                <div className="founder-language-row">
                  {LANGUAGES.map(l=><LanguagesLabel key={l.code} label={l.name} code={l.code.toUpperCase()}/>)}
                </div>
                <p className="founder-notice">
                  <Clock3 size={16} />
                  {en
                    ? "30 selectable languages; core navigation coverage remains partial. Public content translations are cached; private conversations are not stored. Full interface translation and verified Pi language alignment remain unavailable."
                    : "30 ngôn ngữ có thể chọn; điều hướng vẫn được dịch một phần. Bản dịch công khai được lưu dùng chung; hội thoại riêng không được lưu. Chưa dịch toàn bộ giao diện hoặc xác minh danh sách ngôn ngữ Pi."}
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
                      ? "Pi rewards are not active. No real payments, wallet transactions or point-to-Pi conversion are enabled."
                      : "Phần thưởng Pi chưa hoạt động. Không bật thanh toán thật, giao dịch ví hay quy đổi điểm sang Pi."
                    : en
                      ? "This module is not implemented yet. No management actions are available."
                      : "Mục này chưa được triển khai. Chưa có thao tác quản lý."}
                </p>
              </section>
            )}
          </>
        )}
        <footer className="founder-workspace-footer">
          <ShieldCheck size={14} />
          <span>
            {en
              ? "Existing data preserved · No live Pi payments"
              : "Giữ nguyên dữ liệu · Không thanh toán Pi thật"}
          </span>
          {overview.dataUpdatedAt > 0 && (
            <time>
              {en ? "Updated" : "Cập nhật"}{" "}
              {new Date(overview.dataUpdatedAt).toLocaleTimeString(en ? "en-GB" : "vi-VN", {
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
  const { language } = useMekong();
  return (
    <div>
      <strong>{code}</strong>
      <span>{label}</span>
      <span className="status-pill">{language === "en" ? "Active" : "Hoạt động"}</span>
    </div>
  );
}
