import MerchantEarnings from "@/components/MerchantEarnings";
import MerchantBrandStudio from "@/components/MerchantBrandStudio";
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
function StaffDirectory({merchantId,userId}:{merchantId:string;userId:string}){
 const [busy,setBusy]=useState(false),[feedback,setFeedback]=useState("");
 const directory=useQuery({queryKey:["merchant-staff",userId,merchantId],queryFn:()=>api<{members:{id:string;role:string;active:boolean;user:{email:string};branchAssignments:{branch:{id:string;name:string}}[]}[];invitations:{id:string;email:string;role:string;expiresAt:string}[]}>("/merchants/"+encodeURIComponent(merchantId)+"/staff"),retry:false,gcTime:0});
 async function revoke(kind:"staff"|"invitations",id:string){
  if(busy||!window.confirm("Revoke this access or invitation?"))return;
  setBusy(true);setFeedback("");
  try{await api("/merchants/"+encodeURIComponent(merchantId)+"/"+kind+"/"+encodeURIComponent(id)+"/revoke",{});setFeedback("Revoked.");}
  catch{setFeedback("Could not revoke access.");}finally{await directory.refetch();setBusy(false);}
 }
 return <section className="border-t pt-4 space-y-3"><h3 className="font-semibold">Staff directory</h3><Button variant="outline" disabled={busy} onClick={()=>void directory.refetch()}>Refresh staff</Button>{directory.isPending?<p role="status">Loading staff…</p>:directory.isError?<p role="alert">Could not load staff.</p>:<>{directory.data?.members.map(m=><div key={m.id} className="rounded-lg border p-3 space-y-1"><p className="break-all">{m.user.email}</p><p className="text-sm">{m.role} · {m.active?"Active":"Revoked"}</p><p className="text-sm break-words">{m.branchAssignments.map(a=>a.branch.name).join(", ")}</p>{m.active&&m.role!=="owner"&&<Button variant="outline" disabled={busy} onClick={()=>void revoke("staff",m.id)}>Revoke access</Button>}</div>)}<h4 className="font-medium">Pending invitations</h4>{directory.data?.invitations.length?directory.data.invitations.map(i=><div key={i.id} className="rounded-lg border p-3 space-y-1"><p className="break-all">{i.email}</p><p className="text-sm">{i.role} · Expires {new Date(i.expiresAt).toLocaleString()}</p><Button variant="outline" disabled={busy} onClick={()=>void revoke("invitations",i.id)}>Revoke invitation</Button></div>):<p className="text-sm text-muted-foreground">No pending invitations.</p>}</>}{feedback&&<p role="status">{feedback}</p>}</section>;
}
function StaffInvite({merchantId,branches}:{merchantId:string;branches:{id:string;name:string;active:boolean}[]}){
 const [email,setEmail]=useState(""),[role,setRole]=useState("cashier"),[selected,setSelected]=useState<string[]>([]),[busy,setBusy]=useState(false),[feedback,setFeedback]=useState(""),[token,setToken]=useState("");
 const ids=selected.filter(id=>branches.some(b=>b.id===id&&b.active));
 async function invite(){
  if(busy||!ids.length)return;
  setBusy(true);setToken("");setFeedback("");
  try{const result=await api<{token:string;notificationSubmitted:boolean}>("/merchants/"+encodeURIComponent(merchantId)+"/invitations",{email:email.trim(),role,branchIds:ids});setToken(result.token);setFeedback(result.notificationSubmitted?"Invitation submitted by email. Delivery is not confirmed.":"Email submission failed. Share the code privately with the intended recipient.");}
  catch{setFeedback("Could not create invitation.");}finally{setBusy(false);}
 }
 return <section className="border-t pt-4 space-y-3"><h3 className="font-semibold">Invite staff</h3><Label htmlFor={"staff-email-"+merchantId}>Staff email</Label><Input id={"staff-email-"+merchantId} type="email" maxLength={254} value={email} onChange={e=>{setEmail(e.target.value);setToken("");}}/><Label htmlFor={"staff-role-"+merchantId}>Role</Label><select id={"staff-role-"+merchantId} className="w-full rounded-md border bg-background p-2" value={role} onChange={e=>setRole(e.target.value)}><option value="cashier">Cashier</option><option value="manager">Manager</option></select><fieldset className="space-y-2"><legend>Assigned branches</legend>{branches.filter(b=>b.active).map(b=><label key={b.id} className="flex gap-2 items-center"><input type="checkbox" checked={ids.includes(b.id)} onChange={e=>setSelected(old=>e.target.checked?[...old,b.id]:old.filter(id=>id!==b.id))}/>{b.name}</label>)}</fieldset><Button disabled={busy||!ids.length||!/^\S+@\S+\.\S+$/.test(email.trim())} onClick={()=>void invite()}>{busy?"Submitting…":"Send invitation"}</Button>{feedback&&<p role="status">{feedback}</p>}{token&&<div className="space-y-2"><p className="text-sm">Private invitation code (expires in 48 hours)</p><code className="block break-all text-sm">{token}</code><Button variant="outline" onClick={()=>setToken("")}>Hide code</Button></div>}</section>;
}
function InvitationAcceptance({onAccepted}:{onAccepted:()=>void}){
 const [token,setToken]=useState(""),[busy,setBusy]=useState(false),[feedback,setFeedback]=useState("");
 async function accept(){if(busy)return;setBusy(true);setFeedback("");try{await api("/merchants/invitations/accept",{token:token.trim()});setToken("");setFeedback("Invitation accepted.");onAccepted();}catch{setFeedback("Invitation unavailable. Check the code and verified email.");}finally{setBusy(false);}}
 return <Card className="max-w-xl"><CardContent className="p-6 space-y-3"><h2 className="text-xl font-semibold">Join a merchant team</h2><Label htmlFor="merchant-invite-code">Invitation code</Label><Input id="merchant-invite-code" autoComplete="off" maxLength={64} value={token} onChange={e=>setToken(e.target.value)}/><Button disabled={busy||!/^[a-f0-9]{64}$/.test(token.trim())} onClick={()=>void accept()}>{busy?"Accepting…":"Accept invitation"}</Button>{feedback&&<p role="status">{feedback}</p>}</CardContent></Card>;
}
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
 {feedback&&<p role="status">{feedback}</p>}{role==="owner"&&branches.data&&<><StaffInvite merchantId={merchantId} branches={branches.data.branches}/><StaffDirectory merchantId={merchantId} userId={userId}/></>}</section>;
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
 {isLoading?<p role="status">Checking session…</p>:!user?<div className="flex flex-wrap gap-4"><Link to="/auth?merchant=1" className="underline">Sign in as merchant</Link><Link to="/auth?merchant=1&mode=signup" className="underline">Register as a merchant</Link></div>:<>
 <section className="grid gap-4 md:grid-cols-2">{memberships.isPending?<p>Loading businesses…</p>:memberships.isError?<Button variant="outline" onClick={()=>memberships.refetch()}>Retry businesses</Button>:memberships.data?.memberships.map(({merchant,role})=><Card key={merchant.id}><CardContent className="p-5 space-y-2"><Building2/><h2 className="text-xl font-semibold">{merchant.displayName}</h2><p className="text-sm capitalize">{role} · {merchant.status}</p><p className="text-sm text-muted-foreground">{merchant.status==="verified"?"Business verified. Commercial activation is separate.":merchant.status==="pending"?"Awaiting business verification.":"Business operations restricted."}</p>{merchant.status!=="suspended"&&<BranchManager key={user.id+merchant.id} merchantId={merchant.id} role={role} userId={user.id}/>}{role==="owner"&&merchant.status!=="suspended"&&<MerchantBrandStudio key={user.id+merchant.id+"studio"} merchantId={merchant.id} userId={user.id} verified={merchant.status==="verified"} brand={merchant.displayName}/>}{role==="owner"&&<MerchantEarnings key={user.id+merchant.id+"earnings"} merchantId={merchant.id} userId={user.id}/>}</CardContent></Card>)}</section>
 <InvitationAcceptance key={user.id} onAccepted={()=>void memberships.refetch()}/><Card className="max-w-xl"><CardContent className="p-6 space-y-4"><h2 className="text-xl font-semibold">Register a business</h2><Label htmlFor="legal-name">Legal business name</Label><Input id="legal-name" maxLength={200} value={legalName} onChange={e=>setLegalName(e.target.value)}/><Label htmlFor="display-name">Trading name</Label><Input id="display-name" maxLength={100} value={displayName} onChange={e=>setDisplayName(e.target.value)}/><Label htmlFor="merchant-country">Country code (ISO 2 letters)</Label><Input id="merchant-country" maxLength={2} value={country} onChange={e=>setCountry(e.target.value.toUpperCase())}/><Button disabled={busy||legalName.trim().length<2||displayName.trim().length<2||!/^[A-Z]{2}$/.test(country)} onClick={()=>void register()}>{busy?"Submitting…":"Submit registration"}</Button><p className="flex gap-2 text-sm text-muted-foreground"><ShieldCheck size={18}/> Registration requires a verified account email. Approval does not enable payment acceptance.</p>{feedback?.userId===user.id&&<p role="status">{feedback.text}</p>}</CardContent></Card></>}
 </main><Footer/></div>;
}
