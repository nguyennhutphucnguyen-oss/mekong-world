import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { POLICY_GROUPS, POLICY_DATE } from "@/lib/mekong/policies";
import { Link } from "@tanstack/react-router";
import { useMekong } from "./context";
export function PolicyPage({ kind }: { kind: "privacy" | "terms" | "guidelines" }) {
 const uiCopy = useUiCopy();

 const { language } = useMekong(), en = language === "en";
 const ids = kind === "guidelines" ? ["community", "reviews", "copyright", "appeals"] : kind === "privacy" ? ["privacy", "accounts", "ai"] : ["terms", "business", "rewards"];
 return <article className="page-width policy-page"><header className="page-heading"><h1>{en ? (kind === "privacy" ? uiCopy.u_47c69b0098 : kind === "terms" ? uiCopy.u_26fd803275 : "Community standards") : (kind === "privacy" ? uiCopy.u_99d1067d42 : kind === "terms" ? uiCopy.u_26fd803275 : uiCopy.u_93821ebf59)}</h1><p>{POLICY_DATE}</p></header>{POLICY_GROUPS.filter(group => ids.includes(group.id)).map(group => <details key={group.id} className="border-b border-border py-4"><summary className="font-semibold cursor-pointer">{en ? group.en : group.vi}</summary><p className="mt-3 text-sm leading-7">{group.body[en ? 0 : 1]}</p></details>)}<Link to="/policies" className="text-primary underline inline-block mt-6">{en ? uiCopy.u_2fabc5e331 : uiCopy.u_2fabc5e331}</Link></article>;
}
