import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { sc } from "@/lib/mekong/share-copy";
import { Link } from "@tanstack/react-router";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowDown, Globe2, Heart, Languages, Maximize2, Minimize2, Send, Flag, Trash2, MoreHorizontal, Reply, Smile, UserPlus, Ban, UserRound, X, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { deleteCountryChat, getCountryChat, getChatAccess, getChatUpdates, reactToChat, reportCountryChat, sendCountryChat } from "@/lib/mekong/country-chat.functions";
import { toggleFollow } from "@/lib/mekong/data.functions";
import { setMemberBlocked } from "@/lib/mekong/content-privacy.functions";
import { COUNTRY_CODES, countryName } from "@/lib/mekong/countries";
import { CHAT_REACTIONS, WORLD_CHAT_ROOM, chatAtBottom, mergeChatMessages } from "@/lib/mekong/world-chat";
import { relativeTime } from "@/lib/mekong/post-menu";
import { CountryFlag } from "./country-flag";
import { Avatar } from "./avatar";
import { ChatText } from "./chat-text";
import { MemberIdentity } from "./identity-badge";
import { useMekong } from "./context";
type ChatPage = Awaited<ReturnType<typeof getCountryChat>>;
type Message = ChatPage["messages"][number];
type LocalMessage = { id: string; body: string; language: ReturnType<typeof useMekong>["preferredLanguage"]; reply_to: string | null; state: "sending" | "sent" | "error"; error: string };

