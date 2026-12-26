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

function compareStringSets(
  label: string,
  actual: readonly string[],
  expected: readonly string[],
  errors: string[],
): void {
  const seen = new Set<string>();
  for (const v of actual) {
    if (seen.has(v)) {
      errors.push(`${label} contains duplicate entry: ${v}`);
    }
    seen.add(v);
  }
  const expSet = new Set(expected);
  for (const v of seen) {
    if (!expSet.has(v)) {
      errors.push(`${label} contains unexpected entry: ${v}`);
    }
  }
  for (const v of expSet) {
    if (!seen.has(v)) {
      errors.push(`${label} is missing required entry: ${v}`);
    }
  }
}

function compareReadiness(
  actual: SecondHalfReadiness,
  expected: SecondHalfReadiness,
  errors: string[],
): void {
  const keys = Object.keys(expected) as Array<keyof SecondHalfReadiness>;
  for (const key of keys) {
    if (actual?.[key] !== expected[key]) {
      errors.push(
        `secondHalfReadiness.${key} mismatch: expected ${String(expected[key])}, got ${String(actual?.[key])}`,
      );
    }
  }
}

export function validateSecondHalfHandoffSnapshot(
  snapshot: SecondHalfHandoffSnapshot,
  pack?: CaseContentPack,
): HandoffValidationResult {
  const errors: string[] = [];
  if (snapshot.schemaVersion !== HANDOFF_SCHEMA_VERSION) {
    errors.push(`Unsupported handoff schemaVersion: ${snapshot.schemaVersion}`);
  }
  if (!snapshot.caseId || !snapshot.contentVersion) {
    errors.push('Missing caseId or contentVersion');
  }
  if (snapshot.sourceContainer !== 'first-half-play') {
    errors.push(`Unexpected sourceContainer: ${String(snapshot.sourceContainer)}`);
  }
  if (!snapshot.exportedAt || Number.isNaN(Date.parse(snapshot.exportedAt))) {
    errors.push('Invalid or missing exportedAt timestamp');
  }
  if (pack) {
    if (snapshot.caseId !== pack.metadata.caseId) {
      errors.push(
        `caseId mismatch: expected ${pack.metadata.caseId}, got ${snapshot.caseId}`,
      );
    }
    if (snapshot.contentVersion !== pack.metadata.contentVersion) {
      errors.push(
        `contentVersion mismatch: expected ${pack.metadata.contentVersion}, got ${snapshot.contentVersion}`,
      );
    }
  }

  const p = snapshot.progress;
  if (
    !p ||
    !Array.isArray(p.unlockedStageIds) ||
    !Array.isArray(p.unlockedItemIds) ||
    !Array.isArray(p.unlockedVersionKeys) ||
    !Array.isArray(p.resolvedTriggerIds)
  ) {
    errors.push('Invalid progress state');
    return { valid: false, errors };
  }

  // 1. Validate progress <-> workbenchState.progress consistency
  const wp = snapshot.workbenchState?.progress;
  if (!wp) {
    errors.push('Missing workbenchState.progress');
  } else {
    compareStringSets(
      'workbenchState.progress.unlockedStageIds',
      wp.unlockedStageIds,
      p.unlockedStageIds,
      errors,
    );
    compareStringSets(
      'workbenchState.progress.unlockedItemIds',
      wp.unlockedItemIds,
      p.unlockedItemIds,
      errors,
    );
    compareStringSets(
      'workbenchState.progress.unlockedVersionKeys',
      wp.unlockedVersionKeys,
      p.unlockedVersionKeys,
      errors,
    );
    compareStringSets(
      'workbenchState.progress.resolvedTriggerIds',
      wp.resolvedTriggerIds,
      p.resolvedTriggerIds,
      errors,
    );
  }

  // 2. Validate trigger partitions (exact set equality + no duplicates)
  const resolvedSet = new Set(p.resolvedTriggerIds);
  const expectedResolvedFirst = FIRST_HALF_TRIGGER_IDS.filter((id) =>
    resolvedSet.has(id),
  );
  const expectedUnresolvedFirst = FIRST_HALF_TRIGGER_IDS.filter(
    (id) => !resolvedSet.has(id),
  );
  const expectedResolvedSecond = SECOND_HALF_TRIGGER_IDS.filter((id) =>
    resolvedSet.has(id),
  );

  compareStringSets(
    'resolvedFirstHalfTriggers',
    snapshot.resolvedFirstHalfTriggers,
    expectedResolvedFirst,
    errors,
  );
  compareStringSets(
    'unresolvedFirstHalfTriggers',
    snapshot.unresolvedFirstHalfTriggers,
    expectedUnresolvedFirst,
    errors,
  );
  compareStringSets(
    'resolvedSecondHalfTriggers',
    snapshot.resolvedSecondHalfTriggers,
    expectedResolvedSecond,
    errors,
  );

  // 3. Validate unlockedEvidenceVersions format & exact parity with progress.unlockedVersionKeys
  const actualVersionKeys: string[] = [];
  for (const ref of snapshot.unlockedEvidenceVersions) {
    if (!ref.itemId || !ref.versionId) {
      errors.push('unlockedEvidenceVersions contains empty itemId or versionId');
      continue;
    }
    actualVersionKeys.push(versionKey(ref.itemId, ref.versionId));
  }
  for (const key of p.unlockedVersionKeys) {
    const idx = key.indexOf('@');
    if (idx <= 0 || idx >= key.length - 1) {
      errors.push(`Malformed unlockedVersionKey: ${key}`);
    }
  }
  compareStringSets(
    'unlockedEvidenceVersions',
    actualVersionKeys,
    p.unlockedVersionKeys,
    errors,
  );

  // 4. Validate non-linear audit eligibility & readiness flags
  const expectedNonLinear = canEnterSecondHalfEarly(p);
  if (snapshot.nonLinearAuditEligible !== expectedNonLinear) {
    errors.push(
      `nonLinearAuditEligible mismatch: expected ${String(expectedNonLinear)}, got ${String(snapshot.nonLinearAuditEligible)}`,
    );
  }
  const expectedReadiness = computeSecondHalfReadiness(p);
  compareReadiness(snapshot.secondHalfReadiness, expectedReadiness, errors);

  // 5. Validate handoffReason against real progress
  if (snapshot.handoffReason === 't07_confession_reached' && !resolvedSet.has('T07')) {
    errors.push('Handoff claims t07_confession_reached, but T07 is not resolved');
  }
  if (snapshot.handoffReason === 'nonlinear_early_audit' && !expectedNonLinear) {
    errors.push(
      'Handoff claims nonlinear_early_audit, but E05-B/E09-B/E10-A/E10-B are not all unlocked',
    );
  }
  if (
    snapshot.handoffReason !== 't07_confession_reached' &&
    snapshot.handoffReason !== 'nonlinear_early_audit' &&
    snapshot.handoffReason !== 'manual_review'
  ) {
    errors.push(`Unknown handoffReason: ${String(snapshot.handoffReason)}`);
  }

  // 6. Optional deep verification against authoritative CaseContentPack rules
  if (pack) {
    const knownStages = new Set(pack.stages.map((s) => s.id));
    const knownItems = new Set(pack.evidenceItems.map((i) => i.id));
    const knownVersions = new Set(
      pack.evidenceItems.flatMap((i) =>
        i.versions.map((v) => versionKey(i.id, v.versionId)),
      ),
    );
    const triggerMap = new Map(pack.triggers.map((t) => [t.id, t]));
    const unlockedStages = new Set(p.unlockedStageIds);
    const unlockedItems = new Set(p.unlockedItemIds);
    const unlockedVersions = new Set(p.unlockedVersionKeys);

    for (const s of p.unlockedStageIds) {
      if (!knownStages.has(s)) errors.push(`Unknown unlocked stageId: ${s}`);
    }
    for (const itemId of p.unlockedItemIds) {
      if (!knownItems.has(itemId)) errors.push(`Unknown unlocked itemId: ${itemId}`);
    }
    for (const vk of p.unlockedVersionKeys) {
      if (!knownVersions.has(vk)) errors.push(`Unknown unlocked versionKey: ${vk}`);
    }
    for (const tid of p.resolvedTriggerIds) {
      const trig = triggerMap.get(tid);
      if (!trig) {
        errors.push(`Unknown resolved triggerId: ${tid}`);
        continue;
      }
      for (const pre of trig.prerequisiteTriggerIds) {
        if (!resolvedSet.has(pre)) {
          errors.push(`Trigger ${tid} resolved without prerequisite ${pre}`);
        }
      }
      for (const st of trig.unlocks.stageIds) {
        if (!unlockedStages.has(st)) {
          errors.push(`Trigger ${tid} resolved but stage ${st} is not unlocked`);
        }
      }
      for (const it of trig.unlocks.evidenceItemIds) {
        if (!unlockedItems.has(it)) {
          errors.push(`Trigger ${tid} resolved but item ${it} is not unlocked`);
        }
      }
      for (const ver of trig.unlocks.evidenceVersions) {
        const key = versionKey(ver.itemId, ver.versionId);
        if (!unlockedVersions.has(key)) {
          errors.push(`Trigger ${tid} resolved but version ${key} is not unlocked`);
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
