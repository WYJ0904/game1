import { describe, expect, it } from 'vitest';
import { CASE_001_CONTENT_PACK } from '@/content';
import {
  HANDOFF_SCHEMA_VERSION,
  buildSecondHalfHandoffSnapshot,
  canEnterSecondHalfEarly,
  createInitialFirstHalfSceneFindings,
  resolveT01ViaEngine,
  resolveT02ViaEngine,
  resolveT03ViaEngine,
  resolveT04ViaEngine,
  resolveT05ViaEngine,
  resolveT06ViaEngine,
  resolveT07ViaEngine,
  validateSecondHalfHandoffSnapshot,
} from '@/modules/firstHalf';
import { createInitialWorkbenchState } from '@/modules/workbench';

describe('First-half handoff contract & real deduction engine bridge', () => {
  it('starts strictly clean with zero hardcoded completed triggers', () => {
    const initial = createInitialWorkbenchState(CASE_001_CONTENT_PACK);
    const findings = createInitialFirstHalfSceneFindings();
    const snap = buildSecondHalfHandoffSnapshot(CASE_001_CONTENT_PACK, initial, findings);

    expect(snap.schemaVersion).toBe(HANDOFF_SCHEMA_VERSION);
    expect(snap.resolvedFirstHalfTriggers).toEqual([]);
    expect(snap.unresolvedFirstHalfTriggers).toHaveLength(7);
    expect(snap.nonLinearAuditEligible).toBe(false);
    expect(snap.secondHalfReadiness.hasConfessionV2).toBe(false);
    expect(validateSecondHalfHandoffSnapshot(snap).valid).toBe(true);
  });

  it('unlocks non-linear early audit readiness after T02 even before T07 confession', () => {
    let state = createInitialWorkbenchState(CASE_001_CONTENT_PACK);
    state = resolveT01ViaEngine(CASE_001_CONTENT_PACK, state);
    state = resolveT02ViaEngine(CASE_001_CONTENT_PACK, state);

    expect(canEnterSecondHalfEarly(state.progress)).toBe(true);
    expect(state.progress.resolvedTriggerIds).not.toContain('T07');

    const snap = buildSecondHalfHandoffSnapshot(
      CASE_001_CONTENT_PACK,
      state,
      createInitialFirstHalfSceneFindings(),
    );
    expect(snap.handoffReason).toBe('nonlinear_early_audit');
    expect(snap.nonLinearAuditEligible).toBe(true);
    expect(snap.secondHalfReadiness.canResolveT08).toBe(true);
    expect(snap.secondHalfReadiness.canResolveT09).toBe(true);
    expect(snap.secondHalfReadiness.hasConfessionV2).toBe(false);
    expect(snap.unresolvedFirstHalfTriggers).toEqual(['T03', 'T04', 'T05', 'T06', 'T07']);
    expect(validateSecondHalfHandoffSnapshot(snap).valid).toBe(true);
  });

  it('enforces prerequisite guards and transitions cleanly to t07_confession_reached', () => {
    let state = createInitialWorkbenchState(CASE_001_CONTENT_PACK);
    // Attempting T03 before T02 must NOT bypass engine lock
    state = resolveT03ViaEngine(CASE_001_CONTENT_PACK, state);
    expect(state.progress.resolvedTriggerIds).toEqual([]);

    // Full legitimate sequence T01 -> T02 -> T03 -> T04 -> T05 -> T06 -> T07
    state = resolveT01ViaEngine(CASE_001_CONTENT_PACK, state);
    state = resolveT02ViaEngine(CASE_001_CONTENT_PACK, state);
    state = resolveT03ViaEngine(CASE_001_CONTENT_PACK, state);
    state = resolveT04ViaEngine(CASE_001_CONTENT_PACK, state);
    state = resolveT05ViaEngine(CASE_001_CONTENT_PACK, state);
    state = resolveT06ViaEngine(CASE_001_CONTENT_PACK, state);
    state = resolveT07ViaEngine(CASE_001_CONTENT_PACK, state);

    const snap = buildSecondHalfHandoffSnapshot(
      CASE_001_CONTENT_PACK,
      state,
      createInitialFirstHalfSceneFindings(),
    );
    expect(snap.handoffReason).toBe('t07_confession_reached');
    expect(snap.resolvedFirstHalfTriggers).toEqual([
      'T01',
      'T02',
      'T03',
      'T04',
      'T05',
      'T06',
      'T07',
    ]);
    expect(snap.secondHalfReadiness.hasConfessionV2).toBe(true);
    expect(snap.secondHalfReadiness.hasIndependentDeathReviewV2).toBe(true);
    expect(snap.secondHalfReadiness.hasPartnerFinalStatementV3).toBe(true);
    expect(snap.progress.unlockedStageIds).toContain('S5');
    expect(validateSecondHalfHandoffSnapshot(snap).valid).toBe(true);
  });

  it('rejects spoofed handoff snapshots that claim unresolved triggers', () => {
    const initial = createInitialWorkbenchState(CASE_001_CONTENT_PACK);
    const base = buildSecondHalfHandoffSnapshot(
      CASE_001_CONTENT_PACK,
      initial,
      createInitialFirstHalfSceneFindings(),
    );
    const spoofed = {
      ...base,
      handoffReason: 't07_confession_reached' as const,
      resolvedFirstHalfTriggers: ['T07' as const],
    };
    const res = validateSecondHalfHandoffSnapshot(spoofed, CASE_001_CONTENT_PACK);
    expect(res.valid).toBe(false);
    expect(res.errors.length).toBeGreaterThan(0);
  });

  it('rejects tampered readiness, version keys, workbench progress drift, duplicates, and prerequisite gaps', () => {
    let state = createInitialWorkbenchState(CASE_001_CONTENT_PACK);
    state = resolveT01ViaEngine(CASE_001_CONTENT_PACK, state);
    state = resolveT02ViaEngine(CASE_001_CONTENT_PACK, state);
    const validSnap = buildSecondHalfHandoffSnapshot(
      CASE_001_CONTENT_PACK,
      state,
      createInitialFirstHalfSceneFindings(),
    );
    expect(
      validateSecondHalfHandoffSnapshot(validSnap, CASE_001_CONTENT_PACK).valid,
    ).toBe(true);

    // 1. Tampered readiness boolean
    const badReadiness = {
      ...validSnap,
      secondHalfReadiness: {
        ...validSnap.secondHalfReadiness,
        hasConfessionV2: true,
      },
    };
    expect(
      validateSecondHalfHandoffSnapshot(badReadiness, CASE_001_CONTENT_PACK).valid,
    ).toBe(false);

    // 2. Tampered nonLinearAuditEligible
    const badFlag = {
      ...validSnap,
      nonLinearAuditEligible: false,
    };
    expect(validateSecondHalfHandoffSnapshot(badFlag, CASE_001_CONTENT_PACK).valid).toBe(
      false,
    );

    // 3. Duplicate resolved trigger
    const dupTrigger = {
      ...validSnap,
      resolvedFirstHalfTriggers: ['T01', 'T01', 'T02'] as const,
    };
    expect(
      validateSecondHalfHandoffSnapshot(dupTrigger, CASE_001_CONTENT_PACK).valid,
    ).toBe(false);

    // 4. Drifted workbenchState.progress
    const driftedWorkbench = {
      ...validSnap,
      workbenchState: {
        ...validSnap.workbenchState,
        progress: {
          ...validSnap.workbenchState.progress,
          resolvedTriggerIds: ['T01'] as const,
        },
      },
    };
    expect(
      validateSecondHalfHandoffSnapshot(driftedWorkbench, CASE_001_CONTENT_PACK).valid,
    ).toBe(false);

    // 5. Missing unlocked evidence version in unlockedEvidenceVersions
    const missingVersion = {
      ...validSnap,
      unlockedEvidenceVersions: validSnap.unlockedEvidenceVersions.slice(1),
    };
    expect(
      validateSecondHalfHandoffSnapshot(missingVersion, CASE_001_CONTENT_PACK).valid,
    ).toBe(false);

    // 6. Trigger missing its prerequisite & unlock payload in progress
    const badPrereqProgress = {
      ...validSnap.progress,
      resolvedTriggerIds: ['T03'] as const,
    };
    const badPrereq = {
      ...validSnap,
      progress: badPrereqProgress,
      workbenchState: { ...validSnap.workbenchState, progress: badPrereqProgress },
      resolvedFirstHalfTriggers: ['T03'] as const,
      unresolvedFirstHalfTriggers: ['T01', 'T02', 'T04', 'T05', 'T06', 'T07'] as const,
    };
    const prereqRes = validateSecondHalfHandoffSnapshot(badPrereq, CASE_001_CONTENT_PACK);
    expect(prereqRes.valid).toBe(false);
    expect(prereqRes.errors.some((e) => e.includes('prerequisite'))).toBe(true);
  });
});
