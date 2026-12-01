import {createFileRoute,Link} from "@tanstack/react-router";
import {useEffect,useState} from "react";
import {useMutation,useQuery,useQueryClient,useSuspenseQuery} from "@tanstack/react-query";
import {useServerFn} from "@tanstack/react-start";
import {z} from "zod";
import {ArrowLeft,ArrowRight,CheckCircle2} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {useMekong} from "@/components/mekong/context";
import {CountrySelect} from "@/components/mekong/country-select";
import {CountryFlag} from "@/components/mekong/country-flag";
import {LanguagePicker} from "@/components/mekong/language-picker";
import {PiSignInButton} from "@/components/mekong/pi-signin";
import {PiSafetyCallout} from "@/components/mekong/pi-browser-open";
import {DeveloperQuickLogin} from "@/components/mekong/developer-quick-login";
import heroWide from "@/assets/onboarding/login-hero.webp";
import heroSmall from "@/assets/onboarding/login-hero-800.webp";
import brandEmblem from "@/assets/brand/mekong-world-emblem.webp";
import {RankEmblem} from "@/components/mekong/rank-emblem";
import {countryName} from "@/lib/mekong/countries";
import {countryLandmarksQuery} from "@/lib/mekong/knowledge.queries";
import {getOnboardingState,completeOnboarding} from "@/lib/mekong/onboarding.functions";
import {onboardingProfileSchema,onboardingTarget,onboardingWords} from "@/lib/mekong/onboarding";
import {explorerRanks} from "@/lib/mekong/explorer";
import {formatUi,UI_COPY} from "@/lib/mekong/ui-copy";
import {pageHead} from "@/lib/mekong/content";
const coverQuery=countryLandmarksQuery(["VN"]);
export const Route=createFileRoute("/welcome")({
  validateSearch:z.object({step:z.coerce.number().int().min(1).max(4).optional()}),
  loader:({context})=>context.queryClient.ensureQueryData(coverQuery),
  head:({loaderData})=>pageHead(onboardingWords.en.metadataTitle,onboardingWords.en.metadataDescription,loaderData?.["VN"]?.url),
  component:Welcome,
});
function Welcome() {
  const {user,ready,language,setLanguage} = useMekong(), copy=onboardingWords[language], en=language==="en", search=Route.useSearch(), navigate=Route.useNavigate(), client=useQueryClient();
  const [step,setStep]=useState(search.step ?? 1), [name,setName]=useState(""), [country,setCountry]=useState(""), [photoFailed,setPhotoFailed]=useState(false);
  const [success,setSuccess]=useState<{name:string;country:string}|null>(null);
  const get=useServerFn(getOnboardingState), save=useServerFn(completeOnboarding);
  const q=useQuery({queryKey:["private","onboarding",user?.id],queryFn:()=>get(),enabled:!!user,retry:false});
  const cover=useSuspenseQuery(coverQuery).data["VN"];
  useEffect(()=>{
    if(!ready)return;
    if(!user){if(step>2)setStep(2);return;}
    if(!q.data||success)return;
    const target=onboardingTarget({validSession:true,returning:true,completed:!!q.data.onboarding_completed_at,existingProfile:!q.data.onboarding_required,business:q.data.account_type==="business"});
    if(target==="home"){void navigate({to:"/",replace:true});return;}
    if(target==="business"){void navigate({to:"/business",replace:true});return;}
    setName(q.data.piUsername ?? q.data.username);
    // A new account's legacy default is not a country choice made by the member.
    setCountry(q.data.onboarding_required ? "" : q.data.country_code ?? "");setStep(3);
  },[ready,user?.id,q.data,success]);
  const mutation=useMutation({mutationFn:()=>save({data:onboardingProfileSchema.parse({name,country,language,accepted:true})}),onSuccess:r=>{
    if(r.already_completed){void navigate({to:"/",replace:true});return;}
    if(!r.country)return;
    setSuccess({name:r.name,country:r.country});setStep(4);localStorage.setItem("mekong-onboarding-introduced","1");localStorage.setItem("mekong-member-seen","1");void client.invalidateQueries({queryKey:["private"]});
  }});
  const valid=onboardingProfileSchema.safeParse({name,country,language,accepted:true}).success;
  const start=()=>{localStorage.setItem("mekong-onboarding-introduced","1");setStep(user?3:2);};
  const progress=<ol className="onboarding-progress" aria-label={copy.progress}>{[1,2,3,4].map(n=><li key={n} aria-current={step===n?"step":undefined}><span/></li>)}</ol>;
  if(ready&&step===2&&!user)return <div className="pi-login-stage"><div className="pi-login">
    <div className="pi-login-hero" aria-hidden="true"><img className="pi-login-fill" src={heroWide} srcSet={`${heroSmall} 800w, ${heroWide} 1600w`} sizes="100vw" width={1600} height={900} alt="" loading="eager" fetchPriority="high"/><img className="pi-login-artwork" src={heroWide} srcSet={`${heroSmall} 800w, ${heroWide} 1600w`} sizes="100vw" width={1600} height={900} alt="" loading="eager" fetchPriority="high"/></div>
      <Button variant="ghost" size="icon" className="pi-login-back" aria-label={copy.back} onClick={()=>setStep(1)}><ArrowLeft size={20}/></Button>
    <section className="pi-login-card"><span className="pi-login-emblem"><img src={brandEmblem} width={88} height={88} alt="MEKONG WORLD"/></span><p className="pi-login-label">{copy.signInLabel}</p><h1>{copy.signInTitle}</h1><p className="pi-login-sub">{copy.signInBody}</p>
      <div className="pi-login-actions"><PiSignInButton label={copy.signInButton}/><p className="pi-login-tagline">{copy.tagline}</p><PiSafetyCallout/></div>
      <DeveloperQuickLogin/></section></div></div>;
  return <div className={`onboarding-stage onboarding-step-${step}`}>
    <header className="onboarding-header">{step===2||step===3?<Button variant="ghost" size="icon" aria-label={copy.back} onClick={()=>setStep(step===3&&user?1:step-1)}><ArrowLeft/></Button>:<img src={brandEmblem} width={32} height={32} alt="" className="object-contain"/>}<div><strong>{copy.brand}</strong><small>{copy.tagline}</small></div></header>
    {(!ready||(user&&q.isPending))?<p className="py-12" role="status">{copy.loading}</p>:q.isError?<div role="alert" className="grid gap-3 p-6"><p>{copy.saveError}</p><Button variant="outline" onClick={()=>void q.refetch()}>{copy.retry}</Button></div>:<>
      {step===1&&<><figure className="onboarding-photo">{cover&&!photoFailed?<><img src={cover.url} alt={cover.label} onError={()=>setPhotoFailed(true)}/><a href={cover.source} target="_blank" rel="noopener noreferrer" className="onboarding-photo-credit">{cover.author} · {cover.license}</a></>:<p className="p-6" role="status">{copy.imageUnavailable}</p>}</figure><section className="onboarding-welcome-panel"><h1>{copy.title}</h1><p>{copy.intro}</p><Button className="w-full" size="lg" onClick={start}>{copy.start}<ArrowRight/></Button></section></>}
      
      {step===3&&user&&<section className="onboarding-form-panel"><h1>{copy.profileTitle}</h1><form onSubmit={e=>{e.preventDefault();if(valid)mutation.mutate();}} className="grid gap-5"><label className="grid gap-2">{copy.displayName}<Input value={name} onChange={e=>setName(e.target.value)} minLength={2} maxLength={40} required autoComplete="nickname"/></label><div className="grid gap-2"><label>{copy.country}</label><CountrySelect value={country} onChange={setCountry} language={language} label={copy.country} required/></div><div className="grid gap-2"><label>{copy.language}</label><LanguagePicker interfaceOnly value={language} onChange={l=>{if(l==="vi"||l==="en")setLanguage(l);}} label={copy.language}/></div><p className="text-xs text-muted-foreground leading-relaxed">{copy.consent} <Link to="/terms" target="_blank" className="text-primary underline">{copy.terms}</Link> · <Link to="/privacy" target="_blank" className="text-primary underline">{copy.privacy}</Link>.</p>{mutation.isError&&<p role="alert" className="text-sm text-destructive">{copy.saveError}</p>}<Button type="submit" size="lg" className="w-full" disabled={!valid||mutation.isPending}>{mutation.isPending?copy.saving:copy.finish}<ArrowRight/></Button></form></section>}
      {step===4&&success&&<section className="onboarding-form-panel onboarding-success"><CheckCircle2 size={54} className="text-primary"/><h1>{formatUi(copy.welcome,[success.name])}</h1><p className="flex items-center justify-center gap-2"><CountryFlag code={success.country} language={language}/>{countryName(success.country,language)}</p><RankEmblem index={0} size={76} en={en}/><p className="onboarding-rank">{en?explorerRanks[0].en:explorerRanks[0].vi}<small>{copy.startingLevel}</small></p><p>{copy.journeyStarts}</p><Button size="lg" className="w-full" onClick={()=>void navigate({to:"/",replace:true})}>{copy.enter}<ArrowRight/></Button></section>}
      {progress}
    </>}
  </div>;
}