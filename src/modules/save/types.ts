import type { CaseStageId, EndingId } from '@/content/schema';
import type { Locale } from '@/modules/i18n/types';

/**
 * Minimized progress snapshot schema reserved for session guest state
 * and Task 16 authenticated cloud saves.
 * NEVER store passwords, PII, tokens, or full evidence prose here.
 */
export interface ProgressSnapshot {
  readonly caseId: string;
  readonly contentVersion: string;
  readonly locale: Locale;
  readonly stage: CaseStageId;
  readonly unlockedEvidenceIds: readonly string[];
  readonly resolvedTriggerIds: readonly string[];
  readonly hintLevelByStage: Readonly<Record<string, number>>;
  readonly endingId: EndingId | null;
  readonly revision: number;
  readonly updatedAt: string;
}

export type SaveOutcome =
  | {
      readonly ok: true;
      readonly mode: 'memory' | 'cloud';
      readonly revision: number;
      readonly updatedAt?: string;
    }
  | {
      readonly ok: false;
      readonly reason:
        | 'guest_only'
        | 'not_configured'
        | 'unauthorized'
        | 'conflict'
        | 'incompatible_version'
        | 'network_error'
        | 'error';
      readonly remoteSnapshot?: ProgressSnapshot;
    };

export interface LoadSaveResult {
  readonly ok: boolean;
  readonly snapshot: ProgressSnapshot | null;
  readonly reason?:
    | 'not_configured'
    | 'unauthorized'
    | 'incompatible_version'
    | 'network_error'
    | 'error';
}

export interface CloudSaveAdapter {
  readonly isConfigured: boolean;
  loadLatest: (caseId: string) => Promise<ProgressSnapshot | null>;
  loadLatestResult?: (caseId: string) => Promise<LoadSaveResult>;
  saveSnapshot: (
    snapshot: ProgressSnapshot,
    expectedRevision?: number | null,
  ) => Promise<SaveOutcome>;
  deleteSave?: (caseId: string) => Promise<{ readonly ok: boolean }>;
}
