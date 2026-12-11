import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function GiftCheckoutPreview({eventId,ticketTierId,quantity}:{eventId:string;ticketTierId:string;quantity:number}){
 const {user}=useAuth();
 const [open,setOpen]=useState(false),[giftId,setGiftId]=useState(""),[voucherCode,setVoucherCode]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const [result,setResult]=useState<{key:string;currency:string;subtotalMinor:number;discountMinor:number;giftAppliedMinor:number;remainingDueMinor:number}|null>(null);
 const key=JSON.stringify([user?.id,eventId,ticketTierId,quantity,giftId,voucherCode]);
 const wallet=useQuery({queryKey:["checkout-gifts",user?.id],queryFn:()=>api<{received:{id:string;design:string;currency:string;balanceMinor:number;revokedAt?:string;expiresAt?:string}[]}>("/gifts/wallet"),enabled:!!user&&open,retry:false,gcTime:0});
 async function preview(){if(!user||busy||(!giftId&&!voucherCode.trim()))return;setBusy(true);setResult(null);setError("");try{const data=await api<Omit<NonNullable<typeof result>,"key">>("/gifts/checkout/preview",{eventId,ticketTierId,quantity,...(giftId?{giftId}:{}),...(voucherCode.trim()?{voucherCode:voucherCode.trim()}:{})});setResult({...data,key});}catch{setError(key);}finally{setBusy(false);}}
 if(!user)return null;
 return <section className="rounded-xl border p-3 space-y-3"><Button variant="outline" className="w-full" aria-expanded={open} onClick={()=>setOpen(!open)}>Gift cards &amp; vouchers · Preview</Button>{open&&<>
 <Label htmlFor="checkout-gift">Gift card</Label><select id="checkout-gift" className="w-full rounded-md border bg-background p-2" value={giftId} onChange={e=>setGiftId(e.target.value)}><option value="">No gift card</option>{wallet.data?.received.filter(g=>g.balanceMinor>0&&!g.revokedAt&&(!g.expiresAt||new Date(g.expiresAt)>new Date())).map(g=><option key={g.id} value={g.id}>{g.design} · {g.currency} {(g.balanceMinor/100).toFixed(2)}</option>)}</select>
 {wallet.isPending&&<p>Loading gift cards…</p>}{wallet.isError&&<Button variant="outline" onClick={()=>wallet.refetch()}>Retry wallet</Button>}
 <Label htmlFor="checkout-voucher">Promotional voucher</Label><Input id="checkout-voucher" value={voucherCode} onChange={e=>setVoucherCode(e.target.value)} maxLength={128} autoComplete="off"/>
 <Button disabled={busy||(!giftId&&voucherCode.trim().length<4)} onClick={()=>void preview()}>{busy?"Checking…":"Preview savings"}</Button>
 {error===key&&<p role="alert">Could not validate this selection.</p>}
 {result?.key===key&&<dl className="space-y-2" aria-live="polite">{[["Subtotal",result.subtotalMinor],["Voucher discount",result.discountMinor],["Gift card applied",result.giftAppliedMinor],["Remaining payable",result.remainingDueMinor]].map(([label,value])=><div key={label} className="flex justify-between gap-2"><dt>{label}</dt><dd>{result.currency} {(Number(value)/100).toFixed(2)}</dd></div>)}</dl>}
 <p className="text-xs text-muted-foreground">Preview only. These savings are not applied to the existing purchase button. No funds or vouchers are consumed.</p>
 </>}</section>;
}
