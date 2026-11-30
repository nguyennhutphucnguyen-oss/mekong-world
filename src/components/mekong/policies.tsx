import { POLICY_GROUPS, POLICY_DATE } from "@/lib/mekong/policies";
import { Link } from "@tanstack/react-router";
import { useMekong } from "./context";
export function PolicyPage({ kind }: { kind: "privacy" | "terms" | "guidelines" }) {
 const { language } = useMekong(), en = language === "en";
 const ids = kind === "guidelines" ? ["community", "reviews", "copyright", "appeals"] : kind === "privacy" ? ["privacy", "accounts", "ai"] : ["terms", "business", "rewards"];
 return <article className="page-width policy-page"><header className="page-heading"><h1>{en ? (kind === "privacy" ? "Privacy policy" : kind === "terms" ? "Terms of use" : "Community standards") : (kind === "privacy" ? "Quyền riêng tư" : kind === "terms" ? "Điều khoản sử dụng" : "Nguyên tắc cộng đồng")}</h1><p>{POLICY_DATE}</p></header>{POLICY_GROUPS.filter(group => ids.includes(group.id)).map(group => <details key={group.id} className="border-b border-border py-4"><summary className="font-semibold cursor-pointer">{en ? group.en : group.vi}</summary><p className="mt-3 text-sm leading-7">{group.body[en ? 0 : 1]}</p></details>)}<Link to="/policies" className="text-primary underline inline-block mt-6">{en ? "All policies & history" : "Tất cả chính sách & lịch sử"}</Link></article>;
}
