import {webMessage} from '../../../i18n/web';
import {NativeMergeForm,createMergeDraft,type DraftBundle,type MergeFormProps} from './NativeMergeForm';
import AppButton from '@/components/ui/AppButton';
export type {DraftBundle} from './NativeMergeForm';
export type MergePolygonOutlineBuildingDraft={outline:DraftBundle|null;building:DraftBundle|null};
export default function MergePolygonOutlineBuilding(props:MergeFormProps&{draft:MergePolygonOutlineBuildingDraft;onChange:(draft:MergePolygonOutlineBuildingDraft)=>void}){
 const {draft,onChange}=props;
 const add=(building:boolean)=>{try{const bundle=createMergeDraft(props.config,building?'stationBuilding':'platformFootprint');onChange(building?{...draft,building:bundle}:{...draft,outline:bundle});}catch(error){alert(error instanceof Error?error.message:String(error));}};
 return <section className="space-y-3"><p className="text-xs text-slate-500">{webMessage('web.MergePolygonOutlineBuilding.3270f845503c')}</p><div className="flex gap-2"><AppButton type="button" disabled={Boolean(draft.outline)} onClick={()=>add(false)}>{webMessage('web.MergePolygonOutlineBuilding.31a48f13f6dc')}</AppButton><AppButton type="button" disabled={Boolean(draft.building)} onClick={()=>add(true)}>{webMessage('web.MergePolygonOutlineBuilding.8947405cc105')}</AppButton></div>{draft.outline?<details className="cm-item" open><summary>{webMessage('web.MergePolygonOutlineBuilding.cfa3a07a4841')}</summary><NativeMergeForm {...props} bundle={draft.outline} onRemove={()=>onChange({...draft,outline:null})} onChange={outline=>onChange({...draft,outline})}/></details>:null}{draft.building?<details className="cm-item" open><summary>{webMessage('web.MergePolygonOutlineBuilding.1d2b2d771a73')}</summary><NativeMergeForm {...props} bundle={draft.building} onRemove={()=>onChange({...draft,building:null})} onChange={building=>onChange({...draft,building})}/></details>:null}</section>;
}
