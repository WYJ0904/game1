import {
  CASE_001_CEO_INTERVIEW_NODES,
  CASE_001_LAWYER_INTERVIEW_NODES,
  CASE_001_PARTNER_INTERVIEW_NODES,
  INITIAL_CEO_INTERVIEW_TOPIC_ID,
  INITIAL_LAWYER_INTERVIEW_TOPIC_ID,
  INITIAL_PARTNER_INTERVIEW_TOPIC_ID,
  createInitialCaseProgress,
  versionKey,
} from '@/content';
import type {
  CaseContentPack,
  CaseProgressState,
  CeoInterviewTopicId,
  DeductionPropositionId,
  EvidenceCitation,
  EvidenceItemId,
  EvidenceVersionId,
  LawyerInterviewTopicId,
  PartnerInterviewTopicId,
} from '@/content';
import type { CharacterId, EvidencePackageId } from '@/content/schema';
import { submitFormalDeduction } from '@/modules/deduction';
import {
  completeTutorial,
  createInitialGuidanceState,
  goToTutorialStep,
  markTutorialStepObserved,
  maybeStartTutorialForNewSession,
  reconcileHintsForProgress,
  replayTutorial,
  requestNextHintTier,
  resetGuidanceForCaseRestart,
  selectHintTarget,
  setHintsEnabled,
  setHintsPanelOpen,
  skipTutorial,
} from '@/modules/guidance';
import type { TriggerId } from '@/content/schema';
import { createInitialClosingReportState } from './closingReport';
import { createInitialNotesState, pruneNotesForProgress } from './notes';
import { createInitialTimelineFilters, type TimelineFilterState } from './timeline';
import {
  getVisibleCeoInterviewNodes,
  getVisibleEvidenceItems,
  getVisibleEvidenceItemDetail,
  getVisibleLawyerInterviewNodes,
  getVisiblePartnerInterviewNodes,
  isCeoInterviewNodeUnlocked,
  isItemUnlocked,
  isLawyerInterviewNodeUnlocked,
  isPartnerInterviewNodeUnlocked,
  isRobinAlternatePortraitUnlocked,
  isVersionUnlocked,
} from './selectors';
import type {
  CeoInterviewUiState,
  CharacterSubViewMode,
  InvestigationWorkbenchState,
  LawyerInterviewUiState,
  PartnerInterviewUiState,
  PartnerPortraitVariant,
  PinActionResult,
  RelationshipUiState,
  Task05DeductionBridge,
  TimelineUiState,
  WorkbenchCategoryFilter,
  WorkbenchMobileTab,
  WorkbenchViewMode,
} from './types';

export const MAX_PINNED_EVIDENCE = 2;
export const MAX_TIMELINE_COMPARE = 2;

export function createInitialRelationshipUiState(): RelationshipUiState {
  return {
    subView: 'graph',
    selectedRelationshipId: null,
  };
}

function recordReadVersion(
  readVersionKeys: readonly string[],
  readItemIds: readonly EvidenceItemId[],
  itemId: EvidenceItemId,
  versionId: EvidenceVersionId | null | undefined,
): {
  readonly readVersionKeys: readonly string[];
  readonly readItemIds: readonly EvidenceItemId[];
} {
  if (!versionId) {
    return { readVersionKeys, readItemIds };
  }
  const key = versionKey(itemId, versionId);
  const nextKeys = readVersionKeys.includes(key)
    ? readVersionKeys
    : [...readVersionKeys, key];
  const nextItems = readItemIds.includes(itemId) ? readItemIds : [...readItemIds, itemId];
  return {
    readVersionKeys: nextKeys,
    readItemIds: nextItems,
  };
}

function deriveReadItemIdsFromVersionKeys(
  readVersionKeys: readonly string[],
): readonly EvidenceItemId[] {
  const ids: EvidenceItemId[] = [];
  for (const key of readVersionKeys) {
    const sep = key.indexOf('@');
    if (sep <= 0) continue;
    const itemId = key.slice(0, sep);
    if (!ids.includes(itemId)) ids.push(itemId);
  }
  return ids;
}

export function createInitialTimelineUiState(): TimelineUiState {
  return {
    filters: createInitialTimelineFilters(),
    activeEventId: null,
    selectedCompareEventIds: [],
    expandedHistoryEventIds: [],
  };
}

function createInitialPartnerInterviewState(
  progress: CaseProgressState,
): PartnerInterviewUiState {
  const hasT05 = progress.resolvedTriggerIds.includes('T05');
  const hasT02 = progress.resolvedTriggerIds.includes('T02');
  const hasPrivatePortrait = isRobinAlternatePortraitUnlocked(progress);
  if (hasT05) {
    return {
      activeTopicId: 'PI-T05-DRUG-CONFESSION',
      askedTopicIds: [
        INITIAL_PARTNER_INTERVIEW_TOPIC_ID,
        'PI-T02-VISIT',
        'PI-T05-DRUG-CONFESSION',
      ],
      portraitVariant: hasPrivatePortrait ? 'private' : 'public',
    };
  }
  if (hasT02) {
    return {
      activeTopicId: 'PI-T02-VISIT',
      askedTopicIds: [INITIAL_PARTNER_INTERVIEW_TOPIC_ID, 'PI-T02-VISIT'],
      portraitVariant: hasPrivatePortrait ? 'private' : 'public',
    };
  }
  return {
    activeTopicId: INITIAL_PARTNER_INTERVIEW_TOPIC_ID,
    askedTopicIds: [INITIAL_PARTNER_INTERVIEW_TOPIC_ID],
    portraitVariant: 'public',
  };
}

