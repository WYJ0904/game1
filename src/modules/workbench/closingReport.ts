import { evaluateCaseReport, versionKey } from '@/content';
import type {
  CaseContentPack,
  DeathNatureChoice,
  EvidenceCitation,
  ReportSubmission,
} from '@/content';
import { buildDynamicFalseEndingFeedback } from './endingFeedback';
import { isVersionUnlocked } from './selectors';
import type {
  ClosingReportSnapshot,
  ClosingReportUiState,
  InvestigationWorkbenchState,
  ReportDraftState,
  ReportHistoryEntry,
  ReportWorkflowStep,
} from './types';

export function createEmptyReportDraft(): ReportDraftState {
  return {
    deathNature: null,
    ceo: {
      hasIntent: null,
      committedAttempt: null,
      causedDeath: null,
    },
    partner: {
      isFirstResponder: null,
      concealedOrAlteredScene: null,
      causedDeath: null,
    },
    lawyer: {
      leakedInfo: null,
      knewCriminalIntent: null,
      causedDeath: null,
    },
    citations: [],
  };
}

export function createInitialClosingReportState(): ClosingReportUiState {
  return {
    step: 'fill',
    draft: createEmptyReportDraft(),
    citationNotice: null,
    lastInsufficient: null,
    activeEnding: null,
    history: [],
    snapshots: {},
    historySequence: 0,
  };
}

export type ReportFieldPath =
  | 'deathNature'
  | 'ceo.hasIntent'
  | 'ceo.committedAttempt'
  | 'ceo.causedDeath'
  | 'partner.isFirstResponder'
  | 'partner.concealedOrAlteredScene'
  | 'partner.causedDeath'
  | 'lawyer.leakedInfo'
  | 'lawyer.knewCriminalIntent'
  | 'lawyer.causedDeath';

export interface ReportStructuralCheckResult {
  readonly missingFields: readonly ReportFieldPath[];
  readonly citationCount: number;
  readonly hasInvalidOrLockedCitation: boolean;
  readonly isStructurallyComplete: boolean;
}

/**
 * Pure, leak-free structural completeness check for the closing report draft.
 * Checks ONLY whether required fields are selected and cited items are currently unlocked.
 * NEVER evaluates whether the chosen verdict is right/wrong or lists missing target evidence.
 */
export function checkReportDraftStructure(
  pack: CaseContentPack,
  state: InvestigationWorkbenchState,
): ReportStructuralCheckResult {
  const { draft } = state.closingReport;
  const missingFields: ReportFieldPath[] = [];

  if (draft.deathNature === null) missingFields.push('deathNature');
  if (draft.ceo.hasIntent === null) missingFields.push('ceo.hasIntent');
  if (draft.ceo.committedAttempt === null) missingFields.push('ceo.committedAttempt');
  if (draft.ceo.causedDeath === null) missingFields.push('ceo.causedDeath');
  if (draft.partner.isFirstResponder === null)
    missingFields.push('partner.isFirstResponder');
  if (draft.partner.concealedOrAlteredScene === null)
    missingFields.push('partner.concealedOrAlteredScene');
  if (draft.partner.causedDeath === null) missingFields.push('partner.causedDeath');
  if (draft.lawyer.leakedInfo === null) missingFields.push('lawyer.leakedInfo');
  if (draft.lawyer.knewCriminalIntent === null)
    missingFields.push('lawyer.knewCriminalIntent');
  if (draft.lawyer.causedDeath === null) missingFields.push('lawyer.causedDeath');

  const hasInvalidOrLockedCitation = draft.citations.some(
    (c) => !isVersionUnlocked(pack, state.progress, c.itemId, c.versionId),
  );

  return {
    missingFields,
    citationCount: draft.citations.length,
    hasInvalidOrLockedCitation,
    isStructurallyComplete:
      missingFields.length === 0 &&
      draft.citations.length > 0 &&
      !hasInvalidOrLockedCitation,
  };
}

export function setReportStep(
  state: InvestigationWorkbenchState,
  step: ReportWorkflowStep,
): InvestigationWorkbenchState {
  return {
    ...state,
    closingReport: {
      ...state.closingReport,
      step,
      citationNotice: null,
    },
  };
}

export function setReportDeathNature(
  state: InvestigationWorkbenchState,
  deathNature: DeathNatureChoice | null,
): InvestigationWorkbenchState {
  return {
    ...state,
    closingReport: {
      ...state.closingReport,
      draft: {
        ...state.closingReport.draft,
        deathNature,
      },
      lastInsufficient: null,
    },
  };
}

