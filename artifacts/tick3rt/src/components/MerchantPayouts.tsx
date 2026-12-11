import {useRef,useState} from 'react';
import {useQuery} from '@tanstack/react-query';
import {api} from '@/contexts/AuthContext';
import {Button} from '@/components/ui/button';
type Balance={earnedMinor:number;committedMinor:number;availableMinor:number;reserveMinor?:number;reserveBps?:number;payoutAvailable:boolean};
type History={items:{id:string;amountMinor:number;status:string;createdAt:string}[];hasMore:boolean};
export default function MerchantPayouts({merchantId,userId}:{merchantId:string;userId:string}){
 const base='/merchants/'+encodeURIComponent(merchantId)+'/settlements';
 const [amount,A]=useState(''),[page,P]=useState(1),[busy,B]=useState(false),[notice,N]=useState('');
 const attempt=useRef<{amount:number;key:string}|null>(null),lock=useRef(false);
 const balance=useQuery({queryKey:['retail-payout-balance',userId,merchantId],queryFn:()=>api<Balance>(base+'/balance'),retry:false,gcTime:0});
 const history=useQuery({queryKey:['retail-payout-history',userId,merchantId,page],queryFn:()=>api<History>(base+'/payouts?page='+page),retry:false,gcTime:0});
 const minor=Math.round(Number(amount)*100),valid=/^\d+(\.\d{1,2})?$/.test(amount)&&minor>0&&minor<=(balance.data?.availableMinor??0)&&minor<=2147483647;
 async function request(){if(lock.current||!valid||!balance.data?.payoutAvailable||!window.confirm('Reserve a test payout? No money will be transferred.'))return;lock.current=true;B(true);N('');try{const key=attempt.current?.amount===minor?attempt.current.key:crypto.randomUUID();attempt.current={amount:minor,key};await api(base+'/payouts',{amountMinor:minor,requestKey:key});attempt.current=null;A('');N('Test payout requested.');}catch{N('Request not confirmed. Retry unchanged details.');}finally{await Promise.all([balance.refetch(),history.refetch()]);lock.current=false;B(false);}}
 const money=(n:number)=>'USD '+(n/100).toFixed(2);
 return <section className="space-y-3 border-t pt-4"><h3 className="font-semibold">Settlement requests</h3><p>Accounting balance only. External transfers unavailable.</p>{balance.isError?<p role="alert">Balance unavailable.</p>:balance.data&&<><p>Available accounting balance: {money(balance.data.availableMinor)}</p><p>Committed payouts: {money(balance.data.committedMinor)}</p><p>Settlement reserve: {balance.data.reserveMinor===undefined?'Unavailable':money(balance.data.reserveMinor)} {balance.data.reserveBps===undefined?'': '('+(balance.data.reserveBps/100).toFixed(2)+'%)'}</p><label>Test withdrawal amount<input className="block border rounded p-2 bg-background" inputMode="decimal" value={amount} disabled={busy} onChange={e=>A(e.target.value)}/></label><Button disabled={busy||!valid||!balance.data.payoutAvailable} onClick={()=>void request()}>Request test payout</Button></>}{notice&&<p role="status">{notice}</p>}<Button variant="outline" disabled={busy} onClick={()=>void Promise.all([balance.refetch(),history.refetch()])}>Refresh</Button><h4>Withdrawal history</h4>{history.isError?<p>History unavailable.</p>:history.data?.items.map(p=><p key={p.id}>{money(p.amountMinor)} · {p.status} · {new Date(p.createdAt).toLocaleDateString()}</p>)}<Button disabled={page===1||busy} onClick={()=>P(p=>p-1)}>Previous</Button> <Button disabled={!history.data?.hasMore||busy} onClick={()=>P(p=>p+1)}>Next</Button></section>;
}