/** One shared chat stack: ZZ is World Square; ISO rooms keep their country identity. */
export function CountryChat({ country }: { country: string }) {
  const { language, preferredLanguage, user } = useMekong(), en = language === "en", world = country === WORLD_CHAT_ROOM;
  const client = useQueryClient(), key = ["country-chat", country, user?.id] as const;
  const get = useServerFn(getCountryChat), accessFn = useServerFn(getChatAccess), update = useServerFn(getChatUpdates), send = useServerFn(sendCountryChat), del = useServerFn(deleteCountryChat), report = useServerFn(reportCountryChat), react = useServerFn(reactToChat), follow = useServerFn(toggleFollow), block = useServerFn(setMemberBlocked);
  const access = useQuery({ queryKey: ["private", "chat-access", user?.id], queryFn: () => accessFn(), enabled: !!user, retry: false });
  const q = useInfiniteQuery({ queryKey: key, initialPageParam: null as string | null, queryFn: ({ pageParam }) => get({ data: { country, before: pageParam, after: null } }), getNextPageParam: page => page.more ? page.messages[0]?.created_at : undefined, refetchOnWindowFocus: false, staleTime: Infinity });
  const blocks = useQuery({ queryKey: ["private", "chat-blocks", user?.id], enabled: !!user, queryFn: async () => { if (!user) return []; const r = await supabase.from("member_blocks").select("blocked_id").eq("user_id", user.id).limit(1000); return (r.data ?? []).map(b => b.blocked_id); } });
  const [menuUser, setMenuUser] = useState<string | null>(null);
  const [messageMenu, setMessageMenu] = useState<string | null>(null), longPress = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelLongPress = () => { if (longPress.current) clearTimeout(longPress.current); longPress.current = null; };
  useEffect(() => cancelLongPress, []);
  const following = useQuery({ queryKey: ["private", "chat-follow", user?.id, menuUser], enabled: !!user && !!menuUser, queryFn: async () => { if (!user || !menuUser) return false; const r = await supabase.from("follows").select("following_id").eq("follower_id", user.id).eq("following_id", menuUser).maybeSingle(); return !!r.data; } });
  const [online, setOnline] = useState(0), [countries, setCountries] = useState(0), [connected, setConnected] = useState(false), [text, setText] = useState(""), [automatic, setAutomatic] = useState(true), [full, setFull] = useState(false), [reply, setReply] = useState<Message | null>(null), [queue, setQueue] = useState<LocalMessage[]>([]), [newCount, setNewCount] = useState(0);
  const list = useRef<HTMLDivElement>(null), visible = useRef(new Set<string>()), messagesRef = useRef<Message[]>([]), atBottom = useRef(true), older = useRef<{ height: number; top: number } | null>(null), initial = useRef(true), refreshing = useRef(false);
  useEffect(() => {
    if (!full) return;
    const root = list.current?.closest(".country-chat"); if (!(root instanceof HTMLElement)) return;
    const viewport = window.visualViewport, sync = () => { root.style.setProperty("--chat-viewport-height", `${viewport?.height ?? window.innerHeight}px`); root.style.setProperty("--chat-viewport-top", `${viewport?.offsetTop ?? 0}px`); };
    sync(); viewport?.addEventListener("resize", sync); viewport?.addEventListener("scroll", sync);
    return () => { viewport?.removeEventListener("resize", sync); viewport?.removeEventListener("scroll", sync); root.style.removeProperty("--chat-viewport-height"); root.style.removeProperty("--chat-viewport-top"); };
  }, [full]);
  const hidden = new Set(blocks.data ?? []);
  const messages = mergeChatMessages([], q.data?.pages.flatMap(p => p.messages) ?? []).filter(m => !hidden.has(m.user_id));
  messagesRef.current = messages;
  const avatars: Record<string, string> = Object.assign({}, ...(q.data?.pages.map(p => p.avatars) ?? []));
  const onVisible = useCallback((id: string, shown: boolean) => { if (shown) visible.current.add(id); else visible.current.delete(id); }, []);
  async function refresh() {
    if (refreshing.current) return; refreshing.current = true;
    try {
      const previous = messagesRef.current, result = await update({ data: { country, before: null, after: previous.at(-1)?.created_at ?? null, visible: [...visible.current].slice(0, 30) } });
      const known = new Set(previous.map(m => m.id)), added = result.messages.filter(m => !known.has(m.id)).length;
      if (!atBottom.current && added) setNewCount(n => n + added);
      client.setQueryData<typeof q.data>(key, old => {
        if (!old?.pages.length) return { pages: [{ messages: result.messages, avatars: result.avatars, more: result.more }], pageParams: [null] };
        const fresh = new Map(result.messages.map(m => [m.id, m]));
        return { ...old, pages: old.pages.map((p, i) => ({ ...p, messages: i === 0 ? mergeChatMessages(p.messages, result.messages, result.removed) : p.messages.filter(m => !result.removed.includes(m.id)).map(m => fresh.get(m.id) ?? m), avatars: { ...p.avatars, ...result.avatars } })) };
      });
      if (result.more) window.setTimeout(() => void refresh(), 500);
    } catch { /* Keep original messages and retry on the next realtime/reconnect event. */ }
    finally { refreshing.current = false; }
  }
  useEffect(() => {
    let active = true, timer: ReturnType<typeof setTimeout> | undefined, retry: ReturnType<typeof setTimeout> | undefined, channel: ReturnType<typeof supabase.channel> | null = null, joins = 0;
    const schedule = () => { if (timer) return; timer = setTimeout(() => { timer = undefined; if (active) void refresh(); }, 500); };
    function connect() {
      if (!active) return;
      const c = supabase.channel(`country-chat-room:${country}`, { config: { private: true, presence: { key: user?.id ?? crypto.randomUUID() } } }); channel = c;
      c.on("broadcast", { event: "refresh" }, schedule).on("presence", { event: "sync" }, () => {
        if (!active) return; const state = c.presenceState<{ country?: string | null }>(); setOnline(Object.keys(state).length);
        const codes = new Set<string>(); Object.values(state).flat().forEach(p => { const code = p["country"]; if (typeof code === "string" && COUNTRY_CODES.includes(code)) codes.add(code); }); setCountries(codes.size);
      }).subscribe(status => {
        if (!active) return;
        if (status === "SUBSCRIBED") { setConnected(true); void c.track({ country: access.data?.country ?? null }); const cached = client.getQueryState(key); if (joins++ > 0 || (cached?.data && Date.now() - cached.dataUpdatedAt > 10000)) schedule(); }
        else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") { setConnected(false); setOnline(0); setCountries(0); if (!retry) retry = setTimeout(() => { retry = undefined; void supabase.removeChannel(c).then(connect); }, 5000); }
      });
    }
    connect(); const onlineAgain = () => schedule(); window.addEventListener("online", onlineAgain);
    return () => { active = false; clearTimeout(timer); clearTimeout(retry); window.removeEventListener("online", onlineAgain); if (channel) void supabase.removeChannel(channel); };
  }, [country, user?.id, access.data?.country, client]);
  useLayoutEffect(() => {
    const el = list.current; if (!el) return;
    if (older.current) { el.scrollTop = older.current.top + el.scrollHeight - older.current.height; older.current = null; }
    else if (initial.current || atBottom.current) { el.scrollTop = el.scrollHeight; initial.current = false; setNewCount(0); }
  }, [messages.length, queue.length]);
  useEffect(() => { setQueue(old => old.filter(m => !messages.some(row => row.id === m.id))); }, [messages.length]);
  const post = useMutation({ mutationFn: (draft: LocalMessage) => send({ data: { id: draft.id, country, body: draft.body, language: draft.language, reply_to: draft.reply_to } }), onSuccess: (_, draft) => { setQueue(old => old.map(m => m.id === draft.id ? { ...m, state: "sent" } : m)); void refresh(); }, onError: (e, draft) => setQueue(old => old.map(m => m.id === draft.id ? { ...m, state: "error", error: e.message } : m)) });
  const remove = useMutation({ mutationFn: (id: string) => del({ data: id }), onSuccess: () => void refresh(), onError: e => toast.error(e.message) });
  const flag = useMutation({ mutationFn: (value: { id: string; account: boolean }) => report({ data: { ...value, reason: value.account ? "Account reported from chat" : "Message reported from chat" } }), onSuccess: () => toast.success(sc(en, "s_56e03c50")), onError: e => toast.error(e.message) });
  const reaction = useMutation({ mutationFn: (value: { id: string; reaction: typeof CHAT_REACTIONS[number] | null }) => react({ data: value }), onSuccess: () => void refresh(), onError: e => toast.error(e.message) });
  const followMember = useMutation({ mutationFn: (id: string) => follow({ data: { user_id: id, following: following.data === true } }), onSuccess: () => void client.invalidateQueries({ queryKey: ["private", "chat-follow"] }), onError: e => toast.error(e.message) });
  const blockMember = useMutation({ mutationFn: (id: string) => block({ data: { id, blocked: true } }), onSuccess: () => void client.invalidateQueries({ queryKey: ["private", "chat-blocks"] }), onError: e => toast.error(e.message) });
  const name = world ? "World Square" : countryName(country, language);
  return <section className={`country-chat${world ? " world-square" : ""}${full ? " is-full" : ""}`} aria-label={name}>
    {world ? <header className="world-square-header">
      <div className="world-square-heading"><span className="world-square-globe"><Globe2 size={26}/></span><div className="min-w-0"><h2>WORLD SQUARE</h2><p>{en ? "One World. No Borders." : "Một thế giới. Không biên giới."}</p></div></div>
      <Button variant="ghost" size="icon" className="world-square-fullscreen" aria-label={full ? sc(en, "s_58ccfb0b") : sc(en, "s_764ff8d9")} onClick={() => setFull(v => !v)}>{full ? <Minimize2 size={18}/> : <Maximize2 size={18}/>}</Button>
      <div className="world-square-header-bottom"><span className="world-square-presence" title={`${countries} ${en ? "countries" : "quốc gia"}`}><i className={connected ? "connected" : ""}/>{connected ? `${online} ${en ? "online" : "trực tuyến"}` : en ? "Connecting…" : "Đang kết nối…"}</span><Button variant="ghost" size="sm" className="world-square-translate" role="switch" aria-checked={automatic} aria-label="Auto Translate" title={en ? "On-device translation" : "Dịch trên thiết bị"} onClick={() => setAutomatic(v => !v)}><Languages size={18}/><span>Auto Translate</span><span className={`world-square-switch${automatic ? " is-on" : ""}`} aria-hidden="true"><i/></span></Button></div>
    </header> : <header className="country-chat-head"><div className="min-w-0"><h2 className="flex items-center gap-2">{name}<span className={`chat-live-dot${connected ? " connected" : ""}`}/>{connected && <small>LIVE</small>}</h2><p><CountryFlag code={country} language={language} size="sm"/>{connected ? `${online} ${en ? "online" : "đang online"}` : en ? "Reconnecting…" : "Đang kết nối…"}</p></div>
      <Button variant="ghost" size="icon" aria-pressed={automatic} aria-label={en ? "On-device translation" : "Dịch trên thiết bị"} title={en ? "On-device translation" : "Dịch trên thiết bị"} onClick={() => setAutomatic(v => !v)} className={automatic ? "text-primary" : ""}><Languages size={18}/></Button>
      <Button variant="ghost" size="icon" aria-label={full ? sc(en, "s_58ccfb0b") : sc(en, "s_764ff8d9")} onClick={() => setFull(v => !v)}>{full ? <Minimize2 size={18}/> : <Maximize2 size={18}/>}</Button>
    </header>}
    <div ref={list} className="country-chat-list" onScroll={() => { const el = list.current; if (!el) return; atBottom.current = chatAtBottom(el.scrollTop, el.scrollHeight, el.clientHeight); if (atBottom.current) setNewCount(0); if (el.scrollTop < 40 && q.hasNextPage && !q.isFetchingNextPage) { older.current = { top: el.scrollTop, height: el.scrollHeight }; void q.fetchNextPage(); } }}>
      {q.isFetchingNextPage && <p className="muted-note">{sc(en, "s_5f02f05c")}</p>}
      {q.isPending ? <p role="status" className="muted-note">{sc(en, "s_5f02f05c")}</p> : messages.length === 0 && !queue.length ? <p className="muted-note">{sc(en, "chat_empty").replace("{0}", name)}</p> : messages.map(m => {
        const mine = m.chat_message_reactions.find(r => r.user_id === user?.id)?.reaction;
        const actions = world ? <><DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="sm" aria-label={en ? "React" : "Cảm xúc"} title={en ? "React" : "Cảm xúc"} aria-pressed={!!mine} disabled={!access.data?.canSend}><Heart size={18}/>{m.chat_message_reactions.length > 0 && <span>{m.chat_message_reactions.length}</span>}</Button></DropdownMenuTrigger><DropdownMenuContent className="flex">{CHAT_REACTIONS.map(emoji => <Button key={emoji} size="icon" variant={mine === emoji ? "secondary" : "ghost"} aria-label={emoji} onClick={() => reaction.mutate({ id: m.id, reaction: mine === emoji ? null : emoji })}>{emoji}</Button>)}</DropdownMenuContent></DropdownMenu><Button variant="ghost" size="icon" aria-label={en ? "Reply" : "Trả lời"} title={en ? "Reply" : "Trả lời"} disabled={!access.data?.canSend} onClick={() => setReply(m)}><Reply size={18}/></Button></> : null;
        const tone = [...m.user_id].reduce((n, char) => n + char.charCodeAt(0), 0) % 5;
        return <div key={m.id} className={`country-chat-msg${m.user_id === user?.id ? " is-mine" : ""}${world ? ` world-author-tone-${tone}` : ""}`} onPointerDown={e => { if (!world || e.pointerType === "mouse" || (e.target instanceof Element && e.target.closest("button,a"))) return; cancelLongPress(); longPress.current = setTimeout(() => setMessageMenu(m.id), 550); }} onPointerUp={cancelLongPress} onPointerCancel={cancelLongPress} onPointerMove={cancelLongPress} onContextMenu={e => { if (world) { e.preventDefault(); setMessageMenu(m.id); } }}><DropdownMenu onOpenChange={open => { if (open) setMenuUser(m.user_id); }}><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="chat-avatar-button" aria-label={m.profiles?.username ?? (en ? "Member" : "Thành viên")}><Avatar name={m.profiles?.username} url={m.profiles?.avatar_path ? avatars[m.profiles.avatar_path] : null}/></Button></DropdownMenuTrigger><DropdownMenuContent>{m.profiles?.handle && <DropdownMenuItem asChild><Link to="/u/$handle" params={{ handle: m.profiles.handle }}><UserRound size={16}/>{en ? "View profile" : "Xem hồ sơ"}</Link></DropdownMenuItem>}{user && user.id !== m.user_id && <><DropdownMenuItem disabled={following.isPending} onSelect={() => followMember.mutate(m.user_id)}><UserPlus size={16}/>{en ? following.data ? "Unfollow" : "Follow" : following.data ? "Bỏ theo dõi" : "Theo dõi"}</DropdownMenuItem><DropdownMenuItem onSelect={() => flag.mutate({ id: m.id, account: true })}><Flag size={16}/>{en ? "Report account" : "Báo cáo tài khoản"}</DropdownMenuItem><DropdownMenuItem onSelect={() => blockMember.mutate(m.user_id)}><Ban size={16}/>{en ? "Block" : "Chặn"}</DropdownMenuItem></>}</DropdownMenuContent></DropdownMenu>
          <div className="min-w-0"><div className="country-chat-meta"><div className="chat-member-identity"><DropdownMenu onOpenChange={open => { if (open) setMenuUser(m.user_id); }}><DropdownMenuTrigger asChild><Button variant="ghost" size="sm" className="chat-name-button"><MemberIdentity name={m.profiles?.username ?? (en ? "Member" : "Thành viên")} userId={m.user_id}/></Button></DropdownMenuTrigger><DropdownMenuContent>{m.profiles?.handle && <DropdownMenuItem asChild><Link to="/u/$handle" params={{ handle: m.profiles.handle }}>{en ? "View profile" : "Xem hồ sơ"}</Link></DropdownMenuItem>}{user && m.user_id !== user.id && <><DropdownMenuItem onSelect={() => followMember.mutate(m.user_id)}>{en ? "Follow" : "Theo dõi"}</DropdownMenuItem><DropdownMenuItem onSelect={() => flag.mutate({ id: m.id, account: true })}>{en ? "Report account" : "Báo cáo tài khoản"}</DropdownMenuItem><DropdownMenuItem onSelect={() => blockMember.mutate(m.user_id)}>{en ? "Block" : "Chặn"}</DropdownMenuItem></>}</DropdownMenuContent></DropdownMenu>{m.profiles?.country_code && <CountryFlag code={m.profiles.country_code} language={language} size="sm"/>}</div><time dateTime={m.created_at}>{world ? new Date(m.created_at).toLocaleTimeString(language === "vi" ? "vi-VN" : "en-GB", { hour: "2-digit", minute: "2-digit", hour12: false }) : relativeTime(m.created_at, language)}</time></div>
            {m.reply_to && <blockquote className="chat-quote">{m.reply?.body ?? (en ? "Content is no longer available" : "Nội dung không còn khả dụng")}</blockquote>}
            <ChatText id={m.id} body={m.body} source={m.language} automatic={automatic} onVisible={onVisible} compact={world} actions={actions}/>
            {!world && <div className="chat-reactions">{CHAT_REACTIONS.map(emoji => { const count = m.chat_message_reactions.filter(r => r.reaction === emoji).length; return count ? <Button key={emoji} variant={mine === emoji ? "secondary" : "ghost"} size="sm" disabled={!access.data?.canSend} onClick={() => reaction.mutate({ id: m.id, reaction: mine === emoji ? null : emoji })}>{emoji} {count}</Button> : null; })}<DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={en ? "React" : "Cảm xúc"} disabled={!access.data?.canSend}><Smile size={16}/></Button></DropdownMenuTrigger><DropdownMenuContent className="flex">{CHAT_REACTIONS.map(emoji => <Button key={emoji} size="icon" variant="ghost" onClick={() => reaction.mutate({ id: m.id, reaction: mine === emoji ? null : emoji })}>{emoji}</Button>)}</DropdownMenuContent></DropdownMenu><Button variant="ghost" size="sm" disabled={!access.data?.canSend} onClick={() => setReply(m)}><Reply size={14}/>{en ? "Reply" : "Trả lời"}</Button></div>}
          </div><DropdownMenu open={messageMenu === m.id} onOpenChange={open => setMessageMenu(open ? m.id : null)}><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="country-chat-more" aria-label={sc(en, "s_04a07156")}><MoreHorizontal size={18}/></Button></DropdownMenuTrigger><DropdownMenuContent align="end">{user && <DropdownMenuItem onSelect={() => flag.mutate({ id: m.id, account: false })}><Flag size={16}/>{en ? "Report message" : "Báo cáo tin nhắn"}</DropdownMenuItem>}{(m.user_id === user?.id || access.data?.owner) && <DropdownMenuItem className="text-destructive" onSelect={() => remove.mutate(m.id)}><Trash2 size={16}/>{sc(en, "s_f2a6c498")}</DropdownMenuItem>}</DropdownMenuContent></DropdownMenu>
        </div>;
      })}
      {queue.map(m => <div key={m.id} className="chat-pending"><p>{m.body}</p><small>{m.state === "sending" ? en ? "Sending…" : "Đang gửi…" : m.state === "sent" ? en ? "Sent" : "Đã gửi" : m.error}</small>{m.state === "error" && <Button variant="ghost" size="sm" onClick={() => { setQueue(old => old.map(row => row.id === m.id ? { ...row, state: "sending" } : row)); post.mutate(m); }}><RotateCcw size={14}/>{en ? "Retry" : "Thử lại"}</Button>}</div>)}
    </div>
    {newCount > 0 && <Button variant="secondary" size="sm" className="chat-new-messages" onClick={() => { const el = list.current; if (el) el.scrollTop = el.scrollHeight; atBottom.current = true; setNewCount(0); }}><ArrowDown size={14}/>{newCount} {en ? "new messages" : "tin nhắn mới"}</Button>}
    {access.data?.canSend ? <div className="chat-composer">{!world && <small className="chat-translation-status">{automatic ? en ? "Device translation on" : "Dịch trên thiết bị: bật" : en ? "Original text" : "Bản gốc"}</small>}{reply && <div className="chat-reply-draft"><span>{reply.body}</span><Button size="icon" variant="ghost" aria-label={en ? "Cancel reply" : "Bỏ trả lời"} onClick={() => setReply(null)}><X size={16}/></Button></div>}<form className="country-chat-form" onSubmit={e => { e.preventDefault(); if (!text.trim()) return; const draft: LocalMessage = { id: crypto.randomUUID(), body: text.trim(), language: preferredLanguage, reply_to: reply?.id ?? null, state: "sending", error: "" }; setQueue(old => [...old, draft]); setText(""); setReply(null); atBottom.current = true; post.mutate(draft); }}>
      <DropdownMenu><DropdownMenuTrigger asChild><Button type="button" size="icon" variant="ghost" className="chat-emoji-button" aria-label={en ? "Emoji" : "Biểu tượng cảm xúc"}><Smile size={20}/></Button></DropdownMenuTrigger><DropdownMenuContent className="flex">{CHAT_REACTIONS.map(emoji => <Button key={emoji} type="button" variant="ghost" size="icon" onClick={() => setText(value => `${value}${emoji}`.slice(0, 500))}>{emoji}</Button>)}</DropdownMenuContent></DropdownMenu><Input value={text} onChange={e => setText(e.target.value)} maxLength={500} placeholder={world ? en ? "Say hello to the world…" : "Gửi lời chào đến thế giới…" : sc(en, "chat_placeholder").replace("{0}", name)} aria-label={sc(en, "s_4c2a8fe7")}/><Button type="submit" size="icon" className="chat-send-button" aria-label={sc(en, "s_94966d90")} disabled={!text.trim()}><Send size={20}/></Button>
    </form></div> : <p className="country-chat-guest">{user ? en ? "Chat is unavailable for this account. Pi linkage or owner approval may be required." : "Tài khoản chưa thể trò chuyện. Cần liên kết Pi hoặc được chủ app duyệt." : <Link to="/welcome">{sc(en, "s_e08f47b3")}</Link>}</p>}
  </section>;
}
