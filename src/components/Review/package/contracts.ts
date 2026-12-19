/**
 * Versioned, provider-neutral content contract for a review relay package.
 *
 * This contract describes only the submitted ZIP artifact.  It is deliberately
 * separate from runtime-data schemas, release manifests and provider-owned
 * review state.
 */
export const REVIEW_PACKAGE_CONTRACT_VERSION = 'cairnmap.review-package.v1';
export const REVIEW_PACKAGE_REVIEW_SCHEMA_VERSION = 'cairnmap.native-relay-review.v1';
export const REVIEW_PACKAGE_PROFILE_SCHEMA_VERSION = 'cairnmap.review-package-profile.v1';
/**
 * v2 adds URL-only display assets. A URL binding is metadata only: it never
 * creates a Picture/ object and must not be fetched by a submission Worker.
 */
export const REVIEW_PACKAGE_PICTURE_BINDINGS_SCHEMA_VERSION = 'cairnmap.review-picture-bindings.v2';
export const REVIEW_PACKAGE_PICTURE_BINDINGS_LEGACY_SCHEMA_VERSION = 'cairnmap.review-picture-bindings.v1';

/**
 * The Relay ZIP wire layout is a CairnMap protocol, not an application
 * profile.  Applications may configure classification rules, but cannot
 * redefine these external paths.
 */
export const REVIEW_PACKAGE_LAYOUT = Object.freeze({
  featureRoot: 'Data_Spilt',
  pictureRoot: 'Picture',
  pictureIndexPath: 'Picture/INDEX.json',
  indexPath: 'INDEX.json',
  reviewPath: 'Review.json',
  deletePath: 'Delete.json',
  toolRefreshRoot: 'Tool_Refresh',
});

export type ReviewPackageValidationMode = 'compat-import' | 'normalize-on-export' | 'strict-submission' | 'strict-execution';

export type ReviewPackageProfile = {
  schemaVersion: typeof REVIEW_PACKAGE_PROFILE_SCHEMA_VERSION;
  /** Local composition identifier; it is not a cloud or repository identifier. */
  profileId: string;
  /** Classes whose feature and picture paths preserve a nested kind path. */
  nestedKindClasses?: readonly string[];
  /** Preserve all supplied hierarchy levels; application validates registered categories. */
  kindPathPolicy?: 'preserve';
  /** Application-owned checks run at every common package generation boundary. */
  validateFeatures?: (features: readonly ReviewPackageFeatureInput[]) => void;
};

export type ReviewPackageDeleteMark = {
  ID: string;
  OID?: string;
  Name?: string;
  worldId?: string;
  classCode?: string;
};

/** Application-provided identity facts used to normalize a legacy delete mark. */
export type ReviewPackageDeleteLocation = {
  ID: string;
  Name?: string;
  worldId: string;
  classCode: string;
};

export type ReviewPackageNormalizationResult = {
  deletes: ReviewPackageDeleteMark[];
  warnings: ReviewPackageValidationIssue[];
};

export type ReviewPackageSourceSnapshot = {
  releaseId?: string | null;
  formalVersion?: number | null;
  technicalId?: string | null;
  resolvedAt?: string | null;
};

export type ReviewPackageFeatureInput = {
  worldId: string;
  classCode: string;
  featureId: string;
  kindPath?: readonly string[];
  record: unknown;
};

export type ReviewPackagePictureInput = {
  worldId: string;
  classCode: string;
  featureId: string;
  filename: string;
  content: Blob;
  kindPath?: readonly string[];
  order?: number;
};

/** A browser-resolved display image which is intentionally not uploaded to COS. */
export type ReviewPackageExternalPictureInput = {
  worldId: string;
  classCode: string;
  featureId: string;
  url: string;
  kindPath?: readonly string[];
  /** One-based display order shared with package-owned files. */
  order?: number;
};

