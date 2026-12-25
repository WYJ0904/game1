import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { appRoutes } from '@/app/routes';
import {
  CASE_001_CEO_INTERVIEW_NODES,
  CASE_001_CONTENT_PACK,
  evaluateCaseTrigger,
} from '@/content';
import { I18nProvider } from '@/modules/i18n';
import {
  applyCaseProgressUpdate,
  createInitialWorkbenchState,
  selectCeoInterviewTopic,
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
const INTERNAL_TASK_PATTERN = /Task\s*\d+/i;

describe('Task 11 — E09 Maintenance & Accident Forensics, E10 Companion Access, E10-C CEO Interview & Confession', () => {
  it('enforces pre-T02 locks, non-linear E05/E09/E10 access before confession, T07 confession flow, caution boundaries, and zero backend/storage dependency', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    window.localStorage.clear();

    const user = userEvent.setup();
    renderWorkbench('zh-CN');
    await user.click(screen.getByTestId('opening-skip-btn'));

    const archive = screen.getByLabelText('已开放证据档案');

    // --- Step 0: Before T02, E09 & E10 are strictly locked ---
    expect(within(archive).queryByRole('button', { name: /E09-A/ })).toBeNull();
    expect(within(archive).queryByRole('button', { name: /E09-B/ })).toBeNull();
    expect(within(archive).queryByRole('button', { name: /E10-A/ })).toBeNull();
    expect(within(archive).queryByRole('button', { name: /E10-B/ })).toBeNull();
    expect(within(archive).queryByRole('button', { name: /E10-C/ })).toBeNull();

    // Daniel Reed profile before T02/T06/T07 leaks zero motive, R-8841, or confession
    await user.click(screen.getByRole('button', { name: '人物档案' }));
    await user.click(screen.getByRole('option', { name: /^Daniel Reed/ }));
    expect(screen.getByTestId('character-portrait-CHAR-DANIEL')).toHaveAttribute(
      'src',
      '/assets/characters/daniel_reed.webp',
    );
    expect(
      screen.queryByTestId('character-open-ceo-interview-btn'),
    ).not.toBeInTheDocument();
    expect(document.body.textContent ?? '').toContain('真实婚姻');
    expect(document.body.textContent ?? '').not.toContain('R-8841');
    expect(document.body.textContent ?? '').not.toContain('认罪');

    // Return and resolve ONLY T02 (do NOT resolve T03-T05 drug line)
    await user.click(screen.getByRole('button', { name: /返回证据阅读/ }));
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

    // --- Step 1: Non-linear access — E05, E09, and E10 open BEFORE T07 confession ---
    expect(within(archive).getByRole('button', { name: /E05-B/ })).toBeInTheDocument();
    expect(within(archive).getByRole('button', { name: /E09-A/ })).toBeInTheDocument();
    expect(within(archive).getByRole('button', { name: /E09-B/ })).toBeInTheDocument();
    expect(within(archive).getByRole('button', { name: /E10-A/ })).toBeInTheDocument();
    expect(within(archive).getByRole('button', { name: /E10-B/ })).toBeInTheDocument();
    expect(within(archive).getByRole('button', { name: /E10-C/ })).toBeInTheDocument();

    // Inspect E09-A maintenance work orders & filtering
    await user.click(within(archive).getByRole('button', { name: /E09-A/ }));
    expect(screen.getByTestId('e09a-maintenance-panel')).toBeInTheDocument();
    expect(screen.getByTestId('e09a-order-detail').textContent ?? '').toContain(
      'Daniel Reed 已签收知悉',
    );
    await user.click(screen.getByTestId('e09a-filter-risk'));
    expect(screen.getByTestId('e09a-order-WO-02')).toBeInTheDocument();
    expect(screen.queryByTestId('e09a-order-WO-01')).toBeNull();
    await user.click(screen.getByTestId('e09a-filter-receipt'));
    expect(screen.getByTestId('e09a-order-WO-03')).toBeInTheDocument();
    expect(screen.queryByTestId('e09a-order-WO-02')).toBeNull();
    await user.click(screen.getByTestId('e09a-filter-all'));

    // Cross-link to E09-B engineering forensics BEFORE confession
    await user.click(screen.getByTestId('e09a-open-e09b-btn'));
    expect(screen.getByTestId('e09b-forensics-panel')).toBeInTheDocument();
    expect(screen.getByTestId('e09b-forensics-panel').textContent ?? '').not.toContain(
      '方案 B',
    );
    expect(screen.getByTestId('e09b-open-e10b-btn')).toBeInTheDocument();
    expect(screen.getByTestId('e09b-open-e05b-btn')).toBeInTheDocument();

    // Quick-switch E10 companion bar (non-linear access to E10-B -> E10-A -> E10-C)
    await user.click(screen.getByTestId('e09b-open-e10b-btn'));
    expect(screen.getByTestId('e10-companion-bar')).toBeInTheDocument();
    await user.click(screen.getByTestId('e10-companion-tab-E10-A'));
    expect(screen.getByTestId('e10-companion-tab-E10-A')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await user.click(screen.getByTestId('e10-companion-tab-E10-C'));

    // --- Step 2: E10-C initial interview (v1) leaks zero confession / R-8841 ---
    const ceoPanel = screen.getByTestId('ceo-interview-panel');
    expect(ceoPanel).toHaveAttribute('data-t07', 'pending');
    expect(screen.getByTestId('ceo-portrait-img')).toHaveAttribute(
      'src',
      '/assets/characters/daniel_reed.webp',
    );
    expect(screen.queryByTestId('ceo-interview-t07-banner')).toBeNull();
    expect(screen.queryByTestId('ceo-interview-group-t07_confession')).toBeNull();
    expect(screen.queryByTestId('ceo-interview-topic-CI-OCCUPANCY-AFTER')).toBeNull();

    // Explore CI-OCCUPANCY to unlock its follow-up CI-OCCUPANCY-AFTER
    await user.click(screen.getByTestId('ceo-interview-topic-CI-OCCUPANCY'));
    expect(
      screen.getByTestId('ceo-interview-topic-CI-OCCUPANCY-AFTER'),
    ).toBeInTheDocument();
    await user.click(screen.getByTestId('ceo-interview-topic-CI-OCCUPANCY-AFTER'));
    expect(ceoPanel.textContent ?? '').not.toContain('R-8841');
    expect(ceoPanel.textContent ?? '').not.toContain('认罪');

    // --- Step 3: Resolve T06 (prerequisite) then T07 (E08-A + E09-A) ---
    await user.click(screen.getByRole('button', { name: '清空全部' }));
    await user.click(within(archive).getByRole('button', { name: /E07-A/ }));
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' }));
    await user.click(within(archive).getByRole('button', { name: /E08-B/ }));
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' }));
    await user.click(screen.getByTestId('proposition-motive_or_contact'));
    await user.click(screen.getByRole('button', { name: '提交推理指证' }));
    expect(screen.getByTestId('deduction-feedback')).toHaveAttribute(
      'data-status',
      'matched',
    );

    // Pin E08-A + E09-A and submit T07
    await user.click(screen.getByRole('button', { name: '清空全部' }));
    await user.click(within(archive).getByRole('button', { name: /E08-A/ }));
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' }));
    await user.click(within(archive).getByRole('button', { name: /E09-A/ }));
    await user.click(screen.getByTestId('e09a-pin-btn'));
    await user.click(screen.getByTestId('proposition-motive_or_contact'));
    await user.click(screen.getByRole('button', { name: '提交推理指证' }));
    expect(screen.getByTestId('deduction-feedback')).toHaveAttribute(
      'data-status',
      'matched',
    );

    // ComparisonRail renders T07 follow-actions
    expect(screen.getByTestId('t07-open-ceo-confession-btn')).toBeInTheDocument();
    expect(screen.getByTestId('t07-open-daniel-profile-btn')).toBeInTheDocument();
    expect(screen.getByTestId('t07-open-e10a-btn')).toBeInTheDocument();
    expect(screen.getByTestId('t07-open-e10b-btn')).toBeInTheDocument();

    // --- Step 4: Verify E10-C v2 confession phase, caution boundary & v1/v2 compare ---
    await user.click(screen.getByTestId('t07-open-ceo-confession-btn'));
    expect(screen.getByTestId('ceo-interview-panel')).toHaveAttribute(
      'data-t07',
      'resolved',
    );
    expect(screen.getByTestId('ceo-interview-t07-banner')).toBeInTheDocument();
    expect(screen.getByTestId('ceo-interview-t07-banner').textContent ?? '').toContain(
      '不能替代客观因果证明',
    );
    expect(screen.getByTestId('ceo-interview-beat-CI-T07-CONFESS')).toBeInTheDocument();

    // Daniel's own testimony must NOT spoil E10-B's device-tier non-execution result
    const confessQuote = within(
      screen.getByTestId('ceo-interview-beat-CI-T07-CONFESS'),
    ).getByRole('blockquote');
    expect(confessQuote.textContent ?? '').toContain('R-8841');
    expect(confessQuote.textContent ?? '').not.toContain('未执行');
    expect(confessQuote.textContent ?? '').not.toContain('已终止');

    // Follow-up branches unlock under CI-T07-CONFESS
    await user.click(screen.getByTestId('ceo-interview-topic-CI-T07-BELIEF'));
    const beliefQuote = within(
      screen.getByTestId('ceo-interview-beat-CI-T07-BELIEF'),
    ).getByRole('blockquote');
    expect(beliefQuote.textContent ?? '').not.toContain('未执行');
    expect(beliefQuote.textContent ?? '').not.toContain('已终止');

    await user.click(screen.getByTestId('ceo-interview-topic-CI-T07-TIPOFF'));
    expect(
      screen.getByTestId('ceo-interview-beat-CI-T07-TIPOFF').textContent ?? '',
    ).toContain('Elliot');

    // Side-by-side v1 vs v2 comparison preserves initial v1 statement
    await user.click(screen.getByTestId('ceo-compare-v1-v2-btn'));
    expect(screen.getByTestId('active-version-v2')).toBeInTheDocument();
    expect(screen.getByTestId('compare-version-v1')).toBeInTheDocument();

    // Live bilingual toggle preserves active confession topic and contains no internal IDs
    await user.click(screen.getByRole('button', { name: '切换语言' }));
    expect(screen.getByTestId('ceo-interview-beat-CI-T07-TIPOFF')).toBeInTheDocument();
    expect(screen.getByTestId('ceo-interview-t07-banner').textContent ?? '').toMatch(
      /never objective causation/i,
    );
    expect(screen.getByTestId('ceo-interview-panel').textContent ?? '').not.toMatch(
      INTERNAL_TRIGGER_ID_PATTERN,
    );
    expect(screen.getByTestId('ceo-interview-panel').textContent ?? '').not.toMatch(
      INTERNAL_TASK_PATTERN,
    );

    // Daniel profile displays unlocked facts & interview shortcut
    await user.click(screen.getByTestId('ceo-open-daniel-profile'));
    expect(screen.getByTestId('character-open-ceo-interview-btn')).toBeInTheDocument();
    expect(document.body.textContent ?? '').toContain('R-8841');

    // Douyin-first purity: zero network fetch & zero localStorage persistence
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(window.localStorage.length).toBe(0);
    fetchSpy.mockRestore();
  }, 15000);

  it('guards CEO confession topics in pure reducers and prunes locked topics on progress reversion', () => {
    const initial = createInitialWorkbenchState(CASE_001_CONTENT_PACK);
    // T02 unlocks E10-C v1 only
    const afterT02 = evaluateCaseTrigger(CASE_001_CONTENT_PACK, initial.progress, [
      'E03-C',
      'E04-B',
    ]).nextState;

    const stateT02 = applyCaseProgressUpdate(CASE_001_CONTENT_PACK, initial, afterT02);
    // Cannot jump directly to confession node before T07
    const blocked = selectCeoInterviewTopic(stateT02, 'CI-T07-CONFESS');
    expect(blocked.ceoInterview.activeTopicId).toBe('CI-ROLE');
    expect(blocked.ceoInterview.askedTopicIds).not.toContain('CI-T07-CONFESS');

    // T07 requires T06 prerequisite before it can resolve
    let s = togglePinEvidence(CASE_001_CONTENT_PACK, stateT02, 'E08-A', 'v1').state;
    s = togglePinEvidence(CASE_001_CONTENT_PACK, s, 'E09-A', 'v1').state;
    s = setDeductionProposition(s, 'motive_or_contact');
    s = submitWorkbenchDeduction(CASE_001_CONTENT_PACK, s);
    expect(s.progress.resolvedTriggerIds).not.toContain('T07');
    expect(s.deductionFeedback?.status).toBe('prerequisite_missing');

    // Resolve T06 + T07 via formal workbench flow
    s = { ...stateT02, pinnedItems: [] };
    s = togglePinEvidence(CASE_001_CONTENT_PACK, s, 'E07-A', 'v1').state;
    s = togglePinEvidence(CASE_001_CONTENT_PACK, s, 'E08-B', 'v1').state;
    s = setDeductionProposition(s, 'motive_or_contact');
    s = submitWorkbenchDeduction(CASE_001_CONTENT_PACK, s);

    s = { ...s, pinnedItems: [] };
    s = togglePinEvidence(CASE_001_CONTENT_PACK, s, 'E08-A', 'v1').state;
    s = togglePinEvidence(CASE_001_CONTENT_PACK, s, 'E09-A', 'v1').state;
    s = setDeductionProposition(s, 'motive_or_contact');
    s = submitWorkbenchDeduction(CASE_001_CONTENT_PACK, s);

    expect(s.progress.resolvedTriggerIds).toContain('T07');
    expect(s.progress.unlockedStageIds).toContain('S5');
    expect(s.ceoInterview.activeTopicId).toBe('CI-T07-CONFESS');

    // Reverting to T02 prunes locked confession topics cleanly
    const reverted = applyCaseProgressUpdate(CASE_001_CONTENT_PACK, s, afterT02);
    expect(reverted.ceoInterview.activeTopicId).toBe('CI-ROLE');
    expect(reverted.ceoInterview.askedTopicIds).not.toContain('CI-T07-CONFESS');
  });

  it('validates integrity and spoiler/meta cleanliness of all CEO interview nodes', () => {
    const ids = new Set<string>();
    for (const node of CASE_001_CEO_INTERVIEW_NODES) {
      expect(ids.has(node.id)).toBe(false);
      ids.add(node.id);

      const texts = [
        node.topicLabel['zh-CN'],
        node.topicLabel['en-US'],
        node.playerQuestion['zh-CN'],
        node.playerQuestion['en-US'],
        node.ceoReply['zh-CN'],
        node.ceoReply['en-US'],
        node.demeanorNote['zh-CN'],
        node.demeanorNote['en-US'],
        node.investigatorNote?.['zh-CN'] ?? '',
        node.investigatorNote?.['en-US'] ?? '',
      ];
      for (const text of texts) {
        expect(text).not.toMatch(INTERNAL_TRIGGER_ID_PATTERN);
        expect(text).not.toMatch(INTERNAL_TASK_PATTERN);
      }

      if (node.phase === 't07_confession') {
        expect(node.unlockCondition?.triggersResolved).toContain('T07');
        expect(node.statementVersionRef).toBe('v2');
      } else {
        expect(node.statementVersionRef).toBe('v1');
      }
    }
  });
});
