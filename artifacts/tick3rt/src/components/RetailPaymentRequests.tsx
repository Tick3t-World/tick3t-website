import {useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {api,useAuth} from "@/contexts/AuthContext";
import {Button} from "@/components/ui/button";
type Request={id:string;amountMinor:number;currency:string;expiresAt:string;branch:{name:string;merchant:{displayName:string}}};
export default function RetailPaymentRequests(){
 const {user}=useAuth();
 return user?<Requests key={user.id} userId={user.id}/>:null;
}
function Requests({userId}:{userId:string}){
 const [busy,setBusy]=useState(false),[feedback,setFeedback]=useState("");
 const q=useQuery({queryKey:["retail-requests",userId],queryFn:()=>api<{requests:Request[];approvalAvailable:boolean}>("/gifts/retail/pending"),retry:false,gcTime:0,refetchInterval:10000});
 async function approve(id:string){if(busy||q.data?.approvalAvailable!==true||!window.confirm("Authorize this payment?"))return;setBusy(true);setFeedback("");try{await api("/gifts/retail/"+encodeURIComponent(id)+"/approve",{});setFeedback("Payment completed.");}catch{setFeedback("Payment not confirmed. Refresh requests and wallet before retrying.");}finally{await q.refetch();setBusy(false);}}
 async function decline(id:string){if(busy||!window.confirm("Decline this payment request?"))return;setBusy(true);setFeedback("");try{await api("/gifts/retail/"+encodeURIComponent(id)+"/decline",{});setFeedback("Payment request declined.");}catch{setFeedback("Unable to decline. Refresh requests.");}finally{await q.refetch();setBusy(false);}}
 return <section className="space-y-3 border-t pt-4"><h3 className="font-semibold">Retail payment requests</h3><Button variant="outline" disabled={q.isFetching} onClick={()=>void q.refetch()}>Refresh requests</Button>{q.isPending?<p>Loading requests…</p>:q.isError?<p role="alert">Unable to retrieve requests.</p>:!q.data?.requests.length?<p>No pending requests.</p>:q.data.requests.map(r=><article key={r.id} className="rounded-lg border p-4 space-y-2"><h4 className="font-semibold">{r.branch.merchant.displayName}</h4><p>{r.branch.name}</p><p className="text-xl font-bold">{r.currency} {(r.amountMinor/100).toFixed(2)}</p><p>Expires {new Date(r.expiresAt).toLocaleTimeString()}</p><Button disabled={busy||q.data?.approvalAvailable!==true} onClick={()=>void approve(r.id)}>{q.data?.approvalAvailable?"Approve payment":"Approval unavailable"}</Button> <Button variant="outline" disabled={busy} onClick={()=>void decline(r.id)}>Decline</Button></article>)}{feedback&&<p role="status">{feedback}</p>}<p className="text-sm text-muted-foreground">Payment approval is available only when enabled by the server.</p></section>;
}
