import {describe,it,expect} from "vitest";
import {currencyCatalog,orderedCurrencies} from "@/lib/mekong/currency-catalog";
import {pickDisplayCurrency} from "@/lib/mekong/money";
describe("display currency catalog",()=>{
 it("pins the member country then VND USD EUR without duplicates",()=>{expect(orderedCurrencies("vi","JP").slice(0,4).map(c=>c.code)).toEqual(["JPY","VND","USD","EUR"]);expect(orderedCurrencies("vi","VN").slice(0,3).map(c=>c.code)).toEqual(["VND","USD","EUR"]);});
 it("sorts the remaining currencies alphabetically by code",()=>{const codes=orderedCurrencies("en","JP").slice(4).map(c=>c.code);expect(codes).toEqual([...codes].sort((a,b)=>a.localeCompare(b)));});
 it("finds currencies by code, localized name and country without accents",()=>{expect(orderedCurrencies("vi",null,"VND").map(c=>c.code)).toEqual(["VND"]);expect(orderedCurrencies("vi",null,"dong viet nam").map(c=>c.code)).toContain("VND");expect(orderedCurrencies("en",null,"Japan").map(c=>c.code)).toContain("JPY");});
 it("uses country and regional representative image identities",()=>{const rows=currencyCatalog("vi");for(const [code,flag] of [["VND","VN"],["EUR","EU"],["XOF","SN"],["XAF","CM"],["XCD","AG"],["XPF","PF"],["ANG","CW"]])expect(rows.find(c=>c.code===code)?.representative).toBe(flag);});
 it("localizes currency names with the selected app language",()=>{expect(currencyCatalog("vi").find(c=>c.code==="VND")?.name).toBe("Đồng Việt Nam");expect(currencyCatalog("en").find(c=>c.code==="VND")?.name).toBe("Vietnamese Dong");});
 it("defaults to the selected profile country while keeping explicit overrides",()=>{expect(pickDisplayCurrency({profileCountry:"VN",ipCountry:"US"})).toBe("VND");expect(pickDisplayCurrency({saved:"EUR",profileCountry:"VN"})).toBe("EUR");});
});