import {useQuery} from '@tanstack/react-query';
import {api} from '@/contexts/AuthContext';
import {Button} from '@/components/ui/button';
type Status={status:string;fulfillmentStatus:string;amountMinor:number;currency:string};
export default function RetailCheckoutStatus({paymentId,userId}:{paymentId:string;userId:string}){
 const q=useQuery({queryKey:['retail-checkout-status',userId,paymentId],queryFn:()=>api<Status>('/gifts/retail-checkout/'+encodeURIComponent(paymentId)+'/status'),retry:false,gcTime:0});
 return <section><Button variant="outline" disabled={q.isFetching} onClick={()=>void q.refetch()}>Refresh order status</Button>{q.isError?<p role="alert">Status unavailable.</p>:q.data&&<p role="status">{q.data.currency} {(q.data.amountMinor/100).toFixed(2)} · {q.data.status} · {q.data.fulfillmentStatus.replace(/_/g,' ')}</p>}</section>;
}