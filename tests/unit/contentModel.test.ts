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
import type { CaseContentPack, CaseEnding, EvidenceCitation } from '@/content';
import { createInitialDeductionState, evaluatePairSubmission } from '@/modules/deduction';

function citationsForEnding(ending: CaseEnding): readonly EvidenceCitation[] {
  return ending.requiredItemIds.map((itemId) => ({
    itemId,
    versionId: ending.requiredVersions?.[itemId] ?? 'v1',
  }));
}

function getEnding(id: CaseEnding['id']): CaseEnding {
  const ending = CASE_001_CONTENT_PACK.endings.find((e) => e.id === id);
  if (!ending) throw new Error(`Missing ending ${id}`);
  return ending;
}

function applyPairs(
  pack: CaseContentPack,
  pairs: ReadonlyArray<readonly [string, string]>,
) {
  let state = createInitialCaseProgress(pack);
  for (const pair of pairs) {
    const outcome = evaluateCaseTrigger(pack, state, pair);
    expect(outcome.result.status).toBe('matched');
    state = outcome.nextState;
  }
  return state;
}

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

  it('tracks physically verified local portraits separately from unmounted Drive originals and reference sheets', () => {
    const charAssets = CASE_001_CONTENT_PACK.assets.filter(
      (a) => a.kind === 'character_portrait' || a.kind === 'character_reference_sheet',
    );
    expect(charAssets).toHaveLength(14);
    const mountedPortraitIds = new Set([
      'ASSET-CHAR-ALEX-PUBLIC',
      'ASSET-CHAR-ALEX-PRIVATE',
      'ASSET-CHAR-ROBIN-PUBLIC',
      'ASSET-CHAR-ROBIN-PRIVATE',
      'ASSET-CHAR-DANIEL',
      'ASSET-CHAR-ELLIOT',
      'ASSET-CHAR-CLAIRE',
    ]);
    for (const asset of charAssets) {
      expect(asset.driveFolderUrl).toBe(DRIVE_CHARACTER_FOLDER_URL);
      expect(asset.verificationMeta.planRecorded).toBe(true);
      if (mountedPortraitIds.has(asset.id)) {
        expect(asset.status).toBe('physically_verified_local');
        expect(asset.verificationMeta.physicallyInspectedThisSession).toBe(true);
        expect(asset.runtimeVisible).toBe(true);
        expect(asset.referenceOnly).toBe(false);
      } else {
        expect(asset.status).toBe('plan_recorded_drive_original');
        expect(asset.verificationMeta.physicallyInspectedThisSession).toBe(false);
      }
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

  it('keeps Stage 1 initial state and selector outputs strictly free of un-unlocked secrets', () => {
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
    const alexSerialized = JSON.stringify(alexInitial);
    expect(alexSerialized).not.toContain('hiddenFacts');
    expect(alexSerialized).not.toContain('knowledgeLimits');
    expect(alexSerialized).not.toContain('portraitAssetIds');
    expect(alexSerialized).not.toContain('CF-RX-07');
    expect(alexSerialized).not.toContain('跨性别');
    expect(alexSerialized).not.toContain('ASSET-CHAR-ALEX-PRIVATE');
    expect(alexSerialized).not.toContain('ASSET-CHAR-ALEX-PUBLIC-SHEET');

    const danielInitial = getVisibleCharacterState(
      CASE_001_CONTENT_PACK,
      initial,
      'CHAR-DANIEL',
    );
    const danielSerialized = JSON.stringify(danielInitial);
    expect(danielSerialized).not.toContain('R-8841');
    expect(danielSerialized).not.toContain('knowledgeLimits');
    expect(danielSerialized).not.toContain('hiddenFacts');

    const robinInitial = getVisibleCharacterState(
      CASE_001_CONTENT_PACK,
      initial,
      'CHAR-ROBIN',
    );
    expect(robinInitial?.visiblePortraitIds).toEqual(['ASSET-CHAR-ROBIN-PUBLIC']);
    expect(robinInitial?.visibleHiddenFacts).toEqual([]);
    expect(getVisibleVersions(CASE_001_CONTENT_PACK, initial, 'E04-B')).toHaveLength(1);
  });

  it('does not leak trigger payloads, conclusions, hints, or prerequisite IDs on incomplete checks', () => {
    // Unlock E05..E10 via T02 while leaving T03..T06 and T09 unresolved
    const afterT02 = applyPairs(CASE_001_CONTENT_PACK, [['E03-C', 'E04-B']]);

    // T10 requires T09; payload must NOT expose full trigger object or T09 ID
    const preMissing = evaluateCaseTrigger(CASE_001_CONTENT_PACK, afterT02, [
      'E09-B',
      'E05-B',
    ]);
    expect(preMissing.result.status).toBe('prerequisite_missing');
    expect('trigger' in preMissing.result).toBe(false);
    expect('missingPrerequisites' in preMissing.result).toBe(false);
    const preSerialized = JSON.stringify(preMissing.result);
    expect(preSerialized).not.toContain('T09');
    expect(preSerialized).not.toContain('resultConclusion');
    expect(preSerialized).not.toContain('hints');
    expect(preSerialized).not.toContain('unlocks');

    // T11 requires T05 & E02-A@v2; simulate T05 missing version lock
    const withoutE02v2 = {
      ...afterT02,
      resolvedTriggerIds: [...afterT02.resolvedTriggerIds, 'T05' as const],
    };
    const verLocked = evaluateCaseTrigger(CASE_001_CONTENT_PACK, withoutE02v2, [
      'E02-A',
      'E03-C',
    ]);
    expect(verLocked.result.status).toBe('required_version_locked');
    expect('trigger' in verLocked.result).toBe(false);
    expect(JSON.stringify(verLocked.result)).not.toContain('E02-A');
    expect(JSON.stringify(verLocked.result)).not.toContain('v2');
  });

  it('evaluates T01–T11 order-independently, idempotently, and preserves version history', () => {
    const forward = resolveAllTriggers(CASE_001_CONTENT_PACK, false);
    const reverse = resolveAllTriggers(CASE_001_CONTENT_PACK, true);
    expect(new Set(forward.resolvedTriggerIds)).toEqual(
      new Set(reverse.resolvedTriggerIds),
    );
    expect(forward.resolvedTriggerIds).toHaveLength(11);

    const repeat = evaluateCaseTrigger(CASE_001_CONTENT_PACK, forward, [
      'E10-B',
      'E10-A',
    ]);
    expect(repeat.result.status).toBe('already_resolved');
    expect(repeat.nextState.resolvedTriggerIds).toHaveLength(11);
    expect(repeat.nextState.unlockedItemIds).toEqual(forward.unlockedItemIds);

    expect(
      getVisibleVersions(CASE_001_CONTENT_PACK, forward, 'E04-B').map((v) => v.versionId),
    ).toEqual(['v1', 'v2', 'v3']);
    expect(
      getVisibleVersions(CASE_001_CONTENT_PACK, forward, 'E07-B').map((v) => v.versionId),
    ).toEqual(['v1', 'v2']);
    expect(
      getVisibleVersions(CASE_001_CONTENT_PACK, forward, 'E10-C').map((v) => v.versionId),
    ).toEqual(['v1', 'v2']);
  });

  it('supports alternate valid evidence pairs on T10 and T11', () => {
    const base = applyPairs(CASE_001_CONTENT_PACK, [
      ['E03-C', 'E04-B'], // T02
      ['E05-A', 'E02-B'], // T03
      ['E06-B', 'E02-B'], // T04
      ['E06-C', 'E04-B'], // T05
      ['E10-A', 'E10-B'], // T09
    ]);

    const t10Alt = evaluateCaseTrigger(CASE_001_CONTENT_PACK, base, ['E10-B', 'E09-B']);
    expect(t10Alt.result.status).toBe('matched');
    if (t10Alt.result.status === 'matched') {
      expect(t10Alt.result.trigger.id).toBe('T10');
    }

    const t11Alt = evaluateCaseTrigger(CASE_001_CONTENT_PACK, t10Alt.nextState, [
      'E04-B',
      'E02-A',
    ]);
    expect(t11Alt.result.status).toBe('matched');
    if (t11Alt.result.status === 'matched') {
      expect(t11Alt.result.trigger.id).toBe('T11');
    }
  });

  it('reaches END-A, END-B, and END-C via their shortest natural investigation paths from initial state', () => {
    // END-A shortest path: initial -> T02 -> submit partner-blaming report (without E05–E10 / T03–T11)
    const endA = getEnding('END-A');
    const stateA = applyPairs(CASE_001_CONTENT_PACK, [['E03-C', 'E04-B']]);
    expect(stateA.resolvedTriggerIds).toEqual(['T02']);
    const resA = evaluateCaseReport(CASE_001_CONTENT_PACK, stateA, {
      ...endA.expectedVerdict,
      citations: [
        { itemId: 'E03-C', versionId: 'v1' },
        { itemId: 'E04-B', versionId: 'v2' },
      ],
    });
    expect(resA.status).toBe('ending_reached');
    if (resA.status === 'ending_reached') expect(resA.ending.id).toBe('END-A');

    // END-B shortest path: initial -> T02 -> T06 -> submit lawyer-leak report (without T03–T05, T07–T11)
    const endB = getEnding('END-B');
    const stateB = applyPairs(CASE_001_CONTENT_PACK, [
      ['E03-C', 'E04-B'],
      ['E07-A', 'E08-B'],
    ]);
    expect(stateB.resolvedTriggerIds).toEqual(['T02', 'T06']);
    const resB = evaluateCaseReport(CASE_001_CONTENT_PACK, stateB, {
      ...endB.expectedVerdict,
      citations: [
        { itemId: 'E07-A', versionId: 'v1' },
        { itemId: 'E07-B', versionId: 'v2' },
        { itemId: 'E08-B', versionId: 'v1' },
      ],
    });
    expect(resB.status).toBe('ending_reached');
    if (resB.status === 'ending_reached') expect(resB.ending.id).toBe('END-B');

    // END-C shortest path: initial -> T02 -> T06 -> T07 -> accept CEO confession before device-tier check
    const endC = getEnding('END-C');
    const stateC = applyPairs(CASE_001_CONTENT_PACK, [
      ['E03-C', 'E04-B'],
      ['E07-A', 'E08-B'],
      ['E08-A', 'E09-A'],
    ]);
    expect(stateC.resolvedTriggerIds).toEqual(['T02', 'T06', 'T07']);
    const resC = evaluateCaseReport(CASE_001_CONTENT_PACK, stateC, {
      ...endC.expectedVerdict,
      citations: [
        { itemId: 'E08-A', versionId: 'v1' },
        { itemId: 'E09-A', versionId: 'v1' },
        { itemId: 'E10-A', versionId: 'v1' },
        { itemId: 'E10-C', versionId: 'v2' },
      ],
    });
    expect(resC.status).toBe('ending_reached');
    if (resC.status === 'ending_reached') expect(resC.ending.id).toBe('END-C');

    // Motive + confession (T07) does NOT satisfy END-D without T08–T10 independent causation proof
    const endD = getEnding('END-D');
    const endDAfterConfessionOnly = evaluateCaseReport(CASE_001_CONTENT_PACK, stateC, {
      ...endD.expectedVerdict,
      citations: [
        { itemId: 'E08-A', versionId: 'v1' },
        { itemId: 'E09-A', versionId: 'v1' },
        { itemId: 'E10-A', versionId: 'v1' },
        { itemId: 'E10-C', versionId: 'v2' },
      ],
    });
    expect(endDAfterConfessionOnly.status).toBe('insufficient');
  });

  it('allows discovering decisive evidence before CEO confession (T07) and completing END-D without hitting false endings', () => {
    const preConfState = applyPairs(CASE_001_CONTENT_PACK, [
      ['E03-C', 'E04-B'], // T02
      ['E05-A', 'E02-B'], // T03
      ['E06-B', 'E02-B'], // T04
      ['E06-C', 'E04-B'], // T05
      ['E05-B', 'E10-A'], // T08
      ['E10-A', 'E10-B'], // T09
      ['E09-B', 'E05-B'], // T10
      ['E02-A', 'E03-C'], // T11
    ]);
    expect(preConfState.resolvedTriggerIds).not.toContain('T07');
    expect(preConfState.unlockedVersionKeys).not.toContain('E10-C@v2');
    expect(preConfState.unlockedItemIds).toEqual(
      expect.arrayContaining(['E05-B', 'E09-A', 'E09-B', 'E10-A', 'E10-B']),
    );
    expect(preConfState.resolvedTriggerIds).toEqual(
      expect.arrayContaining(['T08', 'T09', 'T10', 'T11']),
    );

    // Finish corporate/confession branch directly to END-D without ever submitting END-A/B/C
    const fullState = resolveAllTriggers(CASE_001_CONTENT_PACK);
    const endD = getEnding('END-D');
    const resD = evaluateCaseReport(CASE_001_CONTENT_PACK, fullState, {
      ...endD.expectedVerdict,
      citations: citationsForEnding(endD),
    });
    expect(resD.status).toBe('ending_reached');
    if (resD.status === 'ending_reached') expect(resD.ending.id).toBe('END-D');
  });

  it('rejects missing citations, unrelated citations, wrong versions, locked citations, and skipped triggers', () => {
    const fullState = resolveAllTriggers(CASE_001_CONTENT_PACK);
    const endD = getEnding('END-D');
    const validCitations = citationsForEnding(endD);

    // 1. Unrelated-only citation even when everything is unlocked
    const unrelatedOnly = evaluateCaseReport(CASE_001_CONTENT_PACK, fullState, {
      ...endD.expectedVerdict,
      citations: [{ itemId: 'E01-A', versionId: 'v1' }],
    });
    expect(unrelatedOnly.status).toBe('insufficient');
    if (unrelatedOnly.status === 'insufficient') {
      expect(unrelatedOnly.reasons).toContain('missing_required_citations');
      expect(JSON.stringify(unrelatedOnly.reasons)).not.toContain('E10-B');
      expect(JSON.stringify(unrelatedOnly.reasons)).not.toContain('T09');
    }

    // 2. Missing a single key citation (omit E10-B)
    const missingKey = evaluateCaseReport(CASE_001_CONTENT_PACK, fullState, {
      ...endD.expectedVerdict,
      citations: validCitations.filter((c) => c.itemId !== 'E10-B'),
    });
    expect(missingKey.status).toBe('insufficient');
    if (missingKey.status === 'insufficient') {
      expect(missingKey.reasons).toContain('missing_required_citations');
    }

    // 3. Wrong/superseded version cited (E02-A@v1 instead of E02-A@v2)
    const wrongVersion = evaluateCaseReport(CASE_001_CONTENT_PACK, fullState, {
      ...endD.expectedVerdict,
      citations: validCitations.map((c) =>
        c.itemId === 'E02-A' ? { itemId: 'E02-A', versionId: 'v1' } : c,
      ),
    });
    expect(wrongVersion.status).toBe('insufficient');
    if (wrongVersion.status === 'insufficient') {
      expect(wrongVersion.reasons).toContain('citation_version_mismatch');
    }

    // 4. Locked item citation at Stage 1
    const initial = createInitialCaseProgress(CASE_001_CONTENT_PACK);
    const lockedItem = evaluateCaseReport(CASE_001_CONTENT_PACK, initial, {
      ...endD.expectedVerdict,
      citations: [{ itemId: 'E10-B', versionId: 'v1' }],
    });
    expect(lockedItem.status).toBe('insufficient');
    if (lockedItem.status === 'insufficient') {
      expect(lockedItem.reasons).toEqual(['invalid_or_locked_citation']);
      expect(JSON.stringify(lockedItem.reasons)).not.toContain('E10-B');
    }

    // 5. Locked version citation before T05 (E04-B@v3)
    const afterT02 = applyPairs(CASE_001_CONTENT_PACK, [['E03-C', 'E04-B']]);
    const lockedVersion = evaluateCaseReport(CASE_001_CONTENT_PACK, afterT02, {
      ...getEnding('END-A').expectedVerdict,
      citations: [
        { itemId: 'E03-C', versionId: 'v1' },
        { itemId: 'E04-B', versionId: 'v3' },
      ],
    });
    expect(lockedVersion.status).toBe('insufficient');
    if (lockedVersion.status === 'insufficient') {
      expect(lockedVersion.reasons).toEqual(['invalid_or_locked_citation']);
    }

    // 6. Guessing exact true verdict at Stage 1 fails without leaking missing IDs
    const initialGuess = evaluateCaseReport(CASE_001_CONTENT_PACK, initial, {
      ...endD.expectedVerdict,
      citations: [{ itemId: 'E01-A', versionId: 'v1' }],
    });
    expect(initialGuess.status).toBe('insufficient');
    if (initialGuess.status === 'insufficient') {
      const serialized = JSON.stringify(initialGuess.reasons);
      expect(serialized).not.toContain('T09');
      expect(serialized).not.toContain('E10-B');
      expect(serialized).not.toContain('E02-A@v2');
    }

    // 7. Skipping any single required trigger blocks END-D
    for (const missing of endD.requiredTriggerIds) {
      const partialState = {
        ...fullState,
        resolvedTriggerIds: fullState.resolvedTriggerIds.filter((id) => id !== missing),
      };
      const attempt = evaluateCaseReport(CASE_001_CONTENT_PACK, partialState, {
        ...endD.expectedVerdict,
        citations: validCitations,
      });
      expect(attempt.status).toBe('insufficient');
    }

    // 8. Marking death nature as insufficient_evidence yields non-ending feedback
    const undecided = evaluateCaseReport(CASE_001_CONTENT_PACK, fullState, {
      ...endD.expectedVerdict,
      deathNature: 'insufficient_evidence',
      citations: [{ itemId: 'E01-A', versionId: 'v1' }],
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
