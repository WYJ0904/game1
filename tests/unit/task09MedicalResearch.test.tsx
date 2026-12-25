import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { appRoutes } from '@/app/routes';
import { CASE_001_CONTENT_PACK, CASE_001_PARTNER_INTERVIEW_NODES } from '@/content';
import { I18nProvider } from '@/modules/i18n';
import {
  applyCaseProgressUpdate,
  createInitialWorkbenchState,
  requestDeathTimingReview,
  selectPartnerInterviewTopic,
  setDeductionProposition,
  submitWorkbenchDeduction,
  togglePinEvidence,
} from '@/modules/workbench';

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

const INTERNAL_TRIGGER_ID_PATTERN = /\bT(0[1-9]|1[01])\b/;

describe('Task 09 — E05 Telemetry/Env, E06 Research Dossier, T03-T05 Deductions, Partner v3, Alex Private Portrait & Autopsy Review', () => {
  it('blocks secret drug info and Alex private portrait before T02/T03/T04, and strips internal trigger IDs & direct pairing hints from Task 08 interview copy', async () => {
    const user = userEvent.setup();
    renderWorkbench('zh-CN');
    await user.click(screen.getByTestId('opening-skip-btn'));

    const archive = screen.getByLabelText('已开放证据档案');

    // Before T02: E05 and E06 are completely unavailable
    expect(within(archive).queryByRole('button', { name: /E05-A/ })).toBeNull();
    expect(within(archive).queryByRole('button', { name: /E06-A/ })).toBeNull();

    // Resolve T01 first and check cleaned Task 08 partner interview copy
    await user.click(within(archive).getByRole('button', { name: /E03-A/ }));
    await user.click(screen.getByTestId('cctv-pin-E03-A'));
    await user.click(within(archive).getByRole('button', { name: /E03-B/ }));
    await user.click(screen.getByTestId('cctv-pin-E03-B'));
    await user.click(screen.getByTestId('proposition-identity_link'));
    await user.click(screen.getByRole('button', { name: '提交推理指证' }));

    await user.click(screen.getByTestId('t01-open-partner-interview-btn'));
    await user.click(screen.getByTestId('interview-topic-PI-T01-HABIT'));
    await user.click(screen.getByTestId('interview-topic-PI-T01-PRESS'));

    const postT01Text = document.body.textContent ?? '';
    expect(postT01Text).not.toMatch(INTERNAL_TRIGGER_ID_PATTERN);
    expect(postT01Text).not.toContain('提示方向：将电梯精确到访时间日志');
    expect(postT01Text).not.toContain('CF-RX-07');
    expect(postT01Text).not.toContain('药物');
    expect(postT01Text).not.toContain('alex_private');

    // Check E02-A before T05: Death-Timing Review entry is strictly pending
    await user.click(within(archive).getByRole('button', { name: /E02-A/ }));
    expect(screen.getByTestId('e02-death-timing-review')).toHaveAttribute(
      'data-review-state',
      'pending',
    );
    expect(screen.queryByTestId('e02a-request-death-review-btn')).not.toBeInTheDocument();

    // Check Alex Morgan dossier before T04: only public portrait, no switcher, no alex_private.webp
    await user.click(screen.getByRole('button', { name: '人物档案' }));
    expect(screen.getByTestId('character-portrait-CHAR-ALEX')).toHaveAttribute(
      'src',
      '/assets/characters/alex_public.webp',
    );
    expect(
      screen.queryByTestId('character-portrait-switcher-CHAR-ALEX'),
    ).not.toBeInTheDocument();
  });

  it('runs complete Stage 3 investigation (T02 -> E05 -> T03 -> E06 -> T04 -> Alex Portrait -> T05 -> Partner v3 -> E02 Death-Timing Review) with strict validation, zero spoilers, and live bilingual preservation', async () => {
    const user = userEvent.setup();
    renderWorkbench('zh-CN');
    await user.click(screen.getByTestId('opening-skip-btn'));

    const archive = screen.getByLabelText('已开放证据档案');

    // --- Step 0: Resolve T02 (E03-C + E04-B@v1) ---
    await user.click(within(archive).getByRole('button', { name: /E03-C/ }));
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' }));
    await user.click(within(archive).getByRole('button', { name: /E04-B/ }));
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' }));
    await user.click(screen.getByTestId('proposition-testimony_contradiction'));
    await user.click(screen.getByRole('button', { name: '提交推理指证' }));
    expect(screen.getByTestId('deduction-feedback')).toHaveAttribute(
      'data-status',
      'matched',
    );
    expect(document.body.textContent ?? '').not.toMatch(INTERNAL_TRIGGER_ID_PATTERN);

    // After T02: E05 is open, E06 is STILL locked (no secret drug info yet!)
    expect(within(archive).getByRole('button', { name: /E05-A/ })).toBeInTheDocument();
    expect(within(archive).getByRole('button', { name: /E05-B/ })).toBeInTheDocument();
    expect(within(archive).queryByRole('button', { name: /E06-A/ })).toBeNull();

    // --- Step 1: Inspect E05-A interactive physiological trace & E05-B environmental event archive ---
    await user.click(within(archive).getByRole('button', { name: /E05-A/ }));
    const e05aPanel = screen.getByTestId('e05-telemetry-panel');
    expect(e05aPanel).toHaveTextContent('20:47');
    expect(e05aPanel).toHaveTextContent('信号缺失不等同于死亡');
    expect(e05aPanel.textContent ?? '').not.toContain('CF-RX-07');
    expect(e05aPanel.textContent ?? '').not.toContain('R-8841');

    // Switch checkpoints interactively
    await user.click(screen.getByTestId('telemetry-cp-CP-2052'));
    expect(screen.getByTestId('telemetry-checkpoint-readout')).toHaveTextContent(
      '传感器信号中断仅证明监测链路断开',
    );
    await user.click(screen.getByTestId('telemetry-cp-CP-2047'));
    expect(screen.getByTestId('telemetry-checkpoint-readout')).toHaveTextContent(
      '大量出汗峰值',
    );

    // Switch to E05-B environmental controller archive
    await user.click(screen.getByTestId('e05a-open-e05b-btn'));
    const e05bPanel = screen.getByTestId('e05-env-panel');
    expect(e05bPanel).toHaveTextContent('20:49');
    expect(e05bPanel).toHaveTextContent('独占控制');
    expect(e05bPanel.textContent ?? '').not.toContain('R-8841');
    expect(e05bPanel.textContent ?? '').not.toContain('未执行');
    expect(e05bPanel.textContent ?? '').not.toContain('认罪');

    // Filter events & inspect 20:52 alarm
    await user.click(screen.getByTestId('env-filter-controller'));
    await user.click(screen.getByTestId('env-event-ENV-2052'));
    expect(screen.getByTestId('env-event-detail')).toHaveTextContent('安全事故告警');

    // --- Step 2: Reject wrong T03 attempt (E05-B + E02-B) & wrong proposition on (E05-A + E02-B) ---
    await user.click(screen.getByRole('button', { name: '清空全部' }));
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' })); // pins E05-B@v1
    await user.click(within(archive).getByRole('button', { name: /E02-B/ }));
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' })); // pins E02-B@v1
    await user.click(screen.getByTestId('proposition-anomaly_correlation'));
    await user.click(screen.getByRole('button', { name: '提交推理指证' }));
    expect(screen.getByTestId('deduction-feedback')).toHaveAttribute(
      'data-status',
      'insufficient',
    );
    expect(within(archive).queryByRole('button', { name: /E06-A/ })).toBeNull();

    // Swap E05-B for E05-A but use WRONG proposition first
    await user.click(screen.getByRole('button', { name: '清空全部' }));
    await user.click(within(archive).getByRole('button', { name: /E05-A/ }));
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' }));
    await user.click(within(archive).getByRole('button', { name: /E02-B/ }));
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' }));
    await user.click(screen.getByTestId('proposition-motive_or_contact'));
    await user.click(screen.getByRole('button', { name: '提交推理指证' }));
    expect(screen.getByTestId('deduction-feedback')).toHaveAttribute(
      'data-status',
      'proposition_mismatch',
    );
    expect(within(archive).queryByRole('button', { name: /E06-A/ })).toBeNull();

    // --- Step 3: Resolve T03 (E05-A + E02-B, anomaly_correlation) ---
    await user.click(screen.getByTestId('proposition-anomaly_correlation'));
    await user.click(screen.getByRole('button', { name: '提交推理指证' }));
    const t03Fb = screen.getByTestId('deduction-feedback');
    expect(t03Fb).toHaveAttribute('data-status', 'matched');
    expect(t03Fb).toHaveTextContent('已建立待验证假说');

    // E06-A & E06-B unlocked, E06-C strictly sealed!
    expect(within(archive).getByRole('button', { name: /E06-A/ })).toBeInTheDocument();
    expect(within(archive).getByRole('button', { name: /E06-B/ })).toBeInTheDocument();
    expect(within(archive).queryByRole('button', { name: /E06-C/ })).toBeNull();

    // Inspect E06-A: rules shown, Rule 4 sealed without spoiling "死后效应"
    await user.click(within(archive).getByRole('button', { name: /E06-A/ }));
    const e06PanelPreT04 = screen.getByTestId('e06-research-panel');
    expect(e06PanelPreT04).toHaveAttribute('data-e06c', 'locked');
    expect(screen.getByTestId('e06-sealed-clause-note')).toBeInTheDocument();
    expect(e06PanelPreT04.textContent ?? '').not.toContain('死后效应');
    expect(e06PanelPreT04.textContent ?? '').not.toContain('死后性征');

    // Wrong T04 attempt: E06-A + E02-B must be rejected
    await user.click(screen.getByRole('button', { name: '清空全部' }));
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' })); // E06-A@v1
    await user.click(within(archive).getByRole('button', { name: /E02-B/ }));
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' })); // E02-B@v1
    await user.click(screen.getByTestId('proposition-anomaly_correlation'));
    await user.click(screen.getByRole('button', { name: '提交推理指证' }));
    expect(screen.getByTestId('deduction-feedback')).toHaveAttribute(
      'data-status',
      'insufficient',
    );
    expect(within(archive).queryByRole('button', { name: /E06-C/ })).toBeNull();

    // --- Step 4: Resolve T04 (E06-B + E02-B, anomaly_correlation) ---
    await user.click(screen.getByRole('button', { name: '清空全部' }));
    await user.click(within(archive).getByRole('button', { name: /E06-B/ }));
    expect(screen.getByTestId('e06-fertility-panel')).toHaveTextContent('不可逆');
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' }));
    await user.click(within(archive).getByRole('button', { name: /E02-B/ }));
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' }));
    await user.click(screen.getByTestId('proposition-anomaly_correlation'));
    await user.click(screen.getByRole('button', { name: '提交推理指证' }));

    const t04Fb = screen.getByTestId('deduction-feedback');
    expect(t04Fb).toHaveAttribute('data-status', 'matched');
    expect(t04Fb).toHaveTextContent('解锁人物肖像');

    // E06-C and E02-B@v2 unlocked! Check E02-B research correspondence panel
    expect(within(archive).getByRole('button', { name: /E06-C/ })).toBeInTheDocument();
    expect(screen.getByTestId('e02b-research-link-panel')).toHaveAttribute(
      'data-corroborated',
      'true',
    );
    await user.click(screen.getByTestId('e02b-compare-v1-v2-btn'));
    expect(screen.getByTestId('active-version-v2')).toBeInTheDocument();
    expect(screen.getByTestId('compare-version-v1')).toBeInTheDocument();

    // Check CTO official alternate physical-state portrait (alex_private.webp) unlocked in Character Archive!
    await user.click(screen.getByTestId('t04-open-alex-profile-btn'));
    expect(screen.getByRole('heading', { name: 'Alex Morgan' })).toBeInTheDocument();
    expect(screen.getByTestId('character-portrait-CHAR-ALEX')).toHaveAttribute(
      'src',
      '/assets/characters/alex_private.webp',
    );
    expect(
      screen.getByTestId('character-portrait-switcher-CHAR-ALEX'),
    ).toBeInTheDocument();
    expect(screen.getByTestId('character-alex-portrait-unlock-note')).toBeInTheDocument();
    // Toggle Alex portrait back to public and back to private
    await user.click(screen.getByTestId('character-portrait-tab-public'));
    expect(screen.getByTestId('character-portrait-CHAR-ALEX')).toHaveAttribute(
      'src',
      '/assets/characters/alex_public.webp',
    );
    await user.click(screen.getByTestId('character-portrait-tab-private'));
    expect(screen.getByTestId('character-portrait-CHAR-ALEX')).toHaveAttribute(
      'src',
      '/assets/characters/alex_private.webp',
    );
    expect(document.body.innerHTML).not.toContain('_sheet.jpg');

    // Return to evidence reader & inspect E06-C post-mortem clause
    await user.click(screen.getByRole('button', { name: /返回证据阅读/ }));
    await user.click(within(archive).getByRole('button', { name: /E06-C/ }));
    expect(screen.getByTestId('e06-postmortem-panel')).toHaveTextContent(
      '绝不会使死者复活',
    );

    // --- Step 5: Reject WRONG version on T05 (E06-C + E04-B@v1) ---
    await user.click(screen.getByRole('button', { name: '清空全部' }));
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' })); // E06-C@v1
    await user.click(within(archive).getByRole('button', { name: /E04-B/ }));
    await user.click(screen.getByRole('button', { name: /v1 · 原始证词/ }));
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' })); // E04-B@v1
    await user.click(screen.getByTestId('proposition-testimony_contradiction'));
    await user.click(screen.getByRole('button', { name: '提交推理指证' }));
    expect(screen.getByTestId('deduction-feedback')).toHaveAttribute(
      'data-status',
      'version_mismatch',
    );
    expect(screen.getByTestId('partner-interview-panel')).toHaveAttribute(
      'data-t05',
      'pending',
    );

    // --- Step 6: Resolve T05 with E04-B@v2 + E06-C@v1 (order-independent) ---
    await user.click(screen.getByRole('button', { name: /v2 · 补充证词/ }));
    await user.click(screen.getByRole('button', { name: '改固定当前版本' }));
    await user.click(screen.getByRole('button', { name: '提交推理指证' }));
    const t05Fb = screen.getByTestId('deduction-feedback');
    expect(t05Fb).toHaveAttribute('data-status', 'matched');

    // --- Step 7: Partner Final Supplemental Statement (E04-B@v3 + Phase 4 branching) ---
    const interviewPanel = screen.getByTestId('partner-interview-panel');
    expect(interviewPanel).toHaveAttribute('data-t05', 'resolved');
    expect(screen.getByTestId('interview-t05-banner')).toHaveTextContent(
      '单凭伴侣自述不能认定其未造成死亡',
    );
    expect(screen.getByTestId('interview-beat-PI-T05-DRUG-CONFESSION')).toHaveTextContent(
      '女性身体状态',
    );
    // Explore follow-up branches (pressure & causation boundary)
    await user.click(screen.getByTestId('interview-topic-PI-T05-PRESSURE'));
    expect(screen.getByTestId('interview-beat-PI-T05-PRESSURE')).toHaveTextContent(
      '继承与生育压力',
    );
    await user.click(screen.getByTestId('interview-topic-PI-T05-CAUSATION-BOUNDARY'));
    expect(
      screen.getByTestId('interview-beat-PI-T05-CAUSATION-BOUNDARY'),
    ).toHaveTextContent('严禁仅凭伴侣自述下结论');

    // Verify v1, v2, v3 are ALL preserved and compare v2 vs v3 works cleanly
    expect(screen.getByRole('button', { name: /v1 · 原始证词/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /v2 · 补充证词/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /v3 · 最终供述/ })).toBeInTheDocument();
    await user.click(screen.getByTestId('interview-compare-v2-v3-btn'));
    expect(screen.getByTestId('active-version-v3')).toBeInTheDocument();
    expect(screen.getByTestId('compare-version-v2')).toBeInTheDocument();

    // --- Step 8: Independent Death-Timing Review Request on E02-A ---
    await user.click(screen.getByTestId('interview-open-death-review-btn'));
    const deathReview = screen.getByTestId('e02-death-timing-review');
    expect(deathReview).toHaveAttribute('data-review-state', 'ready');
    await user.click(screen.getByTestId('e02a-request-death-review-btn'));
    expect(screen.getByTestId('e02-death-timing-review')).toHaveAttribute(
      'data-review-state',
      'archived',
    );
    expect(screen.getByTestId('active-version-v2')).toHaveTextContent('20:52—21:00');
    expect(screen.getByTestId('compare-version-v1')).toBeInTheDocument();

    // Strictly zero internal IDs and zero CEO confession / R-8841 / Task 12 causation leaks!
    const zhFinalText = document.body.textContent ?? '';
    expect(zhFinalText).not.toMatch(INTERNAL_TRIGGER_ID_PATTERN);
    for (const forbidden of ['R-8841', '认罪', '未执行', '犯罪企图失败']) {
      expect(zhFinalText).not.toContain(forbidden);
    }

    // --- Step 9: Live locale toggle to en-US preserves ALL Task 09 state ---
    await user.click(screen.getByRole('button', { name: '切换语言' }));
    expect(document.documentElement.lang).toBe('en-US');
    expect(screen.getByTestId('e02-death-timing-review')).toHaveAttribute(
      'data-review-state',
      'archived',
    );
    expect(screen.getByTestId('active-version-v2')).toBeInTheDocument();
    expect(screen.getByTestId('compare-version-v1')).toBeInTheDocument();
    expect(document.body.textContent ?? '').not.toMatch(INTERNAL_TRIGGER_ID_PATTERN);
    expect(document.body.textContent ?? '').not.toContain('R-8841');
    expect((document.body.textContent ?? '').toLowerCase()).not.toContain('confession');
  }, 15000);

  it('guards pure Task 09 reducers against premature requests, missing prerequisites, and progress rollback', () => {
    const initial = createInitialWorkbenchState(CASE_001_CONTENT_PACK);

    // Cannot request death-timing review before T05
    expect(requestDeathTimingReview(CASE_001_CONTENT_PACK, initial)).toBe(initial);

    // Cannot select Phase 4 interview topics before T05
    expect(selectPartnerInterviewTopic(initial, 'PI-T05-DRUG-CONFESSION')).toBe(initial);
    expect(selectPartnerInterviewTopic(initial, 'PI-T05-PRESSURE')).toBe(initial);

    // Progress cleanly through T02 -> T03 -> T04 -> T05 via pure workbench reducer
    let state = initial;
    const steps = [
      {
        a: ['E03-C', 'v1'] as const,
        b: ['E04-B', 'v1'] as const,
        prop: 'testimony_contradiction' as const,
      },
      {
        a: ['E05-A', 'v1'] as const,
        b: ['E02-B', 'v1'] as const,
        prop: 'anomaly_correlation' as const,
      },
      {
        a: ['E06-B', 'v1'] as const,
        b: ['E02-B', 'v1'] as const,
        prop: 'anomaly_correlation' as const,
      },
      {
        a: ['E06-C', 'v1'] as const,
        b: ['E04-B', 'v2'] as const,
        prop: 'testimony_contradiction' as const,
      },
    ];

    for (const step of steps) {
      state = { ...state, pinnedItems: [] };
      state = togglePinEvidence(CASE_001_CONTENT_PACK, state, step.a[0], step.a[1]).state;
      state = togglePinEvidence(CASE_001_CONTENT_PACK, state, step.b[0], step.b[1]).state;
      state = setDeductionProposition(state, step.prop);
      state = submitWorkbenchDeduction(CASE_001_CONTENT_PACK, state);
      expect(state.deductionFeedback?.status).toBe('matched');
    }

    // Request death-timing review after T05 succeeds
    state = requestDeathTimingReview(CASE_001_CONTENT_PACK, state);
    expect(state.deathTimingReviewRequested).toBe(true);
    expect(state.selectedItemId).toBe('E02-A');
    expect(state.selectedVersionByItem['E02-A']).toBe('v2');
    expect(state.compareVersionByItem['E02-A']).toBe('v1');

    // Progress rollback prunes deathTimingReviewRequested and Phase 4 topics
    const rolledBack = applyCaseProgressUpdate(
      CASE_001_CONTENT_PACK,
      state,
      initial.progress,
    );
    expect(rolledBack.deathTimingReviewRequested).toBe(false);
    expect(rolledBack.partnerInterview.activeTopicId).toBe('PI-DINNER');

    // Ensure every partner interview node has non-empty bilingual text & zero T01–T11 leaks
    for (const node of CASE_001_PARTNER_INTERVIEW_NODES) {
      for (const locale of ['zh-CN', 'en-US'] as const) {
        const combined = [
          node.topicLabel[locale],
          node.playerQuestion[locale],
          node.partnerReply[locale],
          node.demeanorNote[locale],
          node.investigatorNote?.[locale] ?? '',
        ].join(' ');
        expect(combined.trim().length).toBeGreaterThan(0);
        expect(combined).not.toMatch(INTERNAL_TRIGGER_ID_PATTERN);
      }
    }
  });
});
