import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { appRoutes } from '@/app/routes';
import { InvestigationWorkbench } from '@/components/workbench/InvestigationWorkbench';
import {
  CASE_001_CONTENT_PACK,
  createInitialCaseProgress,
  evaluateCaseReport,
  evaluateCaseTriggerCitations,
  versionKey,
} from '@/content';
import type { CaseEnding, EvidenceCitation } from '@/content';
import {
  CASE_001_TRIGGER_PROPOSITIONS,
  DEDUCTION_PROPOSITIONS,
  deriveEpistemicBoard,
  getExpectedPropositionForTrigger,
  submitFormalDeduction,
} from '@/modules/deduction';
import { I18nProvider } from '@/modules/i18n';
import {
  applyCaseProgressUpdate,
  createInitialWorkbenchState,
  getCurrentStage,
  getVisibleEvidenceItemDetail,
  getVisibleEvidencePackages,
  saveReaderScrollPosition,
  selectEvidenceItem,
  setCompareVersion,
  setDeductionProposition,
  submitWorkbenchDeduction,
  togglePinEvidence,
} from '@/modules/workbench';

function renderAt(initialEntry: string) {
  const router = createMemoryRouter(appRoutes, {
    initialEntries: [initialEntry],
  });
  return render(
    <I18nProvider defaultLocale="zh-CN">
      <RouterProvider router={router} />
    </I18nProvider>,
  );
}

function getEnding(id: CaseEnding['id']): CaseEnding {
  const ending = CASE_001_CONTENT_PACK.endings.find((e) => e.id === id);
  if (!ending) throw new Error(`Missing ending ${id}`);
  return ending;
}