export type ReportPersonKey = 'ceo' | 'partner' | 'lawyer';

export function setReportPersonField<P extends ReportPersonKey>(
  state: InvestigationWorkbenchState,
  person: P,
  field: keyof InvestigationWorkbenchState['closingReport']['draft'][P],
  value: boolean | null,
): InvestigationWorkbenchState {
  return {
    ...state,
    closingReport: {
      ...state.closingReport,
      draft: {
        ...state.closingReport.draft,
        [person]: {
          ...state.closingReport.draft[person],
          [field]: value,
        },
      },
      lastInsufficient: null,
    },
  };
}

/**
 * Adds a specific unlocked (itemId, versionId) citation to the closing report draft.
 * Strictly refuses locked items, locked versions, forged versions, and exact duplicates.
 */
export function addReportCitation(
  pack: CaseContentPack,
  state: InvestigationWorkbenchState,
  citation: EvidenceCitation,
): InvestigationWorkbenchState {
  if (
    !citation.itemId.trim() ||
    !citation.versionId.trim() ||
    !isVersionUnlocked(pack, state.progress, citation.itemId, citation.versionId)
  ) {
    return {
      ...state,
      closingReport: {
        ...state.closingReport,
        citationNotice: { kind: 'invalid_or_locked', citation },
      },
    };
  }

  const key = versionKey(citation.itemId, citation.versionId);
  const exists = state.closingReport.draft.citations.some(
    (c) => versionKey(c.itemId, c.versionId) === key,
  );
  if (exists) {
    return {
      ...state,
      closingReport: {
        ...state.closingReport,
        citationNotice: { kind: 'duplicate', citation },
      },
    };
  }

  return {
    ...state,
    closingReport: {
      ...state.closingReport,
      draft: {
        ...state.closingReport.draft,
        citations: [
          ...state.closingReport.draft.citations,
          { itemId: citation.itemId, versionId: citation.versionId },
        ],
      },
      citationNotice: { kind: 'added', citation },
      lastInsufficient: null,
    },
  };
}

export function removeReportCitation(
  state: InvestigationWorkbenchState,
  citation: EvidenceCitation,
): InvestigationWorkbenchState {
  const key = versionKey(citation.itemId, citation.versionId);
  return {
    ...state,
    closingReport: {
      ...state.closingReport,
      draft: {
        ...state.closingReport.draft,
        citations: state.closingReport.draft.citations.filter(
          (c) => versionKey(c.itemId, c.versionId) !== key,
        ),
      },
      citationNotice: { kind: 'removed', citation },
      lastInsufficient: null,
    },
  };
}

export function clearReportCitations(
  state: InvestigationWorkbenchState,
): InvestigationWorkbenchState {
  return {
    ...state,
    closingReport: {
      ...state.closingReport,
      draft: {
        ...state.closingReport.draft,
        citations: [],
      },
      citationNotice: null,
      lastInsufficient: null,
    },
  };
}

function buildSubmissionFromDraft(draft: ReportDraftState): ReportSubmission | null {
  if (
    draft.deathNature === null ||
    draft.ceo.hasIntent === null ||
    draft.ceo.committedAttempt === null ||
    draft.ceo.causedDeath === null ||
    draft.partner.isFirstResponder === null ||
    draft.partner.concealedOrAlteredScene === null ||
    draft.partner.causedDeath === null ||
    draft.lawyer.leakedInfo === null ||
    draft.lawyer.knewCriminalIntent === null ||
    draft.lawyer.causedDeath === null
  ) {
    return null;
  }

  return {
    deathNature: draft.deathNature,
    ceo: {
      hasIntent: draft.ceo.hasIntent,
      committedAttempt: draft.ceo.committedAttempt,
      causedDeath: draft.ceo.causedDeath,
    },
    partner: {
      isFirstResponder: draft.partner.isFirstResponder,
      concealedOrAlteredScene: draft.partner.concealedOrAlteredScene,
      causedDeath: draft.partner.causedDeath,
    },
    lawyer: {
      leakedInfo: draft.lawyer.leakedInfo,
      knewCriminalIntent: draft.lawyer.knewCriminalIntent,
      causedDeath: draft.lawyer.causedDeath,
    },
    citations: draft.citations.map((c) => ({ itemId: c.itemId, versionId: c.versionId })),
  };
}

function cloneReportDraft(draft: ReportDraftState): ReportDraftState {
  return {
    deathNature: draft.deathNature,
    ceo: { ...draft.ceo },
    partner: { ...draft.partner },
    lawyer: { ...draft.lawyer },
    citations: draft.citations.map((c) => ({ itemId: c.itemId, versionId: c.versionId })),
  };
}

