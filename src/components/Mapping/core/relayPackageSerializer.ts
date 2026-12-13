import { relayPackageFilename } from './relayPackageFilename';
import {getApplicationSettings} from '@/core/project/applicationRuntime';
import {getRuleDataSourceSnapshot} from '@/components/Rules/data/formalDataSourceRuntime';
import {readRuleWorldMeta} from '@/components/Rules/data/worldRuleCache';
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
import { readRuleWorldCache } from '@/components/Rules/data/worldRuleCache';
import type { RelayPackageDraft } from './relayPackageDraft';
import {createRiaReviewPackageProfile} from './openriamapRiaReviewPackageProfile';
import {getRuntimeConfiguration} from '@/configRuntime/runtimeDataView';
import type {ConfigPackageV3,MountedFeatureRecord} from '@/configStudio/types';
import {resolveSourceClassification} from '@/configStudio/sourceClassification';
import {resolveRelayDeleteIdentities} from './relayDeleteIdentity';

export type RelayExportLayer = {
  id: number;
  mode: 'point' | 'polyline' | 'polygon';
  color: string;
  coords: { x: number; z: number; y?: number }[];
  visible: boolean;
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

function resolveSourceSnapshot(worldId: string): ReviewPackageSourceSnapshot | undefined {
  try {
    const dataset = readRuleWorldCache(worldId);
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
      const source=getRuleDataSourceSnapshot(location.worldId),meta=readRuleWorldMeta(location.worldId,source),dataset=meta?readRuleWorldCache(meta):null,original=dataset?.features.find(record=>String(record.ID)===featureId);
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

  const formalRecords=args.formalRecords??readRuleWorldCache(args.currentWorldId)?.features??[];
  const deletes=resolveRelayDeleteIdentities(args.draft.deleteMarks,formalRecords,args.currentWorldId);

  const artifact = await buildReviewPackageArtifact(profile, {
    packageName: packageNameFor(args.operator, args.currentWorldId),
    operator: args.operator,
    note: args.note,
    packageVersion: args.draft.meta.packageVersion,
    sourceSnapshot: resolveSourceSnapshot(args.currentWorldId),
    features,
    pictures,
    externalPictures,
    deletes,
    extraFiles: buildReviewPackageToolRefreshFiles(),
  });
  return artifact.blob;
}
