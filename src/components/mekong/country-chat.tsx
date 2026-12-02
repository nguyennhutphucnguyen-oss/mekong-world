import { useEffect, useRef, useState } from "react";
import { sc } from "@/lib/mekong/share-copy";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Languages, Maximize2, Minimize2, Send, Flag, Trash2, MoreHorizontal } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { deleteCountryChat, getCountryChat, reportCountryChat, sendCountryChat } from "@/lib/mekong/country-chat.functions";
import { countryName } from "@/lib/mekong/countries";
import { relativeTime } from "@/lib/mekong/post-menu";
import { CountryFlag } from "./country-flag";
import { Avatar } from "./avatar";
import { TranslatedContent } from "./translated-content";
import { useMekong } from "./context";

/** One live room per ISO country; guests read, signed-in Pi members send. */
export function CountryChat({ country }: { country: string }) {
  const { language, user, t } = useMekong(), en = language === "en";
  const client = useQueryClient(), key = ["country-chat", country];
  const get = useServerFn(getCountryChat), send = useServerFn(sendCountryChat), del = useServerFn(deleteCountryChat), report = useServerFn(reportCountryChat);
  const q = useQuery({ queryKey: key, queryFn: () => get({ data: country }), refetchOnWindowFocus: false });
  const blocks = useQuery({ queryKey: ["private", "chat-blocks", user?.id], enabled: !!user, queryFn: async () => { const r = await supabase.from("member_blocks").select("blocked_id"); return (r.data ?? []).map(b => b.blocked_id); } });
  const [online, setOnline] = useState(0), [text, setText] = useState(""), [translate, setTranslate] = useState(true), [full, setFull] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const messages = supabase.channel(`country-chat-${country}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "country_chat_messages", filter: `country=eq.${country}` }, () => { clearTimeout(timer); timer = setTimeout(() => void client.invalidateQueries({ queryKey: ["country-chat", country] }), 250); })
      .subscribe();
    const presence = supabase.channel(`country-chat-presence-${country}`, { config: { presence: { key: crypto.randomUUID() } } });
    presence.on("presence", { event: "sync" }, () => setOnline(Object.keys(presence.presenceState()).length))
      .subscribe(status => { if (status === "SUBSCRIBED") void presence.track({ at: Date.now() }); });
    return () => { clearTimeout(timer); void supabase.removeChannel(messages); void supabase.removeChannel(presence); };
  }, [country, client]);
  const hidden = new Set(blocks.data ?? []);
  const messages = (q.data?.messages ?? []).filter(m => !hidden.has(m.user_id));
  useEffect(() => { const el = list.current; if (el) el.scrollTop = el.scrollHeight; }, [messages.length]);
  const post = useMutation({ mutationFn: () => send({ data: { country, body: text, language } }), onSuccess: () => { setText(""); void client.invalidateQueries({ queryKey: key }); }, onError: e => toast.error(e.message) });
  const remove = useMutation({ mutationFn: (id: string) => del({ data: id }), onSuccess: () => void client.invalidateQueries({ queryKey: key }), onError: e => toast.error(e.message) });
  const flag = useMutation({ mutationFn: (id: string) => report({ data: { id, reason: "Reported from country chat" } }), onSuccess: () => toast.success(sc(en, "s_56e03c50")), onError: e => toast.error(e.message) });
  const name = countryName(country, language);
  return <section className={`country-chat ${full ? "is-full" : ""}`} aria-label={sc(en, "s_767bb915")}>
    <header className="country-chat-head">
      <div className="min-w-0"><h2>{sc(en, "s_767bb915")}</h2><p><CountryFlag code={country} language={language} /> {name} · <span className="country-chat-online"><i aria-hidden="true" />{online} {sc(en, "s_7f461654")}</span></p></div>
      <Button variant="ghost" size="icon" aria-pressed={translate} aria-label={sc(en, "s_b27087a2")} title={sc(en, "s_b27087a2")} onClick={() => setTranslate(v => !v)} className={translate ? "text-primary" : ""}><Languages /></Button>
      <Button variant="ghost" size="icon" aria-label={full ? (sc(en, "s_58ccfb0b")) : (sc(en, "s_764ff8d9"))} onClick={() => setFull(v => !v)}>{full ? <Minimize2 /> : <Maximize2 />}</Button>
    </header>
    <div ref={list} className="country-chat-list" aria-live="polite">
      {q.isPending ? <p className="muted-note" role="status">{sc(en, "s_5f02f05c")}</p>
        : messages.length === 0 ? <p className="muted-note">{sc(en, "chat_empty").replace("{0}", name)}</p>
        : messages.map(m => <div key={m.id} className={`country-chat-msg ${m.user_id === user?.id ? "is-mine" : ""}`}>
          <Avatar name={m.profiles?.username} url={m.profiles?.avatar_path ? q.data?.avatars[m.profiles.avatar_path] : null} />
          <div className="min-w-0">
            <p className="country-chat-meta">{m.profiles?.handle ? <Link to="/u/$handle" params={{ handle: m.profiles.handle }}>{m.profiles.username}</Link> : <strong>{m.profiles?.username}</strong>}{m.profiles?.country_code && <CountryFlag code={m.profiles.country_code} language={language} />}<time dateTime={m.created_at}>{relativeTime(m.created_at, language)}</time></p>
            {translate ? <TranslatedContent kind="chat" id={m.id} original={m.body} source={m.language} auto /> : <p className="whitespace-pre-wrap break-words">{m.body}</p>}
          </div>
          {user && <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="country-chat-more" aria-label={sc(en, "s_04a07156")}><MoreHorizontal /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">
            {m.user_id === user.id ? <DropdownMenuItem className="text-destructive" onSelect={() => remove.mutate(m.id)}><Trash2 />{sc(en, "s_f2a6c498")}</DropdownMenuItem> : <DropdownMenuItem onSelect={() => flag.mutate(m.id)}><Flag />{t.report}</DropdownMenuItem>}
          </DropdownMenuContent></DropdownMenu>}
        </div>)}
    </div>
    {user ? <form className="country-chat-form" onSubmit={e => { e.preventDefault(); if (text.trim()) post.mutate(); }}>
      <Input value={text} onChange={e => setText(e.target.value)} maxLength={500} placeholder={sc(en, "chat_placeholder").replace("{0}", name)} aria-label={sc(en, "s_4c2a8fe7")} />
      <Button size="icon" aria-label={sc(en, "s_94966d90")} disabled={post.isPending || !text.trim()}><Send className={post.isPending ? "animate-pulse" : ""} /></Button>
    </form> : <p className="country-chat-guest"><Link to="/welcome">{sc(en, "s_e08f47b3")}</Link></p>}
  </section>;
}