function createInitialLawyerInterviewState(
  progress: CaseProgressState,
): LawyerInterviewUiState {
  const hasT06 = progress.resolvedTriggerIds.includes('T06');
  if (hasT06) {
    return {
      activeTopicId: 'LI-T06-PAST-CASE',
      askedTopicIds: [INITIAL_LAWYER_INTERVIEW_TOPIC_ID, 'LI-T06-PAST-CASE'],
    };
  }
  return {
    activeTopicId: INITIAL_LAWYER_INTERVIEW_TOPIC_ID,
    askedTopicIds: [INITIAL_LAWYER_INTERVIEW_TOPIC_ID],
  };
}

function createInitialCeoInterviewState(
  progress: CaseProgressState,
): CeoInterviewUiState {
  const hasT07 = progress.resolvedTriggerIds.includes('T07');
  if (hasT07) {
    return {
      activeTopicId: 'CI-T07-CONFESS',
      askedTopicIds: [INITIAL_CEO_INTERVIEW_TOPIC_ID, 'CI-T07-CONFESS'],
    };
  }
  return {
    activeTopicId: INITIAL_CEO_INTERVIEW_TOPIC_ID,
    askedTopicIds: [INITIAL_CEO_INTERVIEW_TOPIC_ID],
  };
}

export function createInitialWorkbenchState(
  pack: CaseContentPack,
  initialProgress?: CaseProgressState,
): InvestigationWorkbenchState {
  const progress = initialProgress ?? createInitialCaseProgress(pack);
  const visibleItems = getVisibleEvidenceItems(pack, progress);
  const firstItem = visibleItems[0] ?? null;
  const firstDetail = firstItem
    ? getVisibleEvidenceItemDetail(pack, progress, firstItem.id)
    : null;
  const firstVersionId = firstDetail?.versions[0]?.versionId ?? null;
  const firstCharacterId = pack.characters[0]?.id ?? null;

  return {
    progress,
    selectedItemId: firstDetail ? firstDetail.item.id : null,
    selectedVersionByItem:
      firstDetail && firstVersionId ? { [firstDetail.item.id]: firstVersionId } : {},
    compareVersionByItem: {},
    readItemIds: firstDetail && firstVersionId ? [firstDetail.item.id] : [],
    readVersionKeys:
      firstDetail && firstVersionId
        ? [versionKey(firstDetail.item.id, firstVersionId)]
        : [],
    pinnedItems: [],
    pinSequence: 0,
    categoryFilter: 'all',
    activePackageId: 'all',
    viewMode: 'evidence',
    selectedCharacterId: firstCharacterId,
    relationshipUi: createInitialRelationshipUiState(),
    notes: createInitialNotesState(),
    readerScrollByItem: {},
    mobileTab: 'reader',
    pinNotice: null,
    selectedPropositionId: null,
    deductionFeedback: null,
    deductionSequence: 0,
    openingDismissed: progress.resolvedTriggerIds.length > 0,
    openingBeat: 0,
    partnerInterview: createInitialPartnerInterviewState(progress),
    lawyerInterview: createInitialLawyerInterviewState(progress),
    ceoInterview: createInitialCeoInterviewState(progress),
    deathTimingReviewRequested: false,
    timelineUi: createInitialTimelineUiState(),
    closingReport: createInitialClosingReportState(),
    guidance: createInitialGuidanceState(),
  };
}

export function selectEvidenceItem(
  pack: CaseContentPack,
  state: InvestigationWorkbenchState,
  itemId: EvidenceItemId,
  versionId?: EvidenceVersionId,
): InvestigationWorkbenchState {
  const detail = getVisibleEvidenceItemDetail(pack, state.progress, itemId);
  if (!detail) return state;

  const targetVersionId =
    versionId && detail.versions.some((v) => v.versionId === versionId)
      ? versionId
      : (state.selectedVersionByItem[itemId] ?? detail.versions[0]?.versionId);

  const readUpdate = recordReadVersion(
    state.readVersionKeys,
    state.readItemIds,
    itemId,
    targetVersionId,
  );

  let nextGuidance = markTutorialStepObserved(state.guidance, 'open_archive');
  if (itemId.startsWith('E03-')) {
    nextGuidance = markTutorialStepObserved(nextGuidance, 'inspect_cctv');
  }

  return {
    ...state,
    selectedItemId: itemId,
    selectedVersionByItem: targetVersionId
      ? { ...state.selectedVersionByItem, [itemId]: targetVersionId }
      : state.selectedVersionByItem,
    readItemIds: readUpdate.readItemIds,
    readVersionKeys: readUpdate.readVersionKeys,
    viewMode: 'evidence',
    mobileTab: 'reader',
    pinNotice: null,
    guidance: nextGuidance,
  };
}

/**
 * Switches the active reading version for an item.
 * Records exact (itemId@versionId) reading state without marking other versions read.
 * Strictly leaves pinnedItems untouched so pinned citations remain stable.
 */
export function selectEvidenceVersion(
  pack: CaseContentPack,
  state: InvestigationWorkbenchState,
  itemId: EvidenceItemId,
  versionId: EvidenceVersionId,
): InvestigationWorkbenchState {
  if (!isVersionUnlocked(pack, state.progress, itemId, versionId)) return state;
  const existingCompare = state.compareVersionByItem[itemId];
  const readUpdate = recordReadVersion(
    state.readVersionKeys,
    state.readItemIds,
    itemId,
    versionId,
  );
  return {
    ...state,
    selectedVersionByItem: {
      ...state.selectedVersionByItem,
      [itemId]: versionId,
    },
    compareVersionByItem:
      existingCompare === versionId
        ? { ...state.compareVersionByItem, [itemId]: null }
        : state.compareVersionByItem,
    readItemIds: readUpdate.readItemIds,
    readVersionKeys: readUpdate.readVersionKeys,
    pinNotice: null,
  };
}

