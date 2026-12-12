import {useEffect,useRef,useState} from 'react';
import type {FeatureJsonCacheContext} from './featureJsonCacheView';

export function useFeatureJsonView(rawText:string,context?:FeatureJsonCacheContext){
  const [request,setRequest]=useState<{rawText:string;context?:FeatureJsonCacheContext}>();
  const [result,setResult]=useState<{request:typeof request;text:string;hint:string}>();
  const enabled=!!request&&request.rawText===rawText&&request.context===context;
  const generation=useRef(0);
  useEffect(()=>{
    if(!enabled)return;
    const run=++generation.current;
    const timer=setTimeout(()=>{try{
      if(run!==generation.current)return;
      if(!context)throw Error('当前要素没有可用的继承缓存上下文。');
      const view=context.read();if(run===generation.current)setResult({request,...view});
    }catch(error){if(run===generation.current)setResult({request,text:'',hint:error instanceof Error?error.message:String(error)});}},0);
    return()=>{clearTimeout(timer);generation.current++;};
  },[enabled,request,context]);
  const ready=enabled&&result?.request===request;
  return {enabled,reset:()=>setRequest(undefined),toggle:()=>setRequest(enabled?undefined:{rawText,context}),text:enabled?(ready?result.text:''):rawText,hint:enabled?(ready?result.hint:'正在读取继承缓存…'):''};
}
