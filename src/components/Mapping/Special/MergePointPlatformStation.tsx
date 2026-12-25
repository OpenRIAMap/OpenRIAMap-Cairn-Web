import {webMessage} from '../../../i18n/web';
import {NativeMergeForm,createMergeDraft,type DraftBundle,type MergeFormProps} from './NativeMergeForm';
import AppButton from '@/components/ui/AppButton';
export type {DraftBundle} from './NativeMergeForm';
export type MergePointPlatformStationDraft={platforms:DraftBundle[];station:DraftBundle|null};
export default function MergePointPlatformStation(props:MergeFormProps&{draft:MergePointPlatformStationDraft;onChange:(draft:MergePointPlatformStationDraft)=>void}){
 const {draft,onChange}=props;
 const add=(station:boolean)=>{try{const bundle=createMergeDraft(props.config,station?'stationArea':'platform');onChange(station?{...draft,station:bundle}:{...draft,platforms:[...draft.platforms,bundle]});}catch(error){alert(error instanceof Error?error.message:String(error));}};
 return <section className="space-y-3"><p className="text-xs text-slate-500">{webMessage('web.MergePointPlatformStation.1ed56e657bf5')}</p><div className="flex gap-2"><AppButton type="button" onClick={()=>add(false)}>{webMessage('web.MergePointPlatformStation.dfc64cad2739')}</AppButton><AppButton type="button" disabled={Boolean(draft.station)} onClick={()=>add(true)}>{webMessage('web.MergePointPlatformStation.c0346ca4da88')}</AppButton></div>{draft.platforms.map((bundle,index)=><details key={index} className="cm-item" open><summary>{webMessage('web.MergePointPlatformStation.1c9d7427c36b')}{index+1}</summary><NativeMergeForm {...props} bundle={bundle} onRemove={()=>onChange({...draft,platforms:draft.platforms.filter((_,at)=>at!==index)})} onChange={bundle=>onChange({...draft,platforms:draft.platforms.map((old,at)=>at===index?bundle:old)})}/></details>)}{draft.station?<details className="cm-item" open><summary>{webMessage('web.MergePointPlatformStation.a1471c173a93')}</summary><NativeMergeForm {...props} bundle={draft.station} onRemove={()=>onChange({...draft,station:null})} onChange={station=>onChange({...draft,station})}/></details>:null}</section>;
}
