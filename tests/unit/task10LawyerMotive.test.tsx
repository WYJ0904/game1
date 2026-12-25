import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { appRoutes } from '@/app/routes';
import {
  CASE_001_CONTENT_PACK,
  CASE_001_LAWYER_INTERVIEW_NODES,
  evaluateCaseTrigger,
} from '@/content';
import { I18nProvider } from '@/modules/i18n';
import {
  applyCaseProgressUpdate,
  createInitialWorkbenchState,
  selectLawyerInterviewTopic,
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
const EVIDENCE_CODE_PATTERN = /\bE(?:0[1-9]|10)(?:-[A-C])?\b/;

describe('Task 10 — E07-A Contact Log, E07-B Lawyer Interview, E08 Legal Files, T06 Commercial Motive & Legacy Copy Cleanup', () => {
  it('enforces pre-T02 locks, supports non-linear Stage 4 entry before drug line, validates T06 boundaries, and preserves live bilingual state', async () => {
    const user = userEvent.setup();
    renderWorkbench('zh-CN');
    await user.click(screen.getByTestId('opening-skip-btn'));

    const archive = screen.getByLabelText('已开放证据档案');

    // --- Step 0: Before T02, E07 and E08 are strictly locked ---
    expect(within(archive).queryByRole('button', { name: /E07-A/ })).toBeNull();
    expect(within(archive).queryByRole('button', { name: /E07-B/ })).toBeNull();
    expect(within(archive).queryByRole('button', { name: /E08-A/ })).toBeNull();
    expect(within(archive).queryByRole('button', { name: /E08-B/ })).toBeNull();

    // Elliot & Daniel profiles before T02/T06 leak zero post-T06 facts or relationships
    await user.click(screen.getByRole('button', { name: '人物档案' }));
    await user.click(screen.getByRole('option', { name: /Elliot Shaw/ }));
    expect(screen.getByTestId('character-portrait-CHAR-ELLIOT')).toHaveAttribute(
      'src',
      '/assets/characters/elliot_shaw.webp',
    );
    expect(
      screen.queryByTestId('character-open-lawyer-interview-btn'),
    ).not.toBeInTheDocument();
    expect(document.body.textContent ?? '').not.toContain('冤案');
    expect(document.body.textContent ?? '').not.toContain('报恩');

    await user.click(screen.getByRole('option', { name: /^Daniel Reed/ }));
    expect(screen.getByTestId('character-portrait-CHAR-DANIEL')).toHaveAttribute(
      'src',
      '/assets/characters/daniel_reed.webp',
    );
    expect(document.body.textContent ?? '').toContain('真实婚姻');
    expect(document.body.textContent ?? '').not.toContain('核心权益与离职冲突');
    expect(document.body.textContent ?? '').not.toContain('R-8841');
    expect(document.body.textContent ?? '').not.toContain('认罪');

    // Return to evidence reader and resolve ONLY T02 (do NOT resolve T03-T05 drug line!)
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

    // --- Step 1: Non-linear access — E07 & E08 open immediately after T02 without T03-T05 ---
    expect(within(archive).queryByRole('button', { name: /E06-A/ })).toBeNull();
    expect(within(archive).getByRole('button', { name: /E07-A/ })).toBeInTheDocument();
    expect(within(archive).getByRole('button', { name: /E07-B/ })).toBeInTheDocument();
    expect(within(archive).getByRole('button', { name: /E08-A/ })).toBeInTheDocument();
    expect(within(archive).getByRole('button', { name: /E08-B/ })).toBeInTheDocument();

    // Stage 4 objectives in header must NOT publish exact evidence pair codes
    const objectivesText = screen.getByLabelText('当前调查目标').textContent ?? '';
    expect(objectivesText).not.toMatch(EVIDENCE_CODE_PATTERN);

    // --- Step 2: Inspect E07-A Contact & Visitor Archive ---
    await user.click(within(archive).getByRole('button', { name: /E07-A/ }));
    const contactPanel = screen.getByTestId('e07-contact-panel');
    expect(contactPanel).toHaveTextContent('6 次通话 / 2 次会面');
    expect(contactPanel).toHaveTextContent(
      '绝不直接证明律师与 CEO 合谋伤害或共同参与谋杀',
    );

    await user.click(screen.getByTestId('e07-filter-meeting'));
    expect(screen.getByTestId('e07-contact-LC-03')).toBeInTheDocument();
    expect(screen.getByTestId('e07-contact-LC-06')).toBeInTheDocument();
    expect(screen.queryByTestId('e07-contact-LC-04')).not.toBeInTheDocument();

    await user.click(screen.getByTestId('e07-contact-LC-06'));
    expect(screen.getByTestId('e07-contact-detail')).toHaveTextContent('港湾书社');

    await user.click(screen.getByTestId('e07-filter-all'));
    await user.click(screen.getByTestId('e07-contact-LC-04'));
    expect(screen.getByTestId('e07-contact-detail')).toHaveTextContent('案发前 14 天');

    // --- Step 3: Inspect E07-B Initial Lawyer Interview (Pre-T06) ---
    await user.click(screen.getByTestId('e07a-open-e07b-btn'));
    const lawyerPanel = screen.getByTestId('lawyer-interview-panel');
    expect(lawyerPanel).toHaveAttribute('data-t06', 'pending');
    expect(screen.getByTestId('lawyer-portrait-img')).toHaveAttribute(
      'src',
      '/assets/characters/elliot_shaw.webp',
    );
    expect(screen.queryByTestId('lawyer-interview-t06-banner')).not.toBeInTheDocument();
    expect(
      screen.queryByTestId('lawyer-interview-topic-LI-T06-PAST-CASE'),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /v2 · 补充供述/ })).toBeNull();

    // Explore initial topics & nested follow-ups
    await user.click(screen.getByTestId('lawyer-interview-topic-LI-CONTACTS'));
    expect(
      screen.getByTestId('lawyer-interview-topic-LI-CONTACTS-OFFSITE'),
    ).toBeInTheDocument();
    await user.click(screen.getByTestId('lawyer-interview-topic-LI-CONTACTS-OFFSITE'));
    expect(
      screen.getByTestId('lawyer-interview-beat-LI-CONTACTS-OFFSITE'),
    ).toHaveTextContent('频繁接触本身不等于参与谋杀');

    await user.click(screen.getByTestId('lawyer-interview-topic-LI-PLANS'));
    await user.click(screen.getByTestId('lawyer-interview-topic-LI-UNRESOLVED-GAPS'));
    expect(
      screen.getByTestId('lawyer-interview-beat-LI-UNRESOLVED-GAPS'),
    ).toHaveTextContent('时间相近就是巧合');

    // Zero pre-T06 leaks of wrongful-conviction bond, admission, or CEO confession
    const preT06Text = lawyerPanel.textContent ?? '';
    expect(preT06Text).not.toContain('冤案');
    expect(preT06Text).not.toContain('报恩');
    expect(preT06Text).not.toContain('认罪');
    expect(preT06Text).not.toContain('R-8841');
    expect(preT06Text).not.toMatch(INTERNAL_TRIGGER_ID_PATTERN);

    // --- Step 4: Inspect E08-A (Enacted) vs E08-B (Unenacted Draft) ---
    await user.click(within(archive).getByRole('button', { name: /E08-A/ }));
    const e08aPanel = screen.getByTestId('e08a-legal-panel');
    expect(e08aPanel).toHaveAttribute('data-legal-status', 'active');
    expect(screen.getByTestId('e08a-status-stamp')).toHaveTextContent('现行有效');
    await user.click(screen.getByTestId('e08a-clause-CL-BUSINESS-DEPENDENCY'));
    expect(screen.getByTestId('e08a-clause-readout')).toHaveTextContent(
      '绝不等同于证明 CEO 实际造成了 Alex 的死亡',
    );

    await user.click(screen.getByTestId('e08a-open-e08b-btn'));
    const e08bPanel = screen.getByTestId('e08b-legal-panel');
    expect(e08bPanel).toHaveAttribute('data-legal-status', 'unenacted');
    expect(screen.getByTestId('e08b-status-stamp')).toHaveTextContent('尚未生效');
    expect(screen.getByTestId('e08b-execution-ledger')).toHaveTextContent(
      '空白（未签署）',
    );
    expect(e08bPanel).toHaveTextContent('尚未生效 · 仍以 E08-A 为准');

    // --- Step 5: Wrong T06 attempts MUST be rejected without unlocking v2 or secrets ---
    await user.click(screen.getByRole('button', { name: '清空全部' }));
    // Wrong pair: E07-A + E08-A
    await user.click(screen.getByTestId('e08b-open-e07a-btn'));
    await user.click(screen.getByTestId('e07a-pin-btn'));
    await user.click(within(archive).getByRole('button', { name: /E08-A/ }));
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' }));
    await user.click(screen.getByTestId('proposition-motive_or_contact'));
    await user.click(screen.getByRole('button', { name: '提交推理指证' }));
    expect(screen.getByTestId('deduction-feedback')).toHaveAttribute(
      'data-status',
      'insufficient',
    );

    // Right pair (E08-B + E07-A, reverse order) + WRONG proposition -> proposition_mismatch
    await user.click(screen.getByRole('button', { name: '清空全部' }));
    await user.click(within(archive).getByRole('button', { name: /E08-B/ }));
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' }));
    await user.click(within(archive).getByRole('button', { name: /E07-A/ }));
    await user.click(screen.getByTestId('e07a-pin-btn'));
    await user.click(screen.getByTestId('proposition-testimony_contradiction'));
    await user.click(screen.getByRole('button', { name: '提交推理指证' }));
    expect(screen.getByTestId('deduction-feedback')).toHaveAttribute(
      'data-status',
      'proposition_mismatch',
    );

    // Confirm E07-B@v2 is STILL locked after failed deductions
    await user.click(within(archive).getByRole('button', { name: /E07-B/ }));
    expect(screen.getByTestId('lawyer-interview-panel')).toHaveAttribute(
      'data-t06',
      'pending',
    );
    expect(screen.queryByRole('button', { name: /v2 · 补充供述/ })).toBeNull();

    // --- Step 6: Resolve T06 (E08-B + E07-A + motive_or_contact) ---
    await user.click(screen.getByTestId('proposition-motive_or_contact'));
    await user.click(screen.getByRole('button', { name: '提交推理指证' }));
    expect(screen.getByTestId('deduction-feedback')).toHaveAttribute(
      'data-status',
      'matched',
    );
    expect(screen.getByTestId('t06-open-lawyer-disclosure-btn')).toBeInTheDocument();

    // --- Step 7: Post-T06 Supplemental Disclosure & Version History Preservation ---
    await user.click(screen.getByTestId('t06-open-lawyer-disclosure-btn'));
    const postT06Panel = screen.getByTestId('lawyer-interview-panel');
    expect(postT06Panel).toHaveAttribute('data-t06', 'resolved');
    expect(screen.getByTestId('lawyer-interview-t06-banner')).toBeInTheDocument();
    expect(
      screen.getByTestId('lawyer-interview-beat-LI-T06-PAST-CASE'),
    ).toHaveTextContent('无辜者被错误判处入狱');

    await user.click(screen.getByTestId('lawyer-interview-topic-LI-T06-DISCLOSURE'));
    expect(
      screen.getByTestId('lawyer-interview-beat-LI-T06-DISCLOSURE'),
    ).toHaveTextContent('拖垮整家公司');

    await user.click(screen.getByTestId('lawyer-interview-topic-LI-T06-COMPANY-STAKE'));
    expect(
      screen.getByTestId('lawyer-interview-beat-LI-T06-COMPANY-STAKE'),
    ).toHaveTextContent('现行有效遗嘱');

    await user.click(screen.getByTestId('lawyer-interview-topic-LI-T06-BOUNDARY'));
    expect(screen.getByTestId('lawyer-interview-beat-LI-T06-BOUNDARY')).toHaveTextContent(
      '完全不知道 Daniel 会有伤害 Alex 的念头',
    );

    // Verify BOTH v1 and v2 are preserved and side-by-side compare works
    expect(screen.getByRole('button', { name: /v1 · 初次说明/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /v2 · 补充供述/ })).toBeInTheDocument();
    await user.click(screen.getByTestId('lawyer-compare-v1-v2-btn'));
    expect(screen.getByTestId('active-version-v2')).toBeInTheDocument();
    expect(screen.getByTestId('compare-version-v1')).toBeInTheDocument();

    // --- Step 8: Character Archive updates for Elliot, Daniel & Alex (without CEO confession leak!) ---
    await user.click(screen.getByTestId('lawyer-open-elliot-profile'));
    expect(screen.getByTestId('character-portrait-CHAR-ELLIOT')).toHaveAttribute(
      'src',
      '/assets/characters/elliot_shaw.webp',
    );
    expect(screen.getByTestId('character-open-lawyer-interview-btn')).toBeInTheDocument();
    expect(document.body.textContent ?? '').toContain('旧案报恩与私人信任');
    expect(document.body.textContent ?? '').toContain('重大疏忽卷入冤案');

    await user.click(screen.getByRole('option', { name: /^Daniel Reed/ }));
    const danielDossierText = document.body.textContent ?? '';
    expect(danielDossierText).toContain('核心权益与离职冲突');
    expect(danielDossierText).toContain('旧案报恩与私人信任');
    expect(danielDossierText).toContain('真实婚姻');
    // Strictly NO T07 CEO confession, Task 12 device-causation leaks, or deprecated romantic plot!
    expect(danielDossierText).toContain('两人为正常夫妻关系');
    for (const forbidden of ['R-8841', '认罪', '未执行', '同性恋人', '面板破裂']) {
      expect(danielDossierText).not.toContain(forbidden);
    }

    await user.click(screen.getByRole('option', { name: /Alex Morgan/ }));
    expect(document.body.textContent ?? '').toContain('计划离职独立创业并修改遗嘱');
    expect(document.body.textContent ?? '').toContain('核心权益与离职冲突');
    expect(document.body.innerHTML).not.toContain('_sheet.jpg');

    // --- Step 9: Non-linear verification — can still go back to drug line (T03) cleanly ---
    await user.click(screen.getByRole('button', { name: /返回证据阅读/ }));
    await user.click(screen.getByRole('button', { name: '清空全部' }));
    await user.click(within(archive).getByRole('button', { name: /E05-A/ }));
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' }));
    await user.click(within(archive).getByRole('button', { name: /E02-B/ }));
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' }));
    await user.click(screen.getByTestId('proposition-anomaly_correlation'));
    await user.click(screen.getByRole('button', { name: '提交推理指证' }));
    expect(screen.getByTestId('deduction-feedback')).toHaveAttribute(
      'data-status',
      'matched',
    );
    expect(within(archive).getByRole('button', { name: /E06-A/ })).toBeInTheDocument();

    // --- Step 10: Live locale switch to en-US preserves all Task 10 state cleanly ---
    await user.click(within(archive).getByRole('button', { name: /E07-B/ }));
    await user.click(screen.getByRole('button', { name: '切换语言' }));
    expect(document.documentElement.lang).toBe('en-US');
    expect(screen.getByTestId('lawyer-interview-panel')).toHaveAttribute(
      'data-t06',
      'resolved',
    );
    expect(screen.getByTestId('active-version-v2')).toBeInTheDocument();
    expect(screen.getByTestId('compare-version-v1')).toBeInTheDocument();
    const enBody = document.body.textContent ?? '';
    expect(enBody).not.toMatch(INTERNAL_TRIGGER_ID_PATTERN);
    expect(enBody).not.toContain('R-8841');
    expect(enBody.toLowerCase()).not.toContain('confession');
    expect(enBody.toLowerCase()).not.toContain('sham marriage');
  }, 15000);

  it('guards pure reducers, prerequisite T02 enforcement, and legacy copy fixes (stage objectives & unified E06 rule numbering)', () => {
    const initial = createInitialWorkbenchState(CASE_001_CONTENT_PACK);

    // 1. Prerequisite enforcement: T06 cannot resolve when T02 is missing even if E07-A/E08-B are unlocked synthetically
    const unlockedWithoutT02 = {
      ...initial.progress,
      unlockedItemIds: [...initial.progress.unlockedItemIds, 'E07-A', 'E08-B'],
      unlockedVersionKeys: [
        ...initial.progress.unlockedVersionKeys,
        'E07-A@v1',
        'E08-B@v1',
      ],
    };
    const missingPrereq = evaluateCaseTrigger(CASE_001_CONTENT_PACK, unlockedWithoutT02, [
      'E07-A',
      'E08-B',
    ]);
    expect(missingPrereq.result.status).toBe('prerequisite_missing');
    expect(missingPrereq.nextState.resolvedTriggerIds).not.toContain('T06');
    expect(missingPrereq.nextState.unlockedVersionKeys).not.toContain('E07-B@v2');

    // 2. Lawyer interview reducer refuses post-T06 topics & unasked follow-ups before unlock
    expect(selectLawyerInterviewTopic(initial, 'LI-T06-PAST-CASE')).toBe(initial);
    expect(selectLawyerInterviewTopic(initial, 'LI-CONTACTS-OFFSITE')).toBe(initial);

    // Progress cleanly through T02 -> T06 via pure workbench reducer
    let state = initial;
    state = togglePinEvidence(CASE_001_CONTENT_PACK, state, 'E03-C', 'v1').state;
    state = togglePinEvidence(CASE_001_CONTENT_PACK, state, 'E04-B', 'v1').state;
    state = setDeductionProposition(state, 'testimony_contradiction');
    state = submitWorkbenchDeduction(CASE_001_CONTENT_PACK, state);
    expect(state.deductionFeedback?.status).toBe('matched');

    state = { ...state, pinnedItems: [] };
    state = togglePinEvidence(CASE_001_CONTENT_PACK, state, 'E07-A', 'v1').state;
    state = togglePinEvidence(CASE_001_CONTENT_PACK, state, 'E08-B', 'v1').state;
    state = setDeductionProposition(state, 'motive_or_contact');
    state = submitWorkbenchDeduction(CASE_001_CONTENT_PACK, state);
    expect(state.deductionFeedback?.status).toBe('matched');
    expect(state.lawyerInterview.activeTopicId).toBe('LI-T06-PAST-CASE');

    // Rollback prunes post-T06 lawyer interview topics cleanly
    const rolledBack = applyCaseProgressUpdate(
      CASE_001_CONTENT_PACK,
      state,
      initial.progress,
    );
    expect(rolledBack.lawyerInterview.activeTopicId).toBe('LI-RETAINER');
    expect(rolledBack.lawyerInterview.askedTopicIds).not.toContain('LI-T06-PAST-CASE');

    // 3. Every lawyer interview node has non-empty bilingual text & zero internal trigger IDs or deprecated plot terms
    for (const node of CASE_001_LAWYER_INTERVIEW_NODES) {
      for (const locale of ['zh-CN', 'en-US'] as const) {
        const combined = [
          node.topicLabel[locale],
          node.playerQuestion[locale],
          node.lawyerReply[locale],
          node.demeanorNote[locale],
          node.investigatorNote?.[locale] ?? '',
        ].join(' ');
        expect(combined.trim().length).toBeGreaterThan(0);
        expect(combined).not.toMatch(INTERNAL_TRIGGER_ID_PATTERN);
        expect(combined).not.toContain('协议婚姻');
        expect(combined).not.toContain('同性恋人');
        expect(combined.toLowerCase()).not.toContain('sham marriage');
        expect(combined).not.toContain('R-8841');
      }
    }

    // 4. Legacy copy cleanup check #1: Stage objectives never directly announce exact evidence pair codes
    for (const stage of CASE_001_CONTENT_PACK.stages) {
      for (const objective of stage.objectives) {
        expect(objective.text['zh-CN']).not.toMatch(EVIDENCE_CODE_PATTERN);
        expect(objective.text['en-US']).not.toMatch(EVIDENCE_CODE_PATTERN);
      }
    }

    // 5. Legacy copy cleanup check #2: E06-A body rule numbering matches 1..5 in metadata & ResearchDossierPanel
    const e06a = CASE_001_CONTENT_PACK.evidenceItems.find((i) => i.id === 'E06-A');
    const e06c = CASE_001_CONTENT_PACK.evidenceItems.find((i) => i.id === 'E06-C');
    expect(e06a?.versions[0]?.body['zh-CN']).toContain('4) 特殊条项暂待交叉印证后解锁');
    expect(e06a?.versions[0]?.body['zh-CN']).toContain('5) 药物自身不是本案直接死因');
    expect(e06a?.versions[0]?.body['en-US']).toContain(
      '4) special clause pending cross-verification',
    );
    expect(e06a?.versions[0]?.body['en-US']).toContain(
      '5) the agent itself is not the direct cause of death',
    );
    expect(e06c?.versions[0]?.body['zh-CN']).toContain('第 4 条规则');
    expect(e06c?.versions[0]?.body['en-US']).toContain('Rule 4');
  });
});