export function setCompareVersion(
  pack: CaseContentPack,
  state: InvestigationWorkbenchState,
  itemId: EvidenceItemId,
  compareVersionId: EvidenceVersionId | null,
): InvestigationWorkbenchState {
  if (compareVersionId === null) {
    return {
      ...state,
      compareVersionByItem: {
        ...state.compareVersionByItem,
        [itemId]: null,
      },
    };
  }
  if (!isVersionUnlocked(pack, state.progress, itemId, compareVersionId)) return state;
  const activeVersionId = state.selectedVersionByItem[itemId];
  if (activeVersionId === compareVersionId) return state;

  const readUpdate = recordReadVersion(
    state.readVersionKeys,
    state.readItemIds,
    itemId,
    compareVersionId,
  );

  return {
    ...state,
    compareVersionByItem: {
      ...state.compareVersionByItem,
      [itemId]: compareVersionId,
    },
    readItemIds: readUpdate.readItemIds,
    readVersionKeys: readUpdate.readVersionKeys,
  };
}

/**
 * Pins or unpins an exact (itemId, versionId) pair.
 * Refuses locked items or versions and never silently overwrites another pinned version.
 */
export function togglePinEvidence(
  pack: CaseContentPack,
  state: InvestigationWorkbenchState,
  itemId: EvidenceItemId,
  versionId: EvidenceVersionId,
): PinActionResult {
  if (!isItemUnlocked(pack, state.progress, itemId)) {
    return {
      status: 'locked',
      state: { ...state, pinNotice: { kind: 'locked', itemId } },
    };
  }
  if (!isVersionUnlocked(pack, state.progress, itemId, versionId)) {
    return {
      status: 'locked',
      state: {
        ...state,
        pinNotice: { kind: 'locked', itemId, candidateVersionId: versionId },
      },
    };
  }

  const exactMatchIndex = state.pinnedItems.findIndex(
    (entry) => entry.itemId === itemId && entry.versionId === versionId,
  );
  if (exactMatchIndex >= 0) {
    return {
      status: 'unpinned',
      state: {
        ...state,
        pinnedItems: state.pinnedItems.filter((_, idx) => idx !== exactMatchIndex),
        pinNotice: null,
      },
    };
  }

  const sameItemPin = state.pinnedItems.find((entry) => entry.itemId === itemId);
  if (sameItemPin) {
    return {
      status: 'same_item_other_version',
      state: {
        ...state,
        pinNotice: {
          kind: 'same_item_other_version',
          itemId,
          pinnedVersionId: sameItemPin.versionId,
          candidateVersionId: versionId,
        },
      },
    };
  }

  if (state.pinnedItems.length >= MAX_PINNED_EVIDENCE) {
    return {
      status: 'full',
      state: { ...state, pinNotice: { kind: 'full' } },
    };
  }

  const nextOrder = state.pinSequence + 1;
  const nextPinned = [
    ...state.pinnedItems,
    { itemId, versionId, pinnedAtOrder: nextOrder },
  ];
  let nextGuidance = markTutorialStepObserved(state.guidance, 'pin_version');
  if (nextPinned.length >= MAX_PINNED_EVIDENCE) {
    nextGuidance = markTutorialStepObserved(nextGuidance, 'compare_two');
  }
  return {
    status: 'pinned',
    state: {
      ...state,
      pinSequence: nextOrder,
      pinnedItems: nextPinned,
      pinNotice: null,
      guidance: nextGuidance,
    },
  };
}

/**
 * Explicit user action to replace a pinned version of the same evidence item.
 */
export function replacePinnedVersion(
  pack: CaseContentPack,
  state: InvestigationWorkbenchState,
  itemId: EvidenceItemId,
  versionId: EvidenceVersionId,
): PinActionResult {
  if (!isVersionUnlocked(pack, state.progress, itemId, versionId)) {
    return {
      status: 'locked',
      state: {
        ...state,
        pinNotice: { kind: 'locked', itemId, candidateVersionId: versionId },
      },
    };
  }
  const exists = state.pinnedItems.some((entry) => entry.itemId === itemId);
  if (!exists) {
    return togglePinEvidence(pack, state, itemId, versionId);
  }
  const nextOrder = state.pinSequence + 1;
  return {
    status: 'replaced',
    state: {
      ...state,
      pinSequence: nextOrder,
      pinnedItems: state.pinnedItems.map((entry) =>
        entry.itemId === itemId ? { itemId, versionId, pinnedAtOrder: nextOrder } : entry,
      ),
      pinNotice: null,
    },
  };
}

export function removePinnedEvidence(
  state: InvestigationWorkbenchState,
  itemId: EvidenceItemId,
  versionId?: EvidenceVersionId,
): InvestigationWorkbenchState {
  return {
    ...state,
    pinnedItems: state.pinnedItems.filter((entry) => {
      if (entry.itemId !== itemId) return true;
      if (versionId !== undefined) return entry.versionId !== versionId;
      return false;
    }),
    pinNotice: null,
  };
}

export function clearPinnedEvidence(
  state: InvestigationWorkbenchState,
): InvestigationWorkbenchState {
  return {
    ...state,
    pinnedItems: [],
    pinNotice: null,
  };
}

export function locatePinnedEvidence(
  pack: CaseContentPack,
  state: InvestigationWorkbenchState,
  citation: EvidenceCitation,
): InvestigationWorkbenchState {
  if (!isVersionUnlocked(pack, state.progress, citation.itemId, citation.versionId)) {
    return {
      ...state,
      pinNotice: {
        kind: 'locked',
        itemId: citation.itemId,
        candidateVersionId: citation.versionId,
      },
    };
  }
  return selectEvidenceItem(pack, state, citation.itemId, citation.versionId);
}

