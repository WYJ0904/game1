import { createInitialCaseProgress } from '@/content';
import type {
  CaseContentPack,
  CaseProgressState,
  EvidenceCitation,
  EvidenceItemId,
  EvidenceVersionId,
} from '@/content';
import type { CharacterId, EvidencePackageId } from '@/content/schema';
import {
  getVisibleEvidenceItems,
  getVisibleEvidenceItemDetail,
  isItemUnlocked,
  isVersionUnlocked,
} from './selectors';
import type {
  InvestigationWorkbenchState,
  PinActionResult,
  Task05DeductionBridge,
  WorkbenchCategoryFilter,
  WorkbenchMobileTab,
  WorkbenchViewMode,
} from './types';

export const MAX_PINNED_EVIDENCE = 2;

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
    readItemIds: firstDetail ? [firstDetail.item.id] : [],
    pinnedItems: [],
    pinSequence: 0,
    categoryFilter: 'all',
    activePackageId: 'all',
    viewMode: 'evidence',
    selectedCharacterId: firstCharacterId,
    readerScrollByItem: {},
    mobileTab: 'reader',
    pinNotice: null,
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

  const alreadyRead = state.readItemIds.includes(itemId);

  return {
    ...state,
    selectedItemId: itemId,
    selectedVersionByItem: targetVersionId
      ? { ...state.selectedVersionByItem, [itemId]: targetVersionId }
      : state.selectedVersionByItem,
    readItemIds: alreadyRead ? state.readItemIds : [...state.readItemIds, itemId],
    viewMode: 'evidence',
    mobileTab: 'reader',
    pinNotice: null,
  };
}

/**
 * Switches the active reading version for an item.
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

  return {
    ...state,
    compareVersionByItem: {
      ...state.compareVersionByItem,
      [itemId]: compareVersionId,
    },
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
  return {
    status: 'pinned',
    state: {
      ...state,
      pinSequence: nextOrder,
      pinnedItems: [
        ...state.pinnedItems,
        { itemId, versionId, pinnedAtOrder: nextOrder },
      ],
      pinNotice: null,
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
  return {
    ...state,
    viewMode,
    mobileTab: viewMode === 'characters' ? 'characters' : 'reader',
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

export function setMobileTab(
  state: InvestigationWorkbenchState,
  mobileTab: WorkbenchMobileTab,
): InvestigationWorkbenchState {
  const viewMode: WorkbenchViewMode =
    mobileTab === 'characters' ? 'characters' : 'evidence';
  return { ...state, mobileTab, viewMode };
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

/**
 * Clean state transition hook for Task 05 when formal trigger evaluations unlock
 * new stages, evidence items, versions, hidden facts, relationships, or portraits.
 */
export function applyCaseProgressUpdate(
  pack: CaseContentPack,
  state: InvestigationWorkbenchState,
  nextProgress: CaseProgressState,
): InvestigationWorkbenchState {
  const retainedPins = state.pinnedItems.filter((pin) =>
    isVersionUnlocked(pack, nextProgress, pin.itemId, pin.versionId),
  );
  const currentStillValid =
    state.selectedItemId !== null &&
    isItemUnlocked(pack, nextProgress, state.selectedItemId);
  const fallbackItem = getVisibleEvidenceItems(pack, nextProgress)[0] ?? null;

  return {
    ...state,
    progress: nextProgress,
    pinnedItems: retainedPins,
    selectedItemId: currentStillValid ? state.selectedItemId : (fallbackItem?.id ?? null),
    pinNotice: null,
  };
}

export function buildTask05Bridge(
  pack: CaseContentPack,
  state: InvestigationWorkbenchState,
  applyProgressUpdate: (nextProgress: CaseProgressState) => void,
): Task05DeductionBridge {
  const validCitations: EvidenceCitation[] = state.pinnedItems
    .filter((pin) => isVersionUnlocked(pack, state.progress, pin.itemId, pin.versionId))
    .map((pin) => ({ itemId: pin.itemId, versionId: pin.versionId }));

  const distinctItemIds = Array.from(new Set(validCitations.map((c) => c.itemId)));

  return {
    progress: state.progress,
    selectedCitations: validCitations,
    selectedItemIds: distinctItemIds,
    canSubmitPair: validCitations.length === 2 && distinctItemIds.length === 2,
    applyProgressUpdate,
  };
}
