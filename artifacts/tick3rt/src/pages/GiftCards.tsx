import CheckoutRecovery from '@/components/CheckoutRecovery';
import { durableCheckoutKey } from '@/components/retailCheckoutKey';
import RetailCheckoutStatus from '@/components/RetailCheckoutStatus';
import RetailOrderHistory from '@/components/RetailOrderHistory';
import RetailVoucherWallet from '@/components/RetailVoucherWallet';
import RetailPresentation from '@/components/RetailPresentation';
import RetailPaymentRequests from "@/components/RetailPaymentRequests";
import MultiStoreGift from "@/components/MultiStoreGift";
import RetailGiftCatalogue from "@/components/RetailGiftCatalogue";
import { useState, useRef } from "react";
import VoucherPreview from "@/components/VoucherPreview";
import { useQuery } from "@tanstack/react-query";
import { api, useAuth } from "@/contexts/AuthContext";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

type Gift = { deliveryAt?: string | null; brandedProductSnapshot?:{title:string;terms:string;brandColor:string;accentColor:string;logoUrl:string|null;backgroundUrl:string|null}|null; scope?:string; merchantRestrictions?:{merchant:{id:string;displayName:string;status:string}}[]; id: string; currency: string; originalMinor: number; balanceMinor?: number; design: string; recipientEmail?: string; claimed?: boolean; notificationSubmittedAt?: string | null; notificationFailedAt?: string | null; expiresAt?: string | null; revokedAt?: string | null; entries?: { id: string; deltaMinor: number; kind: string; createdAt: string }[] };
const money = (minor: number, currency: string) => currency + " " + (minor / 100).toFixed(2);
import { GiftPass as Gift } from "../components/Tick3tIcons";
import { Wallet, Ticket, ShieldCheck, Store, ShoppingBag, ArrowRight } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const designs = [
  { name: "Signature", style: "from-slate-950 to-indigo-800" },
  { name: "Celebrate", style: "from-fuchsia-900 to-rose-600" },
  { name: "Night out", style: "from-emerald-950 to-teal-600" },
];
function RescheduleGift({giftId,onSaved}:{giftId:string;onSaved:()=>Promise<unknown>}) {
  const [date,setDate]=useState("");
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState("");
  const lock=useRef(false);
  const time=Date.parse(date);
  const valid=Number.isFinite(time)&&time>=Date.now()+60000&&time<=Date.now()+365*86400000;
  async function save(){
    if(lock.current||!valid)return;
    lock.current=true;setBusy(true);setNotice("");
    try{
      await api("/gifts/delivery/reschedule",{giftId,deliveryAt:new Date(time).toISOString()});
      setNotice("Delivery date updated.");setDate("");await onSaved();
    }catch{setNotice("Unable to reschedule. The gift may already have been released. Refresh and try again.");}
    finally{lock.current=false;setBusy(false);}
  }
  return <details className="mt-3 rounded-lg border p-3"><summary className="cursor-pointer font-medium">Change delivery date</summary><div className="mt-3 space-y-2"><Label htmlFor={"reschedule-"+giftId}>New delivery time ({Intl.DateTimeFormat().resolvedOptions().timeZone})</Label><Input id={"reschedule-"+giftId} type="datetime-local" value={date} disabled={busy} onChange={e=>setDate(e.target.value)}/><Button type="button" disabled={!valid||busy} onClick={()=>void save()}>{busy?"Saving…":"Save delivery date"}</Button>{notice&&<p role="status" className="text-sm">{notice}</p>}</div></details>;
}

