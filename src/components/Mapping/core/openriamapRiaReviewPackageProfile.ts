import profileJson from '@/config/openriamap-ria-review-package-profile.json';
import { parseReviewPackageProfile, type ReviewPackageProfile } from '@/components/Review/package';
import {validateContributionFeatures, metadataValidationError} from '@/core/audit/contributionContract.mjs';
import type {ConfigPackageV3, MountedFeatureRecord} from '@/configStudio/types';
import {resolveSourceClassification,sourceClassificationClasses} from '@/configStudio/sourceClassification';

/**
 * RIA injects kind paths and its creation/edit metadata checks. The neutral
 * package core continues to own ZIP paths and does not require RIA fields.
 */
export const OPENRIAMAP_RIA_REVIEW_PACKAGE_PROFILE: ReviewPackageProfile = {
  ...parseReviewPackageProfile(profileJson),
  validateFeatures(features) {
    const issues=validateContributionFeatures(features.map(feature=>({...feature,path:['Data_Spilt',feature.worldId,feature.classCode,...(feature.kindPath??[])].join('/')+'/'+feature.featureId+'.json'})));
    if(issues.length)throw metadataValidationError(issues);
  },
};

/** Production uses the verified configuration, never a fixed Class allowlist. */
export function createRiaReviewPackageProfile(config:ConfigPackageV3):ReviewPackageProfile {
  return {...OPENRIAMAP_RIA_REVIEW_PACKAGE_PROFILE,nestedKindClasses:sourceClassificationClasses(config),validateFeatures(features) {
    OPENRIAMAP_RIA_REVIEW_PACKAGE_PROFILE.validateFeatures?.(features);
    for(const feature of features)resolveSourceClassification(config,feature.record as MountedFeatureRecord,{classCode:feature.classCode,kindPath:feature.kindPath??[]});
  }};
}

export default OPENRIAMAP_RIA_REVIEW_PACKAGE_PROFILE;
