import type { LocalizedText } from '../modules/i18n/types.ts';
import type {
  CaseStageId,
  CharacterId,
  EndingId,
  EvidencePackageId,
  TriggerId,
} from './schema.ts';

export type CaseId = string;
export type EvidenceItemId = string;
export type EvidenceVersionId = string;
export type RelationshipId = string;
export type HiddenFactId = string;
export type TimelineEventId = string;
export type AssetId = string;
export type ObjectiveId = string;

/**
 * Epistemic classification required by Case Fracture content guidelines.
 * Clearly separates observable facts, testimonies, working hypotheses, and final conclusions.
 */
export type EpistemicStatus =
  | 'objective_fact'
  | 'witness_testimony'
  | 'investigation_hypothesis'
  | 'final_conclusion';

export type ContentVisibility = 'initial' | 'conditional';

export type HintTier = 1 | 2 | 3;

export type EvidenceItemCategory =
  | 'dossier'
  | 'forensic'
  | 'cctv'
  | 'statement'
  | 'reservation'
  | 'telemetry'
  | 'research'
  | 'communication'
  | 'legal'
  | 'maintenance'
  | 'audit';

export type TimeKind = 'exact' | 'approximate' | 'interval';

export type DeathNatureChoice =
  'intentional_homicide' | 'accident' | 'insufficient_evidence';

/**
 * Static, spoiler-free investigative claim categories players choose when submitting
 * a formal two-evidence contradiction comparison.
 */
export type DeductionPropositionId =
  | 'identity_link'
  | 'testimony_contradiction'
  | 'anomaly_correlation'
  | 'motive_or_contact'
  | 'timeline_or_causation';

export interface UnlockCondition {
  readonly stagesUnlocked?: readonly CaseStageId[];
  readonly itemsUnlocked?: readonly EvidenceItemId[];
  readonly versionsUnlocked?: ReadonlyArray<{
    readonly itemId: EvidenceItemId;
    readonly versionId: EvidenceVersionId;
  }>;
  readonly triggersResolved?: readonly TriggerId[];
  readonly anyOfTriggersResolved?: readonly TriggerId[];
}

export interface FictionalRuleEntry {
  readonly id: string;
  readonly ruleNumber: number;
  readonly statement: LocalizedText;
}

export interface CaseMetadata {
  readonly caseId: CaseId;
  readonly contentVersion: string;
  readonly schemaVersion: string;
  readonly settingYear: number;
  readonly timezoneLabel: LocalizedText;
  readonly settingSummary: LocalizedText;
  readonly publicTitle: LocalizedText;
  readonly internalCodename: string;
  readonly internalCodenameIsSpoiler: true;
  readonly publicHook: LocalizedText;
  readonly shareCardCopy: {
    readonly title: LocalizedText;
    readonly subtitle: LocalizedText;
    readonly disclaimer: LocalizedText;
  };
  readonly fictionalTechnologyRules: {
    readonly somaticDrugCode: string;
    readonly somaticDrugDisclaimer: LocalizedText;
    readonly somaticDrugRules: readonly FictionalRuleEntry[];
    readonly accidentScheme: string;
    readonly accidentSummary: LocalizedText;
    readonly safetyBoundaryNote: LocalizedText;
  };
  readonly spoilerGuard: {
    readonly publicForbiddenTerms: readonly string[];
    readonly initialContentForbiddenTerms: readonly string[];
    readonly hintForbiddenTerms: readonly string[];
  };
}

export interface AssetVerificationMeta {
  readonly planRecorded: boolean;
  readonly physicallyInspectedThisSession: boolean;
  readonly planSourceRef: string;
  readonly lastCheckOutcome: LocalizedText;
}

export interface MediaAssetEntry {
  readonly id: AssetId;
  readonly filename: string;
  readonly kind:
    | 'character_portrait'
    | 'character_reference_sheet'
    | 'scene_diagram'
    | 'cctv_clip'
    | 'cctv_keyframe'
    | 'audio';
  readonly status:
    'plan_recorded_drive_original' | 'physically_verified_local' | 'planned_placeholder';
  readonly format: string;
  readonly dimensions?: {
    readonly width: number;
    readonly height: number;
  };
  readonly aspectRatio?: string;
  readonly driveFolderUrl?: string;
  readonly verificationMeta: AssetVerificationMeta;
  readonly verificationNote: LocalizedText;
  readonly characterId?: CharacterId;
  readonly variant?: 'public' | 'private' | 'standard';
  readonly runtimeVisible: boolean;
  readonly referenceOnly: boolean;
  readonly visibility: ContentVisibility;
  readonly unlockCondition?: UnlockCondition;
  readonly sourceTask: string;
  readonly alt: LocalizedText;
}

