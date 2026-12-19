import { relayPackageFilename } from './relayPackageFilename';
import {getApplicationSettings} from '@/core/project/applicationRuntime';
import {getRuleDataSourceSnapshot} from '@/components/Rules/data/formalDataSourceRuntime';
import {loadFormalMediaAssets,type FormalMediaAsset} from '@/components/Rules/data/formalMediaReader';
import { normalizeRuleSourceWorldId } from '@/core/project/worldIdentity';
import {
  buildReviewPackageArtifact,
  type ReviewPackageFeatureInput,
  type ReviewPackagePictureInput,
  type ReviewPackageExternalPictureInput,
  type ReviewPackageSourceSnapshot,
  buildReviewPackageToolRefreshFiles,
} from '@/components/Review/package';
import { readStoredWorldRecovery } from '@/components/Rules/data/worldRuleCache';
import type { RelayPackageDraft } from './relayPackageDraft';
import {createRiaReviewPackageProfile} from './openriamapRiaReviewPackageProfile';
import {getRuntimeConfiguration} from '@/configRuntime/runtimeDataView';
import type {ConfigPackageV3,MountedFeatureRecord} from '@/configStudio/types';
import {resolveSourceClassification} from '@/configStudio/sourceClassification';
import {resolveRelayDeleteIdentities} from './relayDeleteIdentity';
import {featureIdentityText,indexFeatureIdentity,OID_PROTOCOL,resolveFeatureIdentity} from '@/core/project/featureIdentity';

export type RelayExportLayer = {
  id: number;
  mode: 'point' | 'polyline' | 'polygon';
  color: string;
  coords: { x: number; z: number; y?: number }[];
  visible: boolean;
  originalIdentityRecord?:Record<string,unknown>;
  jsonInfo?: {
    subType: string;
    featureInfo: any;
  };
};

/** Convert a legacy RIA world code to the stable directory world id. */
export function resolveRelayPackageWorldId(world: unknown, fallbackWorldId: string): string {
  const value = String(world ?? '').trim();
  return normalizeRuleSourceWorldId(value || fallbackWorldId);
}

function fileNameFromUrl(url: string): string | undefined {
  try {
    const parts = String(url || '').split('?')[0].split('/').filter(Boolean);
    return parts.length ? parts[parts.length - 1] : undefined;
  } catch {
    return undefined;
  }
}

async function resolvePictureBlob(pic: { file?: File; previewUrl?: string; originalName: string; source?: string }): Promise<{ blob: Blob; name: string } | null> {
  // External URLs are metadata bindings.  Export must never fetch them: doing
  // so would unexpectedly mirror third-party assets into COS and can fail on
  // ordinary image CORS policies.
  if (pic.source === 'external') return null;
  if (pic.file) return { blob: pic.file, name: pic.originalName };
  const url = String(pic.previewUrl ?? '').trim();
  if (!url) return null;
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    return { blob: await response.blob(), name: pic.originalName || fileNameFromUrl(url) || 'image.png' };
  } catch {
    return null;
  }
}

function safeFilename(name: string): string {
  const leaf = String(name || '').split(/[\\/]/).pop() || 'image.png';
  return leaf.replace(/[^A-Za-z0-9._-]/g, '_') || 'image.png';
}

const packageNameFor = relayPackageFilename;

async function resolveSourceSnapshot(worldId: string): Promise<ReviewPackageSourceSnapshot | undefined> {
  try {
    const dataset = (await readStoredWorldRecovery(worldId,getRuleDataSourceSnapshot(worldId)))?.dataset;
    if (!dataset) return undefined;
    const formalVersion = dataset.formalVersion === undefined || dataset.formalVersion === null
      ? null
      : (/^\d+$/.test(String(dataset.formalVersion)) ? Number(dataset.formalVersion) : null);
    const releaseId = String(dataset.releaseId ?? dataset.mergeVersion ?? '').trim();
    return {
      releaseId: releaseId || null,
      formalVersion,
      technicalId: releaseId || null,
      resolvedAt: Number.isFinite(dataset.loadedAt) ? new Date(dataset.loadedAt).toISOString() : null,
    };
  } catch {
    // A source snapshot is helpful for review warnings but is never required
    // to create a draft.  The eventual precheck remains authoritative.
    return undefined;
  }
}

/**
 * RIA adapter only: map existing layers/draft state to the generic package
 * input.  ZIP layout, marker serialization and strict validation are owned by
 * CairnMap's Review package core.
 */
