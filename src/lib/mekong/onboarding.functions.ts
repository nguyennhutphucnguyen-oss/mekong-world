import {createServerFn} from "@tanstack/react-start";
import {z} from "zod";
import {requireActiveAccount} from "./account-middleware";
import {onboardingProfileSchema} from "./onboarding";
export const getOnboardingState = createServerFn({method:"GET"}).middleware([requireActiveAccount]).handler(async ({context}) => {
  const [profile, pi] = await Promise.all([
    context.supabase.from("profiles").select("username,country_code,language,account_type,onboarding_completed_at,onboarding_required").eq("id",context.userId).single(),
    context.supabase.from("pi_identity_links").select("pi_username").eq("user_id",context.userId).maybeSingle(),
  ]);
  if (profile.error || pi.error) throw new Error("Profile unavailable");
  return {...profile.data, piUsername: pi.data?.pi_username ?? null};
});
export const completeOnboarding = createServerFn({method:"POST"}).middleware([requireActiveAccount]).inputValidator(input => onboardingProfileSchema.parse(input)).handler(async ({data,context}) => {
  const r = await context.supabase.rpc("complete_member_onboarding",{_name:data.name,_country:data.country,_language:data.language,_accepted:data.accepted});
  if (r.error) {
    // Record only the database error classification, never submitted profile values.
    console.error("onboarding_save_failed",{code:r.error.code,reason:r.error.message});
    throw new Error(r.error.message==="Verified Pi identity required"?"ONBOARDING_PI_REQUIRED":"Profile could not be completed");
  }
  return z.object({name:z.string(),country:z.string().nullable(),language:z.string(),already_completed:z.boolean()}).parse(r.data);
});