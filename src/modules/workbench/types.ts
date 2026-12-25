import type {
  AssetId,
  CaseProgressState,
  CeoInterviewTopicId,
  CharacterRelationship,
  DeductionPropositionId,
  EvidenceCitation,
  EvidenceItem,
  EvidenceItemCategory,
  EvidenceItemId,
  EvidencePackage,
  EvidenceVersion,
  EvidenceVersionId,
  LawyerInterviewTopicId,
  MediaAssetEntry,
  PartnerInterviewTopicId,
} from '@/content';
import type { CharacterId, EvidencePackageId } from '@/content/schema';
import type { DeductionFeedbackRecord } from '@/modules/deduction';

export type WorkbenchCategoryFilter = 'all' | EvidenceItemCategory;

export type WorkbenchViewMode = 'evidence' | 'characters';

export type WorkbenchMobileTab = 'records' | 'reader' | 'characters' | 'comparison';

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

export interface InvestigationWorkbenchState {
  readonly progress: CaseProgressState;
  readonly selectedItemId: EvidenceItemId | null;
  readonly selectedVersionByItem: Readonly<Record<EvidenceItemId, EvidenceVersionId>>;
  readonly compareVersionByItem: Readonly<
    Record<EvidenceItemId, EvidenceVersionId | null>
  >;
  readonly readItemIds: readonly EvidenceItemId[];
  readonly pinnedItems: readonly PinnedEvidenceItem[];
  readonly pinSequence: number;
  readonly categoryFilter: WorkbenchCategoryFilter;
  readonly activePackageId: EvidencePackageId | 'all';
  readonly viewMode: WorkbenchViewMode;
  readonly selectedCharacterId: CharacterId | null;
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
