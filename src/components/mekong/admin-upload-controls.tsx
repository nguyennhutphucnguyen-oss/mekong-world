import { useState } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { getUploadControls, configureUploadControls } from "@/lib/mekong/secure-upload.functions";

export function AdminUploadControls() {
  const get = useServerFn(getUploadControls), save = useServerFn(configureUploadControls), client = useQueryClient();
  const settings = useQuery({queryKey:["private","upload-controls"],queryFn:()=>get(),retry:false});
  const [reason,setReason] = useState("");
  const mutation = useMutation({mutationFn:(data:Parameters<typeof save>[0])=>save(data),onSuccess:()=>{void client.invalidateQueries({queryKey:["private","upload-controls"]});toast.success("Upload safeguards saved and audited");},onError:e=>toast.error(e.message)});
  if (!settings.data) return <p className="text-sm text-muted-foreground">{settings.isError ? "Upload budgets are restricted to the founder." : "Loading upload controls…"}</p>;
  return <section className="founder-section"><h2>Upload safeguards</h2><form key={settings.data.updated_at} className="grid gap-4 mt-4" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);mutation.mutate({data:{stopped:f.get("stopped")==="on",bytes:Number(f.get("bytes"))*1024*1024,processing:Number(f.get("processing")),reason}});}}>
    <label className="flex gap-3 items-center"><Switch name="stopped" defaultChecked={settings.data.stopped}/>Temporarily stop new uploads</label>
    <div className="field-row"><label className="field">Member storage allowance (MB/day)<Input name="bytes" type="number" min={20} max={10240} defaultValue={settings.data.daily_bytes/1024/1024}/></label><label className="field">Member processing allowance/day<Input name="processing" type="number" min={1} max={10000} defaultValue={settings.data.daily_processing}/></label></div>
    <label className="field">Reason<Input required minLength={5} maxLength={500} value={reason} onChange={e=>setReason(e.target.value)}/></label>
    <p className="text-sm text-muted-foreground">Resource safeguards do not cap legitimate Points. Trusted contributors receive larger upload allowances. Shared capacity and concurrent processing remain bounded.</p>
    <Button disabled={mutation.isPending}>Save safeguards</Button>
  </form></section>;
}