import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { appRoutes } from '@/app/routes';
import {
  CASE_001_CONTENT_PACK,
  createInitialCaseProgress,
  evaluateCaseReport,
} from '@/content';
import type { CaseEnding, EvidenceCitation, ExpectedReportVerdict } from '@/content';
import { evaluateEndgameFactChain, submitFormalDeduction } from '@/modules/deduction';
import { I18nProvider } from '@/modules/i18n';
import {
  addReportCitation,
  checkReportDraftStructure,
  createInitialWorkbenchState,
  returnToPreSubmissionSnapshot,
  setReportDeathNature,
  setReportPersonField,
  submitClosingReport,
} from '@/modules/workbench';
import type { InvestigationWorkbenchState } from '@/modules/workbench';

function getEnding(id: CaseEnding['id']): CaseEnding {
  const ending = CASE_001_CONTENT_PACK.endings.find((e) => e.id === id);
  if (!ending) throw new Error(`Missing ending ${id}`);
  return ending;
}

function resolveTrigger(
  progress: ReturnType<typeof createInitialCaseProgress>,
  citations: readonly [EvidenceCitation, EvidenceCitation],
  propositionId: Parameters<typeof submitFormalDeduction>[2]['propositionId'],
) {
  const out = submitFormalDeduction(
    CASE_001_CONTENT_PACK,
    progress,
    { citations, propositionId },
    1,
  );
  expect(out.feedback.status).toBe('matched');
  return out.nextState;
}

function buildPreConfessionFullProgress() {
  let p = createInitialCaseProgress(CASE_001_CONTENT_PACK);
  p = resolveTrigger(
    p,
    [
      { itemId: 'E03-C', versionId: 'v1' },
      { itemId: 'E04-B', versionId: 'v1' },
    ],
    'testimony_contradiction',
  ); // T02
  p = resolveTrigger(
    p,
    [
      { itemId: 'E05-A', versionId: 'v1' },
      { itemId: 'E02-B', versionId: 'v1' },
    ],
    'anomaly_correlation',
  ); // T03
  p = resolveTrigger(
    p,
    [
      { itemId: 'E06-B', versionId: 'v1' },
      { itemId: 'E02-B', versionId: 'v1' },
    ],
    'anomaly_correlation',
  ); // T04
  p = resolveTrigger(
    p,
    [
      { itemId: 'E06-C', versionId: 'v1' },
      { itemId: 'E04-B', versionId: 'v2' },
    ],
    'testimony_contradiction',
  ); // T05
  p = resolveTrigger(
    p,
    [
      { itemId: 'E07-A', versionId: 'v1' },
      { itemId: 'E08-B', versionId: 'v1' },
    ],
    'motive_or_contact',
  ); // T06
  p = resolveTrigger(
    p,
    [
      { itemId: 'E05-B', versionId: 'v1' },
      { itemId: 'E10-A', versionId: 'v1' },
    ],
    'timeline_or_causation',
  ); // T08
  p = resolveTrigger(
    p,
    [
      { itemId: 'E10-A', versionId: 'v1' },
      { itemId: 'E10-B', versionId: 'v1' },
    ],
    'timeline_or_causation',
  ); // T09
  p = resolveTrigger(
    p,
    [
      { itemId: 'E09-B', versionId: 'v1' },
      { itemId: 'E05-B', versionId: 'v1' },
    ],
    'timeline_or_causation',
  ); // T10
  p = resolveTrigger(
    p,
    [
      { itemId: 'E02-A', versionId: 'v2' },
      { itemId: 'E03-C', versionId: 'v1' },
    ],
    'timeline_or_causation',
  ); // T11
  return p;
}

function buildPostConfessionFullProgress() {
  return resolveTrigger(
    buildPreConfessionFullProgress(),
    [
      { itemId: 'E08-A', versionId: 'v1' },
      { itemId: 'E09-A', versionId: 'v1' },
    ],
    'motive_or_contact',
  ); // T07
}

