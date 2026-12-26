import type {
  CaseContentPack,
  CaseProgressState,
  EvidenceItemId,
  EvidenceVersionId,
} from '@/content';
import { versionKey } from '@/content';
import type { CaseStageId, TriggerId } from '@/content/schema';
import type { InvestigationWorkbenchState } from '@/modules/workbench';

/**
 * Formal boundary between the refactored First Half (S1–S4, T01–T07)
 * and the independently developed Second Half (S5–S6, T08–T11).
 *
 * Strictly zero hardcoded completion flags: every readiness flag and
 * trigger list is derived live from real CaseProgressState & workbench state.
 */
export const HANDOFF_SCHEMA_VERSION = '1.0.0' as const;

export const FIRST_HALF_STAGE_IDS: readonly CaseStageId[] = ['S1', 'S2', 'S3', 'S4'];
export const SECOND_HALF_STAGE_IDS: readonly CaseStageId[] = ['S5', 'S6'];

export const FIRST_HALF_TRIGGER_IDS: readonly TriggerId[] = [
  'T01',
  'T02',
  'T03',
  'T04',
  'T05',
  'T06',
  'T07',
];

export const SECOND_HALF_TRIGGER_IDS: readonly TriggerId[] = ['T08', 'T09', 'T10', 'T11'];

export type FirstHalfActId =
  'opening' | 'scene' | 'cctv' | 'interrogation' | 'medical' | 'lawyer' | 'handoff';

export type HandoffReason =
  't07_confession_reached' | 'nonlinear_early_audit' | 'manual_review';

export interface UnlockedVersionRef {
  readonly itemId: EvidenceItemId;
  readonly versionId: EvidenceVersionId;
}

export interface FirstHalfSceneFindings {
  readonly inspectedZoneIds: readonly string[];
  readonly classifiedStatementIds: readonly string[];
  readonly sceneReviewComplete: boolean;
  readonly cctvLogSynced: boolean;
  readonly selectedTelemetryCheckpointId: string | null;
  readonly matchedResearchRuleId: string | null;
  readonly inspectedLegalOverlap: boolean;
  readonly inspectedMaintenanceReceipt: boolean;
}

export interface SecondHalfReadiness {
  readonly hasE05B: boolean;
  readonly hasE09B: boolean;
  readonly hasE10A: boolean;
  readonly hasE10B: boolean;
  readonly hasConfessionV2: boolean;
  readonly hasIndependentDeathReviewV2: boolean;
  readonly hasPartnerFinalStatementV3: boolean;
  readonly canResolveT08: boolean;
  readonly canResolveT09: boolean;
  readonly canResolveT10: boolean;
  readonly canResolveT11: boolean;
}

export interface SecondHalfHandoffSnapshot {
  readonly schemaVersion: typeof HANDOFF_SCHEMA_VERSION;
  readonly caseId: string;
  readonly contentVersion: string;
  readonly sourceContainer: 'first-half-play';
  readonly exportedAt: string;
  readonly handoffReason: HandoffReason;
  readonly progress: CaseProgressState;
  readonly workbenchState: InvestigationWorkbenchState;
  readonly sceneFindings: FirstHalfSceneFindings;
  readonly resolvedFirstHalfTriggers: readonly TriggerId[];
  readonly unresolvedFirstHalfTriggers: readonly TriggerId[];
  readonly resolvedSecondHalfTriggers: readonly TriggerId[];
  readonly unlockedEvidenceVersions: readonly UnlockedVersionRef[];
  readonly nonLinearAuditEligible: boolean;
  readonly secondHalfReadiness: SecondHalfReadiness;
}

export function createInitialFirstHalfSceneFindings(): FirstHalfSceneFindings {
  return {
    inspectedZoneIds: [],
    classifiedStatementIds: [],
    sceneReviewComplete: false,
    cctvLogSynced: false,
    selectedTelemetryCheckpointId: null,
    matchedResearchRuleId: null,
    inspectedLegalOverlap: false,
    inspectedMaintenanceReceipt: false,
  };
}

export function parseUnlockedVersionRefs(
  unlockedVersionKeys: readonly string[],
): UnlockedVersionRef[] {
  const refs: UnlockedVersionRef[] = [];
  for (const key of unlockedVersionKeys) {
    const idx = key.indexOf('@');
    if (idx <= 0 || idx >= key.length - 1) continue;
    refs.push({
      itemId: key.slice(0, idx),
      versionId: key.slice(idx + 1),
    });
  }
  return refs;
}

/**
 * Non-linear rule: once T02 unlocks E05-B, E09-B, E10-A, and E10-B, players may
 * investigate digital forensics and engineering accident records BEFORE CEO confession.
 */
export function canEnterSecondHalfEarly(progress: CaseProgressState): boolean {
  return (
    progress.unlockedItemIds.includes('E05-B') &&
    progress.unlockedItemIds.includes('E09-B') &&
    progress.unlockedItemIds.includes('E10-A') &&
    progress.unlockedItemIds.includes('E10-B')
  );
}

