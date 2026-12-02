import {Link} from "@tanstack/react-router";
import {postLocation,gridLocationLabel,type LocatedPost} from "@/lib/mekong/post-location";
import {CountryFlag} from "./country-flag";
import {useMekong} from "./context";
export function PostLocationChip({moment,locality,province,overlay=false}:{moment:LocatedPost;locality?:string|null|undefined;province?:string|null|undefined;overlay?:boolean}) {
  const {language}=useMekong(),location=postLocation(moment,language,locality,province);
  if(!location)return null;
  const label=overlay?gridLocationLabel(location):location.label;
  const content=<><CountryFlag code={location.country} language={language} size="sm"/>{overlay?<span className="post-location-place">{label}</span>:<span className="post-location-text">{location.place&&<span className="post-location-place">{location.place}, </span>}<span className="post-location-country">{location.countryName}</span></span>}</>;
  const props={className:`post-location-chip${overlay?" overlay":""}`,title:label,"aria-label":label};
  return location.placeId?<Link {...props} to="/places/$id" params={{id:location.placeId}}>{content}</Link>:<Link {...props} to="/world/$country" params={{country:location.country}}>{content}</Link>;
}