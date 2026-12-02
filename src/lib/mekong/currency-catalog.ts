import countryToCurrency from "country-to-currency";
import {FIAT_CODES} from "./currency-codes";
import {countryName,countryFromProfile} from "./countries";
import {customerCurrency} from "./pricing";
const representatives:Record<string,string>={EUR:"EU",USD:"US",GBP:"GB",XOF:"SN",XAF:"CM",XCD:"AG",XPF:"PF",ANG:"CW",AUD:"AU",NZD:"NZ",CHF:"CH",SVC:"SV",SLE:"SL",ZWG:"ZW"};
const fold=(text:string)=>text.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[đĐ]/g,"d").toLowerCase();
export function currencyCatalog(language:string) {
 const names=new Intl.DisplayNames([language==="vi"?"vi":"en"],{type:"currency"});
 const english=new Intl.DisplayNames(["en"],{type:"currency"}),vietnamese=new Intl.DisplayNames(["vi"],{type:"currency"});
 const entries:Readonly<Record<string,string>>=countryToCurrency;
 return FIAT_CODES.map(code=>{
  const countries=Object.keys(entries).filter(c=>entries[c]===code).sort();
  const representative=representatives[code]??countries[0]??null;
  const allCountries=[...new Set([...countries,...(representative?[representative]:[])])];
  return {code,name:names.of(code)??code,representative,search:fold([code,english.of(code),vietnamese.of(code),...allCountries.flatMap(c=>[c,countryName(c,"vi"),countryName(c,"en")])].join(" "))};
 });
}
export function orderedCurrencies(language:string,country:string|null,search="") {
 const selected=country?customerCurrency(countryFromProfile(country)??country):null;
 const pinned=[...new Set([...(selected?[selected]:[]),"VND","USD","EUR"])];
 const q=fold(search.trim());
 return currencyCatalog(language).filter(c=>!q||c.search.includes(q)).sort((a,b)=>{
  const ai=pinned.indexOf(a.code),bi=pinned.indexOf(b.code);
  return (ai<0?999:ai)-(bi<0?999:bi)||a.code.localeCompare(b.code);
 });
}