export function setCategoryFilter(
  state: InvestigationWorkbenchState,
  categoryFilter: WorkbenchCategoryFilter,
): InvestigationWorkbenchState {
  return { ...state, categoryFilter };
}

export function setPackageFilter(
  state: InvestigationWorkbenchState,
  activePackageId: EvidencePackageId | 'all',
): InvestigationWorkbenchState {
  return { ...state, activePackageId };
}

export function resetArchiveFilters(
  state: InvestigationWorkbenchState,
): InvestigationWorkbenchState {
  return { ...state, activePackageId: 'all', categoryFilter: 'all' };
}

export function setViewMode(
  state: InvestigationWorkbenchState,
  viewMode: WorkbenchViewMode,
): InvestigationWorkbenchState {
  const mobileTab: WorkbenchMobileTab =
    viewMode === 'characters'
      ? 'characters'
      : viewMode === 'timeline'
        ? 'timeline'
        : viewMode === 'notes'
          ? 'notes'
          : viewMode === 'report'
            ? 'report'
            : 'reader';
  return {
    ...state,
    viewMode,
    mobileTab,
  };
}

export function selectCharacter(
  state: InvestigationWorkbenchState,
  characterId: CharacterId,
): InvestigationWorkbenchState {
  return {
    ...state,
    selectedCharacterId: characterId,
    viewMode: 'characters',
    mobileTab: 'characters',
  };
}

export function setCharacterSubView(
  state: InvestigationWorkbenchState,
  subView: CharacterSubViewMode,
): InvestigationWorkbenchState {
  return {
    ...state,
    relationshipUi: {
      ...state.relationshipUi,
      subView,
    },
  };
}

export function selectRelationship(
  state: InvestigationWorkbenchState,
  relationshipId: string | null,
): InvestigationWorkbenchState {
  return {
    ...state,
    relationshipUi: {
      ...state.relationshipUi,
      selectedRelationshipId: relationshipId,
    },
  };
}

export function setMobileTab(
  state: InvestigationWorkbenchState,
  mobileTab: WorkbenchMobileTab,
): InvestigationWorkbenchState {
  const viewMode: WorkbenchViewMode =
    mobileTab === 'characters'
      ? 'characters'
      : mobileTab === 'timeline'
        ? 'timeline'
        : mobileTab === 'notes'
          ? 'notes'
          : mobileTab === 'report'
            ? 'report'
            : 'evidence';
  return { ...state, mobileTab, viewMode };
}

export function setTimelineFilters(
  state: InvestigationWorkbenchState,
  patch: Partial<TimelineFilterState>,
): InvestigationWorkbenchState {
  return {
    ...state,
    timelineUi: {
      ...state.timelineUi,
      filters: {
        ...state.timelineUi.filters,
        ...patch,
      },
    },
  };
}

export function resetTimelineFilters(
  state: InvestigationWorkbenchState,
): InvestigationWorkbenchState {
  return {
    ...state,
    timelineUi: {
      ...state.timelineUi,
      filters: createInitialTimelineFilters(),
    },
  };
}

export function selectTimelineEvent(
  state: InvestigationWorkbenchState,
  eventId: string | null,
): InvestigationWorkbenchState {
  return {
    ...state,
    timelineUi: {
      ...state.timelineUi,
      activeEventId: eventId,
    },
  };
}

export function toggleTimelineHistoryEvent(
  state: InvestigationWorkbenchState,
  eventId: string,
): InvestigationWorkbenchState {
  const expanded = state.timelineUi.expandedHistoryEventIds;
  const exists = expanded.includes(eventId);
  return {
    ...state,
    timelineUi: {
      ...state.timelineUi,
      expandedHistoryEventIds: exists
        ? expanded.filter((id) => id !== eventId)
        : [...expanded, eventId],
    },
  };
}

export function toggleTimelineCompareEvent(
  state: InvestigationWorkbenchState,
  eventId: string,
): InvestigationWorkbenchState {
  const current = state.timelineUi.selectedCompareEventIds;
  if (current.includes(eventId)) {
    return {
      ...state,
      timelineUi: {
        ...state.timelineUi,
        selectedCompareEventIds: current.filter((id) => id !== eventId),
      },
    };
  }
  const next =
    current.length >= MAX_TIMELINE_COMPARE
      ? [...current.slice(1), eventId]
      : [...current, eventId];
  return {
    ...state,
    timelineUi: {
      ...state.timelineUi,
      selectedCompareEventIds: next,
    },
  };
}

export function clearTimelineCompareEvents(
  state: InvestigationWorkbenchState,
): InvestigationWorkbenchState {
  return {
    ...state,
    timelineUi: {
      ...state.timelineUi,
      selectedCompareEventIds: [],
    },
  };
}

export function returnToArchiveList(
  state: InvestigationWorkbenchState,
): InvestigationWorkbenchState {
  return {
    ...state,
    viewMode: 'evidence',
    mobileTab: 'records',
  };
}

export function saveReaderScrollPosition(
  state: InvestigationWorkbenchState,
  itemId: EvidenceItemId,
  scrollTop: number,
): InvestigationWorkbenchState {
  const normalized = Math.max(0, Math.round(scrollTop));
  if (state.readerScrollByItem[itemId] === normalized) return state;
  return {
    ...state,
    readerScrollByItem: {
      ...state.readerScrollByItem,
      [itemId]: normalized,
    },
  };
}