export type ReviewPackagePictureBindingFile = { path: string; order: number; role: 'display' };
export type ReviewPackagePictureBindingLink = { url: string; order: number; role: 'display' };
export type ReviewPackagePictureBinding = {
  worldId: string;
  classCode: string;
  featureId: string;
  kindPath: string[];
  files: ReviewPackagePictureBindingFile[];
  /** Direct external display URLs. They never correspond to a ZIP entry. */
  links?: ReviewPackagePictureBindingLink[];
};
export type ReviewPackagePictureBindingManifest = { schemaVersion: typeof REVIEW_PACKAGE_PICTURE_BINDINGS_SCHEMA_VERSION; bindings: ReviewPackagePictureBinding[] };

export type ReviewPackageExtraFile = {
  path: string;
  text: string;
};

export type ReviewPackageIdentity = { identityProtocol?:'cairnmap.oid.v1'; originals?:Record<string,string> };

export type ReviewPackageDraft = ReviewPackageIdentity & {
  packageName: string;
  operator: string;
  note: string;
  exportedAt?: string;
  packageVersion?: string | number;
  sourceSnapshot?: ReviewPackageSourceSnapshot;
  features: readonly ReviewPackageFeatureInput[];
  pictures: readonly ReviewPackagePictureInput[];
  externalPictures?: readonly ReviewPackageExternalPictureInput[];
  deletes: readonly ReviewPackageDeleteMark[];
  extraFiles?: readonly ReviewPackageExtraFile[];
};

export type ReviewPackageManifest = ReviewPackageIdentity & {
  schemaVersion: string;
  relayPackageContractVersion: typeof REVIEW_PACKAGE_CONTRACT_VERSION;
  operator: string;
  note: string;
  version: string | number;
  packageVersion: string | number;
  exportedAt: string;
  featureCount: number;
  pictureCount: number;
  deleteCount: number;
  sourceSnapshot?: ReviewPackageSourceSnapshot;
};

export type ReviewPackageReviewMarker = {
  schemaVersion: typeof REVIEW_PACKAGE_REVIEW_SCHEMA_VERSION;
  status: 'pending';
  submissionMode: 'review-submission-v2';
  exportedAt: string;
};

export type ReviewPackageFile = {
  path: string;
  content: string | Blob;
};

export type ReviewPackageArtifact = {
  contractVersion: typeof REVIEW_PACKAGE_CONTRACT_VERSION;
  packageName: string;
  blob: Blob;
  manifest: ReviewPackageManifest;
  reviewMarker: ReviewPackageReviewMarker;
  files: readonly Pick<ReviewPackageFile, 'path'>[];
};

export type ParsedReviewPackageFeature = {
  path: string;
  worldId: string;
  classCode: string;
  featureId: string;
  kindPath: string[];
  record: unknown;
};

export type ParsedReviewPackagePicture = {
  path: string;
  worldId: string;
  classCode: string;
  featureId: string;
  kindPath: string[];
  filename: string;
  content: Blob;
  order?: number;
};

export type ParsedReviewPackageExternalPicture = {
  worldId: string;
  classCode: string;
  featureId: string;
  kindPath: string[];
  url: string;
  order?: number;
};

export type ParsedReviewPackage = {
  rootPrefix: string;
  isPackageLike: boolean;
  /** Normalized archive paths, without an optional single wrapper directory. */
  paths: string[];
  manifest: Record<string, unknown> | null;
  reviewMarker: Record<string, unknown> | null;
  deletes: ReviewPackageDeleteMark[];
  features: ParsedReviewPackageFeature[];
  pictures: ParsedReviewPackagePicture[];
  /** External display assets indexed by Picture/INDEX.json, never ZIP files. */
  externalPictures: ParsedReviewPackageExternalPicture[];
  pictureBindingManifest: Record<string, unknown> | null;
  pictureBindingPathPresent: boolean;
  extraPaths: string[];
  parseWarnings: ReviewPackageValidationIssue[];
};