function cloneNotesState(
  notes: InvestigationWorkbenchState['notes'],
): InvestigationWorkbenchState['notes'] {
  return {
    items: notes.items.map((note) => ({
      ...note,
      citations: note.citations.map((c) => ({ ...c })),
      characterIds: [...note.characterIds],
      relationshipEndpoints: note.relationshipEndpoints
        ? { ...note.relationshipEndpoints }
        : null,
      timelineEventIds: [...note.timelineEventIds],
    })),
    sequence: notes.sequence,
    filters: { ...notes.filters },
    selectedNoteId: notes.selectedNoteId,
    editingNoteId: notes.editingNoteId,
  };
}

function captureSnapshot(
  state: InvestigationWorkbenchState,
  versionNumber: number,
): ClosingReportSnapshot {
  return {
    id: `SNAP-R${versionNumber}`,
    reportVersionNumber: versionNumber,
    progress: {
      ...state.progress,
      unlockedStageIds: [...state.progress.unlockedStageIds],
      unlockedItemIds: [...state.progress.unlockedItemIds],
      unlockedVersionKeys: [...state.progress.unlockedVersionKeys],
      resolvedTriggerIds: [...state.progress.resolvedTriggerIds],
      unlockedHiddenFactIds: [...state.progress.unlockedHiddenFactIds],
      unlockedRelationshipIds: [...state.progress.unlockedRelationshipIds],
      unlockedPortraitAssetIds: [...state.progress.unlockedPortraitAssetIds],
    },
    pinnedItems: state.pinnedItems.map((p) => ({ ...p })),
    readItemIds: [...state.readItemIds],
    readVersionKeys: [...state.readVersionKeys],
    selectedItemId: state.selectedItemId,
    selectedVersionByItem: { ...state.selectedVersionByItem },
    compareVersionByItem: { ...state.compareVersionByItem },
    selectedCharacterId: state.selectedCharacterId,
    relationshipUi: { ...state.relationshipUi },
    timelineUi: {
      filters: { ...state.timelineUi.filters },
      activeEventId: state.timelineUi.activeEventId,
      selectedCompareEventIds: [...state.timelineUi.selectedCompareEventIds],
      expandedHistoryEventIds: [...state.timelineUi.expandedHistoryEventIds],
    },
    notes: cloneNotesState(state.notes),
    partnerInterview: {
      ...state.partnerInterview,
      askedTopicIds: [...state.partnerInterview.askedTopicIds],
    },
    lawyerInterview: {
      ...state.lawyerInterview,
      askedTopicIds: [...state.lawyerInterview.askedTopicIds],
    },
    ceoInterview: {
      ...state.ceoInterview,
      askedTopicIds: [...state.ceoInterview.askedTopicIds],
    },
    deathTimingReviewRequested: state.deathTimingReviewRequested,
    reportDraft: cloneReportDraft(state.closingReport.draft),
    hintsRevealedTierByTrigger: { ...state.guidance.hints.revealedTierByTrigger },
  };
}

/**
 * Submits the closing report using evaluateCaseReport() as the single evaluator.
 * Always captures a pre-submission session snapshot and appends a versioned history record.
 * Insufficient submissions NEVER record a formal ending.
 */