export function setDeductionProposition(
  state: InvestigationWorkbenchState,
  selectedPropositionId: DeductionPropositionId | null,
): InvestigationWorkbenchState {
  if (state.selectedPropositionId === selectedPropositionId) return state;
  const nextGuidance =
    selectedPropositionId !== null
      ? markTutorialStepObserved(state.guidance, 'select_proposition_submit')
      : state.guidance;
  return {
    ...state,
    selectedPropositionId,
    guidance: nextGuidance,
    deductionFeedback:
      state.deductionFeedback?.status === 'need_proposition' ||
      state.deductionFeedback?.status === 'proposition_mismatch'
        ? null
        : state.deductionFeedback,
  };
}

export function clearDeductionFeedback(
  state: InvestigationWorkbenchState,
): InvestigationWorkbenchState {
  if (state.deductionFeedback === null) return state;
  return {
    ...state,
    deductionFeedback: null,
  };
}

export const OPENING_BEAT_COUNT = 3;

export function setOpeningBeat(
  state: InvestigationWorkbenchState,
  beat: number,
): InvestigationWorkbenchState {
  const clamped = Math.max(0, Math.min(OPENING_BEAT_COUNT - 1, beat));
  if (state.openingBeat === clamped) return state;
  return {
    ...state,
    openingBeat: clamped,
  };
}

export function dismissOpening(
  state: InvestigationWorkbenchState,
): InvestigationWorkbenchState {
  if (state.openingDismissed) return state;
  return {
    ...state,
    openingDismissed: true,
    guidance: maybeStartTutorialForNewSession(state.guidance),
  };
}

export function replayOpening(
  state: InvestigationWorkbenchState,
): InvestigationWorkbenchState {
  return {
    ...state,
    openingDismissed: false,
    openingBeat: 0,
  };
}

/**
 * Selects a fixed-script branching topic in the E04 Partner Interview.
 * Strictly ignores locked or unreachable topics.
 */
export function selectPartnerInterviewTopic(
  state: InvestigationWorkbenchState,
  topicId: PartnerInterviewTopicId,
): InvestigationWorkbenchState {
  const visibleNodes = getVisiblePartnerInterviewNodes(
    state.progress,
    state.partnerInterview.askedTopicIds,
  );
  if (!visibleNodes.some((node) => node.id === topicId)) return state;

  const alreadyAsked = state.partnerInterview.askedTopicIds.includes(topicId);
  const nextAsked = alreadyAsked
    ? state.partnerInterview.askedTopicIds
    : [...state.partnerInterview.askedTopicIds, topicId];

  return {
    ...state,
    partnerInterview: {
      ...state.partnerInterview,
      activeTopicId: topicId,
      askedTopicIds: nextAsked,
    },
  };
}

/**
 * Selects a fixed-script branching topic in the E07-B Lawyer Interview (Elliot Shaw).
 * Strictly ignores locked or unreachable topics.
 */
export function selectLawyerInterviewTopic(
  state: InvestigationWorkbenchState,
  topicId: LawyerInterviewTopicId,
): InvestigationWorkbenchState {
  const visibleNodes = getVisibleLawyerInterviewNodes(
    state.progress,
    state.lawyerInterview.askedTopicIds,
  );
  if (!visibleNodes.some((node) => node.id === topicId)) return state;

  const alreadyAsked = state.lawyerInterview.askedTopicIds.includes(topicId);
  const nextAsked = alreadyAsked
    ? state.lawyerInterview.askedTopicIds
    : [...state.lawyerInterview.askedTopicIds, topicId];

  return {
    ...state,
    lawyerInterview: {
      activeTopicId: topicId,
      askedTopicIds: nextAsked,
    },
  };
}

/**
 * Selects a fixed-script branching topic in the E10-C CEO Interview (Daniel Reed).
 * Strictly ignores locked or unreachable confession nodes before T07 resolves.
 */
export function selectCeoInterviewTopic(
  state: InvestigationWorkbenchState,
  topicId: CeoInterviewTopicId,
): InvestigationWorkbenchState {
  const visibleNodes = getVisibleCeoInterviewNodes(
    state.progress,
    state.ceoInterview.askedTopicIds,
  );
  if (!visibleNodes.some((node) => node.id === topicId)) return state;

  const alreadyAsked = state.ceoInterview.askedTopicIds.includes(topicId);
  const nextAsked = alreadyAsked
    ? state.ceoInterview.askedTopicIds
    : [...state.ceoInterview.askedTopicIds, topicId];

  return {
    ...state,
    ceoInterview: {
      activeTopicId: topicId,
      askedTopicIds: nextAsked,
    },
  };
}

/**
 * Toggles Robin Hale's displayed portrait in the E04 interview stage.
 * Strictly refuses 'private' before ASSET-CHAR-ROBIN-PRIVATE unlocks via T02.
 */
export function setPartnerPortraitVariant(
  state: InvestigationWorkbenchState,
  portraitVariant: PartnerPortraitVariant,
): InvestigationWorkbenchState {
  if (
    portraitVariant === 'private' &&
    !isRobinAlternatePortraitUnlocked(state.progress)
  ) {
    return state;
  }
  if (state.partnerInterview.portraitVariant === portraitVariant) return state;
  return {
    ...state,
    partnerInterview: {
      ...state.partnerInterview,
      portraitVariant,
    },
  };
}

/**
 * Player-initiated supplemental death-timing forensic review request on E02-A.
 * Strictly gated on T05 resolution and E02-A@v2 unlock; selects E02-A@v2 and
 * enables side-by-side comparison with the preliminary v1 summary.
 */
