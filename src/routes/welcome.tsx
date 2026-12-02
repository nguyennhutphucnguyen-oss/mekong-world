import {createFileRoute,Link} from "@tanstack/react-router";
import {useEffect,useState} from "react";
import {useMutation,useQuery,useQueryClient} from "@tanstack/react-query";
import {useServerFn} from "@tanstack/react-start";
import {z} from "zod";
import {ArrowRight,CheckCircle2,Check,UserRound,Flag,Languages,CircleAlert} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Checkbox} from "@/components/ui/checkbox";
import {useMekong} from "@/components/mekong/context";
import {CountrySelect} from "@/components/mekong/country-select";
import {CountryFlag} from "@/components/mekong/country-flag";
import {LanguagePicker} from "@/components/mekong/language-picker";
import {LoginPoster} from "@/components/mekong/login-poster";
import {useTempOwnerGoogleGuard} from "@/components/mekong/temp-owner-google";
import brandEmblem from "@/assets/brand/mekong-world-emblem.webp";
import profileDawn from "@/assets/mekong-profile-dawn.png";
import {RankEmblem} from "@/components/mekong/rank-emblem";
import {countryName} from "@/lib/mekong/countries";
import {countryLandmarksQuery} from "@/lib/mekong/knowledge.queries";
import {getOnboardingState,completeOnboarding} from "@/lib/mekong/onboarding.functions";
import {onboardingProfileSchema,onboardingTarget,onboardingWords,onboardingFieldErrors,type OnboardingField} from "@/lib/mekong/onboarding";
import {explorerRanks} from "@/lib/mekong/explorer";
import {formatUi} from "@/lib/mekong/ui-copy";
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
  const [step,setStep]=useState(Math.max(2,search.step ?? 2)), [name,setName]=useState(""), [country,setCountry]=useState("");
  const [success,setSuccess]=useState<{name:string;country:string}|null>(null);
  const [accepted,setAccepted]=useState(false), [fieldErrors,setFieldErrors]=useState<Partial<Record<OnboardingField,string>>>({});
  useTempOwnerGoogleGuard();
  const get=useServerFn(getOnboardingState), save=useServerFn(completeOnboarding);
  const q=useQuery({queryKey:["private","onboarding",user?.id],queryFn:()=>get(),enabled:!!user,retry:false});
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
  const mutation=useMutation({mutationFn:()=>save({data:onboardingProfileSchema.parse({name,country,language,accepted})}),onSuccess:r=>{
    if(r.already_completed){void navigate({to:"/",replace:true});return;}
    if(!r.country)return;
    setSuccess({name:r.name,country:r.country});setStep(4);localStorage.setItem("mekong-onboarding-introduced","1");localStorage.setItem("mekong-member-seen","1");void client.invalidateQueries({queryKey:["private"]});
  }});
  const clearError=(field:OnboardingField)=>{setFieldErrors(previous=>{const next={...previous};delete next[field];return next;});mutation.reset();};
  const errors=Object.values(fieldErrors);
  const progress=<ol className="onboarding-progress" aria-label={copy.progress}>{[1,2,3,4].map(n=><li key={n} aria-current={step===n?"step":undefined}><span/></li>)}</ol>;
  const profileProgress=<div className="profile-setup-progress"><ol aria-label={copy.progress}><li className="is-complete"><span><Check aria-hidden="true"/></span></li><li aria-current="step"><span>2</span></li><li><span>3</span></li></ol><p>{en?"Step 2 / 3":"Bước 2 / 3"}</p></div>;
  if(ready&&step===2&&!user)return <LoginPoster/>;
  return <div className={`onboarding-stage onboarding-step-${step}`}>
    {step===3&&<><div className="profile-setup-scenery" aria-hidden="true"><img src={profileDawn} alt=""/></div><svg className="profile-setup-waves" viewBox="0 0 600 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0C140 0 150 130 330 80S480 80 600 110V120H0Z"/><path d="M0 65C150 140 170 45 300 85S450 135 600 90V120H0Z"/></svg></>}
    <header className="onboarding-header">{<img src={brandEmblem} width={32} height={32} alt="" className="object-contain"/>}<div><strong>{copy.brand}</strong><small>{copy.tagline}</small></div></header>
    {(!ready||(user&&q.isPending))?<p className="py-12" role="status">{copy.loading}</p>:q.isError?<div role="alert" className="grid gap-3 p-6"><p>{copy.saveError}</p><Button variant="outline" onClick={()=>void q.refetch()}>{copy.retry}</Button></div>:<>
      
      {step===3&&user&&<section className="onboarding-form-panel profile-setup-panel">
        <div className="profile-setup-heading"><h1>{copy.profileTitle}</h1><p>{en?"Complete your details to personalize your journey":"Hoàn thiện thông tin để cá nhân hóa hành trình của bạn"}</p></div>
        <form noValidate onSubmit={e=>{e.preventDefault();mutation.reset();const next=onboardingFieldErrors({name,country,language,accepted},language);setFieldErrors(next);if(!Object.keys(next).length)mutation.mutate();}} className="profile-setup-form">
          <label className="profile-setup-field" data-invalid={!!fieldErrors.name}><span><UserRound aria-hidden="true"/>{copy.displayName}</span><Input aria-invalid={!!fieldErrors.name} value={name} onChange={e=>{setName(e.target.value);clearError("name");}} minLength={2} maxLength={40} required autoComplete="nickname"/></label>
          <div className="profile-setup-field" data-invalid={!!fieldErrors.country}><label><Flag aria-hidden="true"/>{copy.country}</label><CountrySelect value={country} onChange={c=>{setCountry(c);clearError("country");}} language={language} label={copy.country} required/></div>
          <div className="profile-setup-field" data-invalid={!!fieldErrors.language}><label><Languages aria-hidden="true"/>{en?copy.language:"Ngôn ngữ ứng dụng"}</label><LanguagePicker interfaceOnly value={language} onChange={l=>{if(l==="vi"||l==="en"){setLanguage(l);clearError("language");}}} label={copy.language}/></div>
          <div className="profile-setup-consent" data-invalid={!!fieldErrors.accepted}><Checkbox id="profile-consent" checked={accepted} aria-invalid={!!fieldErrors.accepted} aria-label={en?"I agree to the terms and privacy policy":"Tôi đồng ý với điều khoản và chính sách quyền riêng tư"} onCheckedChange={value=>{setAccepted(value===true);clearError("accepted");}}/><p><label htmlFor="profile-consent">{en?"I agree to":"Tôi đồng ý với"}</label> <Link to="/terms" target="_blank">{copy.terms}</Link> {en?"and":"và"} <Link to="/privacy" target="_blank">{copy.privacy}</Link>.</p></div>
          {(errors.length>0||mutation.isError)&&<div role="alert" className="profile-setup-error"><CircleAlert aria-hidden="true"/><div>{errors.length>0?errors.map(error=><p key={error}>{error}</p>):<p>{copy.saveError}</p>}</div></div>}
          <Button type="submit" size="lg" className="profile-setup-submit" data-consent={accepted} disabled={mutation.isPending}>{mutation.isPending?copy.saving:copy.finish}<ArrowRight aria-hidden="true"/></Button>
        </form>
        {profileProgress}
      </section>}
      {step===4&&success&&<section className="onboarding-form-panel onboarding-success"><CheckCircle2 size={54} className="text-primary"/><h1>{formatUi(copy.welcome,[success.name])}</h1><p className="flex items-center justify-center gap-2"><CountryFlag code={success.country} language={language}/>{countryName(success.country,language)}</p><RankEmblem index={0} size={76} en={en}/><p className="onboarding-rank">{en?explorerRanks[0].en:explorerRanks[0].vi}<small>{copy.startingLevel}</small></p><p>{copy.journeyStarts}</p><Button size="lg" className="w-full" onClick={()=>void navigate({to:"/",replace:true})}>{copy.enter}<ArrowRight/></Button></section>}
      {step!==3&&progress}
    </>}
  </div>;
}