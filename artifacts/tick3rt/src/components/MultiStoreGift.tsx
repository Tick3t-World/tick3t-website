import CheckoutRecovery from './CheckoutRecovery';
import {durableCheckoutKey} from './retailCheckoutKey';
import RetailCheckoutStatus from './RetailCheckoutStatus';
import {useState,useRef} from "react";
import {useQuery} from "@tanstack/react-query";
import {api,useAuth} from "@/contexts/AuthContext";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
type Merchant={id:string;displayName:string;country:string};
export default function MultiStoreGift(){
 const {user}=useAuth();
 return user?<GiftForm key={user.id} userId={user.id}/>:<p>Sign in to create a multi-store gift.</p>;
}
function GiftForm({userId}:{userId:string}){
 const [paymentId,setPaymentId]=useState('');
 const [search,setSearch]=useState(""),[page,setPage]=useState(1),[selected,setSelected]=useState<Merchant[]>([]),[amount,setAmount]=useState("25"),[email,setEmail]=useState(""),[message,setMessage]=useState(""),[busy,setBusy]=useState(false),[result,setResult]=useState<{key:string;text:string}|null>(null);
 const attempts=useRef(new Map<string,string>()),lock=useRef(false);
 const availability=useQuery({queryKey:['retail-checkout-availability',userId],queryFn:()=>api<{preparationAvailable:boolean}>('/gifts/retail-checkout/availability'),retry:false,gcTime:0});
 const directory=useQuery({queryKey:["gift-merchants",userId,search,page],queryFn:()=>api<{merchants:Merchant[];hasMore:boolean}>("/gifts/retail-merchants?"+new URLSearchParams({search:search.trim(),page:String(page)})),retry:false,gcTime:0});
 const key=JSON.stringify([selected.map(m=>m.id),amount,email,message]);
 const valid=selected.length>0&&/^\d+(\.\d{1,2})?$/.test(amount)&&Number(amount)>=1&&Number(amount)<=1000&&/^\S+@\S+\.\S+$/.test(email.trim());
 async function prepare(){if(!valid||busy||lock.current||!availability.data?.preparationAvailable)return;lock.current=true;setBusy(true);try{const purchase={merchantIds:selected.map(m=>m.id).sort(),amountMinor:Math.round(Number(amount)*100),currency:'USD',recipientEmail:email.trim().toLowerCase(),message};const fingerprint=JSON.stringify(purchase);let checkoutKey=attempts.current.get(fingerprint);if(!checkoutKey){checkoutKey=await durableCheckoutKey(userId,'multi_store');attempts.current.set(fingerprint,checkoutKey);}const order=await api<{paymentId:string;amountMinor:number;currency:string}>('/gifts/retail-checkout/prepare',{kind:'multi_store',key:checkoutKey,purchase});setPaymentId(order.paymentId);setResult({key,text:'Test order '+order.paymentId+' prepared for '+order.currency+' '+(order.amountMinor/100).toFixed(2)+'. No payment collected.'});}catch{setResult({key,text:'Preparation not confirmed. Retry unchanged details to reuse the checkout key.'});}finally{lock.current=false;setBusy(false);}}
 async function quote(){if(!valid||busy)return;setBusy(true);setResult(null);try{const q=await api<{giftValueMinor:number;merchants:Merchant[]}>("/gifts/multi-store/quote",{merchantIds:selected.map(m=>m.id),amountMinor:Math.round(Number(amount)*100),currency:"USD",recipientEmail:email.trim(),message});setResult({key,text:"Validated USD "+(q.giftValueMinor/100).toFixed(2)+" across "+q.merchants.length+" stores. Payments are not available."});}catch{setResult({key,text:"Could not validate gift. Check your selected stores and details."});}finally{setBusy(false);}}
 return <section className="space-y-4"><h2 className="text-2xl font-bold">Create a multi-store gift</h2><div className="rounded-2xl bg-neutral-900 text-white p-6 space-y-3"><p className="font-bold text-lime-300">Tick3t</p><p>Personalised multi-store gift</p><p className="text-3xl font-bold">USD {(Number(amount)||0).toFixed(2)}</p><p>{selected.length} selected stores</p><p className="break-all">{email||"For someone special"}</p></div>
 <label className="block">Find participating stores<Input value={search} maxLength={100} onChange={e=>{setSearch(e.target.value);setPage(1);}}/></label>
 {directory.isPending?<p>Loading stores…</p>:directory.isError?<Button onClick={()=>void directory.refetch()}>Retry stores</Button>:directory.data?.merchants.map(m=><label key={m.id} className="flex gap-2 items-center"><input type="checkbox" checked={selected.some(s=>s.id===m.id)} disabled={selected.length>=20&&!selected.some(s=>s.id===m.id)} onChange={e=>setSelected(old=>e.target.checked?[...old,m]:old.filter(s=>s.id!==m.id))}/>{m.displayName} ({m.country})</label>)}
 <div className="flex gap-2"><Button variant="outline" disabled={page===1} onClick={()=>setPage(p=>p-1)}>Previous</Button><Button variant="outline" disabled={!directory.data?.hasMore} onClick={()=>setPage(p=>p+1)}>Next</Button></div>
 <p>Selected stores ({selected.length}/20)</p><div className="flex flex-wrap gap-2">{selected.map(m=><Button key={m.id} variant="outline" onClick={()=>setSelected(old=>old.filter(s=>s.id!==m.id))}>Remove {m.displayName}</Button>)}</div>
 <label className="block">Gift amount (USD)<Input inputMode="decimal" value={amount} onChange={e=>setAmount(e.target.value)}/></label><label className="block">Recipient email<Input type="email" maxLength={254} value={email} onChange={e=>setEmail(e.target.value)}/></label><label className="block">Personal message<textarea className="block w-full border rounded p-2 bg-background" maxLength={240} value={message} onChange={e=>setMessage(e.target.value)}/></label>
 <Button disabled={!valid||busy} onClick={()=>void quote()}>Validate gift</Button>{result?.key===key&&<p role="status">{result.text}</p>}<Button disabled={!valid||busy||!availability.data?.preparationAvailable} onClick={()=>{if(window.confirm("Prepare this test purchase? No money will be collected."))void prepare();}}>Prepare test purchase</Button><CheckoutRecovery userId={userId} scope={'multi_store'} onRecovered={setPaymentId} onReset={()=>{attempts.current.clear();setPaymentId('');setResult(null);}}/>{paymentId&&<RetailCheckoutStatus key={paymentId} paymentId={paymentId} userId={userId}/>}<p className="text-sm text-muted-foreground">No payment will be taken. Retail redemption is not yet available.</p></section>;
}