export function requestDeathTimingReview(
  pack: CaseContentPack,
  state: InvestigationWorkbenchState,
): InvestigationWorkbenchState {
  if (
    !state.progress.resolvedTriggerIds.includes('T05') ||
    !isVersionUnlocked(pack, state.progress, 'E02-A', 'v2')
  ) {
    return state;
  }

  const withItem = selectEvidenceItem(pack, state, 'E02-A', 'v2');
  const withCompare = setCompareVersion(pack, withItem, 'E02-A', 'v1');
  return {
    ...withCompare,
    deathTimingReviewRequested: true,
  };
}

/**
 * Atomic, pure state transition for Task 05+ when formal trigger evaluations unlock
 * new stages, evidence items, versions, hidden facts, relationships, or portraits.
 *
 * Preserves valid pinned citations, reading scroll positions, and current selection;
 * automatically prunes any references that are no longer unlocked/valid.
 */
export function applyCaseProgressUpdate(
  pack: CaseContentPack,
  state: InvestigationWorkbenchState,
  nextProgress: CaseProgressState,
): InvestigationWorkbenchState {
  const visibleItems = getVisibleEvidenceItems(pack, nextProgress);
  const visibleItemById = new Map(visibleItems.map((item) => [item.id, item]));

  const retainedPins = state.pinnedItems.filter((pin) =>
    isVersionUnlocked(pack, nextProgress, pin.itemId, pin.versionId),
  );

  const unlockedVersionSet = new Set(nextProgress.unlockedVersionKeys);
  const retainedReadVersionKeys = state.readVersionKeys.filter((key) =>
    unlockedVersionSet.has(key),
  );
  const retainedReadItemIds = deriveReadItemIdsFromVersionKeys(retainedReadVersionKeys);

  const retainedSelectedVersionByItem: Record<EvidenceItemId, EvidenceVersionId> = {};
  for (const [itemId, versionId] of Object.entries(state.selectedVersionByItem)) {
    const visibleItem = visibleItemById.get(itemId);
    if (!visibleItem) continue;
    if (visibleItem.versions.some((v) => v.versionId === versionId)) {
      retainedSelectedVersionByItem[itemId] = versionId;
    } else if (visibleItem.versions[0]) {
      retainedSelectedVersionByItem[itemId] = visibleItem.versions[0].versionId;
    }
  }

  const retainedCompareVersionByItem: Record<EvidenceItemId, EvidenceVersionId | null> =
    {};
  for (const [itemId, compareVersionId] of Object.entries(state.compareVersionByItem)) {
    if (!compareVersionId) continue;
    const visibleItem = visibleItemById.get(itemId);
    if (!visibleItem) continue;
    const activeVersionId = retainedSelectedVersionByItem[itemId];
    if (
      compareVersionId !== activeVersionId &&
      visibleItem.versions.some((v) => v.versionId === compareVersionId)
    ) {
      retainedCompareVersionByItem[itemId] = compareVersionId;
    }
  }

  const retainedScrollByItem: Record<EvidenceItemId, number> = {};
  for (const [itemId, scrollTop] of Object.entries(state.readerScrollByItem)) {
    if (visibleItemById.has(itemId)) {
      retainedScrollByItem[itemId] = scrollTop;
    }
  }

  const currentStillValid =
    state.selectedItemId !== null && visibleItemById.has(state.selectedItemId);
  const fallbackItem = visibleItems[0] ?? null;
  const nextSelectedItemId = currentStillValid
    ? state.selectedItemId
    : (fallbackItem?.id ?? null);

  if (
    nextSelectedItemId &&
    !retainedSelectedVersionByItem[nextSelectedItemId] &&
    visibleItemById.get(nextSelectedItemId)?.versions[0]
  ) {
    retainedSelectedVersionByItem[nextSelectedItemId] =
      visibleItemById.get(nextSelectedItemId)!.versions[0]!.versionId;
  }

  const characterStillValid =
    state.selectedCharacterId !== null &&
    pack.characters.some((c) => c.id === state.selectedCharacterId);
  const nextCharacterId = characterStillValid
    ? state.selectedCharacterId
    : (pack.characters[0]?.id ?? null);

  const nodeById = new Map(
    CASE_001_PARTNER_INTERVIEW_NODES.map((node) => [node.id, node]),
  );
  const retainedAskedTopics = state.partnerInterview.askedTopicIds.filter((topicId) => {
    const node = nodeById.get(topicId);
    return node !== undefined && isPartnerInterviewNodeUnlocked(nextProgress, node);
  });
  const baseAskedTopics: PartnerInterviewTopicId[] =
    retainedAskedTopics.length > 0
      ? [...retainedAskedTopics]
      : [INITIAL_PARTNER_INTERVIEW_TOPIC_ID];

  const t02NewlyResolved =
    !state.progress.resolvedTriggerIds.includes('T02') &&
    nextProgress.resolvedTriggerIds.includes('T02');
  const t05NewlyResolved =
    !state.progress.resolvedTriggerIds.includes('T05') &&
    nextProgress.resolvedTriggerIds.includes('T05');
  const nextHasPrivatePortrait = isRobinAlternatePortraitUnlocked(nextProgress);

  let nextActiveTopicId = state.partnerInterview.activeTopicId;
  let nextPortraitVariant: PartnerPortraitVariant = nextHasPrivatePortrait
    ? state.partnerInterview.portraitVariant
    : 'public';

  if (t05NewlyResolved) {
    nextActiveTopicId = 'PI-T05-DRUG-CONFESSION';
    if (!baseAskedTopics.includes('PI-T05-DRUG-CONFESSION')) {
      baseAskedTopics.push('PI-T05-DRUG-CONFESSION');
    }
    if (nextHasPrivatePortrait) {
      nextPortraitVariant = 'private';
    }
  } else if (t02NewlyResolved) {
    nextActiveTopicId = 'PI-T02-VISIT';
    if (!baseAskedTopics.includes('PI-T02-VISIT')) {
      baseAskedTopics.push('PI-T02-VISIT');
    }
    if (nextHasPrivatePortrait) {
      nextPortraitVariant = 'private';
    }
  } else {
    const nextVisible = getVisiblePartnerInterviewNodes(nextProgress, baseAskedTopics);
    if (!nextVisible.some((node) => node.id === nextActiveTopicId)) {
      nextActiveTopicId = nextVisible[0]?.id ?? INITIAL_PARTNER_INTERVIEW_TOPIC_ID;
    }
  }

  const lawyerNodeById = new Map(
    CASE_001_LAWYER_INTERVIEW_NODES.map((node) => [node.id, node]),
  );
  const retainedLawyerAskedTopics = state.lawyerInterview.askedTopicIds.filter(
    (topicId) => {
      const node = lawyerNodeById.get(topicId);
      return node !== undefined && isLawyerInterviewNodeUnlocked(nextProgress, node);
    },
  );
  const baseLawyerAskedTopics: LawyerInterviewTopicId[] =
    retainedLawyerAskedTopics.length > 0
      ? [...retainedLawyerAskedTopics]
      : [INITIAL_LAWYER_INTERVIEW_TOPIC_ID];

  const t06NewlyResolved =
    !state.progress.resolvedTriggerIds.includes('T06') &&
    nextProgress.resolvedTriggerIds.includes('T06');

  let nextLawyerActiveTopicId = state.lawyerInterview.activeTopicId;
  if (t06NewlyResolved) {
    nextLawyerActiveTopicId = 'LI-T06-PAST-CASE';
    if (!baseLawyerAskedTopics.includes('LI-T06-PAST-CASE')) {
      baseLawyerAskedTopics.push('LI-T06-PAST-CASE');
    }
  } else {
    const nextLawyerVisible = getVisibleLawyerInterviewNodes(
      nextProgress,
      baseLawyerAskedTopics,
    );
    if (!nextLawyerVisible.some((node) => node.id === nextLawyerActiveTopicId)) {
      nextLawyerActiveTopicId =
        nextLawyerVisible[0]?.id ?? INITIAL_LAWYER_INTERVIEW_TOPIC_ID;
    }
  }

  const ceoNodeById = new Map(
    CASE_001_CEO_INTERVIEW_NODES.map((node) => [node.id, node]),
  );
  const retainedCeoAskedTopics = state.ceoInterview.askedTopicIds.filter((topicId) => {
    const node = ceoNodeById.get(topicId);
    return node !== undefined && isCeoInterviewNodeUnlocked(nextProgress, node);
  });
  const baseCeoAskedTopics: CeoInterviewTopicId[] =
    retainedCeoAskedTopics.length > 0
      ? [...retainedCeoAskedTopics]
      : [INITIAL_CEO_INTERVIEW_TOPIC_ID];

  const t07NewlyResolved =
    !state.progress.resolvedTriggerIds.includes('T07') &&
    nextProgress.resolvedTriggerIds.includes('T07');

  let nextCeoActiveTopicId = state.ceoInterview.activeTopicId;
  if (t07NewlyResolved) {
    nextCeoActiveTopicId = 'CI-T07-CONFESS';
    if (!baseCeoAskedTopics.includes('CI-T07-CONFESS')) {
      baseCeoAskedTopics.push('CI-T07-CONFESS');
    }
  } else {
    const nextCeoVisible = getVisibleCeoInterviewNodes(nextProgress, baseCeoAskedTopics);
    if (!nextCeoVisible.some((node) => node.id === nextCeoActiveTopicId)) {
      nextCeoActiveTopicId = nextCeoVisible[0]?.id ?? INITIAL_CEO_INTERVIEW_TOPIC_ID;
    }
  }

  const retainDeathTimingRequest =
    state.deathTimingReviewRequested &&
    nextProgress.resolvedTriggerIds.includes('T05') &&
    isVersionUnlocked(pack, nextProgress, 'E02-A', 'v2');

  const retainedCitations = state.closingReport.draft.citations.filter((cit) =>
    isVersionUnlocked(pack, nextProgress, cit.itemId, cit.versionId),
  );

  const retainedNotes = pruneNotesForProgress(pack, state.notes, nextProgress);
  const reconciledGuidance = reconcileHintsForProgress(
    pack,
    nextProgress,
    state.guidance,
  );

  const currentRelId = state.relationshipUi.selectedRelationshipId;
  const relStillValid =
    currentRelId === null ||
    nextProgress.unlockedRelationshipIds.includes(currentRelId) ||
    retainedNotes.items.some((note) => `HYP-NOTE-${note.id}` === currentRelId);

  return {
    ...state,
    progress: nextProgress,
    pinnedItems: retainedPins,
    readItemIds: retainedReadItemIds,
    readVersionKeys: retainedReadVersionKeys,
    selectedItemId: nextSelectedItemId,
    selectedVersionByItem: retainedSelectedVersionByItem,
    compareVersionByItem: retainedCompareVersionByItem,
    readerScrollByItem: retainedScrollByItem,
    selectedCharacterId: nextCharacterId,
    relationshipUi: relStillValid
      ? state.relationshipUi
      : { ...state.relationshipUi, selectedRelationshipId: null },
    notes: retainedNotes,
    guidance: reconciledGuidance,
    partnerInterview: {
      activeTopicId: nextActiveTopicId,
      askedTopicIds: baseAskedTopics,
      portraitVariant: nextPortraitVariant,
    },
    lawyerInterview: {
      activeTopicId: nextLawyerActiveTopicId,
      askedTopicIds: baseLawyerAskedTopics,
    },
    ceoInterview: {
      activeTopicId: nextCeoActiveTopicId,
      askedTopicIds: baseCeoAskedTopics,
    },
    deathTimingReviewRequested: retainDeathTimingRequest,
    closingReport:
      retainedCitations.length === state.closingReport.draft.citations.length
        ? state.closingReport
        : {
            ...state.closingReport,
            draft: {
              ...state.closingReport.draft,
              citations: retainedCitations,
            },
          },
    pinNotice: null,
  };
}