function citationsForPath(
  ending: CaseEnding,
  pathId: 'post_confession' | 'objective_pre_confession',
): readonly EvidenceCitation[] {
  const path = ending.verificationPaths?.find((p) => p.id === pathId);
  const items = path ? path.requiredItemIds : ending.requiredItemIds;
  const vers = path?.requiredVersions ?? ending.requiredVersions ?? {};
  return items.map((itemId) => ({
    itemId,
    versionId: vers[itemId] ?? 'v1',
  }));
}

function fillDraft(
  state: InvestigationWorkbenchState,
  verdict: ExpectedReportVerdict,
  citations: readonly EvidenceCitation[],
): InvestigationWorkbenchState {
  let next = setReportDeathNature(state, verdict.deathNature);
  next = setReportPersonField(next, 'ceo', 'hasIntent', verdict.ceo.hasIntent);
  next = setReportPersonField(
    next,
    'ceo',
    'committedAttempt',
    verdict.ceo.committedAttempt,
  );
  next = setReportPersonField(next, 'ceo', 'causedDeath', verdict.ceo.causedDeath);
  next = setReportPersonField(
    next,
    'partner',
    'isFirstResponder',
    verdict.partner.isFirstResponder,
  );
  next = setReportPersonField(
    next,
    'partner',
    'concealedOrAlteredScene',
    verdict.partner.concealedOrAlteredScene,
  );
  next = setReportPersonField(
    next,
    'partner',
    'causedDeath',
    verdict.partner.causedDeath,
  );
  next = setReportPersonField(next, 'lawyer', 'leakedInfo', verdict.lawyer.leakedInfo);
  next = setReportPersonField(
    next,
    'lawyer',
    'knewCriminalIntent',
    verdict.lawyer.knewCriminalIntent,
  );
  next = setReportPersonField(next, 'lawyer', 'causedDeath', verdict.lawyer.causedDeath);
  for (const cit of citations) {
    next = addReportCitation(CASE_001_CONTENT_PACK, next, cit);
  }
  return next;
}

function renderWorkbench(defaultLocale: 'zh-CN' | 'en-US' = 'zh-CN') {
  const router = createMemoryRouter(appRoutes, {
    initialEntries: ['/workbench'],
  });
  return render(
    <I18nProvider defaultLocale={defaultLocale}>
      <RouterProvider router={router} />
    </I18nProvider>,
  );
}

