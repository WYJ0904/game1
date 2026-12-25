import type {
  AssetId,
  CaseProgressState,
  CeoInterviewTopicId,
  CharacterRelationship,
  DeathNatureChoice,
  DeductionPropositionId,
  EndingVerificationPathId,
  EvidenceCitation,
  EvidenceItem,
  EvidenceItemCategory,
  EvidenceItemId,
  EvidencePackage,
  EvidenceVersion,
  EvidenceVersionId,
  InsufficientReportFeedback,
  LawyerInterviewTopicId,
  MediaAssetEntry,
  PartnerInterviewTopicId,
  ReportFailureReasonCode,
  ReportSubmission,
  TimelineEventId,
} from '@/content';
import type { CharacterId, EndingId, EvidencePackageId } from '@/content/schema';
import type { DeductionFeedbackRecord } from '@/modules/deduction';
import type { LocalizedText } from '@/modules/i18n/types';
import type { DynamicEndingFeedback } from './endingFeedback';
import type { GuidanceState } from '@/modules/guidance';
import type { TimelineFilterState } from './timeline';

export type WorkbenchCategoryFilter = 'all' | EvidenceItemCategory;

export type WorkbenchViewMode =
  'evidence' | 'characters' | 'timeline' | 'notes' | 'report';

export type WorkbenchMobileTab =
  'records' | 'reader' | 'characters' | 'timeline' | 'notes' | 'comparison' | 'report';

export type CharacterSubViewMode = 'graph' | 'dossier';

export interface RelationshipUiState {
  readonly subView: CharacterSubViewMode;
  readonly selectedRelationshipId: string | null;
}

export type DeductionNoteKind =
  'hypothesis' | 'relationship_hypothesis' | 'observation' | 'open_question';

export interface RelationshipHypothesisEndpoints {
  readonly fromCharacterId: CharacterId;
  readonly toCharacterId: CharacterId;
}

export interface DeductionNote {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly kind: DeductionNoteKind;
  readonly citations: readonly EvidenceCitation[];
  readonly characterIds: readonly CharacterId[];
  /**
   * Explicit endpoints for relationship_hypothesis edges when 2+ characters are linked.
   * Additional entries in characterIds serve solely as note references and never auto-draw edges.
   */
  readonly relationshipEndpoints?: RelationshipHypothesisEndpoints | null;
  readonly timelineEventIds: readonly TimelineEventId[];
  readonly createdAtSeq: number;
  readonly updatedAtSeq: number;
}

export interface NotesFilterState {
  readonly kind: 'all' | DeductionNoteKind;
  readonly characterId: 'all' | CharacterId;
  readonly searchQuery: string;
}

export interface DeductionNotesState {
  readonly items: readonly DeductionNote[];
  readonly sequence: number;
  readonly filters: NotesFilterState;
  readonly selectedNoteId: string | null;
  readonly editingNoteId: string | null;
}

export type ReportWorkflowStep = 'fill' | 'check' | 'preview';

export interface ReportDraftPersonState {
  readonly ceo: {
    readonly hasIntent: boolean | null;
    readonly committedAttempt: boolean | null;
    readonly causedDeath: boolean | null;
  };
  readonly partner: {
    readonly isFirstResponder: boolean | null;
    readonly concealedOrAlteredScene: boolean | null;
    readonly causedDeath: boolean | null;
  };
  readonly lawyer: {
    readonly leakedInfo: boolean | null;
    readonly knewCriminalIntent: boolean | null;
    readonly causedDeath: boolean | null;
  };
}

export interface ReportDraftState extends ReportDraftPersonState {
  readonly deathNature: DeathNatureChoice | null;
  readonly citations: readonly EvidenceCitation[];
}

export type ReportCitationNoticeKind =
  'invalid_or_locked' | 'duplicate' | 'added' | 'removed';

export interface ReportCitationNotice {
  readonly kind: ReportCitationNoticeKind;
  readonly citation?: EvidenceCitation;
}

