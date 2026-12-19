import {orderFeatureFields} from '@/configStudio/featureFieldOrder';
import {getRuntimeConfiguration} from '@/configRuntime/runtimeDataView';
import {resolveSourceClassification} from '@/configStudio/sourceClassification';
import type {MountedFeatureRecord} from '@/configStudio/types';
import {
  parseReviewPackageBlob,
  validateParsedReviewPackage,
  type ReviewPackageValidationReport,
} from '@/components/Review/package';
import { createEmptyRelayPackageDraft, type RelayPackageDraft, type RelayPictureBindingItem } from './relayPackageDraft';
import { OPENRIAMAP_RIA_REVIEW_PACKAGE_PROFILE } from './openriamapRiaReviewPackageProfile';

export type ParsedRelayPackage = {
  draft: RelayPackageDraft;
  jsonItems: any[];
  isRelayPackageLike: boolean;
  rootPrefix: string;
  parsedFileCount: number;
  parsedFeatureCount: number;
  parsedPictureCount: number;
  parsedDeleteCount: number;
  validation: ReviewPackageValidationReport;
};

/**
 * Legacy import and Review preview share the generic parser.  Compat mode is
 * deliberate here: old RIA packages may lack the new Review marker, whereas
 * formal submission requires the strict mode in the package core.
 */
export async function materializeRiaReviewPackageForWorkspace(file: File): Promise<ParsedRelayPackage> {
  const parsed = await parseReviewPackageBlob(file);
  const validation = validateParsedReviewPackage(parsed, OPENRIAMAP_RIA_REVIEW_PACKAGE_PROFILE, 'compat-import');
  const configuration=getRuntimeConfiguration();
  if(configuration)for(const feature of parsed.features)try{resolveSourceClassification(configuration,feature.record as MountedFeatureRecord,{classCode:feature.classCode,kindPath:feature.kindPath??[]});}catch(error){validation.errors.push({code:'PACKAGE_FEATURE_INVALID',severity:'error',message:String((error as Error).message),path:feature.path});validation.valid=false;}

  const draft = createEmptyRelayPackageDraft();
  const manifest = parsed.manifest ?? {};
  if(manifest.identityProtocol==='cairnmap.oid.v1'&&manifest.originals&&typeof manifest.originals==='object'){
    draft.oidOriginals=Object.fromEntries(Object.entries(manifest.originals).filter(([oid,sha])=>/^[A-Z]+[1-9][0-9]*$/.test(oid)&&typeof sha==='string'&&/^[a-f0-9]{64}$/.test(sha)));
  }
  draft.meta = {
    ...draft.meta,
    operator: String(manifest.operator ?? ''),
    note: String(manifest.note ?? ''),
    draftStatus: 'imported_package',
    updatedAt: String(manifest.exportedAt ?? manifest.updatedAt ?? new Date().toISOString()),
    packageVersion: typeof manifest.version === 'string' || typeof manifest.version === 'number'
      ? manifest.version
      : (typeof manifest.packageVersion === 'string' || typeof manifest.packageVersion === 'number' ? manifest.packageVersion : undefined),
  };
  draft.deleteMarks = parsed.deletes.map((item) => ({
    ID: item.ID,
    ...(item.OID?{OID:item.OID}:{}),
    Name: item.Name ?? '',
    ...(item.worldId ? { worldId: item.worldId } : {}),
    ...(item.classCode ? { classCode: item.classCode } : {}),
  }));

  for (const picture of parsed.pictures) {
    const fileName = picture.filename || 'image.bin';
    const source = new File([picture.content], fileName, { type: picture.content.type || 'application/octet-stream' });
    const binding: RelayPictureBindingItem = {
      uid: `${picture.featureId}:${picture.path}`,
      originalName: fileName,
      file: source,
      previewUrl: URL.createObjectURL(source),
      relativePath: picture.path,
      order: Number.isSafeInteger(picture.order) && Number(picture.order) > 0
        ? Number(picture.order)
        : (draft.picturesById[picture.featureId]?.length ?? 0) + 1,
      source: 'imported',
    };
    draft.picturesById[picture.featureId] = [...(draft.picturesById[picture.featureId] ?? []), binding];
  }

  for (const picture of parsed.externalPictures ?? []) {
    if (!picture.featureId || !picture.url) continue;
    const binding: RelayPictureBindingItem = {
      uid: `${picture.featureId}:external:${picture.order ?? picture.url}`,
      originalName: picture.url,
      externalUrl: picture.url,
      previewUrl: picture.url,
      order: Number.isSafeInteger(picture.order) && Number(picture.order) > 0
        ? Number(picture.order)
        : (draft.picturesById[picture.featureId]?.length ?? 0) + 1,
      source: 'external',
    };
    draft.picturesById[picture.featureId] = [...(draft.picturesById[picture.featureId] ?? []), binding];
  }

  return {
    draft,
    jsonItems: parsed.features.map((feature) => orderFeatureFields(feature.record, configuration)),
    isRelayPackageLike: parsed.isPackageLike,
    rootPrefix: parsed.rootPrefix,
    parsedFileCount: parsed.paths.length,
    parsedFeatureCount: parsed.features.length,
    parsedPictureCount: parsed.pictures.length,
    parsedDeleteCount: parsed.deletes.length,
    validation,
  };
}

/** @deprecated Use materializeRiaReviewPackageForWorkspace for new callers. */
export const parseRelayPackageZip = materializeRiaReviewPackageForWorkspace;