export function computeSecondHalfReadiness(
  progress: CaseProgressState,
): SecondHalfReadiness {
  const unlockedKeys = new Set(progress.unlockedVersionKeys);
  const resolved = new Set(progress.resolvedTriggerIds);

  const hasE05B = progress.unlockedItemIds.includes('E05-B');
  const hasE09B = progress.unlockedItemIds.includes('E09-B');
  const hasE10A = progress.unlockedItemIds.includes('E10-A');
  const hasE10B = progress.unlockedItemIds.includes('E10-B');
  const hasConfessionV2 = unlockedKeys.has(versionKey('E10-C', 'v2'));
  const hasIndependentDeathReviewV2 = unlockedKeys.has(versionKey('E02-A', 'v2'));
  const hasPartnerFinalStatementV3 = unlockedKeys.has(versionKey('E04-B', 'v3'));

  return {
    hasE05B,
    hasE09B,
    hasE10A,
    hasE10B,
    hasConfessionV2,
    hasIndependentDeathReviewV2,
    hasPartnerFinalStatementV3,
    canResolveT08: hasE05B && hasE10A,
    canResolveT09: hasE10A && hasE10B,
    canResolveT10: resolved.has('T09') && hasE09B && (hasE05B || hasE10B),
    canResolveT11:
      resolved.has('T05') &&
      hasIndependentDeathReviewV2 &&
      (progress.unlockedItemIds.includes('E03-C') ||
        progress.unlockedItemIds.includes('E04-B')),
  };
}

export function buildSecondHalfHandoffSnapshot(
  pack: CaseContentPack,
  state: InvestigationWorkbenchState,
  sceneFindings: FirstHalfSceneFindings,
  reason?: HandoffReason,
  exportedAt: string = new Date().toISOString(),
): SecondHalfHandoffSnapshot {
  const resolvedSet = new Set(state.progress.resolvedTriggerIds);
  const resolvedFirstHalfTriggers = FIRST_HALF_TRIGGER_IDS.filter((id) =>
    resolvedSet.has(id),
  );
  const unresolvedFirstHalfTriggers = FIRST_HALF_TRIGGER_IDS.filter(
    (id) => !resolvedSet.has(id),
  );
  const resolvedSecondHalfTriggers = SECOND_HALF_TRIGGER_IDS.filter((id) =>
    resolvedSet.has(id),
  );

  const nonLinearAuditEligible = canEnterSecondHalfEarly(state.progress);
  const handoffReason: HandoffReason =
    reason ??
    (resolvedSet.has('T07')
      ? 't07_confession_reached'
      : nonLinearAuditEligible
        ? 'nonlinear_early_audit'
        : 'manual_review');

  return {
    schemaVersion: HANDOFF_SCHEMA_VERSION,
    caseId: pack.metadata.caseId,
    contentVersion: pack.metadata.contentVersion,
    sourceContainer: 'first-half-play',
    exportedAt,
    handoffReason,
    progress: state.progress,
    workbenchState: state,
    sceneFindings,
    resolvedFirstHalfTriggers,
    unresolvedFirstHalfTriggers,
    resolvedSecondHalfTriggers,
    unlockedEvidenceVersions: parseUnlockedVersionRefs(
      state.progress.unlockedVersionKeys,
    ),
    nonLinearAuditEligible,
    secondHalfReadiness: computeSecondHalfReadiness(state.progress),
  };
}

export interface HandoffValidationResult {
  readonly valid: boolean;
  readonly errors: readonly string[];
}

export function validateSecondHalfHandoffSnapshot(
  snapshot: SecondHalfHandoffSnapshot,
): HandoffValidationResult {
  const errors: string[] = [];
  if (snapshot.schemaVersion !== HANDOFF_SCHEMA_VERSION) {
    errors.push(`Unsupported handoff schemaVersion: ${snapshot.schemaVersion}`);
  }
  if (!snapshot.caseId || !snapshot.contentVersion) {
    errors.push('Missing caseId or contentVersion');
  }
  if (!snapshot.progress || !Array.isArray(snapshot.progress.resolvedTriggerIds)) {
    errors.push('Invalid progress state');
  }
  if (
    snapshot.handoffReason === 't07_confession_reached' &&
    !snapshot.progress.resolvedTriggerIds.includes('T07')
  ) {
    errors.push('Handoff claims t07_confession_reached, but T07 is not resolved');
  }
  if (
    snapshot.handoffReason === 'nonlinear_early_audit' &&
    !canEnterSecondHalfEarly(snapshot.progress)
  ) {
    errors.push(
      'Handoff claims nonlinear_early_audit, but E05-B/E09-B/E10-A/E10-B are not all unlocked',
    );
  }
  // Ensure resolved trigger claims match underlying engine progress verbatim
  const realResolved = new Set(snapshot.progress.resolvedTriggerIds);
  for (const tid of snapshot.resolvedFirstHalfTriggers) {
    if (!realResolved.has(tid)) {
      errors.push(`Trigger ${tid} listed as resolved but missing from progress state`);
    }
  }
  return {
    valid: errors.length === 0,
    errors,
  };
}