export interface ClosingReportSnapshot {
  readonly id: string;
  readonly reportVersionNumber: number;
  readonly progress: CaseProgressState;
  readonly pinnedItems: readonly PinnedEvidenceItem[];
  readonly readItemIds: readonly EvidenceItemId[];
  readonly readVersionKeys: readonly string[];
  readonly selectedItemId: EvidenceItemId | null;
  readonly selectedVersionByItem: Readonly<Record<EvidenceItemId, EvidenceVersionId>>;
  readonly compareVersionByItem: Readonly<
    Record<EvidenceItemId, EvidenceVersionId | null>
  >;
  readonly selectedCharacterId: CharacterId | null;
  readonly relationshipUi: RelationshipUiState;
  readonly timelineUi: TimelineUiState;
  readonly notes: DeductionNotesState;
  readonly partnerInterview: PartnerInterviewUiState;
  readonly lawyerInterview: LawyerInterviewUiState;
  readonly ceoInterview: CeoInterviewUiState;
  readonly deathTimingReviewRequested: boolean;
  readonly reportDraft: ReportDraftState;
  readonly hintsRevealedTierByTrigger: GuidanceState['hints']['revealedTierByTrigger'];
}

export type ReportHistoryOutcome =
  | {
      readonly status: 'insufficient';
      readonly reasons: readonly ReportFailureReasonCode[];
    }
  | {
      readonly status: 'ending_reached';
      readonly endingId: EndingId;
      readonly endingKind: 'false' | 'true';
      readonly endingTitle: LocalizedText;
      readonly endingInternalName: string;
      readonly matchedPathId?: EndingVerificationPathId;
    };

export interface ReportHistoryEntry {
  readonly versionNumber: number;
  readonly snapshotId: string;
  readonly submission: ReportSubmission;
  readonly outcome: ReportHistoryOutcome;
}

export interface ActiveEndingViewState {
  readonly endingId: EndingId;
  readonly endingKind: 'false' | 'true';
  readonly reportVersionNumber: number;
  readonly snapshotId: string;
  readonly matchedPathId?: EndingVerificationPathId;
  readonly resolvedSummary: LocalizedText;
  readonly resolvedNarrative: LocalizedText;
  readonly dynamicFeedback?: DynamicEndingFeedback;
  readonly submission: ReportSubmission;
}

export interface ClosingReportUiState {
  readonly step: ReportWorkflowStep;
  readonly draft: ReportDraftState;
  readonly citationNotice: ReportCitationNotice | null;
  readonly lastInsufficient: {
    readonly reasons: readonly ReportFailureReasonCode[];
    readonly feedback: InsufficientReportFeedback;
    readonly reportVersionNumber: number;
  } | null;
  readonly activeEnding: ActiveEndingViewState | null;
  readonly history: readonly ReportHistoryEntry[];
  readonly snapshots: Readonly<Record<string, ClosingReportSnapshot>>;
  readonly historySequence: number;
}

export type PartnerPortraitVariant = 'public' | 'private';

export interface PartnerInterviewUiState {
  readonly activeTopicId: PartnerInterviewTopicId;
  readonly askedTopicIds: readonly PartnerInterviewTopicId[];
  readonly portraitVariant: PartnerPortraitVariant;
}

export interface LawyerInterviewUiState {
  readonly activeTopicId: LawyerInterviewTopicId;
  readonly askedTopicIds: readonly LawyerInterviewTopicId[];
}

export interface CeoInterviewUiState {
  readonly activeTopicId: CeoInterviewTopicId;
  readonly askedTopicIds: readonly CeoInterviewTopicId[];
}

/**
 * Versioned evidence pin snapshot.
 * Stores both itemId and versionId so switching the reader's active version
 * never mutates an already pinned citation reference.
 */
export interface PinnedEvidenceItem extends EvidenceCitation {
  readonly pinnedAtOrder: number;
}

export interface PinNoticeState {
  readonly kind: 'full' | 'locked' | 'same_item_other_version' | 'invalid';
  readonly itemId?: EvidenceItemId;
  readonly pinnedVersionId?: EvidenceVersionId;
  readonly candidateVersionId?: EvidenceVersionId;
}

export interface TimelineUiState {
  readonly filters: TimelineFilterState;
  readonly activeEventId: string | null;
  readonly selectedCompareEventIds: readonly string[];
  readonly expandedHistoryEventIds: readonly string[];
}

