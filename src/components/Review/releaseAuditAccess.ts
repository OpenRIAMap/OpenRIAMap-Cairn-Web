import {isOfflineMode} from '../../offline/mode';
import {useCallback,useEffect,useRef,useState} from 'react';
import {openriamapGithubReviewAuth} from './openriamapReviewAuth';
export const canReadReleaseAudit=(session:{status:string;roles?:string[]})=>session.status==='authenticated'&&Boolean(session.roles?.some(role=>['contributor','contributer','reviewer','maintainer','admin'].includes(role.toLowerCase())));
export function useReleaseAuditAccess(){
  const [access,replace]=useState<{authorized:boolean|null;principal?:string}>({authorized:null});
  const generation=useRef(0);
  const refresh=useCallback(async()=>{
    const token=++generation.current;
    try{
      const session=await openriamapGithubReviewAuth.getSession();
      if(token!==generation.current)return false;
      const ok=canReadReleaseAudit(session);
      const principal=ok&&session.status==='authenticated'?session.principalId:undefined;
      replace({authorized:ok,principal});
      return ok;
    }catch{
      if(token===generation.current)replace({authorized:null});
      return false;
    }
  },[]);
  useEffect(()=>{
    if(isOfflineMode()){replace({authorized:false});return;}
    void refresh();const changed=()=>{replace({authorized:null});void refresh();},focused=()=>{void refresh();};
    window.addEventListener('ria:review-auth-changed',changed);window.addEventListener('focus',focused);
    const timer=window.setInterval(focused,60000);
    return()=>{generation.current++;window.clearInterval(timer);window.removeEventListener('ria:review-auth-changed',changed);window.removeEventListener('focus',focused);};
  },[refresh]);
  return {...access,refresh};
}