export async function buildRelayPackageZip(args: {
  layers: RelayExportLayer[];
  configuration?:ConfigPackageV3;
  formalRecords?:readonly MountedFeatureRecord[];
  currentWorldId: string;
  draft: RelayPackageDraft;
  operator: string;
  note: string;
  confirmedReplacements?:string;
}): Promise<Blob> {
  const configuration=args.configuration??getRuntimeConfiguration();
  if(!configuration)throw Error('当前配置尚未核实，无法确定分类目录。');
  const profile=createRiaReviewPackageProfile(configuration);
  const exportLayers = args.layers.filter((layer) => Boolean(layer.jsonInfo?.featureInfo));
  const features: ReviewPackageFeatureInput[] = [];
  const locationsById = new Map<string, Array<{ worldId: string; classCode: string; name: string; kindPath: string[] }>>();

  for (const layer of exportLayers) {
    const record = layer.jsonInfo?.featureInfo;
    if (!record || typeof record !== 'object') continue;
    const classCode = String(record.Class ?? '').trim();
    const featureId = String(record.ID ?? '').trim();
    const worldId = resolveRelayPackageWorldId(record.World, args.currentWorldId);
    const {kindPath}=resolveSourceClassification(configuration,record);
    features.push({ worldId, classCode, featureId, kindPath, record });
    locationsById.set(featureId, [...(locationsById.get(featureId)??[]), {
      worldId,
      classCode,
      name: String(record.Name ?? record.Label ?? '').trim(),
      kindPath,
    }]);
  }

  const pictures: ReviewPackagePictureInput[] = [];
  const externalPictures: ReviewPackageExternalPictureInput[] = [];
  for (const [featureId, bindings] of Object.entries(args.draft.picturesById)) {
    const candidates = locationsById.get(featureId);
    if(candidates&&candidates.length!==1)throw Error('图片目标 ID 不唯一：'+featureId);
    const location = candidates?.[0];
    if (!location) continue;
    const active = [...bindings].filter((picture) => !picture.deleted).sort((left, right) => left.order - right.order);
    const policy=getApplicationSettings().preferences.pictureControls;
    let formal:FormalMediaAsset[]=[];
    if(active.length&&policy&&(!policy.allowUpload||!policy.allowExternalLink)){
      const source=getRuleDataSourceSnapshot(location.worldId),stored=await readStoredWorldRecovery(location.worldId,source),meta=stored?.meta,original=stored?.dataset.features.find(record=>String(record.ID)===featureId);
      if(original&&meta)formal=await loadFormalMediaAssets({source,releaseId:meta.releaseId,worldId:location.worldId,classCode:String(original.Class),kindPath:[original.Kind,original.SKind??original.Skind,original.SKind2??original.Skind2].filter(Boolean).map(String),featureId});
    }
    for (const picture of active) {
      if (picture.source === 'external') {
        const url = String(picture.externalUrl ?? picture.previewUrl ?? '').trim();
        if (!url) continue;
        if(policy?.allowExternalLink===false&&!formal.some(asset=>asset.url===url))throw Error('当前配置已关闭新增图片链接；无法确认的历史绑定请先同步正式数据。');
        externalPictures.push({
          worldId: location.worldId,
          classCode: location.classCode,
          featureId,
          kindPath: location.kindPath,
          url,
          order: picture.order,
        });
        continue;
      }
      const resolved = await resolvePictureBlob(picture);
      if (!resolved) continue;
      if(policy?.allowUpload===false){const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await resolved.blob.arrayBuffer())),byte=>byte.toString(16).padStart(2,'0')).join('');if(!formal.some(asset=>!asset.url&&asset.sha256===digest))throw Error('当前配置已关闭新增上传图片；仅可携带内容不变的正式图片。');}
      pictures.push({
        worldId: location.worldId,
        classCode: location.classCode,
        featureId,
        kindPath: location.kindPath,
        filename: safeFilename(resolved.name),
        content: resolved.blob,
        order: picture.order,
      });
    }
  }

  const formalRecords=args.formalRecords??(await readStoredWorldRecovery(args.currentWorldId,getRuleDataSourceSnapshot(args.currentWorldId)))?.dataset.features??[];
  const deletes=resolveRelayDeleteIdentities(args.draft.deleteMarks,formalRecords,args.currentWorldId);

  const originals:Record<string,string>=Object.create(null);
  const digest=async(record:unknown)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(featureIdentityText(record)))),byte=>byte.toString(16).padStart(2,'0')).join('');
  const baseline=formalRecords.map(record=>({worldId:resolveRelayPackageWorldId(record.World,args.currentWorldId),
    classCode:String(record.Class),featureId:String(record.ID),oid:record.OID,name:String(record.Name??'')}));
  const replacements:Array<{worldId:string;classCode:string;featureId:string;oid:unknown;name?:string;sha256:string}>=[];
  if(baseline.some(row=>row.oid!==undefined)){
    const claimed=new Set<unknown>(),usedIds=new Set<string>();
    const worldKey=(worldId:string,id:string)=>worldId+'\0'+id;
    const byWorld=new Map([...new Set(features.map(row=>row.worldId))].map(world=>
      [world,indexFeatureIdentity(baseline.filter(row=>row.worldId===world))]));
    const releases=new Map<string,ReviewPackageFeatureInput>();
    for(const [index,feature] of features.entries()){
      const id=worldKey(feature.worldId,feature.featureId);
      if(usedIds.has(id))throw Error('同一世界存在重复候选 ID：'+feature.featureId);
      usedIds.add(id);
      const oid=(feature.record as MountedFeatureRecord).OID;
      if(oid===undefined)continue;
      const target=resolveFeatureIdentity({worldId:feature.worldId},byWorld.get(feature.worldId)!,{...feature,oid},'write');
      if(target.kind!=='update')continue;
      const original=exportLayers[index].originalIdentityRecord;
      const imported=args.draft.oidOriginals?.[String(oid)];
      const current=formalRecords.find(row=>row.OID===oid&&resolveRelayPackageWorldId(row.World,args.currentWorldId)===feature.worldId);
      if(!current||(!imported&&original?.OID!==oid))continue;
      const expected=imported??await digest(original);
      if(target.target.featureId!==feature.featureId&&expected===await digest(current)){
        releases.set(worldKey(feature.worldId,target.target.featureId),feature);
      }
    }
    let changed;
    do{
      changed=false;
      for(const [oldId,feature] of releases){
        const occupied=byWorld.get(feature.worldId)?.byId.get(feature.featureId)??[];
        if(occupied.some(record=>!releases.has(worldKey(record.worldId,record.featureId))&&
          !deletes.some(deletion=>deletion.worldId===record.worldId&&deletion.OID===record.oid))){
          releases.delete(oldId);
          changed=true;
        }
      }
    }while(changed);
    for(const [index,feature] of features.entries()){
      const data=feature.record as MountedFeatureRecord;
      const rows=byWorld.get(feature.worldId)!;
      if(data.OID===undefined&&releases.has(worldKey(feature.worldId,feature.featureId)))continue;
      const match=resolveFeatureIdentity({worldId:feature.worldId},rows,{...feature,oid:data.OID},'write');
      if(match.kind==='conflict')throw Error('无法核对要素 '+feature.featureId+' 的正式身份（'+match.code+'）。');
      if(match.kind==='update'||match.kind==='same-id-replacement'){
        if(claimed.has(match.target.oid))throw Error('多条候选尝试覆盖同一 OID '+String(match.target.oid)+'。');
        claimed.add(match.target.oid);
      }
      if(match.kind==='same-id-replacement'){
        const target=match.target, original=formalRecords.find(row=>row.OID===target.oid&&resolveRelayPackageWorldId(row.World,args.currentWorldId)===target.worldId);
        replacements.push({...target,oid:target.oid,sha256:await digest(original)});
      }
      if(match.kind==='update'){
        const original=exportLayers[index].originalIdentityRecord;
        const imported=args.draft.oidOriginals?.[String(data.OID)];
        if((!original||original.OID!==data.OID)&&!imported)throw Error('要素 '+feature.featureId+' 缺少原记录，请在新版打开正式要素后重新编辑。');
        originals[String(data.OID)]=imported??await digest(original);
      }
    }
    for(const [index,item] of deletes.entries()){
      const original=args.draft.deleteMarks[index]?.originalRecord, imported=item.OID&&args.draft.oidOriginals?.[item.OID];
      const target=baseline.filter(row=>row.worldId===item.worldId&&row.classCode===item.classCode&&row.featureId===item.ID);
      if(!item.OID||target.length!==1||target[0].oid!==item.OID||(!original&&!imported))throw Error('无法确认删除目标 '+item.ID+' 的正式 OID，请在新版重新选择删除要素。');
      if(claimed.has(item.OID))throw Error('同一 OID 同时存在更新和删除请求：'+item.OID);
      originals[item.OID]=imported||await digest(original);
    }
  }else if(features.some(feature=>(feature.record as MountedFeatureRecord).OID!==undefined))throw Error('请先加载所在世界的正式数据，核对 OID。');

  const replacementToken=JSON.stringify(replacements);
  if(replacements.length&&args.confirmedReplacements!==replacementToken)throw Object.assign(Error('包内要素无 OID，与正式要素 ID 相同，提交后需审核确认替换。'),{replacements,replacementToken});
  const artifact = await buildReviewPackageArtifact(profile, {
    packageName: packageNameFor(args.operator, args.currentWorldId),
    operator: args.operator,
    note: args.note,
    packageVersion: args.draft.meta.packageVersion,
    sourceSnapshot: await resolveSourceSnapshot(args.currentWorldId),
    identityProtocol:OID_PROTOCOL,
    originals,
    features,
    pictures,
    externalPictures,
    deletes,
    extraFiles: buildReviewPackageToolRefreshFiles(),
  },configuration);
  return artifact.blob;
}
