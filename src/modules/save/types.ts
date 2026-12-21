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
  | { readonly ok: true; readonly mode: 'memory' | 'cloud'; readonly revision: number }
  | {
      readonly ok: false;
      readonly reason: 'guest_only' | 'not_configured' | 'conflict' | 'error';
      readonly remoteSnapshot?: ProgressSnapshot;
    };

export interface CloudSaveAdapter {
  readonly isConfigured: boolean;
  loadLatest: (caseId: string) => Promise<ProgressSnapshot | null>;
  saveSnapshot: (snapshot: ProgressSnapshot) => Promise<SaveOutcome>;
}