/**
 * Pure, atomic deduction submission reducer for the workbench.
 * Safe under rapid repeated clicks and React 19 StrictMode because it evaluates
 * purely against the passed latest state snapshot.
 */
export function submitWorkbenchDeduction(
  pack: CaseContentPack,
  state: InvestigationWorkbenchState,
  propositionOverride?: DeductionPropositionId | null,
): InvestigationWorkbenchState {
  const validCitations: EvidenceCitation[] = state.pinnedItems
    .filter((pin) => isVersionUnlocked(pack, state.progress, pin.itemId, pin.versionId))
    .map((pin) => ({ itemId: pin.itemId, versionId: pin.versionId }));

  const nextSeq = state.deductionSequence + 1;
  const propositionId =
    propositionOverride !== undefined ? propositionOverride : state.selectedPropositionId;

  const outcome = submitFormalDeduction(
    pack,
    state.progress,
    { citations: validCitations, propositionId },
    nextSeq,
  );

  const reconciled = applyCaseProgressUpdate(pack, state, outcome.nextState);
  const nextGuidance =
    outcome.feedback.status !== 'matched' &&
    outcome.feedback.status !== 'already_resolved'
      ? markTutorialStepObserved(reconciled.guidance, 'continue_when_insufficient')
      : reconciled.guidance;

  return {
    ...reconciled,
    guidance: nextGuidance,
    deductionFeedback: outcome.feedback,
    deductionSequence: nextSeq,
  };
}

