import {useState,useEffect} from 'react';
import QRCode from 'qrcode';
import {api} from '@/contexts/AuthContext';
import {Button} from '@/components/ui/button';
const request=(voucherId:string)=>api<{token:string}>('/gifts/retail-vouchers/presentation',{voucherId});
export default function VoucherPresentation({voucherId}:{voucherId:string}){
 const [token,setToken]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 useEffect(()=>{if(!token)return;const timer=setTimeout(()=>setToken(''),55000);return()=>clearTimeout(timer);},[token]);
 async function generate(){if(busy)return;setBusy(true);setToken('');setError('');const started=Date.now();try{const r=await request(voucherId);if(Date.now()-started>5000||typeof r.token!=='string')throw Error();setToken(r.token);}catch{setError('Could not generate a fresh code. Try again online.');}finally{setBusy(false);}}
 const [image,setImage]=useState('');
 useEffect(()=>{let active=true;setImage('');if(token)QRCode.toDataURL(token,{width:280,margin:4}).then(v=>{if(active)setImage(v);}).catch(()=>{if(active)setError('QR rendering failed');});return()=>{active=false;};},[token]);
 return <div className="space-y-2"><Button disabled={busy} onClick={()=>void generate()}>Generate voucher QR</Button>{token&&image&&<><img src={image} alt="Temporary retail voucher QR" width={280} height={280}/><Button variant="outline" onClick={()=>setToken('')}>Hide code</Button></>}{error&&<p role="alert">{error}</p>}<p className="text-sm">Online verification only. Code expires within one minute. No redemption is authorized.</p></div>;
}