export interface InvestigationWorkbenchState {
  readonly progress: CaseProgressState;
  readonly selectedItemId: EvidenceItemId | null;
  readonly selectedVersionByItem: Readonly<Record<EvidenceItemId, EvidenceVersionId>>;
  readonly compareVersionByItem: Readonly<
    Record<EvidenceItemId, EvidenceVersionId | null>
  >;
  /** Derived/synced list of item IDs that have at least one read version. */
  readonly readItemIds: readonly EvidenceItemId[];
  /** Exact (itemId@versionId) keys that were actually displayed in the reader. */
  readonly readVersionKeys: readonly string[];
  readonly pinnedItems: readonly PinnedEvidenceItem[];
  readonly pinSequence: number;
  readonly categoryFilter: WorkbenchCategoryFilter;
  readonly activePackageId: EvidencePackageId | 'all';
  readonly viewMode: WorkbenchViewMode;
  readonly selectedCharacterId: CharacterId | null;
  readonly relationshipUi: RelationshipUiState;
  readonly notes: DeductionNotesState;
  readonly readerScrollByItem: Readonly<Record<EvidenceItemId, number>>;
  readonly mobileTab: WorkbenchMobileTab;
  readonly pinNotice: PinNoticeState | null;
  readonly selectedPropositionId: DeductionPropositionId | null;
  readonly deductionFeedback: DeductionFeedbackRecord | null;
  readonly deductionSequence: number;
  readonly openingDismissed: boolean;
  readonly openingBeat: number;
  readonly partnerInterview: PartnerInterviewUiState;
  readonly lawyerInterview: LawyerInterviewUiState;
  readonly ceoInterview: CeoInterviewUiState;
  readonly deathTimingReviewRequested: boolean;
  readonly timelineUi: TimelineUiState;
  readonly closingReport: ClosingReportUiState;
  readonly guidance: GuidanceState;
}

export interface VisibleEvidencePackageView {
  readonly pkg: EvidencePackage;
  readonly items: readonly EvidenceItem[];
}

export interface VisibleEvidenceItemView {
  readonly item: EvidenceItem;
  readonly pkg: EvidencePackage | null;
  readonly versions: readonly EvidenceVersion[];
}

/**
 * Safe attachment projection for player rendering.
 * Omits raw filenames, Drive folder links, reference sheets, and internal task notes.
 */
export interface VisibleAttachmentView {
  readonly id: AssetId;
  readonly kind: MediaAssetEntry['kind'];
  readonly status: MediaAssetEntry['status'];
  readonly alt: MediaAssetEntry['alt'];
  readonly isPlaceholder: boolean;
}

export interface ResolvedPinnedItemView {
  readonly pin: PinnedEvidenceItem;
  readonly item: EvidenceItem;
  readonly version: EvidenceVersion;
}

/**
 * Formal bridge connecting the investigation workbench to the deduction engine.
 * Supplies exact versioned evidence citations without exposing locked content.
 * All progress updates route strictly through applyCaseProgressUpdate().
 */
export interface Task05DeductionBridge {
  readonly progress: CaseProgressState;
  readonly selectedCitations: readonly EvidenceCitation[];
  readonly selectedItemIds: readonly EvidenceItemId[];
  readonly selectedPropositionId: DeductionPropositionId | null;
  readonly canSubmitPair: boolean;
  readonly canSubmitDeduction: boolean;
  readonly applyProgressUpdate: (nextProgress: CaseProgressState) => void;
  readonly submitDeduction: () => void;
}

export interface VisibleCharacterBundle {
  readonly id: CharacterId;
  readonly relationships: readonly CharacterRelationship[];
}

export type PinActionResult =
  | { readonly status: 'pinned'; readonly state: InvestigationWorkbenchState }
  | { readonly status: 'unpinned'; readonly state: InvestigationWorkbenchState }
  | { readonly status: 'replaced'; readonly state: InvestigationWorkbenchState }
  | { readonly status: 'full'; readonly state: InvestigationWorkbenchState }
  | { readonly status: 'locked'; readonly state: InvestigationWorkbenchState }
  | {
      readonly status: 'same_item_other_version';
      readonly state: InvestigationWorkbenchState;
    }
  | { readonly status: 'invalid'; readonly state: InvestigationWorkbenchState };
