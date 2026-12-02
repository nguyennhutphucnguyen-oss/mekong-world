import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { resetTestCustomers } from "@/lib/mekong/test-customer.functions";
import { useMekong } from "./context";
export function TestCustomerTools(){
  const {language}=useMekong(),en=language==="en",reset=useServerFn(resetTestCustomers),client=useQueryClient();
  const mutation=useMutation({mutationFn:()=>reset(),onSuccess:()=>{void client.invalidateQueries();toast.success(en?"Test content cleared":"Đã xoá dữ liệu thử nghiệm");},onError:error=>toast.error(error.message)});
  return <div className="py-4"><Button variant="outline" disabled={mutation.isPending} onClick={()=>{if(window.confirm(en?"Delete only the two test customers’ content?":"Xoá dữ liệu của hai khách thử nghiệm?"))mutation.mutate();}}><Trash2 size={18}/>{en?"Clear test customer data":"Xoá dữ liệu khách thử nghiệm"}</Button></div>;
}