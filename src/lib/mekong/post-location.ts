import {countryFromProfile,countryName} from "./countries";
import {shortPlaceName} from "./place-label";
type Place={id:string;name:string;name_vi:string|null;country_code:string|null;is_published:boolean;deleted_at:string|null};
export type LocatedPost={place_id:string|null;gallery_country:string|null;location_visibility:string;places?:Place|null|undefined};
/** Author-declared check-in labels only; a Forum topic and the viewer's GPS are never capture evidence. */
export function postLocation(post:LocatedPost,language:string,locality?:string|null,province?:string|null) {
  if(post.location_visibility==="hidden")return null;
  const place=post.places&&post.places.id===post.place_id&&post.places.is_published&&!post.places.deleted_at?post.places:null;
  const country=countryFromProfile(place?.country_code??post.gallery_country??"");
  if(!country)return null;
  const clean=[locality,province].filter((v):v is string=>!!v?.trim()).flatMap(v=>v.split(",")).map(v=>v.trim()).filter(v=>v&&countryFromProfile(v)!==country);
  const name=place?(language==="vi"?place.name_vi||place.name:place.name):[...new Set(clean)].join(", ");
  return {country,placeId:place?.id??null,place:name,countryName:countryName(country,language),label:[name,countryName(country,language)].filter(Boolean).join(", ")};
}
export function gridLocationLabel(location:{place:string;countryName:string}) {return shortPlaceName(location.place)||location.countryName;}
export const momentGridWords={vi:{open:"Mở khoảnh khắc",unavailable:"Chưa tải được ảnh/video",empty:"Khoảnh khắc"},en:{open:"Open moment",unavailable:"Media unavailable",empty:"Moment"}} as const;