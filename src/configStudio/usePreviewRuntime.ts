import {useEffect,useRef,useState} from 'react';
import {compileConfigRuntime} from './runtime';
import type {ConfigPackageV3} from './types';
import {previewPatches} from './previewValidation';
/** A preview result is never a save/activation validation receipt. */
export function usePreviewRuntime(config:ConfigPackageV3,target:string){
  const worker=useRef<Worker>(),base=useRef<ConfigPackageV3>(),busy=useRef(false),sequence=useRef(0);
  const [state,setState]=useState<{target:string;config:ConfigPackageV3;runtime?:ConfigPackageV3;error?:string}>();
  useEffect(()=>{
    const generation=++sequence.current;
    // Terminate obsolete CPU work, rather than queueing old synchronous validators.
    if(busy.current){worker.current?.terminate();worker.current=undefined;base.current=undefined;busy.current=false;}
    const timer=setTimeout(()=>{
      try{
        const current=worker.current??=new Worker(new URL('../configRuntime/configurationWorker.ts',import.meta.url),{type:'module'});
        current.onmessage=event=>{if(generation!==sequence.current||event.data.generation!==generation)return;busy.current=false;
          try{setState({target,config,...(event.data.valid?{runtime:compileConfigRuntime(config,true)}:{}),error:event.data.error});}
          catch(error){setState({target,config,error:String(error)});}
        };
        current.onerror=()=>{if(generation!==sequence.current)return;busy.current=false;current.terminate();worker.current=undefined;base.current=undefined;setState({target,config,error:'预览后台核验不可用，请重试；正式核验仍须单独执行。'});};
        current.postMessage({kind:'preview',generation,...(base.current?{patches:previewPatches(base.current,config)}:{config})});
        base.current=config;busy.current=true;
      }catch(error){setState({target,config,error:String(error)});}
    },80);
    return()=>clearTimeout(timer);
  },[config,target]);
  useEffect(()=>()=>{sequence.current++;worker.current?.terminate();},[]);
  return {validatedConfig:state?.target===target?state.config:undefined,runtime:state?.target===target?state.runtime:undefined,pending:state?.config!==config||state.target!==target,error:state?.target===target?state.error:undefined};
}
