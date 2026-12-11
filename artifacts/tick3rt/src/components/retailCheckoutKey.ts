// One unresolved checkout per account and product flow. Store only the opaque key, not recipient details.
export async function durableCheckoutKey(userId:string,scope:string){
 const slot='tick3t:retail-checkout:'+encodeURIComponent(userId)+':'+encodeURIComponent(scope);
 const prior=localStorage.getItem(slot);
 if(prior&&/^[a-zA-Z0-9_-]{16,128}$/.test(prior))return prior;
 const key=crypto.randomUUID();
 localStorage.setItem(slot,key);
 return key;
}
export async function clearCheckoutKey(userId:string,scope:string){
 const slot='tick3t:retail-checkout:'+encodeURIComponent(userId)+':'+encodeURIComponent(scope);
 localStorage.removeItem(slot);
}

export async function existingCheckoutKey(userId:string,scope:string){
 const slot='tick3t:retail-checkout:'+encodeURIComponent(userId)+':'+encodeURIComponent(scope);
 const key=localStorage.getItem(slot);
 return key&&/^[a-zA-Z0-9_-]{16,128}$/.test(key)?key:null;
}
