import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Pencil, ShieldPlus, ShieldMinus, Ban, RotateCcw, Search, LockKeyhole } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { getAdminMembers, manageMember } from "@/lib/mekong/admin.functions";
import {
  memberActionAllowed,
  type ManagedMember,
  type MemberAction,
} from "@/lib/mekong/admin-validation";
import { useMekong } from "./context";
import { AdminPagination } from "./admin-pagination";

export function AdminUsers({ founder }: { founder: boolean }) {
  const { user, language } = useMekong();
  const en = language === "en";
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "suspended" | "admin">("all");
  const [page, setPage] = useState(0);
  const [selection, setSelection] = useState<{
    member: ManagedMember;
    action: MemberAction["action"];
  } | null>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const fetchMembers = useServerFn(getAdminMembers);
  const changeMember = useServerFn(manageMember);
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["private", "admin-members", user?.id, search, page, filter],
    queryFn: () => fetchMembers({ data: { search, page, filter } }),
  });
  const mutation = useMutation({
    mutationFn: (data: MemberAction) => changeMember({ data }),
    onSuccess: () => {
      setSelection(null);
      client.invalidateQueries();
      toast.success(
        en
          ? "Member updated. Change recorded in audit history."
          : "Đã cập nhật và ghi nhật ký quản trị.",
      );
    },
    onError: (e) => setError(e.message),
  });
  const titles = {
    suspend: en ? "Suspend account" : "Tạm khóa tài khoản",
    restore: en ? "Restore account" : "Khôi phục tài khoản",
    grant_admin: en ? "Grant administrator access" : "Cấp quyền quản trị",
    revoke_admin: en ? "Revoke administrator access" : "Thu hồi quyền quản trị",
    edit_profile: en ? "Edit member profile" : "Sửa hồ sơ thành viên",
  };
  function open(member: ManagedMember, action: MemberAction["action"]) {
    setSelection({ member, action });
    setReason("");
    setError("");
  }
  return (
    <>
      <form
        className="founder-filters"
        onSubmit={(e) => {
          e.preventDefault();
          setSearch(draft.trim());
          setPage(0);
        }}
      >
        <Input
          aria-label={en ? "Search members" : "Tìm thành viên"}
          placeholder={en ? "Search name or email" : "Tìm tên hoặc email"}
          maxLength={100}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <Button
          type="submit"
          variant="outline"
          size="icon"
          aria-label={en ? "Search members" : "Tìm thành viên"}
        >
          <Search />
        </Button>
        <select
          className="field-select"
          aria-label={en ? "Member status" : "Trạng thái thành viên"}
          value={filter}
          onChange={(e) => {
            const value = e.target.value;
            if (
              value === "all" ||
              value === "active" ||
              value === "suspended" ||
              value === "admin"
            ) {
              setFilter(value);
              setPage(0);
            }
          }}
        >
          <option value="all">{en ? "All members" : "Tất cả"}</option>
          <option value="active">{en ? "Active" : "Hoạt động"}</option>
          <option value="suspended">{en ? "Suspended" : "Tạm khóa"}</option>
          <option value="admin">{en ? "Administrators" : "Quản trị viên"}</option>
        </select>
      </form>
      {!founder && (
        <p className="founder-notice">
          <LockKeyhole size={16} />
          {en
            ? "Member changes are reserved for the verified founder."
            : "Chỉ chủ sáng lập đã xác minh được thay đổi thành viên."}
        </p>
      )}
      {query.isPending && (
        <p className="muted-note py-8">{en ? "Loading members…" : "Đang tải thành viên…"}</p>
      )}
      {query.isError && (
        <div role="alert">
          <p>{en ? "Members could not be loaded." : "Không tải được thành viên."}</p>
          <Button variant="outline" onClick={() => query.refetch()}>
            {en ? "Retry" : "Thử lại"}
          </Button>
        </div>
      )}
      <div className="founder-member-list">
        {query.data?.members.map((member) => (
          <article className="founder-member" key={member.id}>
            <div className="founder-member-identity">
              <span className="avatar">{member.username.slice(0, 1).toUpperCase()}</span>
              <div>
                <h3>{member.username}</h3>
                <p>{member.email ?? member.country}</p>
                <small>
                  {en ? "Joined" : "Tham gia"}{" "}
                  {new Date(member.created_at).toLocaleDateString(
                    language === "en" ? "en-GB" : "vi-VN",
                  )}
                </small>
              </div>
            </div>
            <div className="founder-member-status">
              <span className="status-pill">
                {member.protected
                  ? en
                    ? "Founder"
                    : "Sáng lập"
                  : member.is_admin
                    ? en
                      ? "Administrator"
                      : "Quản trị viên"
                    : en
                      ? "Member"
                      : "Thành viên"}
              </span>
              <span
                className={member.suspended ? "founder-status-danger" : "founder-status-active"}
              >
                {member.suspended ? (en ? "Suspended" : "Tạm khóa") : en ? "Active" : "Hoạt động"}
              </span>
              {member.suspended && <small>{member.suspension_reason}</small>}
            </div>
            <div className="founder-member-actions">
              {(
                [
                  { action: "edit_profile", icon: Pencil },
                  {
                    action: member.is_admin ? "revoke_admin" : "grant_admin",
                    icon: member.is_admin ? ShieldMinus : ShieldPlus,
                  },
                  {
                    action: member.suspended ? "restore" : "suspend",
                    icon: member.suspended ? RotateCcw : Ban,
                  },
                ] as const
              ).map(({ action, icon: Icon }) => (
                <Button
                  key={action}
                  size="icon"
                  variant="outline"
                  aria-label={`${titles[action]}: ${member.username}`}
                  title={titles[action]}
                  disabled={!user || !memberActionAllowed(founder, user.id, member, action)}
                  onClick={() => open(member, action)}
                >
                  <Icon />
                </Button>
              ))}
            </div>
          </article>
        ))}
        {query.data?.members.length === 0 && (
          <p className="muted-note py-10">
            {en ? "No matching members." : "Không có thành viên phù hợp."}
          </p>
        )}
      </div>
      {query.data && (
        <AdminPagination
          page={page}
          total={query.data.total}
          onPage={setPage}
          pending={query.isFetching}
        />
      )}
      <Dialog
        open={selection !== null}
        onOpenChange={(value) => {
          if (!value && !mutation.isPending) setSelection(null);
        }}
      >
        <DialogContent className="dialog-body">
          <DialogHeader>
            <DialogTitle>{selection ? titles[selection.action] : ""}</DialogTitle>
            <DialogDescription>
              {selection?.member.username} ·{" "}
              {selection?.action === "suspend"
                ? en
                  ? "Contributions, uploads and administrative actions will be blocked immediately. Sign-in remains available for account review."
                  : "Chặn ngay đóng góp, tải lên và thao tác quản trị. Vẫn cho phép đăng nhập để xem xét tài khoản."
                : selection?.action === "grant_admin"
                  ? en
                    ? "Administrators can moderate content and view management records. Only the founder can change accounts or permissions."
                    : "Quản trị viên được kiểm duyệt nội dung và xem dữ liệu quản lý. Chỉ sáng lập được thay đổi tài khoản và quyền."
                  : en
                    ? "This change will be recorded permanently in audit history."
                    : "Thay đổi được lưu trong nhật ký quản trị."}
            </DialogDescription>
          </DialogHeader>
          {selection && (
            <form
              key={`${selection.member.id}-${selection.action}`}
              onSubmit={(e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                const data: MemberAction = {
                  user_id: selection.member.id,
                  action: selection.action,
                  reason,
                };
                if (selection.action === "edit_profile")
                  data.profile = {
                    username: String(form.get("username")),
                    country: String(form.get("country")),
                    bio: String(form.get("bio")),
                  };
                mutation.mutate(data);
              }}
            >
              {selection.action === "edit_profile" && (
                <>
                  <div className="field">
                    <label htmlFor="member-name">{en ? "Display name" : "Tên hiển thị"}</label>
                    <Input
                      id="member-name"
                      name="username"
                      defaultValue={selection.member.username}
                      required
                      maxLength={60}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="member-country">{en ? "Country" : "Quốc gia"}</label>
                    <Input
                      id="member-country"
                      name="country"
                      defaultValue={selection.member.country}
                      required
                      maxLength={100}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="member-bio">{en ? "Biography" : "Tiểu sử"}</label>
                    <Textarea
                      id="member-bio"
                      name="bio"
                      defaultValue={selection.member.bio}
                      maxLength={500}
                    />
                  </div>
                </>
              )}
              <div className="field">
                <label htmlFor="member-reason">{en ? "Reason for change" : "Lý do thay đổi"}</label>
                <Textarea
                  id="member-reason"
                  required
                  minLength={3}
                  maxLength={500}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </div>
              {error && (
                <p className="form-errors" role="alert">
                  {error}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={mutation.isPending}
                  onClick={() => setSelection(null)}
                >
                  {en ? "Cancel" : "Hủy"}
                </Button>
                <Button
                  type="submit"
                  disabled={mutation.isPending || reason.trim().length < 3}
                  variant={selection.action === "suspend" ? "destructive" : "default"}
                >
                  {mutation.isPending
                    ? en
                      ? "Saving…"
                      : "Đang lưu…"
                    : en
                      ? "Confirm change"
                      : "Xác nhận"}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