describe('Task 05 strict versioned deduction engine & state machine', () => {
  it('resolves all 11 triggers (T01–T11) in both forward and reversed citation orders using exact versions', () => {
    const runAll = (reverseOrder: boolean) => {
      let progress = createInitialCaseProgress(CASE_001_CONTENT_PACK);
      const sequence: ReadonlyArray<{
        readonly id: keyof typeof CASE_001_TRIGGER_PROPOSITIONS;
        readonly citations: readonly [EvidenceCitation, EvidenceCitation];
      }> = [
        {
          id: 'T01',
          citations: [
            { itemId: 'E03-A', versionId: 'v1' },
            { itemId: 'E03-B', versionId: 'v1' },
          ],
        },
        {
          id: 'T02',
          citations: [
            { itemId: 'E03-C', versionId: 'v1' },
            { itemId: 'E04-B', versionId: 'v1' },
          ],
        },
        {
          id: 'T03',
          citations: [
            { itemId: 'E05-A', versionId: 'v1' },
            { itemId: 'E02-B', versionId: 'v1' },
          ],
        },
        {
          id: 'T04',
          citations: [
            { itemId: 'E06-B', versionId: 'v1' },
            { itemId: 'E02-B', versionId: 'v1' },
          ],
        },
        {
          id: 'T05',
          citations: [
            { itemId: 'E06-C', versionId: 'v1' },
            { itemId: 'E04-B', versionId: 'v2' },
          ],
        },
        {
          id: 'T06',
          citations: [
            { itemId: 'E07-A', versionId: 'v1' },
            { itemId: 'E08-B', versionId: 'v1' },
          ],
        },
        {
          id: 'T07',
          citations: [
            { itemId: 'E08-A', versionId: 'v1' },
            { itemId: 'E09-A', versionId: 'v1' },
          ],
        },
        {
          id: 'T08',
          citations: [
            { itemId: 'E05-B', versionId: 'v1' },
            { itemId: 'E10-A', versionId: 'v1' },
          ],
        },
        {
          id: 'T09',
          citations: [
            { itemId: 'E10-A', versionId: 'v1' },
            { itemId: 'E10-B', versionId: 'v1' },
          ],
        },
        {
          id: 'T10',
          citations: [
            { itemId: 'E09-B', versionId: 'v1' },
            { itemId: 'E05-B', versionId: 'v1' },
          ],
        },
        {
          id: 'T11',
          citations: [
            { itemId: 'E02-A', versionId: 'v2' },
            { itemId: 'E03-C', versionId: 'v1' },
          ],
        },
      ];

      for (const step of sequence) {
        const pair = reverseOrder
          ? ([step.citations[1], step.citations[0]] as const)
          : step.citations;
        const prop = CASE_001_TRIGGER_PROPOSITIONS[step.id];
        const out = submitFormalDeduction(
          CASE_001_CONTENT_PACK,
          progress,
          { citations: pair, propositionId: prop },
          1,
        );
        expect(out.feedback.status).toBe('matched');
        expect(out.resolvedTriggerId).toBe(step.id);
        progress = out.nextState;
      }

      return progress;
    };

    const forward = runAll(false);
    const reverse = runAll(true);
    expect(forward.resolvedTriggerIds).toHaveLength(11);
    expect(new Set(forward.resolvedTriggerIds)).toEqual(
      new Set(reverse.resolvedTriggerIds),
    );
    expect(new Set(forward.unlockedItemIds)).toEqual(new Set(reverse.unlockedItemIds));
    expect(new Set(forward.unlockedVersionKeys)).toEqual(
      new Set(reverse.unlockedVersionKeys),
    );
    expect(new Set(forward.unlockedHiddenFactIds)).toEqual(
      new Set(reverse.unlockedHiddenFactIds),
    );
    expect(new Set(forward.unlockedRelationshipIds)).toEqual(
      new Set(reverse.unlockedRelationshipIds),
    );

    // Check END-D still succeeds cleanly with exact versioned citations
    const endD = getEnding('END-D');
    const reportRes = evaluateCaseReport(CASE_001_CONTENT_PACK, forward, {
      ...endD.expectedVerdict,
      citations: endD.requiredItemIds.map((itemId) => ({
        itemId,
        versionId: endD.requiredVersions?.[itemId] ?? 'v1',
      })),
    });
    expect(reportRes.status).toBe('ending_reached');
    if (reportRes.status === 'ending_reached') {
      expect(reportRes.ending.id).toBe('END-D');
    }
  });

  it('rejects old versions even when newer versions are unlocked (T05 E04-B@v1 & T11 E02-A@v1)', () => {
    let progress = createInitialCaseProgress(CASE_001_CONTENT_PACK);
    for (const step of [
      {
        citations: [
          { itemId: 'E03-C', versionId: 'v1' },
          { itemId: 'E04-B', versionId: 'v1' },
        ],
        prop: 'testimony_contradiction' as const,
      },
      {
        citations: [
          { itemId: 'E05-A', versionId: 'v1' },
          { itemId: 'E02-B', versionId: 'v1' },
        ],
        prop: 'anomaly_correlation' as const,
      },
      {
        citations: [
          { itemId: 'E06-B', versionId: 'v1' },
          { itemId: 'E02-B', versionId: 'v1' },
        ],
        prop: 'anomaly_correlation' as const,
      },
    ]) {
      const out = evaluateCaseTriggerCitations(
        CASE_001_CONTENT_PACK,
        progress,
        step.citations,
        {
          propositionId: step.prop,
          expectedPropositionForTrigger: getExpectedPropositionForTrigger,
        },
      );
      expect(out.result.status).toBe('matched');
      progress = out.nextState;
    }

    // E04-B@v2 IS unlocked, but player submits OLD E04-B@v1 with E06-C@v1 -> MUST FAIL!
    expect(progress.unlockedVersionKeys).toContain(versionKey('E04-B', 'v2'));
    const t05Old = evaluateCaseTriggerCitations(
      CASE_001_CONTENT_PACK,
      progress,
      [
        { itemId: 'E06-C', versionId: 'v1' },
        { itemId: 'E04-B', versionId: 'v1' },
      ],
      {
        propositionId: 'testimony_contradiction',
        expectedPropositionForTrigger: getExpectedPropositionForTrigger,
      },
    );
    expect(t05Old.result.status).toBe('version_mismatch');
    expect(t05Old.nextState.resolvedTriggerIds).not.toContain('T05');
    expect(JSON.stringify(t05Old.result)).not.toContain('T05');
    expect(JSON.stringify(t05Old.result)).not.toContain('v2');

    // Reversed order yields identical rejection
    const t05OldRev = evaluateCaseTriggerCitations(
      CASE_001_CONTENT_PACK,
      progress,
      [
        { itemId: 'E04-B', versionId: 'v1' },
        { itemId: 'E06-C', versionId: 'v1' },
      ],
      {
        propositionId: 'testimony_contradiction',
        expectedPropositionForTrigger: getExpectedPropositionForTrigger,
      },
    );
    expect(t05OldRev.result.status).toBe('version_mismatch');

    // Now submit valid E04-B@v2 + E06-C@v1 -> T05 passes & unlocks E02-A@v2!
    const t05Valid = evaluateCaseTriggerCitations(
      CASE_001_CONTENT_PACK,
      progress,
      [
        { itemId: 'E06-C', versionId: 'v1' },
        { itemId: 'E04-B', versionId: 'v2' },
      ],
      {
        propositionId: 'testimony_contradiction',
        expectedPropositionForTrigger: getExpectedPropositionForTrigger,
      },
    );
    expect(t05Valid.result.status).toBe('matched');
    progress = t05Valid.nextState;
    expect(progress.unlockedVersionKeys).toContain(versionKey('E02-A', 'v2'));

    // For T11, citing OLD E02-A@v1 even when E02-A@v2 is unlocked -> MUST FAIL!
    const t11Old = evaluateCaseTriggerCitations(
      CASE_001_CONTENT_PACK,
      progress,
      [
        { itemId: 'E02-A', versionId: 'v1' },
        { itemId: 'E03-C', versionId: 'v1' },
      ],
      {
        propositionId: 'timeline_or_causation',
        expectedPropositionForTrigger: getExpectedPropositionForTrigger,
      },
    );
    expect(t11Old.result.status).toBe('version_mismatch');
    expect(t11Old.nextState.resolvedTriggerIds).not.toContain('T11');

    // Re-submitting T05 with OLD E04-B@v1 after T05 is resolved MUST NOT report matched/already_resolved!
    const t05RepeatOld = evaluateCaseTriggerCitations(
      CASE_001_CONTENT_PACK,
      progress,
      [
        { itemId: 'E06-C', versionId: 'v1' },
        { itemId: 'E04-B', versionId: 'v1' },
      ],
      {
        propositionId: 'testimony_contradiction',
        expectedPropositionForTrigger: getExpectedPropositionForTrigger,
      },
    );
    expect(t05RepeatOld.result.status).toBe('version_mismatch');

    // Valid T11 using alternate pair E02-A@v2 + E04-B@v3 succeeds!
    const t11Alt = evaluateCaseTriggerCitations(
      CASE_001_CONTENT_PACK,
      progress,
      [
        { itemId: 'E04-B', versionId: 'v3' },
        { itemId: 'E02-A', versionId: 'v2' },
      ],
      {
        propositionId: 'timeline_or_causation',
        expectedPropositionForTrigger: getExpectedPropositionForTrigger,
      },
    );
    expect(t11Alt.result.status).toBe('matched');
  });

  it('rejects nonexistent, locked, duplicate, and wrong-proposition submissions without leaking answers', () => {
    const initial = createInitialCaseProgress(CASE_001_CONTENT_PACK);

    // Nonexistent item / version
    expect(
      evaluateCaseTriggerCitations(CASE_001_CONTENT_PACK, initial, [
        { itemId: 'NOPE-1', versionId: 'v1' },
        { itemId: 'E03-A', versionId: 'v1' },
      ]).result.status,
    ).toBe('invalid_citation');
    expect(
      evaluateCaseTriggerCitations(CASE_001_CONTENT_PACK, initial, [
        { itemId: 'E03-A', versionId: 'v99' },
        { itemId: 'E03-B', versionId: 'v1' },
      ]).result.status,
    ).toBe('invalid_citation');

    // Locked item
    expect(
      evaluateCaseTriggerCitations(CASE_001_CONTENT_PACK, initial, [
        { itemId: 'E10-A', versionId: 'v1' },
        { itemId: 'E10-B', versionId: 'v1' },
      ]).result.status,
    ).toBe('locked_item');

    // Unlocked item with locked version
    expect(
      evaluateCaseTriggerCitations(CASE_001_CONTENT_PACK, initial, [
        { itemId: 'E03-C', versionId: 'v1' },
        { itemId: 'E04-B', versionId: 'v2' },
      ]).result.status,
    ).toBe('locked_version');

    // Duplicate item (same itemId, same or different version)
    expect(
      evaluateCaseTriggerCitations(CASE_001_CONTENT_PACK, initial, [
        { itemId: 'E03-A', versionId: 'v1' },
        { itemId: 'E03-A', versionId: 'v1' },
      ]).result.status,
    ).toBe('need_two_distinct');

    // Valid pair (T01) with missing proposition
    expect(
      submitFormalDeduction(
        CASE_001_CONTENT_PACK,
        initial,
        {
          citations: [
            { itemId: 'E03-A', versionId: 'v1' },
            { itemId: 'E03-B', versionId: 'v1' },
          ],
          propositionId: null,
        },
        1,
      ).feedback.status,
    ).toBe('need_proposition');

    // Valid pair (T01) with WRONG proposition -> rejected cleanly without leaking
    const wrongProp = submitFormalDeduction(
      CASE_001_CONTENT_PACK,
      initial,
      {
        citations: [
          { itemId: 'E03-A', versionId: 'v1' },
          { itemId: 'E03-B', versionId: 'v1' },
        ],
        propositionId: 'motive_or_contact',
      },
      1,
    );
    expect(wrongProp.feedback.status).toBe('proposition_mismatch');
    expect(wrongProp.nextState.resolvedTriggerIds).toEqual([]);
    expect(JSON.stringify(wrongProp.feedback)).not.toContain('identity_link');
    expect(JSON.stringify(wrongProp.feedback)).not.toContain('T01');
  });

  it('keeps T01 strictly as a pending identity hypothesis until corroborated by T02', () => {
    let progress = createInitialCaseProgress(CASE_001_CONTENT_PACK);

    const t01 = submitFormalDeduction(
      CASE_001_CONTENT_PACK,
      progress,
      {
        citations: [
          { itemId: 'E03-A', versionId: 'v1' },
          { itemId: 'E03-B', versionId: 'v1' },
        ],
        propositionId: 'identity_link',
      },
      1,
    );
    expect(t01.feedback.status).toBe('matched');
    progress = t01.nextState;

    // T01 MUST NOT unlock identity hidden facts or portraits!
    expect(progress.unlockedHiddenFactIds).toEqual([]);
    expect(progress.unlockedPortraitAssetIds).not.toContain('ASSET-CHAR-ROBIN-PRIVATE');

    const boardAfterT01 = deriveEpistemicBoard(CASE_001_CONTENT_PACK, progress);
    expect(boardAfterT01.pendingHypotheses).toHaveLength(1);
    expect(boardAfterT01.pendingHypotheses[0]?.triggerId).toBe('T01');
    expect(boardAfterT01.pendingHypotheses[0]?.corroborationState).toBe('pending');
    expect(boardAfterT01.establishedFacts).toEqual([]);
    expect(boardAfterT01.witnessTestimonies).toEqual([]);

    // Now resolve T02 -> T01 hypothesis becomes corroborated while retaining hypothesis classification
    const t02 = submitFormalDeduction(
      CASE_001_CONTENT_PACK,
      progress,
      {
        citations: [
          { itemId: 'E03-C', versionId: 'v1' },
          { itemId: 'E04-B', versionId: 'v1' },
        ],
        propositionId: 'testimony_contradiction',
      },
      2,
    );
    expect(t02.feedback.status).toBe('matched');
    progress = t02.nextState;

    const boardAfterT02 = deriveEpistemicBoard(CASE_001_CONTENT_PACK, progress);
    expect(boardAfterT02.pendingHypotheses[0]?.corroborationState).toBe('corroborated');
    expect(boardAfterT02.pendingHypotheses[0]?.corroboratedByTriggerId).toBe('T02');
    expect(boardAfterT02.witnessTestimonies.map((e) => e.triggerId)).toEqual(['T02']);
    expect(progress.unlockedHiddenFactIds).toEqual(
      expect.arrayContaining(['HF-ALEX-IDENTITY', 'HF-ROBIN-IDENTITY']),
    );
  });

  it('tightens evidence package selectors so partially unlocked packages never leak locked itemIds', () => {
    let progress = createInitialCaseProgress(CASE_001_CONTENT_PACK);
    for (const step of [
      {
        citations: [
          { itemId: 'E03-C', versionId: 'v1' },
          { itemId: 'E04-B', versionId: 'v1' },
        ],
        prop: 'testimony_contradiction' as const,
      },
      {
        citations: [
          { itemId: 'E05-A', versionId: 'v1' },
          { itemId: 'E02-B', versionId: 'v1' },
        ],
        prop: 'anomaly_correlation' as const,
      },
    ]) {
      const out = submitFormalDeduction(
        CASE_001_CONTENT_PACK,
        progress,
        { citations: step.citations, propositionId: step.prop },
        1,
      );
      progress = out.nextState;
    }

    // E06-A and E06-B are unlocked after T03, while E06-C is still locked until T04!
    expect(progress.unlockedItemIds).toContain('E06-A');
    expect(progress.unlockedItemIds).toContain('E06-B');
    expect(progress.unlockedItemIds).not.toContain('E06-C');

    const visiblePkgs = getVisibleEvidencePackages(CASE_001_CONTENT_PACK, progress);
    const e06Pkg = visiblePkgs.find((entry) => entry.pkg.id === 'E06');
    expect(e06Pkg).toBeDefined();
    expect(e06Pkg?.pkg.itemIds).toEqual(['E06-A', 'E06-B']);
    expect(e06Pkg?.pkg.itemIds).not.toContain('E06-C');

    const e06Detail = getVisibleEvidenceItemDetail(
      CASE_001_CONTENT_PACK,
      progress,
      'E06-A',
    );
    expect(e06Detail?.pkg?.itemIds).toEqual(['E06-A', 'E06-B']);
    expect(e06Detail?.pkg?.itemIds).not.toContain('E06-C');
  });

  it('preserves valid pins, scroll positions, and selection on progress updates while pruning invalid references', () => {
    let state = createInitialWorkbenchState(CASE_001_CONTENT_PACK);
    state = selectEvidenceItem(CASE_001_CONTENT_PACK, state, 'E03-A', 'v1');
    state = saveReaderScrollPosition(state, 'E03-A', 240);
    state = togglePinEvidence(CASE_001_CONTENT_PACK, state, 'E03-A', 'v1').state;
    state = togglePinEvidence(CASE_001_CONTENT_PACK, state, 'E03-B', 'v1').state;
    state = setDeductionProposition(state, 'identity_link');

    // Rapid consecutive submits must be idempotent and never lose progress
    state = submitWorkbenchDeduction(CASE_001_CONTENT_PACK, state);
    expect(state.deductionFeedback?.status).toBe('matched');
    expect(state.progress.resolvedTriggerIds).toEqual(['T01']);
    expect(state.pinnedItems).toHaveLength(2);
    expect(state.readerScrollByItem['E03-A']).toBe(240);
    expect(state.selectedItemId).toBe('E03-A');

    // Second rapid click -> already_resolved, zero duplicate unlocks
    state = submitWorkbenchDeduction(CASE_001_CONTENT_PACK, state);
    expect(state.deductionFeedback?.status).toBe('already_resolved');
    expect(state.progress.resolvedTriggerIds).toEqual(['T01']);

    // Progress downgrade prunes invalid versions, compare slots, readItemIds, scroll positions, and pins
    let progressed = createInitialCaseProgress(CASE_001_CONTENT_PACK);
    const t02 = submitFormalDeduction(
      CASE_001_CONTENT_PACK,
      progressed,
      {
        citations: [
          { itemId: 'E03-C', versionId: 'v1' },
          { itemId: 'E04-B', versionId: 'v1' },
        ],
        propositionId: 'testimony_contradiction',
      },
      1,
    );
    progressed = t02.nextState;

    let rich = applyCaseProgressUpdate(CASE_001_CONTENT_PACK, state, progressed);
    rich = selectEvidenceItem(CASE_001_CONTENT_PACK, rich, 'E04-B', 'v2');
    rich = setCompareVersion(CASE_001_CONTENT_PACK, rich, 'E04-B', 'v1');
    rich = selectEvidenceItem(CASE_001_CONTENT_PACK, rich, 'E10-B', 'v1');
    rich = saveReaderScrollPosition(rich, 'E10-B', 500);
    rich = togglePinEvidence(CASE_001_CONTENT_PACK, rich, 'E10-B', 'v1').state;

    const reset = applyCaseProgressUpdate(
      CASE_001_CONTENT_PACK,
      rich,
      createInitialCaseProgress(CASE_001_CONTENT_PACK),
    );
    expect(reset.selectedItemId).toBe('E01-A');
    expect(reset.readItemIds).not.toContain('E10-B');
    expect(reset.readerScrollByItem['E10-B']).toBeUndefined();
    expect(reset.readerScrollByItem['E03-A']).toBe(240);
    expect(reset.selectedVersionByItem['E04-B']).toBe('v1');
    expect(reset.compareVersionByItem['E04-B']).toBeUndefined();
    expect(reset.pinnedItems.some((p) => p.itemId === 'E10-B')).toBe(false);
    expect(reset.pinnedItems.some((p) => p.itemId === 'E03-A')).toBe(true);
  });

  it('keeps proposition options static and spoiler-free across selections', () => {
    expect(DEDUCTION_PROPOSITIONS).toHaveLength(5);
    const serialized = JSON.stringify(DEDUCTION_PROPOSITIONS);
    for (const term of CASE_001_CONTENT_PACK.metadata.spoilerGuard.publicForbiddenTerms) {
      expect(serialized.toLowerCase()).not.toContain(term.toLowerCase());
    }
    expect(serialized).not.toContain('T01');
    expect(serialized).not.toContain('E03-A');
  });

  it('allows a guest starting at / to execute real deductions through the UI, handle failures, repeat safely, and switch locale without losing state', async () => {
    const user = userEvent.setup();
    renderAt('/');

    await user.click(screen.getByRole('link', { name: '进入调查' }));
    expect(screen.getByText('阶段 1 · 异常尸体')).toBeInTheDocument();

    // No rule table or spoiler counts leak initially
    expect(screen.queryByTestId('epistemic-board')).not.toBeInTheDocument();
    expect(document.body.textContent ?? '').not.toContain('/11');

    // Pin E03-A@v1 and E03-B@v1 from the archive rail
    const archive = screen.getByLabelText('已开放证据档案');
    await user.click(within(archive).getByRole('button', { name: /E03-A/ }));
    await user.click(screen.getByTestId('cctv-pin-E03-A'));
    await user.click(within(archive).getByRole('button', { name: /E03-B/ }));
    await user.click(screen.getByTestId('cctv-pin-E03-B'));

    // Submit wrong proposition first -> fails cleanly without leaking answer
    await user.click(screen.getByTestId('proposition-motive_or_contact'));
    await user.click(screen.getByRole('button', { name: '提交推理指证' }));
    const wrongFb = screen.getByTestId('deduction-feedback');
    expect(wrongFb).toHaveAttribute('data-status', 'proposition_mismatch');
    expect(wrongFb.textContent ?? '').not.toContain('身份关联');

    // Submit correct proposition (T01) -> creates pending identity hypothesis & opens Stage 2
    await user.click(screen.getByTestId('proposition-identity_link'));
    await user.click(screen.getByRole('button', { name: '提交推理指证' }));
    const okFb = screen.getByTestId('deduction-feedback');
    expect(okFb).toHaveAttribute('data-status', 'matched');
    expect(okFb).toHaveTextContent('已建立待验证假说');
    expect(screen.getByTestId('board-hypotheses')).toBeInTheDocument();
    expect(document.querySelector('.workbench-stage-title')).toHaveTextContent(
      '阶段 2 · 电梯中的陌生人',
    );
    expect(okFb).toHaveTextContent('阶段 2 · 电梯中的陌生人');

    // Repeat submission is idempotent (no duplicate unlock or duplicate facts)
    await user.click(screen.getByRole('button', { name: '提交推理指证' }));
    expect(screen.getByTestId('deduction-feedback')).toHaveAttribute(
      'data-status',
      'already_resolved',
    );
    expect(
      within(screen.getByTestId('board-hypotheses')).getAllByRole('listitem'),
    ).toHaveLength(1);

    // Live locale switching preserves progress, pins, and epistemic board
    await user.click(screen.getByRole('button', { name: '切换语言' }));
    expect(document.documentElement.lang).toBe('en-US');
    expect(screen.getByTestId('epistemic-board')).toBeInTheDocument();
    expect(screen.getByTestId('pin-slot-0')).toHaveTextContent('E03-A');
    expect(screen.getByTestId('pin-slot-1')).toHaveTextContent('E03-B');
    expect(screen.getByTestId('deduction-feedback')).toHaveAttribute(
      'data-status',
      'already_resolved',
    );
  });

  it('allows resolving decisive non-execution evidence (T08/T09/T10) before CEO confession (T07)', () => {
    let progress = createInitialCaseProgress(CASE_001_CONTENT_PACK);
    for (const step of [
      {
        citations: [
          { itemId: 'E03-C', versionId: 'v1' },
          { itemId: 'E04-B', versionId: 'v1' },
        ],
        prop: 'testimony_contradiction' as const,
      },
      {
        citations: [
          { itemId: 'E05-B', versionId: 'v1' },
          { itemId: 'E10-A', versionId: 'v1' },
        ],
        prop: 'timeline_or_causation' as const,
      },
      {
        citations: [
          { itemId: 'E10-A', versionId: 'v1' },
          { itemId: 'E10-B', versionId: 'v1' },
        ],
        prop: 'timeline_or_causation' as const,
      },
      {
        citations: [
          { itemId: 'E09-B', versionId: 'v1' },
          { itemId: 'E10-B', versionId: 'v1' },
        ],
        prop: 'timeline_or_causation' as const,
      },
    ]) {
      const out = submitFormalDeduction(
        CASE_001_CONTENT_PACK,
        progress,
        { citations: step.citations, propositionId: step.prop },
        1,
      );
      expect(out.feedback.status).toBe('matched');
      progress = out.nextState;
    }

    expect(progress.resolvedTriggerIds).toEqual(
      expect.arrayContaining(['T08', 'T09', 'T10']),
    );
    expect(progress.resolvedTriggerIds).not.toContain('T07');
    expect(progress.unlockedVersionKeys).not.toContain(versionKey('E10-C', 'v2'));
  });

  it('prevents premature spoilers and developer meta text across zh-CN and en-US after T02 (before T07)', () => {
    const t02Out = submitFormalDeduction(
      CASE_001_CONTENT_PACK,
      createInitialCaseProgress(CASE_001_CONTENT_PACK),
      {
        citations: [
          { itemId: 'E03-C', versionId: 'v1' },
          { itemId: 'E04-B', versionId: 'v1' },
        ],
        propositionId: 'testimony_contradiction',
      },
      1,
    );
    expect(t02Out.feedback.status).toBe('matched');
    const afterT02 = t02Out.nextState;

    const metaForbiddenZh = ['假结局', '真结局', '认罪前', '认罪不等于'];
    const metaForbiddenEn = [
      'false ending',
      'true ending',
      'pre-confession',
      'before confession',
      'before any confession',
      'prior to confession',
      'prior to any confession',
      'without waiting for confession',
      'confession ≠ causation',
    ];

    const visiblePkgs = getVisibleEvidencePackages(CASE_001_CONTENT_PACK, afterT02);
    for (const locale of ['zh-CN', 'en-US'] as const) {
      const forbiddenMeta = locale === 'zh-CN' ? metaForbiddenZh : metaForbiddenEn;

      for (const { pkg, items } of visiblePkgs) {
        const pkgText =
          `${pkg.title[locale]} ${pkg.initialAccessNote[locale]}`.toLowerCase();
        for (const term of forbiddenMeta) {
          expect(pkgText).not.toContain(term.toLowerCase());
        }
        if (pkg.id === 'E10') {
          expect(pkgText).not.toContain('r-8841');
        }

        for (const item of items) {
          const itemMeta = [
            item.title[locale],
            item.requestGuide?.[locale] ?? '',
            ...item.tags.map((t) => t[locale]),
          ]
            .join(' ')
            .toLowerCase();

          for (const term of forbiddenMeta) {
            expect(itemMeta).not.toContain(term.toLowerCase());
          }

          if (item.id === 'E10-A' || item.id === 'E10-B') {
            expect(itemMeta).not.toContain('r-8841');
            expect(itemMeta).not.toContain('已受理');
            expect(itemMeta).not.toContain('未执行');
            expect(itemMeta).not.toContain('accepted');
            expect(itemMeta).not.toContain('not executed');
            expect(itemMeta).not.toContain('terminated');
            expect('linkedEventId' in item).toBe(false);
          }

          if (item.id === 'E10-C') {
            expect(itemMeta).not.toContain('认罪');
            expect(itemMeta).not.toContain('confess');
            expect(item.versions.map((v) => v.versionId)).toEqual(['v1']);
            const v1 = item.versions[0]!;
            const v1Labels = v1.keyFields
              .map((f) => f.label[locale])
              .join(' ')
              .toLowerCase();
            expect(v1.versionLabel[locale].toLowerCase()).not.toContain('认罪');
            expect(v1.versionLabel[locale].toLowerCase()).not.toContain('confess');
            expect(v1Labels).not.toContain('认罪');
            expect(v1Labels).not.toContain('confess');
          }

          if (item.id === 'E09-B') {
            expect(itemMeta).not.toContain('复合故障');
            expect(itemMeta).not.toContain('compound-fault');
            expect(itemMeta).not.toContain('最终结论');
            expect(itemMeta).not.toContain('final conclusion');
          }
        }
      }

      const { unmount } = render(
        <I18nProvider defaultLocale={locale}>
          <InvestigationWorkbench
            pack={CASE_001_CONTENT_PACK}
            initialProgress={afterT02}
            initialSelectedItemId="E10-C"
          />
        </I18nProvider>,
      );

      const domText = (document.body.textContent ?? '').toLowerCase();
      for (const term of forbiddenMeta) {
        expect(domText).not.toContain(term.toLowerCase());
      }
      expect(domText).not.toContain('认罪');
      expect(domText).not.toContain('confession');
      const railText = (
        document.querySelector('.wb-zone-records')?.textContent ?? ''
      ).toLowerCase();
      expect(railText).not.toContain('r-8841');
      expect(railText).not.toContain('未执行');
      expect(railText).not.toContain('not executed');
      unmount();
    }
  });

  it('prevents S6 and T08 feedback from spoiling T09 conclusion before T09 is resolved (zh-CN & en-US)', () => {
    const t02Out = submitFormalDeduction(
      CASE_001_CONTENT_PACK,
      createInitialCaseProgress(CASE_001_CONTENT_PACK),
      {
        citations: [
          { itemId: 'E03-C', versionId: 'v1' },
          { itemId: 'E04-B', versionId: 'v1' },
        ],
        propositionId: 'testimony_contradiction',
      },
      1,
    );
    const t08Out = submitFormalDeduction(
      CASE_001_CONTENT_PACK,
      t02Out.nextState,
      {
        citations: [
          { itemId: 'E05-B', versionId: 'v1' },
          { itemId: 'E10-A', versionId: 'v1' },
        ],
        propositionId: 'timeline_or_causation',
      },
      2,
    );
    expect(t08Out.feedback.status).toBe('matched');
    const afterT08 = t08Out.nextState;
    expect(afterT08.resolvedTriggerIds).toContain('T08');
    expect(afterT08.resolvedTriggerIds).not.toContain('T09');
    expect(afterT08.resolvedTriggerIds).not.toContain('T07');

    const currentStage = getCurrentStage(CASE_001_CONTENT_PACK, afterT08);
    expect(currentStage?.id).toBe('S6');

    const t09SpoilersZh = [
      '未执行',
      '已终止',
      '无延迟执行',
      '直接否定',
      '核心反转',
      '独立事故链',
      '假结局',
      '真结局',
      '认罪前',
    ];
    const t09SpoilersEn = [
      'unexecuted',
      'never executed',
      'not executed',
      'non-execution',
      'terminated',
      'independent accident chain',
      'refutes the claim',
      'false ending',
      'true ending',
      'prior to confession',
      'before confession',
    ];

    for (const locale of ['zh-CN', 'en-US'] as const) {
      const forbidden = locale === 'zh-CN' ? t09SpoilersZh : t09SpoilersEn;
      const stageText = [
        currentStage?.initialState[locale] ?? '',
        currentStage?.summary[locale] ?? '',
        currentStage?.narrativeTransitionNote[locale] ?? '',
        ...(currentStage?.objectives.map((o) => o.text[locale]) ?? []),
      ]
        .join(' ')
        .toLowerCase();

      const t08FbText =
        t08Out.feedback.status === 'matched'
          ? [
              t08Out.feedback.hypothesisLabel[locale],
              t08Out.feedback.resultConclusion[locale],
              t08Out.feedback.successFeedback[locale],
            ]
              .join(' ')
              .toLowerCase()
          : '';

      for (const term of forbidden) {
        expect(stageText).not.toContain(term.toLowerCase());
        expect(t08FbText).not.toContain(term.toLowerCase());
      }

      const { unmount } = render(
        <I18nProvider defaultLocale={locale}>
          <InvestigationWorkbench
            pack={CASE_001_CONTENT_PACK}
            initialProgress={afterT08}
            initialSelectedItemId="E10-C"
          />
        </I18nProvider>,
      );

      const headerText = (
        document.querySelector('.workbench-header')?.textContent ?? ''
      ).toLowerCase();
      for (const term of forbidden) {
        expect(headerText).not.toContain(term.toLowerCase());
      }
      expect(headerText).not.toContain('认罪');
      expect(headerText).not.toContain('confession');
      unmount();
    }
  });
});
