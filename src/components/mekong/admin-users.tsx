import { MemberIdentity } from "./identity-badge";
import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { CountryField } from "./country-select";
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
 const uiCopy = useUiCopy();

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
          ? uiCopy.u_32824263ab
          : uiCopy.u_32824263ab,
      );
    },
    onError: (e) => setError(e.message),
  });
  const titles = {
    suspend: en ? uiCopy.u_59c3403a73 : uiCopy.u_59c3403a73,
    restore: en ? uiCopy.u_f06a96e95c : uiCopy.u_f06a96e95c,
    grant_admin: en ? uiCopy.u_3b733474d4 : uiCopy.u_3b733474d4,
    revoke_admin: en ? uiCopy.u_6915991165 : uiCopy.u_6915991165,
    edit_profile: en ? uiCopy.u_68ce8e72df : uiCopy.u_68ce8e72df,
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
          aria-label={en ? uiCopy.u_bffdd0faf3 : uiCopy.u_bffdd0faf3}
          placeholder={en ? uiCopy.u_d4eb6ed9b6 : uiCopy.u_d4eb6ed9b6}
          maxLength={100}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <Button
          type="submit"
          variant="outline"
          size="icon"
          aria-label={en ? uiCopy.u_bffdd0faf3 : uiCopy.u_bffdd0faf3}
        >
          <Search />
        </Button>
        <select
          className="field-select"
          aria-label={en ? uiCopy.u_5e32b4698c : uiCopy.u_5e32b4698c}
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
          <option value="all">{en ? uiCopy.u_f7a578dcbd : uiCopy.u_f7a578dcbd}</option>
          <option value="active">{en ? uiCopy.u_ad939f0450 : uiCopy.u_ad939f0450}</option>
          <option value="suspended">{en ? uiCopy.u_4568c34798 : uiCopy.u_4568c34798}</option>
          <option value="admin">{en ? uiCopy.u_2aeb825cbf : uiCopy.u_2aeb825cbf}</option>
        </select>
      </form>
      {!founder && (
        <p className="founder-notice">
          <LockKeyhole size={16} />
          {en
            ? uiCopy.u_1bdd0ddaff
            : uiCopy.u_1bdd0ddaff}
        </p>
      )}
      {query.isPending && (
        <p className="muted-note py-8">{en ? uiCopy.u_21dff48288 : uiCopy.u_21dff48288}</p>
      )}
      {query.isError && (
        <div role="alert">
          <p>{en ? uiCopy.u_be4f98f9d4 : uiCopy.u_be4f98f9d4}</p>
          <Button variant="outline" onClick={() => query.refetch()}>
            {en ? uiCopy.u_e353f2f3d3 : uiCopy.u_e353f2f3d3}
          </Button>
        </div>
      )}
      <div className="founder-member-list">
        {query.data?.members.map((member) => (
          <article className="founder-member" key={member.id}>
            <div className="founder-member-identity">
              <span className="avatar">{member.username.slice(0, 1).toUpperCase()}</span>
              <div>
                <h3><MemberIdentity name={member.username} userId={member.id}/></h3>
                <p>{member.email ?? member.country}</p>
                <small>
                  {en ? "Joined" : "Tham gia"}{" "}
                  {new Date(member.created_at).toLocaleDateString(
                    uiCopy.locale,
                  )}
                </small>
              </div>
            </div>
            <div className="founder-member-status">
              <span className="status-pill">
                {member.protected
                  ? en
                    ? uiCopy.u_da2f12bafc
                    : uiCopy.u_da2f12bafc
                  : member.is_admin
                    ? en
                      ? uiCopy.u_2aeb825cbf
                      : uiCopy.u_2aeb825cbf
                    : en
                      ? uiCopy.u_cd264c4a8f
                      : uiCopy.u_cd264c4a8f}
              </span>
              <span
                className={member.suspended ? "founder-status-danger" : "founder-status-active"}
              >
                {member.suspended ? (en ? uiCopy.u_4568c34798 : uiCopy.u_4568c34798) : en ? uiCopy.u_ad939f0450 : uiCopy.u_ad939f0450}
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
            {en ? uiCopy.u_89db9ca37f : uiCopy.u_89db9ca37f}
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
              <MemberIdentity name={selection?.member.username} userId={selection?.member.id}/> ·{" "}
              {selection?.action === "suspend"
                ? en
                  ? uiCopy.u_f377355905
                  : uiCopy.u_f377355905
                : selection?.action === "grant_admin"
                  ? en
                    ? uiCopy.u_1640375f7b
                    : uiCopy.u_1640375f7b
                  : en
                    ? uiCopy.u_cc89aa236b
                    : uiCopy.u_cc89aa236b}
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
                    <label htmlFor="member-name">{en ? uiCopy.u_1e9d85d892 : uiCopy.u_1e9d85d892}</label>
                    <Input
                      id="member-name"
                      name="username"
                      defaultValue={selection.member.username}
                      required
                      maxLength={60}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="member-country">{en ? uiCopy.u_99962bacb4 : uiCopy.u_99962bacb4}</label>
                    <CountryField name="country" defaultValue={selection.member.country ?? ""} language={language} label={en?uiCopy.u_99962bacb4:uiCopy.u_99962bacb4} required/>
                  </div>
                  <div className="field">
                    <label htmlFor="member-bio">{en ? uiCopy.u_c2184a91a4 : uiCopy.u_c2184a91a4}</label>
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
                <label htmlFor="member-reason">{en ? uiCopy.u_8c2d3821fb : uiCopy.u_8c2d3821fb}</label>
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
                  {en ? uiCopy.u_34ca764caf : uiCopy.u_34ca764caf}
                </Button>
                <Button
                  type="submit"
                  disabled={mutation.isPending || reason.trim().length < 3}
                  variant={selection.action === "suspend" ? "destructive" : "default"}
                >
                  {mutation.isPending
                    ? en
                      ? uiCopy.u_b98712c006
                      : uiCopy.u_b98712c006
                    : en
                      ? uiCopy.u_d53daf2f46
                      : uiCopy.u_d53daf2f46}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
