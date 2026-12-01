import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Bookmark, ChevronRight, Heart, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { getMyFlightQuotes } from "@/lib/mekong/flight-agents.functions";
import { discoveryQuery } from "@/lib/mekong/queries";
import { useMekong, usePrivateData } from "./context";
import { useProfileExtras } from "./use-profile-extras";
import { MomentCard } from "./moment-card";
import { PlaceCard } from "./places";
import { MyFlightQuotes } from "./flight-agents-ui";

export type JourneyCollection = "quotes" | "saved" | "favorites";
export function JourneyCollections({ view, onView }: { view?: JourneyCollection | undefined; onView: (view: JourneyCollection | undefined) => void }) {
 const uiCopy = useUiCopy();

  const { user, language } = useMekong(), en = language === "en";
  const extras = useProfileExtras(), privateData = usePrivateData(), discovery = useSuspenseQuery(discoveryQuery);
  const getQuotes = useServerFn(getMyFlightQuotes);
  const quotes = useQuery({queryKey: ["private", "flight-quotes", user?.id], queryFn: () => getQuotes(), enabled: !!user});
  if (!user) return null;
  const favorites = discovery.data.places.filter(p => privateData.data?.favorites.some(f => f.place_id === p.id));
  const rows = [
    {key: "quotes" as const, icon: Ticket, label: en ? uiCopy.u_a2e7116757 : uiCopy.u_a2e7116757, count: quotes.data?.length},
    {key: "saved" as const, icon: Bookmark, label: en ? uiCopy.u_58985892fb : uiCopy.u_58985892fb, count: extras.data?.savedPosts.length},
    {key: "favorites" as const, icon: Heart, label: en ? uiCopy.u_cacb804552 : uiCopy.u_cacb804552, count: privateData.data?.favorites.length},
  ];
  const active = rows.find(r => r.key === view), loading = view === "quotes" ? quotes.isPending : view === "saved" ? extras.isPending : privateData.isPending;
  const error = view === "quotes" ? quotes.error : view === "saved" ? extras.error : privateData.error;
  return <section className="journey-collections"><div className="divide-y divide-border">{rows.map(({key, icon: Icon, label, count}) => <Button key={key} variant="ghost" className="settings-row" onClick={() => onView(key)}><Icon size={20} className="shrink-0 text-primary"/><span className="min-w-0 flex-1 text-left">{label}</span><span className="text-sm text-muted-foreground">{count ?? "…"}</span><ChevronRight size={18} className="shrink-0 text-muted-foreground"/></Button>)}</div>
    <Sheet open={!!view} onOpenChange={open => {if (!open) onView(undefined);}}><SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto"><SheetHeader><SheetTitle>{active?.label}</SheetTitle></SheetHeader><div className="mt-4 grid gap-4">{loading ? <p role="status">{en ? uiCopy.u_577a1d5910 : uiCopy.u_577a1d5910}</p> : error ? <p role="alert">{error.message}</p> : view === "quotes" ? (quotes.data?.length ? <MyFlightQuotes/> : <p className="muted-note">{en ? uiCopy.u_52f346913e : uiCopy.u_52f346913e}</p>) : view === "saved" ? (extras.data?.savedPosts.length ? extras.data.savedPosts.map(p => <MomentCard key={p.id} moment={p}/>) : <p className="muted-note">{en ? uiCopy.u_2b6e2515b0 : uiCopy.u_2b6e2515b0}</p>) : favorites.length ? favorites.map(p => <PlaceCard key={p.id} place={p}/>) : <p className="muted-note">{en ? uiCopy.u_273da737f8 : uiCopy.u_273da737f8}</p>}</div></SheetContent></Sheet>
  </section>;
}