export default function GiftCards({embeddedWallet=false}:{embeddedWallet?:boolean}) {
  const navigate=useNavigate();
  const [params]=useSearchParams();
  const returnedCheckout = params.get("giftCheckout");
  const [tab, setTab] = useState(embeddedWallet?"wallet":params.get("section")==="redeem"?"redeem":"retail");
  const { user, isLoading } = useAuth();
  const wallet = useQuery({ queryKey: ["gift-wallet", user?.id], queryFn: () => api<{received: Gift[]; sent: Gift[]}>("/gifts/wallet"), enabled: !!user && tab === "wallet", retry: false, gcTime: 0 });
  const unclaimed = useQuery({ queryKey: ["gift-unclaimed", user?.id], queryFn: () => api<{gifts: Gift[]}>("/gifts/unclaimed"), enabled: !!user && tab === "wallet", retry: false, gcTime: 0 });
  const [design, setDesign] = useState(0);
  const [scope, setScope] = useState("universal");
  const [target,setTarget]=useState("");
  const catalogue=useQuery({queryKey:["gift-catalogue",user?.id],queryFn:()=>api<{events:{id:string;title:string;startsAt:string;organizer:{id:string;businessName:string|null}}[];organizers:{id:string;businessName:string|null}[];restrictedPurchasesAvailable:boolean}>("/gifts/catalogue"),enabled:!!user&&tab==="gift"&&scope!=="universal",retry:false,gcTime:0});
  const options=scope==="event"?(catalogue.data?.events??[]).map(e=>({id:e.id,name:e.title+" · "+new Date(e.startsAt).toLocaleDateString()})):(catalogue.data?.organizers??[]).map(o=>({id:o.id,name:o.businessName||"Unnamed organizer"}));
  const selectedTarget=options.find(o=>o.id===target);

  const [amount, setAmount] = useState("25");
  const [recipient, setRecipient] = useState("");
  const [message, setMessage] = useState("");
  const [deliveryMode,setDeliveryMode]=useState("now");
  const [deliveryDate,setDeliveryDate]=useState("");
  const deliveryTime=Date.parse(deliveryDate);
  const deliveryValid=deliveryMode==="now"||(Number.isFinite(deliveryTime)&&deliveryTime>=Date.now()+60000&&deliveryTime<=Date.now()+365*86400000);
  const [code, setCode] = useState("");
  const [claimState, setClaimState] = useState<{ userId: string; text: string; error: boolean } | null>(null);
  const [claimBusy, setClaimBusy] = useState(false);
  const [notifyBusy,setNotifyBusy]=useState(false);
  const [notifyFeedback,setNotifyFeedback]=useState<{owner:string;text:string}|null>(null);
  async function resendGift(id:string){
    if(!user||notifyBusy)return;
    setNotifyBusy(true);setNotifyFeedback(null);
    try{
      const result=await api<{status:string}>("/gifts/notify",{giftId:id});
      if(result.status!=="submitted")throw new Error("Not submitted");
      setNotifyFeedback({owner:user.id,text:"Notification submitted to the email service. Delivery is not confirmed."});
    }catch{setNotifyFeedback({owner:user.id,text:"Could not resend notification. The gift may already be claimed, or the resend limit reached."});}
    finally{setNotifyBusy(false);await wallet.refetch();}
  }

  const claimLock = useRef(false);
  const currentUser = useRef(user?.id);
  currentUser.current = user?.id;
  async function claimGift(giftId?: string) {
    if (!user || claimLock.current || (!giftId && (code.trim().length < 16 || code.trim().length > 128))) return;
    const userId = user.id;
    claimLock.current = true;
    setClaimBusy(true);
    setClaimState(null);
    try {
      const result = await api<{id: string; status: string}>(giftId ? "/gifts/recover" : "/gifts/claim", giftId ? {giftId} : {code: code.trim()});
      if (result.status !== "claimed") throw new Error("Claim not confirmed");
      if (currentUser.current !== userId) return;
      setCode("");
      setClaimState({userId, text: "Gift claimed. View it in your wallet.", error: false});
      await Promise.all([wallet.refetch(), unclaimed.refetch()]);
    } catch {
      if (currentUser.current === userId) setClaimState({userId, text: "Could not claim this gift. Check the code, verify your email or try again.", error: true});
    } finally {
      claimLock.current = false;
      setClaimBusy(false);
    }
  }
  const [review, setReview] = useState(false);
  const [quote, setQuote] = useState<{key:string;value:number;available:boolean}|null>(null);
  const [quoteError,setQuoteError]=useState<string|null>(null);
  const [quoteBusy,setQuoteBusy]=useState(false);
  const [payment, setPayment] = useState<{ userId: string; id: string }>();
  const [paymentError, setPaymentError] = useState<{ userId: string; message: string }>();
  const paymentLock = useRef(false);
  const purchase = () => ({
    amountMinor: Math.round(Number(amount) * 100), currency: "USD", recipientEmail: recipient.trim(),
    design: designs[design].name, message, scope,
    ...(deliveryMode === "scheduled" && { deliveryAt: new Date(deliveryTime).toISOString() }),
    ...(scope !== "universal" && { targetId: target }),
  });
  const quoteKey=JSON.stringify([user?.id,amount,recipient,design,message,scope,target,deliveryMode,deliveryDate]);
  async function requestQuote() {
    if(quoteBusy || !user || !valid || !emailValid || !deliveryValid || (scope!=="universal"&&!selectedTarget))return;
    setQuoteBusy(true);setQuoteError(null);setQuote(null);
    try {
      const result = await api<{ giftValueMinor: number; paymentAvailable: boolean }>("/gifts/quote", purchase());
      setQuote({key:quoteKey,value:result.giftValueMinor,available:result.paymentAvailable});
    } catch {setQuoteError(quoteKey);}
    finally {setQuoteBusy(false);}
  }

  async function preparePayment() {
    if (!user || paymentLock.current || quote?.key !== quoteKey || !quote.available || !deliveryValid) return;
    const userId = user.id;
    const details = purchase();
    paymentLock.current = true;
    setQuoteBusy(true);
    setPaymentError(undefined);
    try {
      const key = await durableCheckoutKey(userId, "tick3t-gift");
      const order = await api<{ paymentId: string }>("/gifts/retail-checkout/prepare", { kind: "tick3t", key, purchase: details });
      if (currentUser.current === userId) setPayment({ userId, id: order.paymentId });
    } catch (error) {
      if (currentUser.current === userId) setPaymentError({
        userId, message: error instanceof Error ? error.message : "Could not prepare payment.",
      });
    } finally {
      paymentLock.current = false;
      setQuoteBusy(false);
    }
  }

  const [walletView, setWalletView] = useState("received");
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient.trim());
  const valid = /^\d+(\.\d{1,2})?$/.test(amount) && Number(amount) >= 1 && Number(amount) <= 1000 && Number.isFinite(Number(amount));
  return <div className={embeddedWallet?"":"min-h-screen bg-background"}>
    {!embeddedWallet&&<Header />}
    <main className={embeddedWallet?"space-y-6":"container mx-auto px-4 sm:px-6 py-10 space-y-8"}>
      {!embeddedWallet&&<><section className="max-w-2xl">
        <p className="text-xs uppercase tracking-widest text-muted-foreground flex gap-2 items-center"><Gift size={16}/> Tick3t gifting</p>
        <h1 className="text-4xl font-bold tracking-tight mt-3">Give an experience.</h1>
        <p className="text-muted-foreground mt-3">Personalise a digital gift card, manage your gifts or redeem a voucher.</p>
      </section>
      <nav aria-label="Gifting sections" className="grid grid-cols-4 gap-1 border-b">
        {[{id:"retail",label:"Explore",Icon:Store},{id:"gift",label:"Send gift",Icon:Gift},{id:"wallet",label:"My gifts",Icon:Wallet},{id:"redeem",label:"Redeem",Icon:Ticket}].map(({id,label,Icon})=><button type="button" key={id} aria-pressed={tab===id||(id==="retail"&&tab==="multi-store")} onClick={()=>id==="wallet"?navigate("/vault?section=gifts"):setTab(id)} className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-t-lg border-b-2 px-1 text-xs sm:text-sm focus-visible:outline focus-visible:outline-2 ${tab===id||(id==="retail"&&tab==="multi-store")?"border-blue-500 text-blue-600 dark:text-blue-400 font-semibold":"border-transparent text-muted-foreground hover:bg-muted"}`}><Icon className="h-5 w-5"/>{label}</button>)}
      </nav></>}
      {tab==="retail" && <>
        <section className="space-y-3"><h2 className="text-2xl font-bold">Find the perfect gift</h2>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[{title:"Tick3t Gift Card",description:"One gift. More possibilities.",style:"from-blue-800 to-cyan-600",Icon:Gift,action:()=>setTab("multi-store")},{title:"Gift an experience",description:"Give unforgettable moments.",style:"from-violet-900 to-indigo-600",Icon:Ticket,action:()=>{setScope("event");setTarget("");setReview(false);setTab("gift");}},{title:"Shop by brand",description:"Find their favourite stores.",style:"from-amber-900 to-orange-700",Icon:ShoppingBag,action:()=>document.getElementById("merchant-gifts")?.scrollIntoView({block:"start"})},{title:"Personalised gifts",description:"Make it uniquely theirs.",style:"from-rose-900 to-pink-600",Icon:Gift,action:()=>{setScope("universal");setTarget("");setReview(false);setTab("gift");}}].map(({title,description,style,Icon,action})=><button type="button" key={title} onClick={action} className="group text-left rounded-xl border overflow-hidden focus-visible:outline focus-visible:outline-2"><div className={`bg-gradient-to-br ${style} text-white min-h-28 p-4 flex flex-col justify-between`}><Icon className="h-7 w-7"/><span className="font-bold">Tick3t <ArrowRight className="inline h-4 w-4"/></span></div><div className="p-3"><h3 className="font-semibold">{title}</h3><p className="text-xs text-muted-foreground mt-1">{description}</p></div></button>)}
          </div>
        </section>
        <RetailGiftCatalogue onExploreGifts={()=>setTab("multi-store")}/>
        <section className="space-y-3"><h2 className="text-xl font-bold">Shop by occasion</h2><div className="flex flex-wrap gap-2">{["Birthday","Anniversary","Congratulations","Thank you","Celebration"].map(occasion=><Button key={occasion} variant="outline" onClick={()=>{setScope("universal");setTarget("");setDesign(1);setMessage(previous=>previous.trim()?previous:occasion==="Birthday"?"Happy birthday!":occasion==="Anniversary"?"Happy anniversary!":occasion==="Congratulations"?"Congratulations!":occasion==="Thank you"?"Thank you!":"Let's celebrate!");setReview(false);setTab("gift");}}>{occasion}</Button>)}</div></section>
      </>}
      {user && returnedCheckout && <RetailCheckoutStatus key={returnedCheckout} paymentId={returnedCheckout} userId={user.id}/>}
      {tab==="multi-store" && <Button variant="outline" onClick={()=>setTab("retail")}>Back to explore</Button>}
      {tab==="wallet" && <RetailPaymentRequests/>}
      {tab==="wallet" && <RetailVoucherWallet/>}
{tab==="wallet" && <RetailOrderHistory/>}
      {tab==="multi-store" && <MultiStoreGift/>}
      {tab==="gift" && <div className="grid lg:grid-cols-2 gap-6">
        <section className="space-y-4">
          <div className={`rounded-3xl bg-gradient-to-br ${designs[design].style} text-white p-7 aspect-[1.65] flex flex-col justify-between shadow-lg`}>
            <div className="flex justify-between items-center"><span className="text-2xl font-bold tracking-tight">Tick3t</span><Gift size={30}/></div>
            <div><p className="text-sm text-white/80">{scope==="event"?"Event gift":scope==="organizer"?"Organizer gift card":"Digital gift card"} · Preview</p>{scope!=="universal"&&selectedTarget&&<p className="text-sm break-words">{selectedTarget.name}</p>}<p className="text-4xl font-bold">{valid?Number(amount).toLocaleString("en-US",{style:"currency",currency:"USD"}):"—"}</p><p className="mt-2 break-words">{recipient || "For someone special"}</p></div>
          </div>
          {message.trim()&&<div className="rounded-xl border p-4"><p className="text-xs text-muted-foreground">Personal message preview</p><p className="whitespace-pre-wrap break-words">{message}</p></div>}
          <fieldset className="space-y-2"><legend className="text-sm font-medium">Choose a card design</legend><div className="grid grid-cols-3 gap-2">{designs.map((d,i)=><button type="button" key={d.name} aria-pressed={i===design} onClick={()=>setDesign(i)} className={`rounded-xl border p-2 text-left text-xs focus-visible:outline focus-visible:outline-2 ${i===design?"ring-2 ring-blue-500":"border-border"}`}><span className={`mb-2 flex aspect-[1.6] items-center justify-center rounded-md bg-gradient-to-br ${d.style} text-white`}><Gift size={22}/></span>{d.name}</button>)}</div></fieldset>
        </section>
        <Card><CardContent className="p-6 space-y-5">
          <h2 className="text-xl font-semibold">Make it personal</h2>
          <fieldset className="space-y-2"><legend className="font-medium text-sm">Gift type</legend>{[{id:"universal",label:"Tick3t gift card"},{id:"organizer",label:"Organizer gift card"},{id:"event",label:"Gift an event"}].map(t=><label key={t.id} className="flex items-center gap-3 rounded-xl border p-3 text-sm"><input type="radio" name="gift-type" checked={scope===t.id} onChange={()=>{setScope(t.id);setTarget('');}}/>{t.label}</label>)}{scope!=="universal"&&<div className="space-y-2">{!user?<Link to="/auth" className="underline">Sign in to browse gifts</Link>:catalogue.isPending?<p role="status">Loading catalogue…</p>:catalogue.isError?<Button variant="outline" onClick={()=>catalogue.refetch()}>Retry catalogue</Button>:options.length?<><Label htmlFor="gift-target">Choose {scope==="event"?"an event":"an organizer"}</Label><select id="gift-target" className="w-full rounded-md border bg-background p-3" value={target} onChange={e=>setTarget(e.target.value)}><option value="">Select an option</option>{options.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</select></>:<p>No upcoming options found.</p>}<p className="text-sm text-muted-foreground">The recipient can use the gift for the selected event or organizer.</p></div>}</fieldset>
          <div className="space-y-2"><Label htmlFor="gift-amount">Amount (USD)</Label><p className="text-xs text-muted-foreground">Choose an amount from $1 to $1,000.</p><div className="flex flex-wrap gap-2">{[10,25,50,100].map(n=><Button key={n} variant={amount===String(n)?"default":"outline"} onClick={()=>setAmount(String(n))}>${n}</Button>)}</div><Input id="gift-amount" inputMode="decimal" value={amount} onChange={e=>setAmount(e.target.value)} aria-invalid={!valid}/></div>
          <div className="space-y-2"><Label htmlFor="gift-recipient">Recipient email</Label>{user?.email&&<Button type="button" variant="outline" onClick={()=>setRecipient(user?.email??"")}>Send to myself</Button>}<Input id="gift-recipient" type="email" maxLength={254} value={recipient} onChange={e=>setRecipient(e.target.value)}/></div>
          <div className="space-y-2"><Label htmlFor="gift-message">Personal message (optional)</Label><textarea id="gift-message" className="w-full rounded-md border bg-background p-3" maxLength={240} value={message} onChange={e=>setMessage(e.target.value)}/><p className="text-xs text-muted-foreground">{message.length}/240</p></div>
          <fieldset className="space-y-2"><legend className="font-medium text-sm">Delivery preference</legend><div className="flex flex-wrap gap-2">{[{id:"now",label:"Send now"},{id:"scheduled",label:"Schedule delivery"}].map(d=><Button key={d.id} type="button" variant={deliveryMode===d.id?"default":"outline"} aria-pressed={deliveryMode===d.id} onClick={()=>setDeliveryMode(d.id)}>{d.label}</Button>)}</div>{deliveryMode==="scheduled"&&<><Label htmlFor="gift-delivery">Delivery date and time ({Intl.DateTimeFormat().resolvedOptions().timeZone})</Label><Input id="gift-delivery" type="datetime-local" value={deliveryDate} onChange={e=>setDeliveryDate(e.target.value)} aria-invalid={!deliveryValid}/><p className="text-xs text-muted-foreground">Choose a delivery time between one minute and one year from now.</p></>}</fieldset>
          <Button disabled={!valid || !emailValid || !deliveryValid || (scope!=="universal"&&!selectedTarget)} className="w-full" onClick={()=>setReview(true)}>Review gift</Button>
          {review && valid && emailValid && deliveryValid && (scope==="universal"||!!selectedTarget) && <section className="rounded-xl border p-4 space-y-3" aria-label="Gift review"><h3 className="font-semibold">Review your gift</h3><dl className="text-sm space-y-2"><div className="flex justify-between gap-3"><dt>Gift value</dt><dd>USD {Number(amount).toFixed(2)}</dd></div><div className="flex justify-between gap-3"><dt>Design</dt><dd>{designs[design].name}</dd></div>{scope!=="universal"&&selectedTarget&&<div className="flex justify-between gap-3"><dt>Gift restriction</dt><dd>{selectedTarget.name}</dd></div>}<div className="flex justify-between gap-3"><dt>Recipient</dt><dd className="break-all">{recipient.trim()}</dd></div><div className="flex justify-between gap-3"><dt>Delivery preference</dt><dd>{deliveryMode==="scheduled"?new Date(deliveryTime).toLocaleString():"After payment"}</dd></div></dl>{message && <p className="text-sm break-words">{message}</p>}<p className="text-sm text-muted-foreground">Final charges and payment methods require server confirmation.</p>{user?<Button variant="outline" disabled={quoteBusy} onClick={()=>void requestQuote()}>{quoteBusy?"Checking…":"Validate gift with Tick3t"}</Button>:<Link to="/auth" className="underline">Sign in to validate gift</Link>}{quote?.key===quoteKey&&<p role="status">Gift value: USD {(quote.value/100).toFixed(2)}. {quote.available?"Smile&Pay sandbox is available.":"Payment is currently unavailable."}</p>}{quoteError===quoteKey&&<p role="alert">Could not validate gift. Check the amount and try again.</p>}{quote?.key===quoteKey && quote.available && payment?.userId !== user?.id &&
            <Button disabled={quoteBusy} className="w-full" onClick={() => void preparePayment()}>Prepare Smile&Pay sandbox checkout</Button>}
          {paymentError?.userId === user?.id && paymentError && <p role="alert">{paymentError.message}</p>}<Button variant="ghost" onClick={()=>setReview(false)}>Close review</Button></section>}
          {user && <CheckoutRecovery key={user.id} userId={user.id} scope="tick3t-gift"
            onRecovered={id => setPayment({ userId: user.id, id })}
            onReset={() => { setPayment(undefined); setPaymentError(undefined); setQuote(null); }}/>}
          {user && payment?.userId === user.id &&
            <RetailCheckoutStatus key={payment.id} userId={user.id} paymentId={payment.id}/>}
        </CardContent></Card>
      </div>}
      {tab==="wallet" && <Card><CardContent className="p-8 space-y-3"><Wallet className="h-8 w-8"/><h2 className="text-xl font-semibold">Your gift card wallet</h2><div className="flex flex-wrap gap-2">{[{id:"received",label:"Received"},{id:"sent",label:"Sent"},{id:"history",label:"Activity"}].map(v=><Button key={v.id} variant={walletView===v.id?"default":"outline"} aria-pressed={walletView===v.id} onClick={()=>setWalletView(v.id)}>{v.label}</Button>)}</div><div className="rounded-xl border p-5 space-y-2"><h3 className="font-semibold">{walletView==="received"?"Available balances":walletView==="sent"?"Gifts you have sent":"Transaction history"}</h3>{isLoading ? <p role="status">Checking session…</p> : !user ? <Link className="underline" to="/auth">Sign in to view your gifts</Link> : wallet.isPending ? <p role="status">Loading your gifts…</p> : wallet.isError ? <div><p role="alert">Could not load gift records.</p><Button variant="outline" onClick={()=>wallet.refetch()}>Retry</Button></div> : wallet.data && <div className="space-y-3">
            {walletView==="history" ? (wallet.data.received.flatMap(g=>(g.entries??[]).map(e=>({...e,currency:g.currency}))).sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).map(e=><div key={e.id} className="flex justify-between gap-3 border-b py-2"><span>{e.kind} · {new Date(e.createdAt).toLocaleDateString()}</span><span>{money(e.deltaMinor,e.currency)}</span></div>)) : (walletView==="received"?wallet.data.received:wallet.data.sent).map(g=><div key={g.id} className="rounded-xl border p-4"><p className="font-semibold">{g.design}</p><p>{money(g.balanceMinor??g.originalMinor,g.currency)}</p>{g.brandedProductSnapshot&&<div className="rounded-xl p-4 relative overflow-hidden" style={{backgroundColor:g.brandedProductSnapshot.brandColor,color:g.brandedProductSnapshot.accentColor}}>{g.brandedProductSnapshot.backgroundUrl&&<img src={g.brandedProductSnapshot.backgroundUrl} alt="" className="absolute inset-0 w-full h-full object-cover opacity-20"/>}<div className="relative space-y-2">{g.brandedProductSnapshot.logoUrl&&<img src={g.brandedProductSnapshot.logoUrl} alt="" className="w-12 h-12 object-contain"/>}<p className="font-bold">{g.brandedProductSnapshot.title}</p><details><summary>Original terms</summary><p className="whitespace-pre-wrap break-words">{g.brandedProductSnapshot.terms}</p></details></div></div>}{g.scope==="multi_store"&&<div className="text-sm space-y-1"><p className="font-medium">Selected stores</p>{g.merchantRestrictions?.length?g.merchantRestrictions.map(({merchant})=><p key={merchant.id}>{merchant.displayName}{merchant.status!=="verified"?" · Currently unavailable":""}</p>):<p>Store restrictions unavailable</p>}</div>}{walletView==="received"&&g.scope==="multi_store"&&(g.balanceMinor??0)>0&&!g.revokedAt&&(!g.expiresAt||new Date(g.expiresAt)>new Date())&&<RetailPresentation key={g.id} giftId={g.id}/>} {g.recipientEmail&&<p className="break-all text-sm">{g.recipientEmail}</p>}{walletView==="sent"&&<p className="text-sm font-medium">{g.claimed===true?"Claimed":g.claimed===false?"Awaiting claim":"Claim status unavailable"}</p>}{walletView==="sent"&&<p className="text-sm text-muted-foreground">{g.notificationFailedAt&&(!g.notificationSubmittedAt||new Date(g.notificationFailedAt)>=new Date(g.notificationSubmittedAt))?"Notification submission failed":g.notificationSubmittedAt?"Notification submitted · delivery not confirmed":"Notification status unavailable"}</p>}{walletView==="sent"&&user&&g.claimed===false&&!g.revokedAt&&g.deliveryAt&&new Date(g.deliveryAt)>new Date()&&<RescheduleGift key={user.id+":"+g.id} giftId={g.id} onSaved={()=>wallet.refetch()}/>}{walletView==="sent"&&g.deliveryAt&&<p className="text-sm">{new Date(g.deliveryAt)>new Date()?"Scheduled for ":"Release date: "}{new Date(g.deliveryAt).toLocaleString()}</p>}{walletView==="sent"&&g.claimed===false&&(!g.deliveryAt||new Date(g.deliveryAt)<=new Date())&&!g.revokedAt&&(!g.expiresAt||new Date(g.expiresAt)>new Date())&&<Button variant="outline" disabled={notifyBusy} onClick={()=>void resendGift(g.id)}>Resend notification</Button>}<p className="text-sm text-muted-foreground">{g.revokedAt?"Revoked":g.expiresAt&&new Date(g.expiresAt)<=new Date()?"Expired":g.expiresAt?"Valid until "+new Date(g.expiresAt).toLocaleDateString():"No expiry recorded"}</p></div>)}
            {(walletView==="history"?wallet.data.received.every(g=>!g.entries?.length):(walletView==="received"?wallet.data.received:wallet.data.sent).length===0)&&<p className="text-muted-foreground">No records to display.</p>}
          </div>}{user&&walletView==="received"&&<div className="border-t pt-4 space-y-2"><h3 className="font-semibold">Unclaimed gifts</h3>{unclaimed.isPending?<p>Loading…</p>:unclaimed.isError?<Button variant="outline" onClick={()=>unclaimed.refetch()}>Retry unclaimed gifts</Button>:unclaimed.data?.gifts.length?unclaimed.data.gifts.map(g=><div key={g.id} className="rounded-lg border p-3">{g.design} · {money(g.originalMinor,g.currency)}{g.brandedProductSnapshot&&<div className="rounded-xl p-4 relative overflow-hidden" style={{backgroundColor:g.brandedProductSnapshot.brandColor,color:g.brandedProductSnapshot.accentColor}}>{g.brandedProductSnapshot.backgroundUrl&&<img src={g.brandedProductSnapshot.backgroundUrl} alt="" className="absolute inset-0 w-full h-full object-cover opacity-20"/>}<div className="relative space-y-2">{g.brandedProductSnapshot.logoUrl&&<img src={g.brandedProductSnapshot.logoUrl} alt="" className="w-12 h-12 object-contain"/>}<p className="font-bold">{g.brandedProductSnapshot.title}</p><details><summary>Original terms</summary><p className="whitespace-pre-wrap break-words">{g.brandedProductSnapshot.terms}</p></details></div></div>}{g.scope==="multi_store"&&<div className="text-sm space-y-1"><p className="font-medium">Selected stores</p>{g.merchantRestrictions?.length?g.merchantRestrictions.map(({merchant})=><p key={merchant.id}>{merchant.displayName}{merchant.status!=="verified"?" · Currently unavailable":""}</p>):<p>Store restrictions unavailable</p>}</div>}<Button className="mt-2 block" disabled={claimBusy} onClick={()=>void claimGift(g.id)}>Claim gift</Button></div>):<p className="text-muted-foreground">No unclaimed gifts found.</p>}</div>}</div><Button variant="outline" onClick={()=>embeddedWallet?navigate("/marketplace/gift-cards-vouchers?section=redeem"):setTab("redeem")}>Redeem a code</Button></CardContent></Card>}
      {tab==="redeem" && <Card className="max-w-xl"><CardContent className="p-6 space-y-4"><h2 className="text-xl font-semibold">Redeem a gift card or voucher</h2><Label htmlFor="voucher-code">Your code</Label><Input id="voucher-code" autoComplete="off" maxLength={128} value={code} onChange={e=>setCode(e.target.value)} placeholder="Enter your code"/><p className="text-xs text-muted-foreground">Enter the code exactly as supplied. Gift cards and promotional vouchers may have different eligibility rules.</p>{user ? <Button disabled={claimBusy || code.trim().length<16 || code.trim().length>128} className="w-full" onClick={()=>void claimGift()}>{claimBusy?"Checking…":"Claim gift card"}</Button> : <Link className="underline" to="/auth">Sign in to claim a gift</Link>}<p className="text-sm text-muted-foreground">Promotional voucher checkout is not yet available.</p><VoucherPreview/></CardContent></Card>}
      {notifyFeedback?.owner===user?.id&&notifyFeedback&&<p role="status">{notifyFeedback.text}</p>}
      {claimState && claimState.userId===user?.id && <p role={claimState.error?"alert":"status"} className="rounded-lg border p-3">{claimState.text}</p>}
      <p className="flex items-center gap-2 text-sm text-muted-foreground"><ShieldCheck size={18}/> Gift balances and redemption must be verified by Tick3t.</p>
    </main>{!embeddedWallet&&<Footer/>}
  </div>;
}
