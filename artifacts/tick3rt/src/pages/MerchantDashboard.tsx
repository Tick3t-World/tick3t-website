import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Store, Building2, ShieldCheck } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { api, useAuth } from "@/contexts/AuthContext";

type Membership = {role:"owner"|"manager"|"cashier";merchant:{id:string;displayName:string;country:string;status:"pending"|"verified"|"suspended"}};
function BranchManager({merchantId,role,userId}:{merchantId:string;role:Membership["role"];userId:string}){
 const [name,setName]=useState(""),[address,setAddress]=useState(""),[busy,setBusy]=useState(false),[feedback,setFeedback]=useState("");
 const branches=useQuery({queryKey:["merchant-branches",userId,merchantId],queryFn:()=>api<{branches:{id:string;name:string;address:string;active:boolean}[]}>("/merchants/"+encodeURIComponent(merchantId)+"/branches"),enabled:role!=="cashier",retry:false,gcTime:0});
 async function create(){
  if(busy||role!=="owner")return;
  setBusy(true);setFeedback("");
  try{await api("/merchants/"+encodeURIComponent(merchantId)+"/branches",{name:name.trim(),address:address.trim()});setName("");setAddress("");setFeedback("Branch registered.");await branches.refetch();}
  catch{setFeedback("Could not register branch.");}finally{setBusy(false);}
 }
 if(role==="cashier")return null;
 return <section className="border-t pt-4 space-y-3"><h3 className="font-semibold">Store branches</h3>
 {branches.isPending?<p role="status">Loading branches…</p>:branches.isError?<Button variant="outline" onClick={()=>branches.refetch()}>Retry branches</Button>:branches.data?.branches.length?branches.data.branches.map(b=><div key={b.id} className="rounded-lg border p-3"><p className="font-medium">{b.name}</p><p className="text-sm text-muted-foreground break-words">{b.address}</p><p className="text-xs">{b.active?"Active":"Inactive"}</p></div>):<p className="text-sm text-muted-foreground">No assigned branches.</p>}
 {role==="owner"&&<><Label htmlFor={"branch-name-"+merchantId}>Branch name</Label><Input id={"branch-name-"+merchantId} value={name} maxLength={100} onChange={e=>setName(e.target.value)}/><Label htmlFor={"branch-address-"+merchantId}>Branch address</Label><Input id={"branch-address-"+merchantId} value={address} maxLength={500} onChange={e=>setAddress(e.target.value)}/><Button disabled={busy||name.trim().length<2||address.trim().length<5} onClick={()=>void create()}>{busy?"Saving…":"Add branch"}</Button></>}
 {feedback&&<p role="status">{feedback}</p>}</section>;
}
export default function MerchantDashboard(){
 const {user,isLoading}=useAuth();
 const [legalName,setLegalName]=useState(""),[displayName,setDisplayName]=useState(""),[country,setCountry]=useState("ZW"),[busy,setBusy]=useState(false),[feedback,setFeedback]=useState<{userId:string;text:string}|null>(null);
 const memberships=useQuery({queryKey:["merchant-memberships",user?.id],queryFn:()=>api<{memberships:Membership[]}>("/merchants/me"),enabled:!!user,retry:false,gcTime:0});
 async function register(){
  if(!user||busy)return;
  setBusy(true);setFeedback(null);
  try{await api("/merchants",{legalName:legalName.trim(),displayName:displayName.trim(),country});setFeedback({userId:user.id,text:"Registration submitted for verification."});await memberships.refetch();}
  catch{setFeedback({userId:user.id,text:"Registration could not be completed. Check your details and verify your account email."});}
  finally{setBusy(false);}
 }
 return <div className="min-h-screen bg-background"><Header/><main className="container mx-auto px-4 py-12 space-y-6">
 <section className="max-w-2xl space-y-3"><p className="flex items-center gap-2 text-sm text-muted-foreground"><Store size={18}/> Tick3t for businesses</p><h1 className="text-4xl font-bold tracking-tight">Your merchant workspace</h1><p className="text-muted-foreground">Manage your business and prepare to offer branded gifts to Tick3t customers.</p></section>
 {isLoading?<p role="status">Checking session…</p>:!user?<Link to="/auth" className="underline">Sign in to manage your business</Link>:<>
 <section className="grid gap-4 md:grid-cols-2">{memberships.isPending?<p>Loading businesses…</p>:memberships.isError?<Button variant="outline" onClick={()=>memberships.refetch()}>Retry businesses</Button>:memberships.data?.memberships.map(({merchant,role})=><Card key={merchant.id}><CardContent className="p-5 space-y-2"><Building2/><h2 className="text-xl font-semibold">{merchant.displayName}</h2><p className="text-sm capitalize">{role} · {merchant.status}</p><p className="text-sm text-muted-foreground">{merchant.status==="verified"?"Business verified. Commercial activation is separate.":merchant.status==="pending"?"Awaiting business verification.":"Business operations restricted."}</p>{merchant.status!=="suspended"&&<BranchManager key={user.id+merchant.id} merchantId={merchant.id} role={role} userId={user.id}/>}</CardContent></Card>)}</section>
 <Card className="max-w-xl"><CardContent className="p-6 space-y-4"><h2 className="text-xl font-semibold">Register a business</h2><Label htmlFor="legal-name">Legal business name</Label><Input id="legal-name" maxLength={200} value={legalName} onChange={e=>setLegalName(e.target.value)}/><Label htmlFor="display-name">Trading name</Label><Input id="display-name" maxLength={100} value={displayName} onChange={e=>setDisplayName(e.target.value)}/><Label htmlFor="merchant-country">Country code (ISO 2 letters)</Label><Input id="merchant-country" maxLength={2} value={country} onChange={e=>setCountry(e.target.value.toUpperCase())}/><Button disabled={busy||legalName.trim().length<2||displayName.trim().length<2||!/^[A-Z]{2}$/.test(country)} onClick={()=>void register()}>{busy?"Submitting…":"Submit registration"}</Button><p className="flex gap-2 text-sm text-muted-foreground"><ShieldCheck size={18}/> Registration requires a verified account email. Approval does not enable payment acceptance.</p>{feedback?.userId===user.id&&<p role="status">{feedback.text}</p>}</CardContent></Card></>}
 </main><Footer/></div>;
}
