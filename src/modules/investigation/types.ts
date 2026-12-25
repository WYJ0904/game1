import type {
  CaseStageId,
  DeductionPropositionId,
  EpistemicStatus,
  EvidenceCitation,
  EvidenceItemId,
  EvidenceVersionId,
  TriggerId,
} from '@/content';
import type { LocalizedText } from '@/modules/i18n/types';

export type ExtractedClueSourceKind =
  'cctv_frame_mark' | 'cctv_text_mark' | 'key_field' | 'audit_row' | 'statement_excerpt';

export interface ExtractedClue {
  readonly id: string;
  readonly itemId: EvidenceItemId;
  readonly versionId: EvidenceVersionId;
  readonly sourceKind: ExtractedClueSourceKind;
  readonly label: LocalizedText;
  readonly detail?: LocalizedText;
  /** Normalized frame coordinates when marked directly on a CCTV frame/video. */
  readonly framePoint?: { readonly x: number; readonly y: number; readonly ref: string };
}

export interface NeutralClueOption {
  readonly id: string;
  readonly sourceKind: ExtractedClueSourceKind;
  readonly label: LocalizedText;
  readonly detail?: LocalizedText;
}

export interface ArchivedDeduction {
  readonly id: string;
  readonly triggerId: TriggerId;
  readonly propositionId: DeductionPropositionId;
  readonly citations: readonly [EvidenceCitation, EvidenceCitation];
  readonly epistemicStatus: EpistemicStatus;
  readonly conclusion: LocalizedText;
  readonly feedback: LocalizedText;
  readonly archivedAtSeq: number;
}

export interface StageLeadCard {
  readonly id: string;
  readonly indexLabel: string;
  readonly itemId: EvidenceItemId;
  readonly title: LocalizedText;
  readonly desc: LocalizedText;
  readonly ctaLabel: LocalizedText;
  readonly isDone: boolean;
}

export interface StageMissionBrief {
  readonly stageId: CaseStageId;
  readonly question: LocalizedText;
  readonly context: LocalizedText;
  readonly leads: readonly StageLeadCard[];
}

export interface InvestigationCue {
  readonly isTransition: boolean;
  readonly prefix: LocalizedText;
  readonly text: LocalizedText;
  readonly targetItemId?: EvidenceItemId;
  readonly ctaLabel?: LocalizedText;
}
