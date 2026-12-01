import {describe,expect,it,afterEach} from "vitest";
import {createElement} from "react";
import {render,cleanup,fireEvent,screen,waitFor} from "@testing-library/react";
import {QueryClient,QueryClientProvider} from "@tanstack/react-query";
import {CountryField} from "@/components/mekong/country-select";
afterEach(cleanup);
function field(client:QueryClient,value:string){return createElement(QueryClientProvider,{client},createElement(CountryField,{defaultValue:value,name:"country",language:"en",label:"Country"}));}
function selected(container:HTMLElement){const input=container.querySelector('input[name="country"]');return input instanceof HTMLInputElement?input.value:null;}
describe("profile country field state",()=>{
  it("refreshes a stale Egypt default after the saved country is restored to VN",async()=>{
    const client=new QueryClient(),result=render(field(client,"EG"));
    expect(selected(result.container)).toBe("EG");result.rerender(field(client,"VN"));
    await waitFor(()=>expect(selected(result.container)).toBe("VN"));
  });
  it("does not overwrite a country the member explicitly selected",async()=>{
    const client=new QueryClient(),result=render(field(client,"VN"));
    fireEvent.click(screen.getByRole("button",{name:"Country"}));
    fireEvent.click(screen.getByRole("button",{name:/Japan/}));
    expect(selected(result.container)).toBe("JP");result.rerender(field(client,"EG"));
    await waitFor(()=>expect(selected(result.container)).toBe("JP"));
  });
});