import {countryFromProfile} from "./countries";
/** Automatic detection may fill an empty field, never replace an existing choice. */
export function fillEmptyProfileCountry(current:string|null|undefined,detected:string|null|undefined):string|null {
  if(current?.trim())return countryFromProfile(current);
  return detected&&/^[A-Z]{2}$/.test(detected)?countryFromProfile(detected):null;
}
/** Unrelated profile saves must not resubmit a stale country snapshot. */
export function profileCountryPatch(country:string,explicitChange:boolean):{country?:string} {
  if(!explicitChange)return {};
  const code=countryFromProfile(country);
  if(!code)throw new Error("Choose a valid country");
  return {country:code};
}