export interface CharacterHiddenFact {
  readonly id: HiddenFactId;
  readonly visibility: 'conditional';
  readonly unlockCondition: UnlockCondition;
  readonly epistemicStatus: EpistemicStatus;
  readonly summary: LocalizedText;
  readonly knowledgeBoundaryNote?: LocalizedText;
}

export interface CharacterProfile {
  readonly id: CharacterId;
  readonly name: LocalizedText;
  readonly age: number | null;
  readonly role: LocalizedText;
  readonly isPlayer: boolean;
  readonly publicProfile: {
    readonly visibility: 'initial';
    readonly identity: LocalizedText;
    readonly background: LocalizedText;
    readonly publicNotes: LocalizedText;
  };
  readonly hiddenFacts: readonly CharacterHiddenFact[];
  readonly knowledgeLimits: LocalizedText;
  readonly portraitAssetIds: {
    readonly publicPortraitId?: AssetId;
    readonly privatePortraitId?: AssetId;
    readonly referenceSheetIds: readonly AssetId[];
  };
}

export interface CharacterRelationship {
  readonly id: RelationshipId;
  readonly fromCharacterId: CharacterId;
  readonly toCharacterId: CharacterId;
  readonly visibility: ContentVisibility;
  readonly unlockCondition?: UnlockCondition;
  readonly epistemicStatus: EpistemicStatus;
  readonly label: LocalizedText;
  readonly description: LocalizedText;
}

export interface StageObjective {
  readonly id: ObjectiveId;
  readonly text: LocalizedText;
  readonly completionTriggers?: readonly TriggerId[];
}

export interface CaseStage {
  readonly id: CaseStageId;
  readonly order: number;
  readonly title: LocalizedText;
  readonly internalCodename?: string;
  readonly internalCodenameIsSpoiler?: boolean;
  readonly visibility: ContentVisibility;
  readonly unlockCondition?: UnlockCondition;
  readonly initialState: LocalizedText;
  readonly summary: LocalizedText;
  readonly objectives: readonly StageObjective[];
  readonly accessiblePackageIds: readonly EvidencePackageId[];
  readonly narrativeTransitionNote: LocalizedText;
}

export interface TimelineEvent {
  readonly id: TimelineEventId;
  readonly order: number;
  readonly displayTime: string;
  readonly timeKind: TimeKind;
  readonly startMinute: number;
  readonly endMinute: number;
  readonly timezoneLabel: LocalizedText;
  readonly initialInterpretation: LocalizedText;
  readonly trueEvent: LocalizedText;
  readonly trueEventUnlockCondition: UnlockCondition;
  readonly source: LocalizedText;
  readonly supportingItemIds: readonly EvidenceItemId[];
  readonly involvedCharacterIds: readonly CharacterId[];
  readonly isForensicEstimate: boolean;
}

export interface AuditLogRow {
  readonly time: string;
  readonly source: LocalizedText;
  readonly eventLabel: LocalizedText;
  readonly status: LocalizedText;
  readonly sharedEventId?: string;
  readonly tier: 'management' | 'device';
}

export interface EvidenceKeyField {
  readonly label: LocalizedText;
  readonly value: LocalizedText;
}

export interface EvidenceVersion {
  readonly versionId: EvidenceVersionId;
  readonly versionOrder: number;
  readonly versionLabel: LocalizedText;
  readonly recordedAt: string;
  readonly epistemicStatus: EpistemicStatus;
  readonly visibility: ContentVisibility;
  readonly unlockCondition?: UnlockCondition;
  readonly supersedesVersionId?: EvidenceVersionId;
  readonly changeReason?: LocalizedText;
  readonly summary: LocalizedText;
  readonly body: LocalizedText;
  readonly keyFields: readonly EvidenceKeyField[];
  readonly auditRows?: readonly AuditLogRow[];
}

export interface EvidenceItem {
  readonly id: EvidenceItemId;
  readonly packageId: EvidencePackageId;
  readonly code: string;
  readonly category: EvidenceItemCategory;
  readonly visibility: ContentVisibility;
  readonly unlockCondition?: UnlockCondition;
  readonly source: LocalizedText;
  readonly title: LocalizedText;
  readonly requestGuide?: LocalizedText;
  readonly tags: readonly LocalizedText[];
  readonly relatedCharacterIds: readonly CharacterId[];
  readonly linkedEventId?: string;
  readonly relatedAssetIds?: readonly AssetId[];
  readonly versions: readonly EvidenceVersion[];
}

export interface EvidencePackage {
  readonly id: EvidencePackageId;
  readonly order: number;
  readonly stageId: CaseStageId;
  readonly title: LocalizedText;
  readonly initialAccessNote: LocalizedText;
  readonly itemIds: readonly EvidenceItemId[];
}

export interface TriggerHint {
  readonly tier: HintTier;
  readonly label: LocalizedText;
  readonly text: LocalizedText;
}

