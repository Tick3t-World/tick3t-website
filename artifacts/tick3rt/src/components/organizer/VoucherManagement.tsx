import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, useAuth } from "@/contexts/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Voucher={id:string;eventId:string;currency:string;fixedMinor:number|null;percentageBps:number|null;startsAt:string;expiresAt:string;maxUses:number;uses:number;disabledAt:string|null};
export default function VoucherManagement(){
 const {user}=useAuth();
 const [event,setEvent]=useState("");
 const [currency,setCurrency]=useState("USD");
 const [type,setType]=useState("percentage");
 const [value,setValue]=useState("20");
 const [start,setStart]=useState("");
 const [end,setEnd]=useState("");
 const [limit,setLimit]=useState("100");
 const [busy,setBusy]=useState(false);
 const [feedback,setFeedback]=useState<{owner:string;text:string;code?:string}|null>(null);
 const [confirm,setConfirm]=useState("");
 const list=useQuery({queryKey:["organizer-vouchers",user?.id],queryFn:()=>api<{vouchers:Voucher[]}>("/organizers/me/vouchers"),enabled:!!user?.isOrganizer,retry:false,gcTime:0});
 const catalogue=useQuery({queryKey:["organizer-voucher-events",user?.id],queryFn:()=>api<{events:{id:string;title:string;organizer:{id:string}}[]}>("/gifts/catalogue"),enabled:!!user?.isOrganizer,retry:false,gcTime:0});
 const events=catalogue.data?.events.filter(e=>e.organizer.id===user?.id)??[];
 const tiers=useQuery({queryKey:["organizer-voucher-tiers",user?.id,event],queryFn:()=>api<{tiers:{currency:string}[]}>("/gifts/catalogue/"+encodeURIComponent(event)+"/tiers"),enabled:!!user?.isOrganizer&&!!event,retry:false,gcTime:0});
 const currencies=[...new Set(tiers.data?.tiers.map(t=>t.currency)??[])];
 const minor=Math.round(Number(value)*100);
 const valid=events.some(e=>e.id===event)&&currencies.includes(currency)&&/^\d+(\.\d{1,2})?$/.test(value)&&minor>0&&minor<=(type==="percentage"?10000:100000000)&&Number.isInteger(Number(limit))&&Number(limit)>=1&&Number(limit)<=10000&&!!start&&!!end&&new Date(end)>new Date(start)&&new Date(end)>new Date();
 async function create(){
  if(!valid||busy||!user?.isOrganizer)return;
  setBusy(true);setFeedback(null);
  try{const r=await api<{id:string;code:string}>("/organizers/me/vouchers",{eventId:event,currency,...(type==="percentage"?{percentageBps:minor}:{fixedMinor:minor}),startsAt:new Date(start).toISOString(),expiresAt:new Date(end).toISOString(),maxUses:Number(limit)});setFeedback({owner:user.id,text:"Voucher created. Save this code now; it cannot be retrieved later.",code:r.code});await list.refetch();}
  catch{setFeedback({owner:user.id,text:"Could not create voucher. Check event, dates and discount settings."});}finally{setBusy(false);}
 }
 async function disable(id:string){
  if(busy||!user?.isOrganizer)return;
  setBusy(true);setFeedback(null);
  try{await api("/organizers/me/vouchers/"+encodeURIComponent(id)+"/disable",{});setFeedback({owner:user.id,text:"Voucher disabled."});setConfirm("");await list.refetch();}
  catch{setFeedback({owner:user.id,text:"Could not disable voucher. Try again."});}finally{setBusy(false);}
 }
 if(!user?.isOrganizer)return null;
 return <div className="grid lg:grid-cols-2 gap-5">
 <Card><CardContent className="p-5 space-y-3"><h2 className="text-xl font-semibold">Create a voucher</h2>
 <Label htmlFor="ov-event">Your event</Label><select id="ov-event" className="w-full rounded-md border bg-background p-2" value={event} onChange={e=>{setEvent(e.target.value);setCurrency("");}}><option value="">Select event</option>{events.map(e=><option key={e.id} value={e.id}>{e.title}</option>)}</select>
 {catalogue.isPending&&<p>Loading events…</p>}{catalogue.isError&&<Button variant="outline" onClick={()=>catalogue.refetch()}>Retry events</Button>}{catalogue.isSuccess&&!events.length&&<p>No upcoming published events found.</p>}
 <Label htmlFor="ov-currency">Currency</Label><select id="ov-currency" className="w-full rounded-md border bg-background p-2" value={currency} onChange={e=>setCurrency(e.target.value)}><option value="">Select currency</option>{currencies.map(c=><option key={c}>{c}</option>)}</select>
 {event&&tiers.isError&&<Button variant="outline" onClick={()=>tiers.refetch()}>Retry currencies</Button>}
 <Label htmlFor="ov-type">Discount type</Label><select id="ov-type" className="w-full rounded-md border bg-background p-2" value={type} onChange={e=>setType(e.target.value)}><option value="percentage">Percentage</option><option value="fixed">Fixed amount</option></select>
 <Label htmlFor="ov-value">Discount {type==="percentage"?"(%)":"("+currency+")"}</Label><Input id="ov-value" inputMode="decimal" value={value} onChange={e=>setValue(e.target.value)}/>
 <Label htmlFor="ov-start">Starts (local time)</Label><Input id="ov-start" type="datetime-local" value={start} onChange={e=>setStart(e.target.value)}/>
 <Label htmlFor="ov-end">Expires (local time)</Label><Input id="ov-end" type="datetime-local" value={end} onChange={e=>setEnd(e.target.value)}/>
 <Label htmlFor="ov-limit">Maximum uses</Label><Input id="ov-limit" type="number" min={1} max={10000} value={limit} onChange={e=>setLimit(e.target.value)}/>
 <Button disabled={!valid||busy} onClick={()=>void create()}>{busy?"Working…":"Generate voucher"}</Button>
 {feedback?.owner===user.id&&<div role="status" className="rounded-lg border p-3 space-y-2"><p>{feedback.text}</p>{feedback.code&&<><code className="break-all select-all">{feedback.code}</code><Button variant="outline" onClick={()=>{void navigator.clipboard.writeText(feedback.code!).catch(()=>setFeedback({...feedback,text:"Copy failed. Select and copy the code manually."}));}}>Copy code</Button></>}</div>}
 </CardContent></Card>
 <Card><CardContent className="p-5 space-y-3"><h2 className="text-xl font-semibold">Your vouchers</h2>
 {list.isPending?<p>Loading vouchers…</p>:list.isError?<Button variant="outline" onClick={()=>list.refetch()}>Retry vouchers</Button>:list.data?.vouchers.length?list.data.vouchers.map(v=><div key={v.id} className="rounded-lg border p-3 space-y-2"><p className="font-semibold">{v.percentageBps!==null?v.percentageBps/100+"%":v.currency+" "+((v.fixedMinor??0)/100).toFixed(2)} discount</p><p className="text-sm">{events.find(e=>e.id===v.eventId)?.title??v.eventId}</p><p className="text-sm">{v.uses} / {v.maxUses} used · {v.disabledAt?"Disabled":new Date(v.expiresAt)<=new Date()?"Expired":v.uses>=v.maxUses?"Exhausted":new Date(v.startsAt)>new Date()?"Scheduled":"Active"}</p><p className="text-sm text-muted-foreground">Expires {new Date(v.expiresAt).toLocaleString()}</p>{!v.disabledAt&&(confirm===v.id?<div className="flex gap-2"><Button variant="destructive" disabled={busy} onClick={()=>void disable(v.id)}>Confirm disable</Button><Button variant="outline" onClick={()=>setConfirm("")}>Cancel</Button></div>:<Button variant="outline" disabled={busy} onClick={()=>setConfirm(v.id)}>Disable</Button>)}</div>):<p>No vouchers created.</p>}
 </CardContent></Card></div>;
}