export function submitClosingReport(
  pack: CaseContentPack,
  state: InvestigationWorkbenchState,
): InvestigationWorkbenchState {
  const submission = buildSubmissionFromDraft(state.closingReport.draft);
  if (!submission) {
    return {
      ...state,
      closingReport: {
        ...state.closingReport,
        step: 'check',
      },
    };
  }

  const nextVersionNumber = state.closingReport.historySequence + 1;
  const snapshot = captureSnapshot(state, nextVersionNumber);
  const evaluation = evaluateCaseReport(pack, state.progress, submission);

  const nextSnapshots: Record<string, ClosingReportSnapshot> = {
    ...state.closingReport.snapshots,
    [snapshot.id]: snapshot,
  };

  if (evaluation.status === 'insufficient') {
    const entry: ReportHistoryEntry = {
      versionNumber: nextVersionNumber,
      snapshotId: snapshot.id,
      submission,
      outcome: {
        status: 'insufficient',
        reasons: evaluation.reasons,
      },
    };
    return {
      ...state,
      closingReport: {
        ...state.closingReport,
        historySequence: nextVersionNumber,
        snapshots: nextSnapshots,
        history: [...state.closingReport.history, entry],
        lastInsufficient: {
          reasons: evaluation.reasons,
          feedback: evaluation.feedback,
          reportVersionNumber: nextVersionNumber,
        },
        activeEnding: null,
        step: 'preview',
      },
    };
  }

  const entry: ReportHistoryEntry = {
    versionNumber: nextVersionNumber,
    snapshotId: snapshot.id,
    submission,
    outcome: {
      status: 'ending_reached',
      endingId: evaluation.ending.id,
      endingKind: evaluation.ending.kind,
      endingTitle: evaluation.ending.title,
      endingInternalName: evaluation.ending.internalName,
      matchedPathId: evaluation.matchedPathId,
    },
  };

  const dynamicFeedback =
    evaluation.ending.kind === 'false'
      ? buildDynamicFalseEndingFeedback(
          pack,
          state.progress,
          state.readVersionKeys,
          evaluation.ending,
          submission,
        )
      : undefined;

  return {
    ...state,
    closingReport: {
      ...state.closingReport,
      historySequence: nextVersionNumber,
      snapshots: nextSnapshots,
      history: [...state.closingReport.history, entry],
      lastInsufficient: null,
      activeEnding: {
        endingId: evaluation.ending.id,
        endingKind: evaluation.ending.kind,
        reportVersionNumber: nextVersionNumber,
        snapshotId: snapshot.id,
        matchedPathId: evaluation.matchedPathId,
        resolvedSummary: dynamicFeedback
          ? dynamicFeedback.summary
          : evaluation.resolvedSummary,
        resolvedNarrative: dynamicFeedback
          ? dynamicFeedback.narrative
          : evaluation.resolvedNarrative,
        dynamicFeedback,
        submission,
      },
    },
  };
}

/**
 * Returns from an ending view back to the exact pre-submission snapshot.
 * Strictly preserves all previously unlocked evidence, investigation progress,
 * report draft, and full report version history.
 */
export function returnToPreSubmissionSnapshot(
  state: InvestigationWorkbenchState,
  snapshotId?: string,
  targetView: 'evidence' | 'timeline' | 'report' = 'evidence',
): InvestigationWorkbenchState {
  const targetSnapId = snapshotId ?? state.closingReport.activeEnding?.snapshotId;
  const snapshot = targetSnapId ? state.closingReport.snapshots[targetSnapId] : undefined;
  const targetMobileTab =
    targetView === 'report'
      ? 'report'
      : targetView === 'timeline'
        ? 'timeline'
        : 'reader';

  if (!snapshot) {
    return {
      ...state,
      viewMode: targetView,
      mobileTab: targetMobileTab,
      closingReport: {
        ...state.closingReport,
        activeEnding: null,
        step: 'fill',
      },
    };
  }

  return {
    ...state,
    progress: snapshot.progress,
    pinnedItems: snapshot.pinnedItems,
    readItemIds: snapshot.readItemIds,
    readVersionKeys: snapshot.readVersionKeys,
    selectedItemId: snapshot.selectedItemId,
    selectedVersionByItem: snapshot.selectedVersionByItem,
    compareVersionByItem: snapshot.compareVersionByItem,
    selectedCharacterId: snapshot.selectedCharacterId,
    relationshipUi: snapshot.relationshipUi,
    timelineUi: snapshot.timelineUi,
    notes: cloneNotesState(snapshot.notes),
    partnerInterview: snapshot.partnerInterview,
    lawyerInterview: snapshot.lawyerInterview,
    ceoInterview: snapshot.ceoInterview,
    deathTimingReviewRequested: snapshot.deathTimingReviewRequested,
    viewMode: targetView,
    mobileTab: targetMobileTab,
    pinNotice: null,
    guidance: {
      ...state.guidance,
      hints: {
        ...state.guidance.hints,
        panelOpen: false,
        activeTriggerId: null,
        revealedTierByTrigger: { ...snapshot.hintsRevealedTierByTrigger },
      },
    },
    closingReport: {
      ...state.closingReport,
      activeEnding: null,
      draft: cloneReportDraft(snapshot.reportDraft),
      step: 'fill',
      citationNotice: null,
    },
  };
}

export function clearClosingReportInsufficientNotice(
  state: InvestigationWorkbenchState,
): InvestigationWorkbenchState {
  if (!state.closingReport.lastInsufficient) return state;
  return {
    ...state,
    closingReport: {
      ...state.closingReport,
      lastInsufficient: null,
    },
  };
}

/**
 * Opens the closing report draft view from anywhere in the workbench without resetting state.
 */
export function openClosingReport(
  state: InvestigationWorkbenchState,
): InvestigationWorkbenchState {
  return {
    ...state,
    viewMode: 'report',
    mobileTab: 'report',
  };
}
