import { FAMILY_FIELDS, templateById, type FieldSpec } from "@/lib/mekong/business-templates";
import { WIZARD_COPY } from "@/lib/mekong/merchant-copy";
import { formatPi } from "@/lib/mekong/money";
import { Money } from "./money";
import { useMekong } from "./context";
import { isServedCode, nativeName } from "@/lib/mekong/served-languages";

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => !!v && typeof v === "object" && !Array.isArray(v);
/** Public category sections (menu, rooms, vehicles, packages, price tables); empty sections stay hidden. */
export function BusinessDetailsView({ template, templates, details, currency }: { template: string | null; templates?: string[] | null; details: unknown; currency: string }) {
  const { language } = useMekong(), en = language === "en", w = WIZARD_COPY[language], t = templateById(template);
  const types = (templates?.length ? templates : template ? [template] : []).map(templateById).filter(x => !!x);
  const chips = types.length > 1 ? <div className="bw-chips mt-3">{types.map((x, i) => <span key={x.id} className={`bw-chip${i === 0 ? " active" : ""}`}>{en ? x.en : x.vi}</span>)}</div> : null;
  if (!t || !isRec(details)) return chips;
  const label = (f: FieldSpec) => en ? f.en.replace(/\*$/, "") : f.vi.replace(/\*$/, "");
  const value = (f: FieldSpec, v: unknown) => {
    if (v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length)) return null;
    if (f.kind === "money" && typeof v === "number") return <Money amount={v} currency={currency} />;
    if (f.key === "deposit_pi" && typeof v === "number") return formatPi(v, en ? "en-US" : "vi-VN");
    if (f.kind === "bool") return v === true ? w.yes : w.no;
    if (f.kind === "multi" && Array.isArray(v)) return v.map(k => f.options?.find(o => o[0] === k)).filter(Boolean).map(o => en ? o![2] : o![1]).join(" · ");
    if (typeof v === "string" && f.legacy && !(f.options ?? []).some(o => o[0] === v)) return v;
    const opt = (k: string) => k.startsWith("other:") ? k.slice(6) : (() => { const o = f.options?.find(x => x[0] === k); return o ? (en ? o[2] : o[1]) : null; })();
    if (f.kind === "tags" && Array.isArray(v)) return v.map(k => opt(String(k))).filter(Boolean).join(" · ");
    if (f.kind === "band" && isRec(v)) { const b = typeof v["band"] === "string" ? opt(v["band"]) : null, from = typeof v["from"] === "number" ? v["from"] : null, to = typeof v["to"] === "number" ? v["to"] : null;
      return [b, from !== null || to !== null ? `${from ?? "…"}–${to ?? "…"} π` : null].filter(Boolean).join(" · ") || null; }
    if (f.kind === "stars") return `${"★".repeat(Number(v) || 0)}`;
    if (f.kind === "langs" && Array.isArray(v)) return v.filter(isServedCode).map(nativeName).join(" · ");
    if (f.kind === "hours" && typeof v === "number") return `${v} ${w.hoursUnit}`;
    if (f.kind === "select") { const o = f.options?.find(x => x[0] === String(v)); return o ? (en ? o[2] : o[1]) : String(v); }
    return String(v);
  };
  const fields = FAMILY_FIELDS[t.family].filter(f => !(f.key === "stars" && !t.stars));
  const lists = fields.filter(f => f.kind === "list" && Array.isArray(details[f.key]) && (details[f.key] as unknown[]).length);
  const rows = fields.filter(f => f.kind !== "list").map(f => [f, value(f, details[f.key])] as const).filter(([, v]) => v !== null);
  if (!lists.length && !rows.length) return chips;
  return <div className="biz-details">{chips}
    {lists.map(f => <section key={f.key} className="place-public-catalog"><h2>{label(f)}</h2>
      {(details[f.key] as unknown[]).filter(isRec).map((item, i) => {
        const main = f.fields?.find(s => s.kind === "text"), prices = f.fields?.filter(s => s.kind === "money") ?? [], rest = f.fields?.filter(s => s !== main && s.kind !== "money") ?? [];
        return <article key={i}><div className="min-w-0"><h3>{String(item[main?.key ?? "name"] ?? "")}</h3>
          <p>{rest.map(s => { const v = value(s, item[s.key]); return v === null ? null : <span key={s.key} className="mr-3">{label(s)}: {v}</span>; })}</p></div>
          <strong className="grid justify-items-end gap-1">{prices.map(s => { const v = value(s, item[s.key]); return v === null ? null : <span key={s.key}>{prices.length > 1 ? <small className="mr-1">{label(s)}</small> : null}{v}</span>; })}</strong></article>;
      })}</section>)}
    {rows.length > 0 && <dl className="biz-detail-rows">{rows.map(([f, v]) => <div key={f.key}><dt>{label(f)}</dt><dd>{v}{f.note && <small className="biz-detail-note">{en ? f.note[1] : f.note[0]}</small>}</dd></div>)}</dl>}
  </div>;
}
