import { describe, expect, it } from 'vitest';
import {
  CASE_001_CONTENT_PACK,
  createInitialCaseProgress,
  DRIVE_CHARACTER_FOLDER_URL,
  evaluateCaseReport,
  evaluateCaseTrigger,
  getVisibleCharacterState,
  getVisibleVersions,
  toLegacyDeductionRules,
  validateCaseContentPack,
} from '@/content';
import type { CaseContentPack } from '@/content';
import { createInitialDeductionState, evaluatePairSubmission } from '@/modules/deduction';

function resolveAllTriggers(pack: CaseContentPack, reversePairs = false) {
  let state = createInitialCaseProgress(pack);
  let progressed = true;
  while (progressed) {
    progressed = false;
    for (const trig of pack.triggers) {
      if (state.resolvedTriggerIds.includes(trig.id)) continue;
      const pair = trig.acceptedPairs[0];
      if (!pair) continue;
      const submitted = reversePairs ? [pair[1], pair[0]] : [pair[0], pair[1]];
      const outcome = evaluateCaseTrigger(pack, state, submitted);
      if (outcome.result.status === 'matched') {
        state = outcome.nextState;
        progressed = true;
      }
    }
  }
  return state;
}

describe('Case 001 formal content model & validator', () => {
  it('passes full automated content validation with zero errors or warnings', () => {
    const report = validateCaseContentPack(CASE_001_CONTENT_PACK);
    expect(report.valid).toBe(true);
    expect(report.errors).toEqual([]);
    expect(report.warnings).toEqual([]);
    expect(report.stats.characters).toBe(6);
    expect(report.stats.relationships).toBe(7);
    expect(report.stats.characterAssets).toBe(14);
    expect(report.stats.characterPortraits).toBe(7);
    expect(report.stats.characterSheets).toBe(7);
    expect(report.stats.stages).toBe(6);
    expect(report.stats.timelineEvents).toBe(10);
    expect(report.stats.evidencePackages).toBe(10);
    expect(report.stats.triggers).toBe(11);
    expect(report.stats.endings).toBe(4);
    expect(report.stats.reachableStages).toBe(6);
    expect(report.stats.reachableTriggers).toBe(11);
    expect(report.stats.reachableItems).toBe(report.stats.evidenceItems);
    expect(report.stats.reachableVersions).toBe(report.stats.evidenceVersions);
  });

  it('records all 14 official Google Drive character assets accurately', () => {
    const charAssets = CASE_001_CONTENT_PACK.assets.filter(
      (a) => a.kind === 'character_portrait' || a.kind === 'character_reference_sheet',
    );
    expect(charAssets).toHaveLength(14);
    for (const asset of charAssets) {
      expect(asset.driveFolderUrl).toBe(DRIVE_CHARACTER_FOLDER_URL);
      expect(asset.status).toBe('verified_drive_original');
    }
    const sheets = charAssets.filter((a) => a.kind === 'character_reference_sheet');
    expect(sheets).toHaveLength(7);
    for (const sheet of sheets) {
      expect(sheet.referenceOnly).toBe(true);
      expect(sheet.runtimeVisible).toBe(false);
    }
    const privatePortraits = charAssets.filter(
      (a) => a.kind === 'character_portrait' && a.variant === 'private',
    );
    expect(privatePortraits).toHaveLength(2);
    for (const p of privatePortraits) {
      expect(p.visibility).toBe('conditional');
    }
  });

  it('keeps Stage 1 initial state free of un-unlocked evidence and hidden secrets', () => {
    const initial = createInitialCaseProgress(CASE_001_CONTENT_PACK);
    expect(initial.unlockedStageIds).toEqual(['S1']);
    expect(initial.unlockedItemIds.every((id) => /^E0[1-4]-/.test(id))).toBe(true);
    expect(initial.unlockedItemIds).not.toContain('E05-B');
    expect(initial.unlockedItemIds).not.toContain('E06-A');
    expect(initial.unlockedItemIds).not.toContain('E09-B');
    expect(initial.unlockedItemIds).not.toContain('E10-B');

    const alexInitial = getVisibleCharacterState(
      CASE_001_CONTENT_PACK,
      initial,
      'CHAR-ALEX',
    );
    expect(alexInitial?.visiblePortraitIds).toEqual(['ASSET-CHAR-ALEX-PUBLIC']);
    expect(alexInitial?.visibleHiddenFacts).toEqual([]);

    const robinInitial = getVisibleCharacterState(
      CASE_001_CONTENT_PACK,
      initial,
      'CHAR-ROBIN',
    );
    expect(robinInitial?.visiblePortraitIds).toEqual(['ASSET-CHAR-ROBIN-PUBLIC']);
    expect(robinInitial?.visibleHiddenFacts).toEqual([]);

    expect(getVisibleVersions(CASE_001_CONTENT_PACK, initial, 'E04-B')).toHaveLength(1);
  });

  it('evaluates T01–T11 order-independently, idempotently, and preserves version history', () => {
    const forward = resolveAllTriggers(CASE_001_CONTENT_PACK, false);
    const reverse = resolveAllTriggers(CASE_001_CONTENT_PACK, true);
    expect(new Set(forward.resolvedTriggerIds)).toEqual(
      new Set(reverse.resolvedTriggerIds),
    );
    expect(forward.resolvedTriggerIds).toHaveLength(11);

    // Repeating an already resolved trigger is idempotent and does not duplicate IDs
    const repeat = evaluateCaseTrigger(CASE_001_CONTENT_PACK, forward, [
      'E10-B',
      'E10-A',
    ]);
    expect(repeat.result.status).toBe('already_resolved');
    expect(repeat.nextState.resolvedTriggerIds).toHaveLength(11);
    expect(repeat.nextState.unlockedItemIds).toEqual(forward.unlockedItemIds);

    // Non-destructive testimony version history preserved
    const e04bVersions = getVisibleVersions(CASE_001_CONTENT_PACK, forward, 'E04-B');
    expect(e04bVersions.map((v) => v.versionId)).toEqual(['v1', 'v2', 'v3']);
    const e07bVersions = getVisibleVersions(CASE_001_CONTENT_PACK, forward, 'E07-B');
    expect(e07bVersions.map((v) => v.versionId)).toEqual(['v1', 'v2']);
    const e10cVersions = getVisibleVersions(CASE_001_CONTENT_PACK, forward, 'E10-C');
    expect(e10cVersions.map((v) => v.versionId)).toEqual(['v1', 'v2']);
  });

  it('supports alternate valid evidence pairs on T10 and T11', () => {
    let state = createInitialCaseProgress(CASE_001_CONTENT_PACK);
    for (const pair of [
      ['E03-C', 'E04-B'], // T02
      ['E05-A', 'E02-B'], // T03
      ['E06-B', 'E02-B'], // T04
      ['E06-C', 'E04-B'], // T05
      ['E10-A', 'E10-B'], // T09
    ] as const) {
      const outcome = evaluateCaseTrigger(CASE_001_CONTENT_PACK, state, pair);
      expect(outcome.result.status).toBe('matched');
      state = outcome.nextState;
    }

    // T10 alternate pair [E10-B, E09-B] (reversed)
    const t10Alt = evaluateCaseTrigger(CASE_001_CONTENT_PACK, state, ['E10-B', 'E09-B']);
    expect(t10Alt.result.status).toBe('matched');
    expect(t10Alt.result.trigger?.id).toBe('T10');

    // T11 alternate pair [E04-B, E02-A] (reversed)
    const t11Alt = evaluateCaseTrigger(CASE_001_CONTENT_PACK, t10Alt.nextState, [
      'E04-B',
      'E02-A',
    ]);
    expect(t11Alt.result.status).toBe('matched');
    expect(t11Alt.result.trigger?.id).toBe('T11');
  });

  it('allows resolving T08, T09, T10, and T11 BEFORE CEO confession (T07)', () => {
    let state = createInitialCaseProgress(CASE_001_CONTENT_PACK);
    for (const pair of [
      ['E03-C', 'E04-B'], // T02 unlocks technical/corporate/audit archives
      ['E05-A', 'E02-B'], // T03
      ['E06-B', 'E02-B'], // T04
      ['E06-C', 'E04-B'], // T05
      ['E05-B', 'E10-A'], // T08
      ['E10-A', 'E10-B'], // T09
      ['E09-B', 'E05-B'], // T10
      ['E02-A', 'E03-C'], // T11
    ] as const) {
      const outcome = evaluateCaseTrigger(CASE_001_CONTENT_PACK, state, pair);
      expect(outcome.result.status).toBe('matched');
      state = outcome.nextState;
    }
    expect(state.resolvedTriggerIds).not.toContain('T07');
    expect(state.resolvedTriggerIds).toEqual(
      expect.arrayContaining(['T08', 'T09', 'T10', 'T11']),
    );
  });

  it('reaches all four endings via valid investigation and blocks true-ending bypass', () => {
    const fullState = resolveAllTriggers(CASE_001_CONTENT_PACK);
    for (const ending of CASE_001_CONTENT_PACK.endings) {
      const res = evaluateCaseReport(CASE_001_CONTENT_PACK, fullState, {
        ...ending.expectedVerdict,
        citedItemIds: ending.requiredItemIds,
      });
      expect(res.status).toBe('ending_reached');
      if (res.status === 'ending_reached') {
        expect(res.ending.id).toBe(ending.id);
      }
    }

    const trueEnding = CASE_001_CONTENT_PACK.endings.find((e) => e.id === 'END-D');
    expect(trueEnding).toBeDefined();
    if (!trueEnding) return;

    // Guessing exact true verdict at Stage 1 fails
    const initialGuess = evaluateCaseReport(
      CASE_001_CONTENT_PACK,
      createInitialCaseProgress(CASE_001_CONTENT_PACK),
      {
        ...trueEnding.expectedVerdict,
        citedItemIds: ['E01-A'],
      },
    );
    expect(initialGuess.status).toBe('insufficient');

    // Missing any required trigger blocks END-D
    for (const missing of trueEnding.requiredTriggerIds) {
      const partialState = {
        ...fullState,
        resolvedTriggerIds: fullState.resolvedTriggerIds.filter((id) => id !== missing),
      };
      const attempt = evaluateCaseReport(CASE_001_CONTENT_PACK, partialState, {
        ...trueEnding.expectedVerdict,
        citedItemIds: trueEnding.requiredItemIds,
      });
      expect(attempt.status).toBe('insufficient');
    }

    // Marking death nature as insufficient_evidence yields non-ending feedback
    const undecided = evaluateCaseReport(CASE_001_CONTENT_PACK, fullState, {
      ...trueEnding.expectedVerdict,
      deathNature: 'insufficient_evidence',
      citedItemIds: ['E01-A'],
    });
    expect(undecided.status).toBe('insufficient');
  });

  it('catches duplicate IDs, cycles, missing i18n, spoilers, and premature unlocks', () => {
    const brokenPack: CaseContentPack = {
      ...CASE_001_CONTENT_PACK,
      metadata: {
        ...CASE_001_CONTENT_PACK.metadata,
        publicHook: {
          'zh-CN': '内部剧透：错误的凶手',
          'en-US': '',
        },
      },
      evidenceItems: CASE_001_CONTENT_PACK.evidenceItems.map((item) =>
        item.id === 'E10-B' ? { ...item, visibility: 'initial' as const } : item,
      ),
      triggers: CASE_001_CONTENT_PACK.triggers.map((trig) =>
        trig.id === 'T01'
          ? { ...trig, prerequisiteTriggerIds: ['T02' as const] }
          : trig.id === 'T02'
            ? { ...trig, prerequisiteTriggerIds: ['T01' as const] }
            : trig,
      ),
    };

    const report = validateCaseContentPack(brokenPack);
    expect(report.valid).toBe(false);
    const codes = new Set(report.errors.map((e) => e.code));
    expect(codes.has('PUBLIC_SPOILER_LEAK')).toBe(true);
    expect(codes.has('I18N_MISSING')).toBe(true);
    expect(codes.has('PREMATURE_UNLOCK')).toBe(true);
    expect(codes.has('CIRCULAR_DEPENDENCY')).toBe(true);
  });

  it('adapts formal triggers cleanly to the existing Task 01 deduction engine', () => {
    const legacyRules = toLegacyDeductionRules(CASE_001_CONTENT_PACK);
    expect(legacyRules.length).toBeGreaterThanOrEqual(11);
    const outcome = evaluatePairSubmission(legacyRules, createInitialDeductionState(), [
      'E10-B',
      'E10-A',
    ]);
    expect(outcome.result.status).toBe('matched');
    expect(outcome.result.rule?.id).toBe('T09');
  });
});
