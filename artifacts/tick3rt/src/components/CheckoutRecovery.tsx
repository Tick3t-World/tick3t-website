import {useState,useRef} from 'react';
import {api} from '@/contexts/AuthContext';
import {Button} from '@/components/ui/button';
import {existingCheckoutKey,clearCheckoutKey} from './retailCheckoutKey';
type Status={paymentId:string;status:string;fulfillmentStatus:string};
export default function CheckoutRecovery({userId,scope,onRecovered,onReset}:{userId:string;scope:string;onRecovered:(id:string)=>void;onReset:()=>void}){
 const [busy,B]=useState(false),[notice,N]=useState('');const lock=useRef(false);
 
 async function recover(reset=false){if(lock.current)return;lock.current=true;B(true);N('');try{const key=await existingCheckoutKey(userId,scope);if(!key){N('No saved checkout.');return;}const result=await api<Status>('/gifts/retail-checkout/recover',{key});onRecovered(result.paymentId);if(reset){if(result.status==='failed'&&result.fulfillmentStatus==='not_issued'){const release=await api<{releaseAllowed:boolean;paymentId:string}>('/gifts/retail-checkout/release-failed',{key});if(!release.releaseAllowed||release.paymentId!==result.paymentId)throw Error('Release not confirmed');}else if(result.status!=='completed'||result.fulfillmentStatus!=='issued'){N('Previous order is unresolved. Key retained.');return;}await clearCheckoutKey(userId,scope);onReset();N('Previous order resolved. New purchase enabled.');}else N('Previous order recovered.');}catch{N('Recovery not confirmed. Saved key retained.');}finally{lock.current=false;B(false);}}
 return <div><Button variant="outline" disabled={busy} onClick={()=>void recover()}>Recover previous order</Button><Button variant="outline" disabled={busy} onClick={()=>void recover(true)}>Start new purchase after resolution</Button>{notice&&<p role="status">{notice}</p>}</div>;
}