describe('Task 12 legacy fixes & Task 13 — Closing Report, Citations, Four Endings & History', () => {
  it('Task 12 Fix A: END-D is reachable via BOTH post-confession AND pre-confession objective paths with adapted narratives', () => {
    const endD = getEnding('END-D');

    // Path 1: Pre-confession objective path (NO T07, NO E10-C@v2!)
    const preProgress = buildPreConfessionFullProgress();
    expect(preProgress.resolvedTriggerIds).not.toContain('T07');
    expect(preProgress.unlockedVersionKeys).not.toContain('E10-C@v2');
    const preCitations = citationsForPath(endD, 'objective_pre_confession');

    const preReadiness = evaluateEndgameFactChain(
      CASE_001_CONTENT_PACK,
      preProgress,
      preCitations,
    );
    expect(preReadiness.completedCount).toBe(4);
    expect(preReadiness.readyForTrueEndingReport).toBe(true);
    expect(preReadiness.citationsReadyForTrueEndingReport).toBe(true);
    expect(preReadiness.matchedPathId).toBe('objective_pre_confession');

    const preEval = evaluateCaseReport(CASE_001_CONTENT_PACK, preProgress, {
      ...endD.expectedVerdict,
      citations: preCitations,
    });
    expect(preEval.status).toBe('ending_reached');
    if (preEval.status === 'ending_reached') {
      expect(preEval.ending.id).toBe('END-D');
      expect(preEval.matchedPathId).toBe('objective_pre_confession');
      // MUST NOT describe CEO confession interview player never experienced
      expect(preEval.resolvedNarrative['zh-CN']).not.toContain('真诚认罪');
      expect(preEval.resolvedNarrative['zh-CN']).not.toContain('E10-C v2');
      expect(preEval.resolvedNarrative['en-US'].toLowerCase()).not.toContain(
        'sincerely confessed',
      );
      expect(preEval.resolvedNarrative['en-US']).not.toContain('E10-C v2');
      // MUST cite objective motive/risk/attempt/outcome proofs
      expect(preEval.resolvedNarrative['zh-CN']).toContain('E08-A');
      expect(preEval.resolvedNarrative['zh-CN']).toContain('E09-A');
      expect(preEval.resolvedNarrative['zh-CN']).toContain('E10-A');
      expect(preEval.resolvedNarrative['zh-CN']).toContain('E10-B');
      expect(preEval.resolvedNarrative['zh-CN']).toContain('E10-C v1');
    }

    // Pre-confession MUST reject omitting CEO objective items (e.g., E07-A, E08-B, E09-A, E10-A, E10-C@v1)
    for (const essentialId of [
      'E07-A',
      'E08-A',
      'E08-B',
      'E09-A',
      'E10-A',
      'E10-B',
      'E10-C',
    ]) {
      const stripped = evaluateCaseReport(CASE_001_CONTENT_PACK, preProgress, {
        ...endD.expectedVerdict,
        citations: preCitations.filter((c) => c.itemId !== essentialId),
      });
      expect(stripped.status).toBe('insufficient');
    }

    // Path 2: Post-confession path (T07 resolved + E10-C@v2)
    const postProgress = buildPostConfessionFullProgress();
    const postCitations = citationsForPath(endD, 'post_confession');
    const postEval = evaluateCaseReport(CASE_001_CONTENT_PACK, postProgress, {
      ...endD.expectedVerdict,
      citations: postCitations,
    });
    expect(postEval.status).toBe('ending_reached');
    if (postEval.status === 'ending_reached') {
      expect(postEval.ending.id).toBe('END-D');
      expect(postEval.matchedPathId).toBe('post_confession');
      expect(postEval.resolvedNarrative['zh-CN']).toContain('真诚认罪');
      expect(postEval.resolvedNarrative['zh-CN']).toContain('E10-C v2');
      expect(postEval.resolvedNarrative['en-US']).toContain('sincerely confessed');
    }

    // Post-confession MUST reject superseded E10-C@v1 (version mismatch!)
    const postWithOldStatement = evaluateCaseReport(CASE_001_CONTENT_PACK, postProgress, {
      ...endD.expectedVerdict,
      citations: postCitations.map((c) =>
        c.itemId === 'E10-C' ? { itemId: 'E10-C', versionId: 'v1' } : c,
      ),
    });
    expect(postWithOldStatement.status).toBe('insufficient');
    if (postWithOldStatement.status === 'insufficient') {
      expect(postWithOldStatement.reasons).toContain('citation_version_mismatch');
    }

    // Pre-confession MUST reject locked/forged E10-C@v2!
    const preWithForgedV2 = evaluateCaseReport(CASE_001_CONTENT_PACK, preProgress, {
      ...endD.expectedVerdict,
      citations: preCitations.map((c) =>
        c.itemId === 'E10-C' ? { itemId: 'E10-C', versionId: 'v2' } : c,
      ),
    });
    expect(preWithForgedV2.status).toBe('insufficient');
    if (preWithForgedV2.status === 'insufficient') {
      expect(preWithForgedV2.reasons).toEqual(['invalid_or_locked_citation']);
    }
  });

  it('Task 12 Fix B: incomplete pillars NEVER show "已核实"/"Verified", and fact readiness is distinct from report citations', () => {
    // Only T02, T06, T07 resolved (CEO missing T08-T10; Death missing T03/T04/T08-T10; Partner missing T05/T11)
    let p = createInitialCaseProgress(CASE_001_CONTENT_PACK);
    p = resolveTrigger(
      p,
      [
        { itemId: 'E03-C', versionId: 'v1' },
        { itemId: 'E04-B', versionId: 'v1' },
      ],
      'testimony_contradiction',
    );
    p = resolveTrigger(
      p,
      [
        { itemId: 'E07-A', versionId: 'v1' },
        { itemId: 'E08-B', versionId: 'v1' },
      ],
      'motive_or_contact',
    );
    p = resolveTrigger(
      p,
      [
        { itemId: 'E08-A', versionId: 'v1' },
        { itemId: 'E09-A', versionId: 'v1' },
      ],
      'motive_or_contact',
    );

    const readiness = evaluateEndgameFactChain(CASE_001_CONTENT_PACK, p, []);
    // Only lawyer pillar is complete!
    expect(readiness.completedCount).toBe(1);
    expect(readiness.readyForTrueEndingReport).toBe(false);
    expect(readiness.citationsReadyForTrueEndingReport).toBe(false);

    for (const pillar of readiness.pillars) {
      if (pillar.completed) {
        expect(pillar.label['zh-CN']).toContain('已核实');
        expect(pillar.label['en-US']).toContain('Verified');
      } else {
        expect(pillar.label['zh-CN']).not.toContain('已核实');
        expect(pillar.label['en-US']).not.toContain('Verified');
      }
    }

    // Even when ALL 4 investigation pillars are complete, empty citations MUST report citationsReady = false!
    const preFull = buildPreConfessionFullProgress();
    const withEmptyCitations = evaluateEndgameFactChain(
      CASE_001_CONTENT_PACK,
      preFull,
      [],
    );
    expect(withEmptyCitations.readyForTrueEndingReport).toBe(true);
    expect(withEmptyCitations.citationsReadyForTrueEndingReport).toBe(false);

    // Partial citations still false
    const withOneCitation = evaluateEndgameFactChain(CASE_001_CONTENT_PACK, preFull, [
      { itemId: 'E01-A', versionId: 'v1' },
    ]);
    expect(withOneCitation.citationsReadyForTrueEndingReport).toBe(false);

    // Full exact citations -> true
    const fullCitations = citationsForPath(
      getEnding('END-D'),
      'objective_pre_confession',
    );
    const withAllCitations = evaluateEndgameFactChain(
      CASE_001_CONTENT_PACK,
      preFull,
      fullCitations,
    );
    expect(withAllCitations.citationsReadyForTrueEndingReport).toBe(true);
  });

  it('starts every closing report field unselected, refuses locked/forged citations, and tracks full snapshot/history across END-A -> END-B -> END-C -> END-D', () => {
    const baseState = createInitialWorkbenchState(CASE_001_CONTENT_PACK);

    // 1. All fields start blank
    const { draft } = baseState.closingReport;
    expect(draft.deathNature).toBeNull();
    expect(draft.ceo.hasIntent).toBeNull();
    expect(draft.ceo.committedAttempt).toBeNull();
    expect(draft.ceo.causedDeath).toBeNull();
    expect(draft.partner.isFirstResponder).toBeNull();
    expect(draft.partner.concealedOrAlteredScene).toBeNull();
    expect(draft.partner.causedDeath).toBeNull();
    expect(draft.lawyer.leakedInfo).toBeNull();
    expect(draft.lawyer.knewCriminalIntent).toBeNull();
    expect(draft.lawyer.causedDeath).toBeNull();
    expect(draft.citations).toEqual([]);

    const blankCheck = checkReportDraftStructure(CASE_001_CONTENT_PACK, baseState);
    expect(blankCheck.isStructurallyComplete).toBe(false);
    expect(blankCheck.missingFields).toHaveLength(10);
    expect(blankCheck.citationCount).toBe(0);

    // 2. Rejects locked item and forged version
    const tryLocked = addReportCitation(CASE_001_CONTENT_PACK, baseState, {
      itemId: 'E10-B',
      versionId: 'v1',
    });
    expect(tryLocked.closingReport.draft.citations).toEqual([]);
    expect(tryLocked.closingReport.citationNotice?.kind).toBe('invalid_or_locked');

    const tryForged = addReportCitation(CASE_001_CONTENT_PACK, baseState, {
      itemId: 'E01-A',
      versionId: 'v99',
    });
    expect(tryForged.closingReport.draft.citations).toEqual([]);
    expect(tryForged.closingReport.citationNotice?.kind).toBe('invalid_or_locked');

    // 3. Cycle through END-A -> return snapshot -> END-B -> return snapshot -> END-C -> return snapshot -> END-D!
    let s = baseState;
    // Unlock T02 -> submit END-A (R1)
    s = {
      ...s,
      progress: resolveTrigger(
        s.progress,
        [
          { itemId: 'E03-C', versionId: 'v1' },
          { itemId: 'E04-B', versionId: 'v1' },
        ],
        'testimony_contradiction',
      ),
    };
    const endA = getEnding('END-A');
    s = fillDraft(s, endA.expectedVerdict, [
      { itemId: 'E03-C', versionId: 'v1' },
      { itemId: 'E04-B', versionId: 'v2' },
    ]);
    s = submitClosingReport(CASE_001_CONTENT_PACK, s);
    expect(s.closingReport.activeEnding?.endingId).toBe('END-A');
    expect(s.closingReport.history).toHaveLength(1);
    expect(s.closingReport.history[0]?.versionNumber).toBe(1);

    // Return to snapshot preserves T02, evidence, draft, and R1 history
    s = returnToPreSubmissionSnapshot(s, undefined, 'evidence');
    expect(s.closingReport.activeEnding).toBeNull();
    expect(s.progress.resolvedTriggerIds).toContain('T02');
    expect(s.closingReport.history).toHaveLength(1);
    expect(s.closingReport.draft.citations).toHaveLength(2);

    // Resolve T06 -> submit END-B (R2)
    s = {
      ...s,
      progress: resolveTrigger(
        s.progress,
        [
          { itemId: 'E07-A', versionId: 'v1' },
          { itemId: 'E08-B', versionId: 'v1' },
        ],
        'motive_or_contact',
      ),
    };
    const endB = getEnding('END-B');
    s = {
      ...s,
      closingReport: {
        ...s.closingReport,
        draft: { ...s.closingReport.draft, citations: [] },
      },
    };
    s = fillDraft(s, endB.expectedVerdict, [
      { itemId: 'E07-A', versionId: 'v1' },
      { itemId: 'E07-B', versionId: 'v2' },
      { itemId: 'E08-B', versionId: 'v1' },
    ]);
    s = submitClosingReport(CASE_001_CONTENT_PACK, s);
    expect(s.closingReport.activeEnding?.endingId).toBe('END-B');
    expect(s.closingReport.history).toHaveLength(2);

    s = returnToPreSubmissionSnapshot(s, undefined, 'evidence');
    expect(s.progress.resolvedTriggerIds).toEqual(expect.arrayContaining(['T02', 'T06']));

    // Resolve T07 -> submit END-C (R3)
    s = {
      ...s,
      progress: resolveTrigger(
        s.progress,
        [
          { itemId: 'E08-A', versionId: 'v1' },
          { itemId: 'E09-A', versionId: 'v1' },
        ],
        'motive_or_contact',
      ),
    };
    const endC = getEnding('END-C');
    s = {
      ...s,
      closingReport: {
        ...s.closingReport,
        draft: { ...s.closingReport.draft, citations: [] },
      },
    };
    s = fillDraft(s, endC.expectedVerdict, [
      { itemId: 'E08-A', versionId: 'v1' },
      { itemId: 'E09-A', versionId: 'v1' },
      { itemId: 'E10-A', versionId: 'v1' },
      { itemId: 'E10-C', versionId: 'v2' },
    ]);
    s = submitClosingReport(CASE_001_CONTENT_PACK, s);
    expect(s.closingReport.activeEnding?.endingId).toBe('END-C');
    expect(s.closingReport.history).toHaveLength(3);

    s = returnToPreSubmissionSnapshot(s, undefined, 'evidence');
    expect(s.progress.resolvedTriggerIds).toEqual(
      expect.arrayContaining(['T02', 'T06', 'T07']),
    );

    // Complete remaining deductions -> submit END-D (R4)!
    s = {
      ...s,
      progress: buildPostConfessionFullProgress(),
      closingReport: {
        ...s.closingReport,
        draft: { ...s.closingReport.draft, citations: [] },
      },
    };
    const endD = getEnding('END-D');
    s = fillDraft(s, endD.expectedVerdict, citationsForPath(endD, 'post_confession'));
    s = submitClosingReport(CASE_001_CONTENT_PACK, s);
    expect(s.closingReport.activeEnding?.endingId).toBe('END-D');
    expect(s.closingReport.activeEnding?.matchedPathId).toBe('post_confession');
    expect(s.closingReport.history).toHaveLength(4);
    expect(s.closingReport.history.map((h) => h.versionNumber)).toEqual([1, 2, 3, 4]);
  });

  it('runs interactive closing report UI end-to-end (unselected defaults, insufficient feedback, END-A return, live i18n, confirmed restart, zero fetch/localStorage)', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    window.localStorage.clear();

    const user = userEvent.setup();
    renderWorkbench('zh-CN');
    await user.click(screen.getByTestId('opening-skip-btn'));

    // Navigate to Closing Report
    await user.click(screen.getByTestId('nav-closing-report-btn'));
    expect(screen.getByTestId('closing-report-panel')).toBeInTheDocument();

    // All choices start unselected
    expect(screen.getByTestId('report-death-intentional_homicide')).toHaveAttribute(
      'aria-checked',
      'false',
    );
    expect(screen.getByTestId('report-death-accident')).toHaveAttribute(
      'aria-checked',
      'false',
    );
    expect(screen.getByTestId('report-death-insufficient_evidence')).toHaveAttribute(
      'aria-checked',
      'false',
    );
    expect(screen.getByTestId('report-cited-count').textContent).toBe('0');

    // Structural check flags incomplete draft neutrally
    await user.click(screen.getByTestId('report-go-check-btn'));
    expect(screen.getByTestId('report-check-view').textContent).toContain('尚有待补全');

    // Fill with insufficient_evidence + cite E01-A@v1 -> preview -> submit -> NOT a formal ending!
    await user.click(screen.getByTestId('report-check-back-edit-btn'));
    await user.click(screen.getByTestId('report-death-insufficient_evidence'));
    await user.click(screen.getByTestId('report-ceo-hasIntent-no'));
    await user.click(screen.getByTestId('report-ceo-committedAttempt-no'));
    await user.click(screen.getByTestId('report-ceo-causedDeath-no'));
    await user.click(screen.getByTestId('report-partner-isFirstResponder-no'));
    await user.click(screen.getByTestId('report-partner-concealedOrAlteredScene-no'));
    await user.click(screen.getByTestId('report-partner-causedDeath-no'));
    await user.click(screen.getByTestId('report-lawyer-leakedInfo-no'));
    await user.click(screen.getByTestId('report-lawyer-knewCriminalIntent-no'));
    await user.click(screen.getByTestId('report-lawyer-causedDeath-no'));
    await user.click(screen.getByTestId('report-add-citation-btn'));
    expect(screen.getByTestId('report-cited-count').textContent).toBe('1');

    // Live bilingual switch preserves draft & citation!
    await user.click(screen.getByRole('button', { name: '切换语言' }));
    expect(document.documentElement.lang).toBe('en-US');
    expect(screen.getByTestId('report-cited-count').textContent).toBe('1');
    expect(screen.getByTestId('report-death-insufficient_evidence')).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await user.click(screen.getByRole('button', { name: 'Switch language' }));

    // Preview & submit insufficient report
    await user.click(screen.getByTestId('report-go-preview-btn'));
    await user.click(screen.getByTestId('report-submit-btn'));
    expect(screen.queryByTestId('closing-ending-view')).toBeNull();
    expect(screen.getByTestId('report-insufficient-feedback')).toBeInTheDocument();
    expect(screen.getByTestId('report-history-R1').textContent).toContain('材料不足');

    // Trigger T02 in workbench while keeping draft, then submit END-A!
    await user.click(screen.getByTestId('report-back-to-investigation-btn'));
    const archive = screen.getByLabelText('已开放证据档案');
    await user.click(within(archive).getByRole('button', { name: /E03-C/ }));
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' }));
    await user.click(within(archive).getByRole('button', { name: /E04-B/ }));
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' }));
    await user.click(screen.getByTestId('proposition-testimony_contradiction'));
    await user.click(screen.getByRole('button', { name: '提交推理指证' }));

    await user.click(screen.getByTestId('nav-closing-report-btn'));
    expect(screen.getByTestId('report-cited-count').textContent).toBe('1');

    // Change verdict to END-A and cite E03-C@v1 + E04-B@v2
    await user.click(screen.getByTestId('report-step-fill'));
    await user.click(screen.getByTestId('report-death-intentional_homicide'));
    await user.click(screen.getByTestId('report-partner-isFirstResponder-yes'));
    await user.click(screen.getByTestId('report-partner-concealedOrAlteredScene-yes'));
    await user.click(screen.getByTestId('report-partner-causedDeath-yes'));

    const itemSelect = screen.getByTestId('report-citation-item-select');
    const verSelect = screen.getByTestId('report-citation-version-select');
    await user.selectOptions(itemSelect, 'E03-C');
    await user.click(screen.getByTestId('report-add-citation-btn'));
    await user.selectOptions(itemSelect, 'E04-B');
    await user.selectOptions(verSelect, 'v2');
    await user.click(screen.getByTestId('report-add-citation-btn'));

    await user.click(screen.getByTestId('report-go-preview-btn'));
    await user.click(screen.getByTestId('report-submit-btn'));

    // Reached END-A cinematic screen!
    const endingView = screen.getByTestId('closing-ending-view');
    expect(endingView).toHaveAttribute('data-ending-id', 'END-A');
    expect(endingView).toHaveAttribute('data-ending-kind', 'false');

    // Live bilingual switch on ending view keeps END-A!
    await user.click(screen.getByRole('button', { name: '切换语言' }));
    expect(screen.getByTestId('closing-ending-view')).toHaveAttribute(
      'data-ending-id',
      'END-A',
    );
    await user.click(screen.getByRole('button', { name: 'Switch language' }));

    // Return to report draft preserves R1 + R2 history and unlocked E04-B@v2!
    await user.click(screen.getByTestId('ending-return-report-btn'));
    expect(screen.getByTestId('report-history-R1')).toBeInTheDocument();
    expect(screen.getByTestId('report-history-R2')).toBeInTheDocument();
    expect(screen.getByTestId('report-cited-E04-B-v2')).toBeInTheDocument();

    // Confirmed restart clears session cleanly
    await user.click(screen.getByTestId('report-restart-btn'));
    expect(screen.getByTestId('report-restart-confirm-panel')).toBeInTheDocument();
    await user.click(screen.getByTestId('report-restart-cancel-btn'));
    expect(screen.getByTestId('report-history-R2')).toBeInTheDocument();

    await user.click(screen.getByTestId('report-restart-btn'));
    await user.click(screen.getByTestId('report-restart-confirm-btn'));
    // Restart returns cleanly to a fresh Stage 1 investigation session
    expect(screen.getByTestId('nav-closing-report-btn')).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    await user.click(screen.getByTestId('nav-closing-report-btn'));
    expect(screen.getByTestId('report-cited-count').textContent).toBe('0');
    expect(screen.queryByTestId('report-history-R1')).toBeNull();
    expect(screen.getByTestId('report-death-intentional_homicide')).toHaveAttribute(
      'aria-checked',
      'false',
    );

    // Zero network requests & zero localStorage writes
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(window.localStorage.length).toBe(0);
    fetchSpy.mockRestore();
  }, 20000);
});