export type ReviewPackageValidationCode =
  | 'PROFILE_INVALID'
  | 'PACKAGE_NAME_INVALID'
  | 'PACKAGE_REQUIRED_FILE_MISSING'
  | 'PACKAGE_REVIEW_MARKER_INVALID'
  | 'PACKAGE_REVIEW_MARKER_FORBIDDEN_FIELD'
  | 'PACKAGE_PATH_INVALID'
  | 'PACKAGE_PATH_UNRECOGNIZED'
  | 'PACKAGE_FEATURE_INVALID'
  | 'PACKAGE_FEATURE_DUPLICATE'
  | 'PACKAGE_DELETE_INVALID'
  | 'PACKAGE_DELETE_AMBIGUOUS'
  | 'PACKAGE_COUNT_MISMATCH'
  | 'PACKAGE_CONTENT_INVALID'
  | 'PACKAGE_PICTURE_BINDING_INVALID'
  | 'PACKAGE_LEGACY_COMPATIBILITY';

export type ReviewPackageValidationIssue = {
  code: ReviewPackageValidationCode;
  severity: 'error' | 'warning';
  message: string;
  path?: string;
};

export type ReviewPackageValidationReport = {
  contractVersion: typeof REVIEW_PACKAGE_CONTRACT_VERSION;
  mode: ReviewPackageValidationMode;
  valid: boolean;
  errors: ReviewPackageValidationIssue[];
  warnings: ReviewPackageValidationIssue[];
};

export type ReviewPackageDigest = {
  byteLength: number;
  sha256: string;
  contentMd5: string;
};

export type ReviewArtifactChunk = {
  index: number;
  byteLength: number;
  sha256: string;
};

/** Immutable browser-calculated identity used for both direct and multipart uploads. */
export type ReviewChunkedArtifact = {
  kind: 'openriamap.chunked-artifact.v1';
  artifactId: string;
  byteLength: number;
  sha256: string;
  chunks: ReviewArtifactChunk[];
};

export type ReviewSubmissionIdentity = {
  submissionId: string;
  revisionId: string;
  requestId: string;
  correlationId: string;
  idempotencyKey: string;
};

export type ReviewRevisionUploadRequest = ReviewSubmissionIdentity & ReviewPackageDigest & {
  artifact: ReviewChunkedArtifact;
  packageName: string;
  summary?: string;
  expectedStateVersion: number;
  /** Set by the browser only after every signed multipart PUT has succeeded. */
  multipartParts?: Array<ReviewArtifactChunk & { partNumber: number; eTag: string }>;
};

export type ReviewRevisionSingleUploadGrant = {
  mode: 'single';
  method: 'PUT';
  url: string;
  headers: Record<string, string>;
  key: string;
  expiresInSeconds: number;
  artifact: ReviewChunkedArtifact;
};

export type ReviewRevisionMultipartUploadGrant = {
  mode: 'multipart';
  key: string;
  expiresInSeconds: number;
  byteLength: number;
  session: { mode: 'multipart'; uploadId: string; artifactId: string; partSize: number; partCount: number };
  parts: Array<ReviewArtifactChunk & { partNumber: number; url: string; headers: Record<string, string> }>;
  artifact: ReviewChunkedArtifact;
  /** Server-authoritatively recovered COS parts for a resumed browser upload. */
  uploadedParts?: Array<ReviewArtifactChunk & { partNumber: number; eTag: string }>;
  /** Kept only in memory and returned to the broker during completion. */
  completedParts?: Array<ReviewArtifactChunk & { partNumber: number; eTag: string }>;
};

export type ReviewRevisionUploadGrant = ReviewRevisionSingleUploadGrant | ReviewRevisionMultipartUploadGrant;

export type ReviewRevisionUploadResult<TSubmission = unknown> = {
  accepted: boolean;
  alreadySubmitted?: boolean;
  state?: 'verification-queued';
  jobId?: string;
  submission: TSubmission;
};

/**
 * The application owns endpoint and provider details.  Core code only knows
 * the two-phase upload protocol and never reaches a storage provider itself.
 */
export interface ReviewSubmissionTransport<TSubmission = unknown> {
  requestRevisionUpload(request: ReviewRevisionUploadRequest): Promise<ReviewRevisionUploadGrant>;
  uploadRevision(grant: ReviewRevisionUploadGrant, artifact: Blob): Promise<void>;
  completeRevisionUpload(request: ReviewRevisionUploadRequest): Promise<ReviewRevisionUploadResult<TSubmission>>;
}
