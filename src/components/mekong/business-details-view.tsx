import { FAMILY_FIELDS, templateById, type FieldSpec } from "@/lib/mekong/business-templates";
import { WIZARD_COPY } from "@/lib/mekong/merchant-copy";
import { formatPi } from "@/lib/mekong/money";
import { Money } from "./money";
import { useMekong } from "./context";

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => !!v && typeof v === "object" && !Array.isArray(v);
/** Public category sections (menu, rooms, vehicles, packages, price tables); empty sections stay hidden. */
export function BusinessDetailsView({ template, details, currency }: { template: string | null; details: unknown; currency: string }) {
  const { language } = useMekong(), en = language === "en", w = WIZARD_COPY[language], t = templateById(template);
  if (!t || !isRec(details)) return null;
  const label = (f: FieldSpec) => en ? f.en.replace(/\*$/, "") : f.vi.replace(/\*$/, "");
  const value = (f: FieldSpec, v: unknown) => {
    if (v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length)) return null;
    if (f.kind === "money" && typeof v === "number") return <Money amount={v} currency={currency} />;
    if (f.key === "deposit_pi" && typeof v === "number") return formatPi(v, en ? "en-US" : "vi-VN");
    if (f.kind === "bool") return v === true ? w.yes : w.no;
    if (f.kind === "multi" && Array.isArray(v)) return v.map(k => f.options?.find(o => o[0] === k)).filter(Boolean).map(o => en ? o![2] : o![1]).join(" · ");
    if (f.kind === "select") { const o = f.options?.find(x => x[0] === String(v)); return o ? (en ? o[2] : o[1]) : String(v); }
    return String(v);
  };
  const fields = FAMILY_FIELDS[t.family].filter(f => !(f.key === "stars" && !t.stars));
  const lists = fields.filter(f => f.kind === "list" && Array.isArray(details[f.key]) && (details[f.key] as unknown[]).length);
  const rows = fields.filter(f => f.kind !== "list").map(f => [f, value(f, details[f.key])] as const).filter(([, v]) => v !== null);
  if (!lists.length && !rows.length) return null;
  return <div className="biz-details">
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