export interface TriggerUnlockPayload {
  readonly stageIds: readonly CaseStageId[];
  readonly evidenceItemIds: readonly EvidenceItemId[];
  readonly evidenceVersions: ReadonlyArray<{
    readonly itemId: EvidenceItemId;
    readonly versionId: EvidenceVersionId;
  }>;
  readonly hiddenFactIds: readonly HiddenFactId[];
  readonly relationshipIds: readonly RelationshipId[];
  readonly portraitAssetIds: readonly AssetId[];
}

export interface CaseTrigger {
  readonly id: TriggerId;
  readonly stageId: CaseStageId;
  readonly acceptedPairs: ReadonlyArray<readonly [EvidenceItemId, EvidenceItemId]>;
  readonly requiredVersions?: Readonly<Record<EvidenceItemId, EvidenceVersionId>>;
  readonly requiredVersionOptions?: Readonly<
    Record<EvidenceItemId, readonly EvidenceVersionId[]>
  >;
  readonly prerequisiteTriggerIds: readonly TriggerId[];
  readonly canResolveBeforeConfession: boolean;
  readonly epistemicStatus: EpistemicStatus;
  readonly hypothesisLabel: LocalizedText;
  readonly playerJudgment: LocalizedText;
  readonly resultConclusion: LocalizedText;
  readonly successFeedback: LocalizedText;
  readonly insufficientHint: LocalizedText;
  readonly unlocks: TriggerUnlockPayload;
  readonly hints: readonly [TriggerHint, TriggerHint, TriggerHint];
}

export interface CeoVerdict {
  readonly hasIntent: boolean;
  readonly committedAttempt: boolean;
  readonly causedDeath: boolean;
}

export interface PartnerVerdict {
  readonly isFirstResponder: boolean;
  readonly concealedOrAlteredScene: boolean;
  readonly causedDeath: boolean;
}

export interface LawyerVerdict {
  readonly leakedInfo: boolean;
  readonly knewCriminalIntent: boolean;
  readonly causedDeath: boolean;
}

export interface ExpectedReportVerdict {
  readonly deathNature: DeathNatureChoice;
  readonly ceo: CeoVerdict;
  readonly partner: PartnerVerdict;
  readonly lawyer: LawyerVerdict;
}

export interface EvidenceCitation {
  readonly itemId: EvidenceItemId;
  readonly versionId: EvidenceVersionId;
}

export interface ReportSubmission extends ExpectedReportVerdict {
  readonly citations: readonly EvidenceCitation[];
}

export type EndingVerificationPathId = 'post_confession' | 'objective_pre_confession';

export interface EndingVerificationPath {
  readonly id: EndingVerificationPathId;
  readonly requiresTriggerIds?: readonly TriggerId[];
  readonly requiredTriggerIds: readonly TriggerId[];
  readonly requiredItemIds: readonly EvidenceItemId[];
  readonly requiredVersions?: Readonly<Record<EvidenceItemId, EvidenceVersionId>>;
  readonly summary: LocalizedText;
  readonly narrative: LocalizedText;
}

export interface CaseEnding {
  readonly id: EndingId;
  readonly kind: 'false' | 'true';
  readonly title: LocalizedText;
  readonly internalName: string;
  readonly internalNameIsSpoiler: boolean;
  readonly expectedVerdict: ExpectedReportVerdict;
  readonly requiredTriggerIds: readonly TriggerId[];
  readonly requiredItemIds: readonly EvidenceItemId[];
  readonly requiredVersions?: Readonly<Record<EvidenceItemId, EvidenceVersionId>>;
  readonly verificationPaths?: readonly EndingVerificationPath[];
  readonly summary: LocalizedText;
  readonly narrative: LocalizedText;
  readonly postEndingGuidance: LocalizedText;
  readonly allowsReturnToSnapshot: true;
  readonly shareCardStatusLabel: LocalizedText;
}

export interface InsufficientReportFeedback {
  readonly code: 'INSUFFICIENT_EVIDENCE';
  readonly title: LocalizedText;
  readonly body: LocalizedText;
  readonly guidance: LocalizedText;
}

export interface CaseContentPack {
  readonly metadata: CaseMetadata;
  readonly assets: readonly MediaAssetEntry[];
  readonly characters: readonly CharacterProfile[];
  readonly relationships: readonly CharacterRelationship[];
  readonly stages: readonly CaseStage[];
  readonly timeline: readonly TimelineEvent[];
  readonly evidencePackages: readonly EvidencePackage[];
  readonly evidenceItems: readonly EvidenceItem[];
  readonly triggers: readonly CaseTrigger[];
  readonly endings: readonly CaseEnding[];
  readonly insufficientFeedback: InsufficientReportFeedback;
}
