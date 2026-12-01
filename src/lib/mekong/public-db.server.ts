import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
export function publicDatabase(url: string, key: string) {
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`)
          headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}
/** A per-request, verified viewer client; never shared or cached across accounts. */
export async function viewerDatabase(url:string,key:string) {
 const {getRequestHeader,setResponseHeader}=await import("@tanstack/react-start/server");
 const header=getRequestHeader("Authorization");
 if(!header?.startsWith("Bearer "))return publicDatabase(url,key);
 const token=header.slice(7),base=publicDatabase(url,key),verified=await base.auth.getUser(token);
 if(verified.error||!verified.data.user)throw new Error("Your session expired. Sign in again.");
 setResponseHeader("Cache-Control","private, no-store");
 const db=createClient<Database>(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{headers:{Authorization:header},fetch:(input,init)=>{const headers=new Headers(init?.headers);headers.set("apikey",key);headers.set("Authorization",header);return fetch(input,{...init,headers});}}});
 return db;
}
