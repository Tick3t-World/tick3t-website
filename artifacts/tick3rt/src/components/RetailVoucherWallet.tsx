import VoucherPresentation from './VoucherPresentation';
import {useState} from 'react';
import {useQuery} from '@tanstack/react-query';
import {api,useAuth} from '@/contexts/AuthContext';
import {Button} from '@/components/ui/button';
type Voucher={id:string;kind:string;redeemedAt:string|null;productSnapshot:{title:string;terms:string;brandColor:string;accentColor:string;logoUrl:string|null;backgroundUrl:string|null}};
type Wallet={owned:Voucher[];unclaimed:Voucher[];redemptionAvailable:boolean};

export default function RetailVoucherWallet(){const {user}=useAuth();return user?<WalletView key={user.id} userId={user.id}/>:null;}
function WalletView({userId}:{userId:string}){
 const [busy,B]=useState(false),[notice,N]=useState('');
 const q=useQuery({queryKey:['retail-voucher-wallet',userId],queryFn:()=>api<Wallet>('/gifts/retail-vouchers/wallet'),retry:false,gcTime:0});
 async function claim(id:string){if(busy)return;B(true);N('');try{await api('/gifts/retail-vouchers/received/'+encodeURIComponent(id)+'/claim',{});N('Voucher claimed.');}catch{N('Claim could not be confirmed.');}finally{await q.refetch();B(false);}}
 return <section className="space-y-3 border-t pt-4"><h3 className="font-semibold">Retail vouchers</h3><Button variant="outline" disabled={q.isFetching} onClick={()=>void q.refetch()}>Refresh vouchers</Button>{q.isPending?<p>Loading vouchers…</p>:q.isError?<p role="alert">Unable to load vouchers.</p>:q.data&&(['unclaimed','owned'] as const).map(group=><div key={group} className="space-y-2"><h4 className="capitalize">{group}</h4>{!q.data[group].length&&<p>No vouchers.</p>}{q.data[group].map(v=><article key={v.id} className="border rounded-lg p-3 space-y-2"><div className="relative overflow-hidden rounded p-4" style={{backgroundColor:v.productSnapshot.brandColor,color:v.productSnapshot.accentColor}}>{v.productSnapshot.backgroundUrl&&<img src={v.productSnapshot.backgroundUrl} alt="" className="absolute inset-0 w-full h-full object-cover opacity-20"/>}<div className="relative">{v.productSnapshot.logoUrl&&<img src={v.productSnapshot.logoUrl} alt="" className="w-12 h-12 object-contain"/>}<p className="font-bold">{v.productSnapshot.title}</p></div></div><p>{v.kind.replace(/_/g,' ')} · {v.redeemedAt?'Redeemed':group==='owned'?'Owned':'Unclaimed'}</p><details><summary>Original terms</summary><p className="whitespace-pre-wrap break-words">{v.productSnapshot.terms}</p></details>{group==='unclaimed'?<Button disabled={busy} onClick={()=>void claim(v.id)}>Claim voucher</Button>:(v.redeemedAt?<p>Already redeemed</p>:<VoucherPresentation voucherId={v.id}/>)}</article>)}</div>)}{notice&&<p role="status">{notice}</p>}</section>;
}