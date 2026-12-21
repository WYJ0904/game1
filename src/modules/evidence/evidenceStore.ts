import type { EvidenceRecord, RecordId } from '@/content/schema';
import type { EvidenceRepository, EvidenceWorkbenchState } from './types';

export const MAX_PINNED_RECORDS = 2;

export function createEvidenceRepository(
  records: readonly EvidenceRecord[],
): EvidenceRepository {
  const byId = new Map(records.map((item) => [item.id, item]));
  return {
    listRecords: () => records,
    getRecordById: (id: RecordId) => byId.get(id),
  };
}

export function createInitialEvidenceState(
  firstRecordId: RecordId | null = null,
): EvidenceWorkbenchState {
  return {
    selectedRecordId: firstRecordId,
    selectedVersionByRecord: {},
    readRecordIds: firstRecordId ? [firstRecordId] : [],
    pinnedRecordIds: [],
  };
}

export function markRecordSelected(
  state: EvidenceWorkbenchState,
  recordId: RecordId,
): EvidenceWorkbenchState {
  const alreadyRead = state.readRecordIds.includes(recordId);
  return {
    ...state,
    selectedRecordId: recordId,
    readRecordIds: alreadyRead ? state.readRecordIds : [...state.readRecordIds, recordId],
  };
}

export function toggleRecordPinned(
  state: EvidenceWorkbenchState,
  recordId: RecordId,
): {
  readonly state: EvidenceWorkbenchState;
  readonly status: 'pinned' | 'unpinned' | 'full';
} {
  if (state.pinnedRecordIds.includes(recordId)) {
    return {
      status: 'unpinned',
      state: {
        ...state,
        pinnedRecordIds: state.pinnedRecordIds.filter((id) => id !== recordId),
      },
    };
  }
  if (state.pinnedRecordIds.length >= MAX_PINNED_RECORDS) {
    return { status: 'full', state };
  }
  return {
    status: 'pinned',
    state: {
      ...state,
      pinnedRecordIds: [...state.pinnedRecordIds, recordId],
    },
  };
}
