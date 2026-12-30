let key='guest';
const listeners=new Set<()=>void>();
export function updateParticipant(user?:string){const next=user?'account/'+user:'guest';if(next!==key){key=next;for(const f of listeners)f()}}
export const currentParticipant=()=>key;
export function subscribeParticipant(f:()=>void){listeners.add(f);return()=>{listeners.delete(f)}}
