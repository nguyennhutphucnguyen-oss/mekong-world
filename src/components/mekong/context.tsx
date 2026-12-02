import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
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
import { resolveInterfaceLanguage } from "@/lib/mekong/interface-language";
import { resolveLanguage, navigationWords, type TranslationLanguage } from "@/lib/mekong/languages";
import { postSelect } from "@/lib/mekong/post-select";
import { refreshForAuthEvent } from "@/lib/mekong/auth-transitions";
import { useBackgroundNotifications } from "./use-background-notifications";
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
  profileCountry: string | null;
  setLocalCurrency: (currency: string) => void;
  noteGpsCountry: (country: string | null) => void;
}>({ language: "en", setLanguage: () => {}, preferredLanguage: "en", setPreferredLanguage: () => {}, autoTranslate: false, setAutoTranslate: () => {}, t: words.en, user: null, ready: false, localCurrency: "USD", profileCountry:null, setLocalCurrency: () => {}, noteGpsCountry: () => {} });
export function MekongProvider({ children }: { children: ReactNode }) {
 const uiCopy = useUiCopy();

  const [language, setLang] = useState<Language>("en");
  const [preferredLanguage, setPreferred] = useState<TranslationLanguage>("en");
  const [autoTranslate, setAutomatic] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  useBackgroundNotifications(user?.id);
  const [ready, setReady] = useState(false);
  const [localCurrency, setCurrency] = useState("USD");
  const [currencyChosen, setCurrencyChosen] = useState(false);
  const client = useQueryClient();
  const router = useRouter();
  const readPreferences = useServerFn(getLanguagePreferences);
  const writePreferences = useServerFn(saveLanguagePreferences);
  const preferences = useQuery({queryKey:["private","language-preferences",user?.id],enabled:!!user,queryFn:()=>readPreferences(),retry:false});
  const interfaceProfile = useQuery({queryKey:["private","interface-language",user?.id],enabled:!!user,staleTime:60000,queryFn:async()=>{if(!user)return null;const r=await supabase.from("profiles").select("country_code,language").eq("id",user.id).maybeSingle();if(r.error)throw r.error;return r.data;},retry:false});
  const profileCountry=interfaceProfile.data?.country_code??null;
  const profileCurrency=useRef<string|null>(null);
  profileCurrency.current=profileCountry?customerCurrency(profileCountry):null;
  useEffect(()=>{if(!localStorage.getItem("mekong-local-currency")&&profileCurrency.current)setCurrency(profileCurrency.current);},[profileCountry]);
  useEffect(()=>{if(preferences.data){setPreferred(resolveLanguage(preferences.data.language_code));setAutomatic(preferences.data.auto_translate);}},[preferences.data]);
  useEffect(()=>{const explicit=localStorage.getItem("mekong-interface-language");const previous=preferences.data?.language_code ?? localStorage.getItem("mekong-language") ?? interfaceProfile.data?.language ?? navigator.language;setLang(resolveInterfaceLanguage(explicit ?? previous,interfaceProfile.data?.country_code));},[preferences.data,interfaceProfile.data]);
  useEffect(()=>{document.documentElement.lang=language;document.documentElement.dir="ltr";},[language]);
  function persistPreferences(l: TranslationLanguage, automatic: boolean) {
    localStorage.setItem("mekong-language",l);localStorage.setItem("mekong-auto-translate",String(automatic));
    if(user)void writePreferences({data:{language:l,automatic}}).then(()=>client.invalidateQueries({queryKey:["private","language-preferences"]})).catch(()=>toast.error(uiCopy.u_e87a24bacf));
  }
  function setPreferredLanguage(l:TranslationLanguage){setPreferred(l);persistPreferences(l,autoTranslate);}
  function setAutoTranslate(automatic:boolean){setAutomatic(automatic);persistPreferences(preferredLanguage,automatic);}
  // Display currency: saved choice → consented GPS country (noteGpsCountry) → request-IP country → USD.
  const ipCountry = useServerFn(requestCountry);
  const [gpsCurrency, setGpsCurrency] = useState<string | null>(null);
  useEffect(() => {
    const stored = localStorage.getItem("mekong-local-currency");
    if (stored && FIAT_CODES.includes(stored)) { setCurrency(stored); setCurrencyChosen(true); return; }
    void ipCountry().then(r => { if (!localStorage.getItem("mekong-local-currency")&&!profileCurrency.current) setCurrency(c => gpsCurrency ?? (c === "USD" ? pickDisplayCurrency({ ipCountry: r.country }) : c)); }).catch(() => {});
  }, []);
  function noteGpsCountry(country: string | null) {
    const v = country ? customerCurrency(country) : null;
    if (!v || currencyChosen || profileCurrency.current || localStorage.getItem("mekong-local-currency")) return;
    setGpsCurrency(v); setCurrency(v);
  }
  function setLocalCurrency(currency: string) {
    if (!FIAT_CODES.includes(currency)) return;
    setCurrency(currency); setCurrencyChosen(true);
    localStorage.setItem("mekong-local-currency", currency);
  }
  useEffect(() => {
    const stored = localStorage.getItem("mekong-language");
    const initial=resolveLanguage(stored??navigator.language);setPreferred(initial);setLang(resolveInterfaceLanguage(localStorage.getItem("mekong-interface-language") ?? stored ?? navigator.language));
    setAutomatic(localStorage.getItem("mekong-auto-translate")==="true");
    let active = true;
    let identityId: string | null = null;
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
      const nextId=session?.user.id ?? null;
      if (refreshForAuthEvent(event,identityId,nextId)) {
        client.invalidateQueries({queryKey:["private"]});
        client.invalidateQueries({queryKey:["discovery"]});
        router.invalidate();
      }
      identityId=nextId;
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
  // A choice made on the sign-in screen is copied to the member profile once signed in.
  useEffect(()=>{if(!user)return;const pending=localStorage.getItem("mekong-signin-language-pending");if(pending!=="vi"&&pending!=="en")return;void supabase.from("profiles").update({language:pending}).eq("id",user.id).then(r=>{if(!r.error)localStorage.removeItem("mekong-signin-language-pending");});},[user?.id]);
  function setLanguage(l: Language) {
    setLang(l);
    localStorage.setItem("mekong-interface-language",l);
  }
  return (
    <Context.Provider value={{ language, setLanguage, preferredLanguage, setPreferredLanguage, autoTranslate, setAutoTranslate, t: {...words[language],...navigationWords(language)}, user, ready, localCurrency, profileCountry, setLocalCurrency, noteGpsCountry }}>
      {children}
    </Context.Provider>
  );
}
export const useMekong = () => useContext(Context);
export function usePrivateData() {
 const uiCopy = useUiCopy();

  const { user } = useMekong();
  return useQuery({
    queryKey: ["private", user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) throw new Error(uiCopy.u_e5b963ae85);
      const [profile, posts, favorites, role] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).single(),
        supabase
          .from("posts")
          .select(
            postSelect,
          )
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(100),
        supabase.from("favorites").select("place_id").eq("user_id", user.id).limit(100),
        supabase.rpc("has_role", { _user_id: user.id, _role: "owner" }),
      ]);
      if (profile.error) throw new Error(profile.error.message);
      if (posts.error) throw new Error(posts.error.message);
      if (favorites.error) throw new Error(favorites.error.message);
      return {
        profile: {...profile.data, handle: profile.data.public_handle, country: profile.data.country_code ?? ""},
        posts: posts.data,
        favorites: favorites.data,
        isAdmin: role.data === true,
      };
    },
  });
}
