import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { words, type Language } from "@/lib/mekong/content";
import { customerCurrency } from "@/lib/mekong/pricing";
import { pickDisplayCurrency } from "@/lib/mekong/money";
import { requestCountry } from "@/lib/mekong/journey-ai.functions";
import { FIAT_CODES } from "@/lib/mekong/place-validation";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { getLanguagePreferences, saveLanguagePreferences } from "@/lib/mekong/translation.functions";
import { resolveLanguage, navigationWords, languageDirection, type TranslationLanguage } from "@/lib/mekong/languages";
const Context = createContext<{
  language: Language;
  setLanguage: (l: Language) => void;
  preferredLanguage: TranslationLanguage;
  setPreferredLanguage: (l: TranslationLanguage) => void;
  autoTranslate: boolean;
  setAutoTranslate: (automatic: boolean) => void;
  t: typeof words.en;
  user: User | null;
  ready: boolean;
  localCurrency: string;
  setLocalCurrency: (currency: string) => void;
  noteGpsCountry: (country: string | null) => void;
}>({ language: "en", setLanguage: () => {}, preferredLanguage: "en", setPreferredLanguage: () => {}, autoTranslate: false, setAutoTranslate: () => {}, t: words.en, user: null, ready: false, localCurrency: "USD", setLocalCurrency: () => {}, noteGpsCountry: () => {} });
export function MekongProvider({ children }: { children: ReactNode }) {
  const [language, setLang] = useState<Language>("en");
  const [preferredLanguage, setPreferred] = useState<TranslationLanguage>("en");
  const [autoTranslate, setAutomatic] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [localCurrency, setCurrency] = useState("USD");
  const [currencyChosen, setCurrencyChosen] = useState(false);
  const client = useQueryClient();
  const router = useRouter();
  const readPreferences = useServerFn(getLanguagePreferences);
  const writePreferences = useServerFn(saveLanguagePreferences);
  const preferences = useQuery({queryKey:["private","language-preferences",user?.id],enabled:!!user,queryFn:()=>readPreferences(),retry:false});
  useEffect(()=>{if(preferences.data){const l=resolveLanguage(preferences.data.language_code);setPreferred(l);setLang(l==="vi"?"vi":"en");setAutomatic(preferences.data.auto_translate);}},[preferences.data]);
  useEffect(()=>{document.documentElement.lang=preferredLanguage;document.documentElement.dir=languageDirection(preferredLanguage);},[preferredLanguage]);
  function persistPreferences(l: TranslationLanguage, automatic: boolean) {
    localStorage.setItem("mekong-language",l);localStorage.setItem("mekong-auto-translate",String(automatic));
    if(user)void writePreferences({data:{language:l,automatic}}).then(()=>client.invalidateQueries({queryKey:["private","language-preferences"]})).catch(()=>toast.error("Language preference could not be saved to your account."));
  }
  function setPreferredLanguage(l:TranslationLanguage){setPreferred(l);setLang(l==="vi"?"vi":"en");persistPreferences(l,autoTranslate);}
  function setAutoTranslate(automatic:boolean){setAutomatic(automatic);persistPreferences(preferredLanguage,automatic);}
  // Display currency: saved choice → consented GPS country (noteGpsCountry) → request-IP country → USD.
  const ipCountry = useServerFn(requestCountry);
  const [gpsCurrency, setGpsCurrency] = useState<string | null>(null);
  useEffect(() => {
    const stored = localStorage.getItem("mekong-local-currency");
    if (stored && FIAT_CODES.includes(stored)) { setCurrency(stored); setCurrencyChosen(true); return; }
    void ipCountry().then(r => { if (!currencyChosen) setCurrency(c => gpsCurrency ?? (c === "USD" ? pickDisplayCurrency({ ipCountry: r.country }) : c)); }).catch(() => {});
  }, []);
  function noteGpsCountry(country: string | null) {
    const v = country ? customerCurrency(country) : null;
    if (!v || currencyChosen || localStorage.getItem("mekong-local-currency")) return;
    setGpsCurrency(v); setCurrency(v);
  }
  function setLocalCurrency(currency: string) {
    if (!FIAT_CODES.includes(currency)) return;
    setCurrency(currency); setCurrencyChosen(true);
    localStorage.setItem("mekong-local-currency", currency);
  }
  useEffect(() => {
    const stored = localStorage.getItem("mekong-language");
    const initial=resolveLanguage(stored??navigator.language);setPreferred(initial);setLang(initial==="vi"?"vi":"en");
    setAutomatic(localStorage.getItem("mekong-auto-translate")==="true");
    let active = true;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (
        event === "INITIAL_SESSION" ||
        event === "SIGNED_IN" ||
        event === "SIGNED_OUT" ||
        event === "USER_UPDATED"
      ) {
        setUser(session?.user ?? null);
        setReady(true);
      }
      if ((event === "INITIAL_SESSION" && session?.user) || event === "SIGNED_IN" || event === "USER_UPDATED") {
        client.invalidateQueries();
        router.invalidate();
      }
      if (event === "SIGNED_OUT") {
        client.removeQueries({ queryKey: ["private"] });
        client.removeQueries({ queryKey: ["public-profile"] });
        client.invalidateQueries({ queryKey: ["discovery"] });
        router.invalidate();
      }
    });
    supabase.auth.getUser().then(({ data }) => {
      if (active) {
        setUser(data.user);
        setReady(true);
      }
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [client, router]);
  function setLanguage(l: Language) {
    setPreferredLanguage(l);
  }
  return (
    <Context.Provider value={{ language, setLanguage, preferredLanguage, setPreferredLanguage, autoTranslate, setAutoTranslate, t: {...words[language],...navigationWords(preferredLanguage)}, user, ready, localCurrency, setLocalCurrency, noteGpsCountry }}>
      {children}
    </Context.Provider>
  );
}
export const useMekong = () => useContext(Context);
export function usePrivateData() {
  const { user } = useMekong();
  return useQuery({
    queryKey: ["private", user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) throw new Error("Sign in required");
      const [profile, posts, favorites, role] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).single(),
        supabase
          .from("posts")
          .select(
            "*, profiles!posts_user_id_fkey(username, handle, avatar_path), likes(user_id, metric_eligible, reaction), comments(metric_eligible, id, body, user_id, parent_id, created_at, status, profiles!comments_user_id_fkey(username, handle, avatar_path))",
          )
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(100),
        supabase.from("favorites").select("place_id").eq("user_id", user.id).limit(100),
        supabase.rpc("has_role", { _user_id: user.id, _role: "admin" }),
      ]);
      if (profile.error) throw new Error(profile.error.message);
      if (posts.error) throw new Error(posts.error.message);
      if (favorites.error) throw new Error(favorites.error.message);
      return {
        profile: profile.data,
        posts: posts.data,
        favorites: favorites.data,
        isAdmin: role.data === true,
      };
    },
  });
}