export function goToWorkbenchTutorialStep(
  state: InvestigationWorkbenchState,
  stepIndex: number,
): InvestigationWorkbenchState {
  return {
    ...state,
    guidance: goToTutorialStep(state.guidance, stepIndex),
  };
}

export function completeWorkbenchTutorial(
  state: InvestigationWorkbenchState,
): InvestigationWorkbenchState {
  return {
    ...state,
    guidance: completeTutorial(state.guidance),
  };
}

export function skipWorkbenchTutorial(
  state: InvestigationWorkbenchState,
): InvestigationWorkbenchState {
  return {
    ...state,
    guidance: skipTutorial(state.guidance),
  };
}

export function replayWorkbenchTutorial(
  state: InvestigationWorkbenchState,
): InvestigationWorkbenchState {
  return {
    ...state,
    guidance: replayTutorial(state.guidance),
  };
}

export function setWorkbenchHintsPanelOpen(
  state: InvestigationWorkbenchState,
  open: boolean,
): InvestigationWorkbenchState {
  return {
    ...state,
    guidance: setHintsPanelOpen(state.guidance, open),
  };
}

export function selectWorkbenchHintTarget(
  pack: CaseContentPack,
  state: InvestigationWorkbenchState,
  triggerId: TriggerId,
): InvestigationWorkbenchState {
  return {
    ...state,
    guidance: selectHintTarget(pack, state.progress, state.guidance, triggerId),
  };
}

export function requestNextWorkbenchHintTier(
  pack: CaseContentPack,
  state: InvestigationWorkbenchState,
  triggerId: TriggerId,
): InvestigationWorkbenchState {
  return {
    ...state,
    guidance: requestNextHintTier(pack, state.progress, state.guidance, triggerId),
  };
}

export function setWorkbenchHintsEnabled(
  state: InvestigationWorkbenchState,
  enabled: boolean,
): InvestigationWorkbenchState {
  return {
    ...state,
    guidance: setHintsEnabled(state.guidance, enabled),
  };
}

/**
 * Restarts case progress cleanly for a replay within the same session.
 * Resets progress, notes, report, and revealed hints — while preserving the fact
 * that the player already dismissed/completed the tutorial in this session,
 * plus their hints enabled/disabled preference.
 */
export function restartWorkbenchCase(
  pack: CaseContentPack,
  prevState: InvestigationWorkbenchState,
): InvestigationWorkbenchState {
  return {
    ...createInitialWorkbenchState(pack),
    openingDismissed: true,
    guidance: resetGuidanceForCaseRestart(prevState.guidance),
  };
}

export function buildTask05Bridge(
  pack: CaseContentPack,
  state: InvestigationWorkbenchState,
  applyProgressUpdate: (nextProgress: CaseProgressState) => void,
  submitDeduction: () => void = () => {},
): Task05DeductionBridge {
  const validCitations: EvidenceCitation[] = state.pinnedItems
    .filter((pin) => isVersionUnlocked(pack, state.progress, pin.itemId, pin.versionId))
    .map((pin) => ({ itemId: pin.itemId, versionId: pin.versionId }));

  const distinctItemIds = Array.from(new Set(validCitations.map((c) => c.itemId)));
  const canSubmitPair = validCitations.length === 2 && distinctItemIds.length === 2;

  return {
    progress: state.progress,
    selectedCitations: validCitations,
    selectedItemIds: distinctItemIds,
    selectedPropositionId: state.selectedPropositionId,
    canSubmitPair,
    canSubmitDeduction: canSubmitPair && state.selectedPropositionId !== null,
    applyProgressUpdate,
    submitDeduction,
  };
}
