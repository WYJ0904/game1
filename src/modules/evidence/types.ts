import type { EvidenceRecord, RecordId, RecordVersionId } from '@/content/schema';

export interface EvidenceWorkbenchState {
  readonly selectedRecordId: RecordId | null;
  readonly selectedVersionByRecord: Readonly<Record<RecordId, RecordVersionId>>;
  readonly readRecordIds: readonly RecordId[];
  readonly pinnedRecordIds: readonly RecordId[];
}

export interface EvidenceRepository {
  listRecords: () => readonly EvidenceRecord[];
  getRecordById: (id: RecordId) => EvidenceRecord | undefined;
}
