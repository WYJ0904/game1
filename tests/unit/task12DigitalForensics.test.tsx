import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { appRoutes } from '@/app/routes';
import {
  CASE_001_CONTENT_PACK,
  createInitialCaseProgress,
  evaluateCaseTriggerCitations,
  versionKey,
} from '@/content';
import type { EvidenceCitation } from '@/content';
import {
  evaluateEndgameFactChain,
  getExpectedPropositionForTrigger,
  submitFormalDeduction,
} from '@/modules/deduction';
import { I18nProvider } from '@/modules/i18n';
import { enUS } from '@/modules/i18n/messages/en-US';
import { zhCN } from '@/modules/i18n/messages/zh-CN';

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

function resolveStep(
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
  return out;
}

describe('Task 12 — E08-B/E09-B Spoiler Fixes, Dual-Layer Digital Forensics, T08–T11 & Endgame Fact Chain', () => {
  it('Fix A: E08-B hides lawyer-leak conclusions before T06 and reveals verified disclosure only after T06 (zh-CN & en-US)', async () => {
    const user = userEvent.setup();
    renderWorkbench('zh-CN');
    await user.click(screen.getByTestId('opening-skip-btn'));

    const archive = screen.getByLabelText('已开放证据档案');

    // Unlock Stage 4 via T02 only (T06 NOT resolved yet)
    await user.click(within(archive).getByRole('button', { name: /E03-C/ }));
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' }));
    await user.click(within(archive).getByRole('button', { name: /E04-B/ }));
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' }));
    await user.click(screen.getByTestId('proposition-testimony_contradiction'));
    await user.click(screen.getByRole('button', { name: '提交推理指证' }));

    // Open E08-B BEFORE T06
    await user.click(within(archive).getByRole('button', { name: /E08-B/ }));
    const prePanel = screen.getByTestId('e08b-legal-panel');
    expect(prePanel).toHaveAttribute('data-t06', 'pending');
    expect(screen.queryByTestId('e08b-verified-disclosure')).toBeNull();
    const preZh = prePanel.textContent ?? '';
    expect(preZh).toContain('尚未生效');
    expect(preZh).toContain('客观商业利益冲突');
    for (const spoiler of [
      '极具分量',
      '提前递交给 CEO',
      '泄密',
      '泄露',
      '旧案报恩',
      '认罪',
    ]) {
      expect(preZh).not.toContain(spoiler);
    }

    // Check en-US before T06
    await user.click(screen.getByRole('button', { name: '切换语言' }));
    const preEn = (
      screen.getByTestId('e08b-legal-panel').textContent ?? ''
    ).toLowerCase();
    expect(preEn).toContain('not enacted');
    expect(preEn).toContain('objective commercial stakes');
    for (const spoiler of [
      'was critical to daniel',
      'tip mattered',
      'elliot’s disclosure',
      'leaked',
      'leak',
      'gratitude',
    ]) {
      expect(preEn).not.toContain(spoiler);
    }

    // Switch back to zh-CN and resolve T06 (E07-A + E08-B)
    await user.click(screen.getByRole('button', { name: 'Switch language' }));
    await user.click(screen.getByRole('button', { name: '清空全部' }));
    await user.click(within(archive).getByRole('button', { name: /E07-A/ }));
    await user.click(screen.getByTestId('e07a-pin-btn'));
    await user.click(within(archive).getByRole('button', { name: /E08-B/ }));
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' }));
    await user.click(screen.getByTestId('proposition-motive_or_contact'));
    await user.click(screen.getByRole('button', { name: '提交推理指证' }));
    expect(screen.getByTestId('deduction-feedback')).toHaveAttribute(
      'data-status',
      'matched',
    );

    // Re-check E08-B AFTER T06: verified disclosure now visible with knowledge limit
    const postPanel = screen.getByTestId('e08b-legal-panel');
    expect(postPanel).toHaveAttribute('data-t06', 'resolved');
    const disclosure = screen.getByTestId('e08b-verified-disclosure');
    expect(disclosure.textContent ?? '').toContain('旧案报恩');
    expect(disclosure.textContent ?? '').toContain('不支持其知晓任何犯罪意图');

    // Verify en-US post-T06 as well
    await user.click(screen.getByRole('button', { name: '切换语言' }));
    expect(screen.getByTestId('e08b-verified-disclosure').textContent ?? '').toMatch(
      /zero|unaware of any criminal intent/i,
    );

    // Verify i18n dictionary keys themselves carry no pre-T06 spoiler phrasing
    expect(zhCN.e08DraftWhyLeakMattersLabel).not.toContain('泄露');
    expect(zhCN.e08DraftWhyMattersHeading).not.toContain('泄密');
    expect(zhCN.e08DraftBoundaryNote).not.toContain('泄密');
    expect(enUS.e08DraftWhyLeakMattersLabel.toLowerCase()).not.toContain('disclosure');
    expect(enUS.e08DraftWhyMattersHeading.toLowerCase()).not.toContain('tip');
  }, 15000);

  it('Fix B: E09-B remains accessible pre-confession without individually announcing final death non-causation', () => {
    const e09b = CASE_001_CONTENT_PACK.evidenceItems.find((i) => i.id === 'E09-B');
    const v1 = e09b?.versions[0];
    expect(e09b?.unlockCondition?.triggersResolved).toEqual(['T02']);
    expect(v1?.epistemicStatus).toBe('objective_fact');

    const serializedZh = [
      v1?.summary['zh-CN'] ?? '',
      v1?.body['zh-CN'] ?? '',
      ...(v1?.keyFields.map((f) => f.value['zh-CN']) ?? []),
      zhCN.e09ForensicsExternalRoleValue,
      zhCN.e09ForensicsTimestampValue,
      zhCN.e09ForensicsStatusTag,
    ].join(' ');
    for (const spoiler of ['未执行请求', '无因果联系', '不支持参与致命后果']) {
      expect(serializedZh).not.toContain(spoiler);
    }

    const serializedEn = [
      v1?.summary['en-US'] ?? '',
      v1?.body['en-US'] ?? '',
      ...(v1?.keyFields.map((f) => f.value['en-US']) ?? []),
      enUS.e09ForensicsExternalRoleValue,
      enUS.e09ForensicsTimestampValue,
      enUS.e09ForensicsStatusTag,
    ]
      .join(' ')
      .toLowerCase();
    for (const spoiler of [
      'no causal contribution',
      'unrelated to the unexecuted',
      'unexecuted external request',
    ]) {
      expect(serializedEn).not.toContain(spoiler);
    }

    // Objective failure trace & injury correspondence MUST be preserved
    expect(v1?.body['zh-CN']).toContain('电气故障');
    expect(v1?.body['zh-CN']).toContain('面板破裂');
    expect(v1?.body['zh-CN']).toContain('伤情');
    expect(v1?.body['en-US']).toContain('electrical fault');
    expect(v1?.body['en-US']).toContain('panel fracture');
  });

  it('validates T08–T11 rules, alternate pairs, strict T11 E04-B@v1 rejection, and prerequisite gating', () => {
    let progress = createInitialCaseProgress(CASE_001_CONTENT_PACK);

    // T02 unlocks E05/E09/E10 before CEO confession
    progress = resolveStep(
      progress,
      [
        { itemId: 'E03-C', versionId: 'v1' },
        { itemId: 'E04-B', versionId: 'v1' },
      ],
      'testimony_contradiction',
    ).nextState;

    // Wrong prerequisite: T10 MUST fail before T09
    const t10BeforeT09 = resolveStep(
      progress,
      [
        { itemId: 'E09-B', versionId: 'v1' },
        { itemId: 'E05-B', versionId: 'v1' },
      ],
      'timeline_or_causation',
    );
    expect(t10BeforeT09.feedback.status).toBe('prerequisite_missing');
    expect(t10BeforeT09.nextState.resolvedTriggerIds).not.toContain('T10');

    // Wrong proposition on T08
    const t08WrongProp = resolveStep(
      progress,
      [
        { itemId: 'E05-B', versionId: 'v1' },
        { itemId: 'E10-A', versionId: 'v1' },
      ],
      'motive_or_contact',
    );
    expect(t08WrongProp.feedback.status).toBe('proposition_mismatch');

    // Resolve T08 (reverse order) BEFORE confession
    const t08 = resolveStep(
      progress,
      [
        { itemId: 'E10-A', versionId: 'v1' },
        { itemId: 'E05-B', versionId: 'v1' },
      ],
      'timeline_or_causation',
    );
    expect(t08.feedback.status).toBe('matched');
    expect(t08.resolvedTriggerId).toBe('T08');
    // T08 must NOT spoil final truth or CEO confession
    if (t08.feedback.status === 'matched') {
      expect(t08.feedback.resultConclusion['zh-CN']).not.toContain('未执行');
      expect(t08.feedback.resultConclusion['zh-CN']).not.toContain('面板破裂');
    }
    progress = t08.nextState;

    // Resolve T09 (E10-A + E10-B) BEFORE confession
    const t09 = resolveStep(
      progress,
      [
        { itemId: 'E10-B', versionId: 'v1' },
        { itemId: 'E10-A', versionId: 'v1' },
      ],
      'timeline_or_causation',
    );
    expect(t09.feedback.status).toBe('matched');
    expect(t09.resolvedTriggerId).toBe('T09');
    if (t09.feedback.status === 'matched') {
      expect(t09.feedback.resultConclusion['zh-CN']).toContain('犯罪意图');
      expect(t09.feedback.resultConclusion['zh-CN']).toContain('犯罪企图');
      expect(t09.feedback.resultConclusion['zh-CN']).toContain('未执行');
      expect(t09.feedback.resultConclusion['zh-CN']).toContain('独立工程物证');
    }
    progress = t09.nextState;

    // Resolve T10 via alternate pair E09-B + E10-B (AND check E09-B + E05-B on fresh branch)
    const t10AltA = resolveStep(
      progress,
      [
        { itemId: 'E09-B', versionId: 'v1' },
        { itemId: 'E05-B', versionId: 'v1' },
      ],
      'timeline_or_causation',
    );
    expect(t10AltA.feedback.status).toBe('matched');
    expect(t10AltA.resolvedTriggerId).toBe('T10');

    const t10AltB = resolveStep(
      progress,
      [
        { itemId: 'E10-B', versionId: 'v1' },
        { itemId: 'E09-B', versionId: 'v1' },
      ],
      'timeline_or_causation',
    );
    expect(t10AltB.feedback.status).toBe('matched');
    expect(t10AltB.resolvedTriggerId).toBe('T10');
    progress = t10AltB.nextState;

    // Pre-confession check: T07 is NOT resolved, so endgame CANNOT be ready!
    expect(progress.resolvedTriggerIds).not.toContain('T07');
    const preConfEndgame = evaluateEndgameFactChain(CASE_001_CONTENT_PACK, progress);
    expect(preConfEndgame.readyForTrueEndingReport).toBe(false);
    expect(preConfEndgame.completedCount).toBe(0);

    // Complete drug line T03 -> T04 -> T05 to unlock E02-A@v2 and E04-B@v3
    progress = resolveStep(
      progress,
      [
        { itemId: 'E05-A', versionId: 'v1' },
        { itemId: 'E02-B', versionId: 'v1' },
      ],
      'anomaly_correlation',
    ).nextState;
    progress = resolveStep(
      progress,
      [
        { itemId: 'E06-B', versionId: 'v1' },
        { itemId: 'E02-B', versionId: 'v1' },
      ],
      'anomaly_correlation',
    ).nextState;
    progress = resolveStep(
      progress,
      [
        { itemId: 'E06-C', versionId: 'v1' },
        { itemId: 'E04-B', versionId: 'v2' },
      ],
      'testimony_contradiction',
    ).nextState;

    expect(progress.unlockedVersionKeys).toContain(versionKey('E02-A', 'v2'));
    expect(progress.unlockedVersionKeys).toContain(versionKey('E04-B', 'v2'));
    expect(progress.unlockedVersionKeys).toContain(versionKey('E04-B', 'v3'));

    // CRITICAL REGRESSION: T11 MUST REJECT E04-B@v1 (denial statement!) even when v2/v3 are unlocked
    const t11WithV1Denial = evaluateCaseTriggerCitations(
      CASE_001_CONTENT_PACK,
      progress,
      [
        { itemId: 'E02-A', versionId: 'v2' },
        { itemId: 'E04-B', versionId: 'v1' },
      ],
      {
        propositionId: 'timeline_or_causation',
        expectedPropositionForTrigger: getExpectedPropositionForTrigger,
      },
    );
    expect(t11WithV1Denial.result.status).toBe('version_mismatch');
    expect(t11WithV1Denial.nextState.resolvedTriggerIds).not.toContain('T11');
    expect(JSON.stringify(t11WithV1Denial.result)).not.toContain('v2');
    expect(JSON.stringify(t11WithV1Denial.result)).not.toContain('v3');

    // T11 MUST also reject E02-A@v1
    const t11WithOldE02 = evaluateCaseTriggerCitations(
      CASE_001_CONTENT_PACK,
      progress,
      [
        { itemId: 'E02-A', versionId: 'v1' },
        { itemId: 'E04-B', versionId: 'v2' },
      ],
      {
        propositionId: 'timeline_or_causation',
        expectedPropositionForTrigger: getExpectedPropositionForTrigger,
      },
    );
    expect(t11WithOldE02.result.status).toBe('version_mismatch');

    // T11 SUCCEEDS with E02-A@v2 + E04-B@v2, E04-B@v3, and E03-C@v1
    const t11WithV2 = resolveStep(
      progress,
      [
        { itemId: 'E04-B', versionId: 'v2' },
        { itemId: 'E02-A', versionId: 'v2' },
      ],
      'timeline_or_causation',
    );
    expect(t11WithV2.feedback.status).toBe('matched');
    const t11WithV3 = resolveStep(
      progress,
      [
        { itemId: 'E04-B', versionId: 'v3' },
        { itemId: 'E02-A', versionId: 'v2' },
      ],
      'timeline_or_causation',
    );
    expect(t11WithV3.feedback.status).toBe('matched');
    const t11WithE03C = resolveStep(
      progress,
      [
        { itemId: 'E02-A', versionId: 'v2' },
        { itemId: 'E03-C', versionId: 'v1' },
      ],
      'timeline_or_causation',
    );
    expect(t11WithE03C.feedback.status).toBe('matched');

    // T11 feedback MUST NOT prematurely claim all core facts are ready
    if (t11WithE03C.feedback.status === 'matched') {
      expect(t11WithE03C.feedback.successFeedback['zh-CN']).not.toContain(
        '所有核心事实链已齐备',
      );
      expect(t11WithE03C.feedback.successFeedback['en-US']).not.toContain(
        'All core evidence chains are ready',
      );
    }

    progress = t11WithE03C.nextState;

    // Incomplete chain check: death & partner pillars DONE (2/4), CEO & lawyer still PENDING
    const midEndgame = evaluateEndgameFactChain(CASE_001_CONTENT_PACK, progress);
    expect(midEndgame.completedCount).toBe(2);
    expect(midEndgame.readyForTrueEndingReport).toBe(false);
    expect(
      midEndgame.pillars.find((p) => p.id === 'ceo_attempt_and_outcome')?.completed,
    ).toBe(false);
    expect(
      midEndgame.pillars.find((p) => p.id === 'lawyer_disclosure_and_boundary')
        ?.completed,
    ).toBe(false);
    // Neutral labels before T06/T07 prevent leaking undisclosed secrets
    expect(
      midEndgame.pillars.find((p) => p.id === 'lawyer_disclosure_and_boundary')?.label[
        'zh-CN'
      ],
    ).not.toContain('泄密');

    // Post-T06 objective check (NO T07 confession yet):
    // Under Task 12 Fix A, all 4 objective chains are complete -> 4/4 READY via objective_pre_confession!
    progress = resolveStep(
      progress,
      [
        { itemId: 'E07-A', versionId: 'v1' },
        { itemId: 'E08-B', versionId: 'v1' },
      ],
      'motive_or_contact',
    ).nextState;
    const afterT06Endgame = evaluateEndgameFactChain(CASE_001_CONTENT_PACK, progress);
    expect(afterT06Endgame.completedCount).toBe(4);
    expect(afterT06Endgame.matchedPathId).toBe('objective_pre_confession');
    expect(afterT06Endgame.readyForTrueEndingReport).toBe(true);
    expect(afterT06Endgame.citationsReadyForTrueEndingReport).toBeNull();
    // Pre-confession CEO pillar summary MUST NOT claim confession!
    expect(
      afterT06Endgame.pillars.find((p) => p.id === 'ceo_attempt_and_outcome')?.summary[
        'zh-CN'
      ],
    ).toContain('未依赖认罪供述');
    expect(
      afterT06Endgame.pillars.find((p) => p.id === 'ceo_attempt_and_outcome')?.summary[
        'zh-CN'
      ],
    ).not.toContain('已取得认罪笔录');

    // Distinction between unlocked facts vs active closing-report citations
    const emptyCiteEndgame = evaluateEndgameFactChain(
      CASE_001_CONTENT_PACK,
      progress,
      [],
    );
    expect(emptyCiteEndgame.readyForTrueEndingReport).toBe(true);
    expect(emptyCiteEndgame.citationsReadyForTrueEndingReport).toBe(false);

    // Fix B regression: resolving T07 ALONE (without T08-T10) must NOT label CEO pillar as "已核实" / "Verified"!
    let t07OnlyProgress = createInitialCaseProgress(CASE_001_CONTENT_PACK);
    t07OnlyProgress = resolveStep(
      t07OnlyProgress,
      [
        { itemId: 'E03-C', versionId: 'v1' },
        { itemId: 'E04-B', versionId: 'v1' },
      ],
      'testimony_contradiction',
    ).nextState;
    t07OnlyProgress = resolveStep(
      t07OnlyProgress,
      [
        { itemId: 'E07-A', versionId: 'v1' },
        { itemId: 'E08-B', versionId: 'v1' },
      ],
      'motive_or_contact',
    ).nextState;
    t07OnlyProgress = resolveStep(
      t07OnlyProgress,
      [
        { itemId: 'E08-A', versionId: 'v1' },
        { itemId: 'E09-A', versionId: 'v1' },
      ],
      'motive_or_contact',
    ).nextState;
    const t07OnlyEndgame = evaluateEndgameFactChain(
      CASE_001_CONTENT_PACK,
      t07OnlyProgress,
    );
    const ceoPillarIncomplete = t07OnlyEndgame.pillars.find(
      (p) => p.id === 'ceo_attempt_and_outcome',
    );
    expect(ceoPillarIncomplete?.completed).toBe(false);
    expect(ceoPillarIncomplete?.label['zh-CN']).not.toContain('已核实');
    expect(ceoPillarIncomplete?.label['en-US']).not.toContain('Verified');
    expect(t07OnlyEndgame.readyForTrueEndingReport).toBe(false);

    // Post-confession continuation: resolve T07 -> switches cleanly to post_confession 4/4 READY!
    progress = resolveStep(
      progress,
      [
        { itemId: 'E08-A', versionId: 'v1' },
        { itemId: 'E09-A', versionId: 'v1' },
      ],
      'motive_or_contact',
    ).nextState;
    const finalEndgame = evaluateEndgameFactChain(CASE_001_CONTENT_PACK, progress);
    expect(finalEndgame.completedCount).toBe(4);
    expect(finalEndgame.matchedPathId).toBe('post_confession');
    expect(finalEndgame.readyForTrueEndingReport).toBe(true);
  });

  it('runs interactive dual-layer digital forensics UI pre-confession, preserves bilingual state, and makes zero network/storage calls', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    window.localStorage.clear();

    const user = userEvent.setup();
    renderWorkbench('zh-CN');
    await user.click(screen.getByTestId('opening-skip-btn'));

    const archive = screen.getByLabelText('已开放证据档案');

    // Unlock Stage 4/E05/E09/E10 via T02 ONLY (NO CEO confession!)
    await user.click(within(archive).getByRole('button', { name: /E03-C/ }));
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' }));
    await user.click(within(archive).getByRole('button', { name: /E04-B/ }));
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' }));
    await user.click(screen.getByTestId('proposition-testimony_contradiction'));
    await user.click(screen.getByRole('button', { name: '提交推理指证' }));

    // Confirm E09-B pre-T10 does NOT claim non-causation
    await user.click(within(archive).getByRole('button', { name: /E09-B/ }));
    expect(screen.getByTestId('e09b-forensics-panel')).toHaveAttribute(
      'data-t10',
      'pending',
    );
    expect(screen.getByTestId('e09b-pending-notice')).toBeInTheDocument();
    expect(screen.queryByTestId('e09b-verified-banner')).toBeNull();
    expect(
      screen.getByTestId('e09b-external-role-value').textContent ?? '',
    ).not.toContain('无因果联系');

    // Jump to E10-B dual-layer forensics panel directly pre-confession
    await user.click(screen.getByTestId('e09b-open-e10b-btn'));
    const dfPanel = screen.getByTestId('digital-forensics-panel');
    expect(dfPanel).toHaveAttribute('data-t09', 'pending');
    expect(screen.getByTestId('df-side-by-side-view')).toBeInTheDocument();
    expect(screen.getByTestId('df-sbs-mgmt').textContent ?? '').toContain('已受理');
    expect(screen.getByTestId('df-sbs-device').textContent ?? '').toContain(
      '未执行／已终止',
    );

    // Test search & filter interactions
    await user.click(screen.getByTestId('df-event-R-8841'));
    expect(screen.getByTestId('df-row-AUD-2051-MGMT')).toBeInTheDocument();
    expect(screen.getByTestId('df-row-AUD-2051-DEV')).toBeInTheDocument();
    expect(screen.queryByTestId('df-row-AUD-2049-DEV')).toBeNull();

    await user.click(screen.getByTestId('df-tier-device'));
    expect(screen.getByTestId('df-row-AUD-2051-DEV')).toBeInTheDocument();
    expect(screen.queryByTestId('df-row-AUD-2051-MGMT')).toBeNull();

    await user.click(screen.getByTestId('df-tier-all'));
    await user.click(screen.getByTestId('df-event-all'));
    await user.click(screen.getByTestId('df-time-20:51'));
    expect(screen.getByTestId('df-row-AUD-2051-MGMT')).toBeInTheDocument();
    expect(screen.getByTestId('df-row-AUD-2051-DEV')).toBeInTheDocument();
    await user.click(screen.getByTestId('df-time-all'));

    await user.type(screen.getByTestId('df-search-input'), 'R-8841');
    expect(screen.getByTestId('df-row-AUD-2051-MGMT')).toBeInTheDocument();
    expect(screen.getByTestId('df-row-AUD-2051-DEV')).toBeInTheDocument();
    expect(screen.queryByTestId('df-row-AUD-2050-MGMT')).toBeNull();

    // Switch back to side-by-side and pin E10-A + E10-B -> resolve T09 manually!
    await user.click(screen.getByTestId('df-view-side-by-side'));
    await user.click(screen.getByRole('button', { name: '清空全部' }));
    await user.click(screen.getByTestId('df-pin-e10a-btn'));
    await user.click(screen.getByTestId('df-pin-e10b-btn'));
    await user.click(screen.getByTestId('proposition-timeline_or_causation'));
    await user.click(screen.getByRole('button', { name: '提交推理指证' }));

    expect(screen.getByTestId('deduction-feedback')).toHaveAttribute(
      'data-status',
      'matched',
    );
    expect(screen.getByTestId('digital-forensics-t09-banner')).toBeInTheDocument();
    expect(screen.getByTestId('endgame-readiness-panel')).toHaveAttribute(
      'data-ready',
      'false',
    );
    expect(screen.getByTestId('endgame-readiness-count').textContent ?? '').toContain(
      '0/4',
    );

    // Resolve T10 using E09-B + E10-B
    await user.click(screen.getByTestId('t09-open-e09b-btn'));
    await user.click(screen.getByRole('button', { name: '清空全部' }));
    await user.click(screen.getByTestId('e09b-pin-btn'));
    await user.click(screen.getByTestId('e09b-open-e10b-btn'));
    await user.click(screen.getByTestId('df-pin-e10b-btn'));
    await user.click(screen.getByTestId('proposition-timeline_or_causation'));
    await user.click(screen.getByRole('button', { name: '提交推理指证' }));
    expect(screen.getByTestId('deduction-feedback')).toHaveAttribute(
      'data-status',
      'matched',
    );

    // Now E09-B reveals the verified independent accident banner!
    await user.click(within(archive).getByRole('button', { name: /E09-B/ }));
    expect(screen.getByTestId('e09b-forensics-panel')).toHaveAttribute(
      'data-t10',
      'resolved',
    );
    expect(screen.getByTestId('e09b-verified-banner')).toBeInTheDocument();

    // Live bilingual toggle preserves resolved T10 state, search query, and readiness panel
    await user.click(screen.getByRole('button', { name: '切换语言' }));
    expect(document.documentElement.lang).toBe('en-US');
    expect(screen.getByTestId('e09b-verified-banner')).toBeInTheDocument();
    expect(screen.getByTestId('endgame-readiness-panel')).toHaveAttribute(
      'data-ready',
      'false',
    );

    // Verify zero network fetch & zero localStorage persistence
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(window.localStorage.length).toBe(0);
    fetchSpy.mockRestore();
  }, 15000);
});
