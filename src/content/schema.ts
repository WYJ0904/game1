import type { LocalizedText } from '@/modules/i18n/types';

/**
 * Stable domain IDs reserved for Task 02+ formal content schema.
 * Task 01 intentionally defines ONLY types and contracts — zero formal story data.
 */
export type CaseStageId = 'S1' | 'S2' | 'S3' | 'S4' | 'S5' | 'S6';

export type EvidencePackageId =
  'E01' | 'E02' | 'E03' | 'E04' | 'E05' | 'E06' | 'E07' | 'E08' | 'E09' | 'E10';

export type TriggerId =
  'T01' | 'T02' | 'T03' | 'T04' | 'T05' | 'T06' | 'T07' | 'T08' | 'T09' | 'T10' | 'T11';

export type EndingId = 'END-A' | 'END-B' | 'END-C' | 'END-D';

export type CharacterId = string;
export type RecordId = string;
export type RecordVersionId = string;

export interface RecordVersion {
  readonly versionId: RecordVersionId;
  readonly versionLabel: LocalizedText;
  readonly recordedAt: string;
  readonly summary: LocalizedText;
  readonly body: LocalizedText;
  readonly keyFields: ReadonlyArray<{
    readonly label: LocalizedText;
    readonly value: LocalizedText;
  }>;
}

export interface EvidenceRecord {
  readonly id: RecordId;
  readonly code: string;
  readonly category: 'log' | 'statement' | 'dossier' | 'reference';
  readonly source: LocalizedText;
  readonly title: LocalizedText;
  readonly tags: readonly LocalizedText[];
  readonly versions: readonly RecordVersion[];
  readonly isDemoFixture: boolean;
}

export interface DeductionRule {
  readonly id: string;
  readonly pair: readonly [RecordId, RecordId];
  readonly hypothesisLabel: LocalizedText;
  readonly successFeedback: LocalizedText;
  readonly isDemoFixture: boolean;
}

export interface ContentPackManifest {
  readonly caseId: string;
  readonly contentVersion: string;
  readonly isDemoOnly: boolean;
  readonly records: readonly EvidenceRecord[];
  readonly rules: readonly DeductionRule[];
}
