import {describe, expect, it} from "vitest";
import {onboardingTarget,onboardingProfileSchema,onboardingWords} from "@/lib/mekong/onboarding";
const state={validSession:false,returning:false,completed:false,existingProfile:false,business:false};
describe("first-run onboarding", () => {
  it("starts new visitors on Welcome",()=>expect(onboardingTarget(state)).toBe(1));
  it("sends expired returning sessions to Pi sign-in only",()=>expect(onboardingTarget({...state,returning:true,completed:true,existingProfile:true})).toBe(2));
  it("requires profile setup after a new valid sign-in",()=>expect(onboardingTarget({...state,validSession:true})).toBe(3));
  it("returns completed members to Home",()=>expect(onboardingTarget({...state,validSession:true,completed:true})).toBe("home"));
  it("skips profile creation for legacy members without a completion flag",()=>expect(onboardingTarget({...state,validSession:true,existingProfile:true})).toBe("home"));
  it("uses existing business setup for new business accounts",()=>expect(onboardingTarget({...state,validSession:true,business:true})).toBe("business"));
  it("does not progress after failed or cancelled Pi authentication",()=>expect(onboardingTarget({...state,returning:true,validSession:false})).toBe(2));
  it("requires a 2–40 character name, real country, supported language and consent",()=>{
    const profile={name:"Pi Pioneer",country:"VN",language:"vi",accepted:true};
    expect(onboardingProfileSchema.safeParse(profile).success).toBe(true);
    expect(onboardingProfileSchema.safeParse({...profile,name:"A"}).success).toBe(false);
    expect(onboardingProfileSchema.safeParse({...profile,name:"A".repeat(41)}).success).toBe(false);
    expect(onboardingProfileSchema.safeParse({...profile,country:"XX"}).success).toBe(false);
    expect(onboardingProfileSchema.safeParse({...profile,language:"ar"}).success).toBe(false);
    expect(onboardingProfileSchema.safeParse({...profile,accepted:false}).success).toBe(false);
  });
  it("keeps onboarding keys bilingual",()=>expect(Object.keys(onboardingWords.vi)).toEqual(Object.keys(onboardingWords.en)));
});