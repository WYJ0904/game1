import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { appRoutes } from '@/app/routes';
import { CASE_001_CONTENT_PACK, CASE_001_PARTNER_INTERVIEW_NODES } from '@/content';
import { I18nProvider } from '@/modules/i18n';
import {
  createInitialWorkbenchState,
  selectPartnerInterviewTopic,
  setPartnerPortraitVariant,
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

describe('Task 08 Partner Interview (E04), Dinner Reservation Scope, T01->T02 Identity Reversal, and Official Portraits', () => {
  it('renders branching fixed-script E04 interview with public portrait only, zero free-text inputs, and zero premature spoilers', async () => {
    const user = userEvent.setup();
    renderWorkbench('zh-CN');
    await user.click(screen.getByTestId('opening-skip-btn'));

    // Open E04-B Partner Interview
    const archive = screen.getByLabelText('已开放证据档案');
    await user.click(within(archive).getByRole('button', { name: /E04-B/ }));

    const panel = screen.getByTestId('partner-interview-panel');
    expect(panel).toHaveAttribute('data-t01', 'pending');
    expect(panel).toHaveAttribute('data-t02', 'pending');
    expect(panel).toHaveAttribute('data-portrait-variant', 'public');

    // No free-text interrogation inputs or AI chat boxes
    expect(panel.querySelector('input')).toBeNull();
    expect(panel.querySelector('textarea')).toBeNull();

    // Official public portrait mounted; alternate portrait & switcher strictly hidden
    const portrait = screen.getByTestId('interview-portrait-img');
    expect(portrait).toHaveAttribute('src', '/assets/characters/robin_public.webp');
    expect(screen.queryByTestId('interview-portrait-switcher')).not.toBeInTheDocument();
    expect(
      screen.queryByTestId('interview-group-t01_hypothesis'),
    ).not.toBeInTheDocument();
    expect(screen.queryByTestId('interview-group-t02_reversal')).not.toBeInTheDocument();

    // Branching follow-up: PI-DINNER is initially asked so PI-RESERVATION-SCOPE is unlocked;
    // PI-LAST-CONTACT stays hidden until PI-WHEREABOUTS is asked!
    expect(
      screen.getByTestId('interview-topic-PI-RESERVATION-SCOPE'),
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId('interview-topic-PI-LAST-CONTACT'),
    ).not.toBeInTheDocument();

    await user.click(screen.getByTestId('interview-topic-PI-WHEREABOUTS'));
    expect(screen.getByTestId('interview-beat-PI-WHEREABOUTS')).toHaveTextContent(
      '根本没有去过 Veyl Systems',
    );
    expect(screen.getByTestId('interview-topic-PI-LAST-CONTACT')).toBeInTheDocument();

    // Zero premature spoilers or reference sheets in DOM before T02
    const domText = document.body.textContent ?? '';
    for (const forbidden of [
      '跨性别',
      '第一发现人',
      'CF-RX-07',
      '药物',
      '体征转换',
      '死后效应',
      'robin_private',
      '_sheet.jpg',
    ]) {
      expect(domText).not.toContain(forbidden);
    }

    // Open E04-A Dinner Reservation and verify evidentiary scope note
    await user.click(screen.getByTestId('interview-topic-PI-RESERVATION-SCOPE'));
    await user.click(screen.getByTestId('interview-link-E04-A'));
    const scopeBox = screen.getByTestId('e04-reservation-scope');
    expect(scopeBox).toHaveTextContent('预约记录只能证明双方存在约定');
    expect(scopeBox).toHaveTextContent('不能证明伴侣当晚实际所在位置');
  });

  it('rejects wrong deductions (E04-A + E04-B, E03-C + E04-A, wrong proposition on E03-C + E04-B) without unlocking T02 or portraits', async () => {
    const user = userEvent.setup();
    renderWorkbench('zh-CN');
    await user.click(screen.getByTestId('opening-skip-btn'));

    const archive = screen.getByLabelText('已开放证据档案');

    // Wrong pair 1: E04-A (dinner reservation) + E04-B@v1 (original statement)
    await user.click(within(archive).getByRole('button', { name: /E04-A/ }));
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' }));
    await user.click(within(archive).getByRole('button', { name: /E04-B/ }));
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' }));
    await user.click(screen.getByTestId('proposition-testimony_contradiction'));
    await user.click(screen.getByRole('button', { name: '提交推理指证' }));

    expect(screen.getByTestId('deduction-feedback')).toHaveAttribute(
      'data-status',
      'insufficient',
    );
    expect(screen.getByTestId('partner-interview-panel')).toHaveAttribute(
      'data-t02',
      'pending',
    );
    expect(screen.queryByTestId('interview-portrait-switcher')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /v2 · 补充证词/ }),
    ).not.toBeInTheDocument();

    // Clear and test Wrong pair 2: E03-C + E04-A (reservation cannot contradict elevator log)
    await user.click(screen.getByRole('button', { name: '清空全部' }));
    await user.click(within(archive).getByRole('button', { name: /E03-C/ }));
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' }));
    await user.click(within(archive).getByRole('button', { name: /E04-A/ }));
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' }));
    await user.click(screen.getByTestId('proposition-testimony_contradiction'));
    await user.click(screen.getByRole('button', { name: '提交推理指证' }));

    expect(screen.getByTestId('deduction-feedback')).toHaveAttribute(
      'data-status',
      'insufficient',
    );

    // Clear and test Correct pair (E03-C + E04-B@v1) with WRONG proposition (identity_link)
    await user.click(screen.getByRole('button', { name: '清空全部' }));
    await user.click(within(archive).getByRole('button', { name: /E03-C/ }));
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' }));
    await user.click(within(archive).getByRole('button', { name: /E04-B/ }));
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' }));
    await user.click(screen.getByTestId('proposition-identity_link'));
    await user.click(screen.getByRole('button', { name: '提交推理指证' }));

    expect(screen.getByTestId('deduction-feedback')).toHaveAttribute(
      'data-status',
      'proposition_mismatch',
    );
    expect(screen.getByTestId('partner-interview-panel')).toHaveAttribute(
      'data-t02',
      'pending',
    );
    expect(screen.queryByTestId('interview-portrait-switcher')).not.toBeInTheDocument();
  });

  it('connects T01 identity hypothesis to supplemental inquiry without confirming identity, then executes T02 reversal with unlocked portrait, preserved v1, and zero drug spoilers (zh-CN & en-US)', async () => {
    const user = userEvent.setup();
    renderWorkbench('zh-CN');
    await user.click(screen.getByTestId('opening-skip-btn'));

    const archive = screen.getByLabelText('已开放证据档案');

    // Step 1: Resolve T01 (E03-A + E03-B, identity_link)
    await user.click(within(archive).getByRole('button', { name: /E03-A/ }));
    await user.click(screen.getByTestId('cctv-pin-E03-A'));
    await user.click(within(archive).getByRole('button', { name: /E03-B/ }));
    await user.click(screen.getByTestId('cctv-pin-E03-B'));
    await user.click(screen.getByTestId('proposition-identity_link'));
    await user.click(screen.getByRole('button', { name: '提交推理指证' }));

    expect(screen.getByTestId('deduction-feedback')).toHaveAttribute(
      'data-status',
      'matched',
    );

    // Jump directly to Partner Supplemental Inquiry from T01 feedback
    await user.click(screen.getByTestId('t01-open-partner-interview-btn'));

    const panelAfterT01 = screen.getByTestId('partner-interview-panel');
    expect(panelAfterT01).toHaveAttribute('data-t01', 'resolved');
    expect(panelAfterT01).toHaveAttribute('data-t02', 'pending');
    expect(screen.getByTestId('interview-t01-banner')).toBeInTheDocument();
    expect(screen.getByTestId('interview-group-t01_hypothesis')).toBeInTheDocument();

    // T01 MUST NOT confirm identity, unlock v2, or unlock robin_private.webp
    expect(screen.getByTestId('interview-portrait-img')).toHaveAttribute(
      'src',
      '/assets/characters/robin_public.webp',
    );
    expect(screen.queryByTestId('interview-portrait-switcher')).not.toBeInTheDocument();
    expect(screen.queryByTestId('interview-group-t02_reversal')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /v2 · 补充证词/ }),
    ).not.toBeInTheDocument();

    // Ask T01 supplemental branch & its child follow-up
    await user.click(screen.getByTestId('interview-topic-PI-T01-HABIT'));
    expect(screen.getByTestId('interview-beat-PI-T01-HABIT')).toHaveTextContent(
      '这顶多只是你的猜测',
    );
    await user.click(screen.getByTestId('interview-topic-PI-T01-PRESS'));
    expect(screen.getByTestId('interview-beat-PI-T01-PRESS')).toHaveTextContent(
      '把记录和我的原始笔录摆在一起质证',
    );

    // Step 2: Pin E04-B@v1 and E03-C@v1 (order-independent!) and resolve T02
    await user.click(screen.getByRole('button', { name: '清空全部' }));
    await user.click(screen.getByTestId('interview-pin-v1'));
    expect(screen.getByTestId('pin-slot-0')).toHaveTextContent('E04-B');
    expect(screen.getByTestId('pin-slot-0')).toHaveTextContent('v1');

    await user.click(screen.getByTestId('interview-link-E03-C'));
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' }));
    await user.click(screen.getByTestId('proposition-testimony_contradiction'));
    await user.click(screen.getByRole('button', { name: '提交推理指证' }));

    const t02Feedback = screen.getByTestId('deduction-feedback');
    expect(t02Feedback).toHaveAttribute('data-status', 'matched');
    expect(t02Feedback).toHaveTextContent('解锁人物肖像');
    // T02 feedback MUST NOT leak Task 09 drug secret
    expect(t02Feedback.textContent ?? '').not.toContain('药物');
    expect(t02Feedback.textContent ?? '').not.toContain('CF-RX-07');

    // Return to E04-B via unlocked v2 jump button
    await user.click(within(t02Feedback).getByRole('button', { name: 'E04-B (v2)' }));

    // Identity reversal state active + Robin's alternate official portrait unlocked
    const panelAfterT02 = screen.getByTestId('partner-interview-panel');
    expect(panelAfterT02).toHaveAttribute('data-t02', 'resolved');
    expect(panelAfterT02).toHaveAttribute('data-portrait-variant', 'private');
    expect(screen.getByTestId('interview-t02-banner')).toBeInTheDocument();
    expect(screen.getByTestId('interview-portrait-img')).toHaveAttribute(
      'src',
      '/assets/characters/robin_private.webp',
    );

    // Toggle portrait cleanly between public and private official portraits
    await user.click(screen.getByTestId('interview-portrait-tab-public'));
    expect(screen.getByTestId('interview-portrait-img')).toHaveAttribute(
      'src',
      '/assets/characters/robin_public.webp',
    );
    await user.click(screen.getByTestId('interview-portrait-tab-private'));
    expect(screen.getByTestId('interview-portrait-img')).toHaveAttribute(
      'src',
      '/assets/characters/robin_private.webp',
    );

    // Explore all post-T02 reversal branches (including appearance evasion & unresolved follow-up)
    await user.click(screen.getByTestId('interview-topic-PI-T02-IDENTITY'));
    expect(screen.getByTestId('interview-beat-PI-T02-IDENTITY')).toHaveTextContent(
      '跨性别男性',
    );
    await user.click(screen.getByTestId('interview-topic-PI-T02-APPEARANCE'));
    expect(screen.getByTestId('interview-beat-PI-T02-APPEARANCE')).toHaveTextContent(
      '装扮风格',
    );
    await user.click(screen.getByTestId('interview-topic-PI-T02-UNRESOLVED'));
    expect(screen.getByTestId('interview-beat-PI-T02-UNRESOLVED')).toHaveTextContent(
      '21:12',
    );

    // Verify old testimony v1 is preserved and side-by-side compare works while v1 pin stays intact!
    await user.click(screen.getByTestId('interview-compare-v1-v2-btn'));
    expect(screen.getByTestId('active-version-v2')).toBeInTheDocument();
    expect(screen.getByTestId('compare-version-v1')).toBeInTheDocument();
    expect(screen.getByTestId('compare-version-v1')).toHaveTextContent(
      '我那天晚上没有去过 Veyl Systems',
    );
    expect(screen.getByTestId('pin-slot-0')).toHaveTextContent('E04-B');
    expect(screen.getByTestId('pin-slot-0')).toHaveTextContent('v1');

    // Strictly zero Task 09 drug / post-mortem / fertility leaks across zh-CN UI
    const zhPostT02Text = document.body.textContent ?? '';
    for (const forbidden of [
      'CF-RX-07',
      '药物',
      '体征转换',
      '死后效应',
      '生育压力',
      '继承',
      'v3 · 最终供述',
      '_sheet.jpg',
    ]) {
      expect(zhPostT02Text).not.toContain(forbidden);
    }

    // Switch to English live — preserve interview beat, portrait variant, compare view, and pins!
    await user.click(screen.getByRole('button', { name: '切换语言' }));
    expect(document.documentElement.lang).toBe('en-US');
    expect(screen.getByTestId('interview-beat-PI-T02-UNRESOLVED')).toBeInTheDocument();
    expect(screen.getByTestId('interview-portrait-img')).toHaveAttribute(
      'src',
      '/assets/characters/robin_private.webp',
    );
    expect(screen.getByTestId('active-version-v2')).toBeInTheDocument();
    expect(screen.getByTestId('compare-version-v1')).toBeInTheDocument();

    // Strictly zero Task 09 drug / post-mortem / fertility leaks across en-US UI
    const enPostT02Text = (document.body.textContent ?? '').toLowerCase();
    for (const forbidden of [
      'cf-rx-07',
      'drug',
      'somatic-conversion',
      'post-mortem',
      'inheritance',
      'final statement',
      '_sheet.jpg',
    ]) {
      expect(enPostT02Text).not.toContain(forbidden);
    }

    // Check Character Archive for Robin Hale: both official portraits unlocked & toggleable
    await user.click(screen.getByTestId('interview-open-robin-profile'));
    expect(screen.getByRole('heading', { name: 'Robin Hale' })).toBeInTheDocument();
    expect(screen.getByTestId('character-portrait-CHAR-ROBIN')).toHaveAttribute(
      'src',
      '/assets/characters/robin_private.webp',
    );
    expect(
      screen.getByTestId('character-portrait-switcher-CHAR-ROBIN'),
    ).toBeInTheDocument();
    await user.click(screen.getByTestId('character-portrait-tab-public'));
    expect(screen.getByTestId('character-portrait-CHAR-ROBIN')).toHaveAttribute(
      'src',
      '/assets/characters/robin_public.webp',
    );
  });

  it('guards pure interview reducers against locked topics and premature private portrait selection', () => {
    const initial = createInitialWorkbenchState(CASE_001_CONTENT_PACK);

    // Locked T01 & T02 topics are strictly ignored
    expect(selectPartnerInterviewTopic(initial, 'PI-T01-HABIT')).toBe(initial);
    expect(selectPartnerInterviewTopic(initial, 'PI-T02-VISIT')).toBe(initial);

    // Unasked child branch is strictly ignored until parent asked
    expect(selectPartnerInterviewTopic(initial, 'PI-LAST-CONTACT')).toBe(initial);

    // Private portrait toggle is strictly refused before T02
    expect(setPartnerPortraitVariant(initial, 'private')).toBe(initial);

    // Static bilingual completeness check across all partner interview nodes
    for (const node of CASE_001_PARTNER_INTERVIEW_NODES) {
      expect(node.topicLabel['zh-CN'].trim().length).toBeGreaterThan(0);
      expect(node.topicLabel['en-US'].trim().length).toBeGreaterThan(0);
      expect(node.playerQuestion['zh-CN'].trim().length).toBeGreaterThan(0);
      expect(node.playerQuestion['en-US'].trim().length).toBeGreaterThan(0);
      expect(node.partnerReply['zh-CN'].trim().length).toBeGreaterThan(0);
      expect(node.partnerReply['en-US'].trim().length).toBeGreaterThan(0);
      expect(node.demeanorNote['zh-CN'].trim().length).toBeGreaterThan(0);
      expect(node.demeanorNote['en-US'].trim().length).toBeGreaterThan(0);
    }
  });
});
