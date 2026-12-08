import {validateConfigPackage} from '../configStudio/runtime';
import type {ConfigPackageV3} from '../configStudio/types';
import {applyPreviewPatches,type PreviewPatch} from '../configStudio/previewValidation';
import { decodeVerifiedConfiguration } from './configurationVerification';
import type { ConfigurationIdentity } from './formalConfiguration';
import type { ValidationReceipt } from './formalCache';
let preview:ConfigPackageV3|undefined;
const scope = self as unknown as { onmessage: ((event: MessageEvent<{ identity: ConfigurationIdentity; bytes: Uint8Array; receipt?: ValidationReceipt;kind?:string;config?:ConfigPackageV3;patches?:PreviewPatch[];generation?:number }>) => void) | null; postMessage: (message: unknown) => void };
scope.onmessage = event => {
  if(event.data.kind==='preview'){
    const {config,patches,generation}=event.data;
    try{preview=config??(preview&&patches?applyPreviewPatches(preview,patches):undefined);
      if(!preview)throw Error('预览基线不存在');const report=validateConfigPackage(preview);
      scope.postMessage({generation,valid:report.valid});
    }catch(error){scope.postMessage({generation,valid:false,error:String(error)});}return;
  }
  const { identity, bytes, receipt } = event.data;
  void decodeVerifiedConfiguration(identity, bytes, receipt).then(config => scope.postMessage({ config }), error => scope.postMessage({ error: String(error instanceof Error ? error.message : error) }));
};
