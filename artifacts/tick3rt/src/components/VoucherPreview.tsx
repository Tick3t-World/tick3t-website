import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link } from "react-router-dom";

export default function VoucherPreview() {
  const {user}=useAuth();
  const [event,setEvent]=useState("");
  const [tier,setTier]=useState("");
  const [quantity,setQuantity]=useState("1");
  const [code,setCode]=useState("");
  const [busy,setBusy]=useState(false);
  const [result,setResult]=useState<{key:string;currency:string;subtotalMinor:number;discountMinor:number;totalMinor:number}|null>(null);
  const [error,setError]=useState("");
  const key=JSON.stringify([user?.id,event,tier,quantity,code]);
  const events=useQuery({queryKey:["voucher-events",user?.id],queryFn:()=>api<{events:{id:string;title:string}[]}>("/gifts/catalogue"),enabled:!!user,retry:false,gcTime:0});
  const tiers=useQuery({queryKey:["voucher-tiers",user?.id,event],queryFn:()=>api<{tiers:{id:string;name:string;maxQuantity:number;currency:string;priceMinor:number}[]}>("/gifts/catalogue/"+encodeURIComponent(event)+"/tiers"),enabled:!!user&&!!event,retry:false,gcTime:0});
  const selected=tiers.data?.tiers.find(t=>t.id===tier);
  const valid=!!selected&&Number.isInteger(Number(quantity))&&Number(quantity)>=1&&Number(quantity)<=selected.maxQuantity&&code.trim().length>=4;
  async function preview(){
    if(!valid||busy||!user)return;
    setBusy(true);setResult(null);setError("");
    try {const data=await api<{currency:string;subtotalMinor:number;discountMinor:number;totalMinor:number}>("/gifts/vouchers/preview",{code:code.trim(),eventId:event,ticketTierId:tier,quantity:Number(quantity)});setResult({...data,key});}
    catch {setError(key);}finally{setBusy(false);}
  }
  if(!user)return <Link to="/auth" className="underline">Sign in to check a promotional voucher</Link>;
  return <section className="space-y-3 border rounded-xl p-4">
    <h3 className="font-semibold">Check a promotional voucher</h3>
    <Label htmlFor="promo-code">Voucher code</Label><Input id="promo-code" value={code} maxLength={128} onChange={e=>setCode(e.target.value)} autoComplete="off"/>
    <Label htmlFor="promo-event">Event</Label><select id="promo-event" className="w-full rounded-md border bg-background p-2" value={event} onChange={e=>{setEvent(e.target.value);setTier("");setQuantity("1");}}><option value="">Select event</option>{events.data?.events.map(e=><option key={e.id} value={e.id}>{e.title}</option>)}</select>
    {events.isPending&&<p>Loading events…</p>}{events.isError&&<Button variant="outline" onClick={()=>events.refetch()}>Retry events</Button>}
    <Label htmlFor="promo-tier">Ticket category</Label><select id="promo-tier" className="w-full rounded-md border bg-background p-2" value={tier} onChange={e=>{setTier(e.target.value);setQuantity("1");}} disabled={!event}><option value="">Select category</option>{tiers.data?.tiers.map(t=><option key={t.id} value={t.id}>{t.name} · {t.currency} {(t.priceMinor/100).toFixed(2)}</option>)}</select>
    {event&&tiers.isPending&&<p>Loading categories…</p>}{event&&tiers.isError&&<Button variant="outline" onClick={()=>tiers.refetch()}>Retry categories</Button>}
    <Label htmlFor="promo-quantity">Quantity</Label><Input id="promo-quantity" type="number" min={1} max={selected?.maxQuantity??1} value={quantity} onChange={e=>setQuantity(e.target.value)}/>
    <Button disabled={!valid||busy} onClick={()=>void preview()}>{busy?"Checking…":"Check voucher"}</Button>
    {error===key&&<p role="alert">Voucher could not be validated for this selection.</p>}
    {result?.key===key&&<dl className="space-y-2 rounded-lg border p-3" aria-live="polite">{[["Subtotal",result.subtotalMinor],["Discount",result.discountMinor],["Adjusted total",result.totalMinor]].map(([label,value])=><div key={label} className="flex justify-between"><dt>{label}</dt><dd>{result.currency} {(Number(value)/100).toFixed(2)}</dd></div>)}</dl>}
    <p className="text-sm text-muted-foreground">Preview only. No voucher is consumed and no payment is taken.</p>
  </section>;
}
