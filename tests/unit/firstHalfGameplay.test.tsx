import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '@/modules/i18n';
import { FirstHalfPage } from '@/pages/FirstHalfPage';

function renderFirstHalf() {
  return render(
    <I18nProvider defaultLocale="zh-CN">
      <MemoryRouter initialEntries={['/play']}>
        <FirstHalfPage />
      </MemoryRouter>
    </I18nProvider>,
  );
}

describe('Official First-Half Investigation Experience (/play)', () => {
  it('completes the full first-half arc (Scene -> CCTV T01 -> Interview T02 -> Medical T03/T04/T05 -> Lawyer T06/T07 -> Handoff)', async () => {
    renderFirstHalf();

    // 0. Opening briefing -> crime scene
    expect(screen.getByTestId('fh-opening-scene')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('fh-opening-next'));
    fireEvent.click(screen.getByTestId('fh-opening-enter'));
    expect(screen.getByTestId('fh-scene-act')).toBeInTheDocument();

    // Locked acts CANNOT be bypassed before T02 resolves
    expect(screen.getByTestId('fh-nav-medical')).toBeDisabled();
    expect(screen.getByTestId('fh-nav-lawyer')).toBeDisabled();
    expect(screen.getByTestId('fh-nav-handoff')).toBeDisabled();

    // 1. Crime scene hotspots + fact/hypothesis sorting (with negative check)
    fireEvent.click(screen.getByTestId('fh-hotspot-desk'));
    fireEvent.click(screen.getByTestId('fh-hotspot-glass'));
    fireEvent.click(screen.getByTestId('fh-hotspot-position'));
    expect(screen.getByTestId('fh-zone-detail')).toHaveTextContent('E02-B');

    // Negative: misclassifying police theory as fact gets corrected
    fireEvent.click(screen.getByTestId('fh-sort-ST-HUMILIATION-fact'));
    expect(screen.getByTestId('fh-sort-feedback-ST-HUMILIATION')).toHaveTextContent(
      '尚未被证实的推测',
    );
    fireEvent.click(screen.getByTestId('fh-sort-ST-GLASS-fact'));
    fireEvent.click(screen.getByTestId('fh-sort-ST-HUMILIATION-hypothesis'));
    fireEvent.click(screen.getByTestId('fh-sort-ST-DEFENSE-WOUNDS-fact'));
    fireEvent.click(screen.getByTestId('fh-sort-ST-STRUGGLE-hypothesis'));
    expect(screen.getByTestId('fh-scene-complete-card')).toBeInTheDocument();

    // Proceed to CCTV
    fireEvent.click(screen.getByTestId('fh-go-cctv-btn'));
    expect(screen.getByTestId('fh-cctv-act')).toBeInTheDocument();

    // 2. CCTV: neutral options, E03-B has no play button, sync E03-C, resolve T01
    expect(screen.getByTestId('fh-video-E03-A')).toBeInTheDocument();
    expect(screen.queryByTestId('fh-play-E03-B')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('fh-sync-cctv-log-btn'));
    expect(screen.getByTestId('fh-cctv-log-synced')).toBeInTheDocument();

    // Negative: irrelevant observation rejected
    fireEvent.click(screen.getByTestId('fh-obs-E03-A-face_angle'));
    fireEvent.click(screen.getByTestId('fh-obs-E03-B-belongings'));
    fireEvent.click(screen.getByTestId('fh-form-hypothesis-btn'));
    fireEvent.click(screen.getByTestId('fh-hyp-working_link'));
    fireEvent.click(screen.getByTestId('fh-confirm-hypothesis-btn'));
    expect(screen.getByTestId('fh-hyp-feedback')).toHaveTextContent('不足以支持');
    fireEvent.click(screen.getByRole('button', { name: '关闭' }));

    // Positive T01
    fireEvent.click(screen.getByTestId('fh-obs-E03-A-hand_wrist'));
    fireEvent.click(screen.getByTestId('fh-obs-E03-B-hand_wrist'));
    fireEvent.click(screen.getByTestId('fh-form-hypothesis-btn'));
    fireEvent.click(screen.getByTestId('fh-hyp-working_link'));
    fireEvent.click(screen.getByTestId('fh-confirm-hypothesis-btn'));
    expect(screen.getByTestId('fh-t01-done-card')).toBeInTheDocument();

    // Auxiliary tools drawer opens on demand
    fireEvent.click(screen.getByTestId('fh-tools-toggle'));
    expect(screen.getByTestId('fh-tools-drawer')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('fh-tool-tab-hints'));
    expect(screen.getByTestId('fh-hints-panel')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('fh-tools-toggle'));

    // 3. Partner Interrogation (T02 reversal)
    fireEvent.click(screen.getByTestId('fh-go-interrogation-btn'));
    expect(screen.getByTestId('fh-interrogation-act')).toBeInTheDocument();
    expect(screen.getByTestId('fh-robin-portrait')).toHaveAttribute(
      'src',
      expect.stringContaining('robin_public'),
    );

    // Negative: reservation doesn't refute whereabouts
    fireEvent.click(screen.getByTestId('fh-present-evidence-btn'));
    fireEvent.click(screen.getByTestId('fh-evidence-E04-A'));
    fireEvent.click(screen.getByTestId('fh-submit-present-btn'));
    expect(screen.getByTestId('fh-confront-feedback')).toHaveTextContent('晚餐预约');

    // Positive T02: present E03-C
    fireEvent.click(screen.getByTestId('fh-present-evidence-btn'));
    fireEvent.click(screen.getByTestId('fh-evidence-E03-C'));
    fireEvent.click(screen.getByTestId('fh-submit-present-btn'));
    expect(screen.getByTestId('fh-robin-portrait')).toHaveAttribute(
      'src',
      expect.stringContaining('robin_private'),
    );
    expect(screen.getByTestId('fh-t02-fork-card')).toBeInTheDocument();

    // Non-linear early digital audit route opens right after T02 WITHOUT spoiling confession or dev codes
    expect(screen.getByTestId('fh-nav-handoff')).not.toBeDisabled();
    fireEvent.click(screen.getByTestId('fh-nav-handoff'));
    const earlyTransition = screen.getByTestId('fh-handoff-act');
    expect(earlyTransition).toHaveTextContent('提前核查');
    expect(earlyTransition).not.toHaveTextContent(
      /Schema|JSON|Codex|T0[1-9]|T1[0-1]|认罪|E10-C/i,
    );
    expect(screen.getByTestId('fh-open-threads-hint')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('fh-continue-case'));
    expect(await screen.findByText('告警前的五分钟')).toBeVisible();
    expect(document.body.textContent).not.toMatch(/独立试玩|死亡区间最晚|认罪|CF-RX-07/);
    fireEvent.click(screen.getByRole('button', { name: '请求回执' }));
    fireEvent.click(screen.getByRole('button', { name: /追踪同号事件/ }));
    fireEvent.click(screen.getByRole('button', { name: '终态记录' }));
    fireEvent.click(screen.getByRole('button', { name: /提取终态/ }));
    fireEvent.click(screen.getByRole('button', { name: /检索后续执行/ }));
    fireEvent.click(screen.getByRole('button', { name: '返回调查' }));
    fireEvent.click(screen.getByTestId('fh-nav-interrogation'));

    // 4. Medical & Research (T03 -> T04 -> Return Robin T05 -> E02-A v2)
    fireEvent.click(screen.getByTestId('fh-go-medical-btn'));
    expect(screen.getByTestId('fh-medical-act')).toBeInTheDocument();

    // Negative: signal dropout 20:52+ is NOT the surge peak
    fireEvent.click(screen.getByTestId('fh-cp-CP-2052'));
    fireEvent.click(screen.getByTestId('fh-link-t03-btn'));
    expect(screen.getByTestId('fh-t03-feedback')).toHaveTextContent('断连失联');

    // Positive T03
    fireEvent.click(screen.getByTestId('fh-cp-CP-2047'));
    fireEvent.click(screen.getByTestId('fh-link-t03-btn'));
    expect(screen.getByTestId('fh-t03-done')).toBeInTheDocument();

    // Negative T04: Rule 03 does not match reproductive addendum
    fireEvent.click(screen.getByTestId('fh-rule-rule-03'));
    fireEvent.click(screen.getByTestId('fh-verify-t04-btn'));
    expect(screen.getByTestId('fh-t04-feedback')).toHaveTextContent('无法直接解释');

    // Positive T04: Rule 02 unseals Rule 04 & Alex alternate portrait
    fireEvent.click(screen.getByTestId('fh-rule-rule-02'));
    fireEvent.click(screen.getByTestId('fh-verify-t04-btn'));
    expect(screen.getByTestId('fh-rule04-unsealed')).toBeInTheDocument();
    expect(screen.getByTestId('fh-alex-portrait')).toBeInTheDocument();

    // Return to Robin for T05
    fireEvent.click(screen.getByTestId('fh-return-robin-btn'));
    fireEvent.click(screen.getByTestId('fh-topic-PI-T02-APPEARANCE'));
    fireEvent.click(screen.getByTestId('fh-present-evidence-btn'));
    fireEvent.click(screen.getByTestId('fh-evidence-E06-C'));
    fireEvent.click(screen.getByTestId('fh-submit-present-btn'));
    expect(screen.getByTestId('fh-confront-feedback')).toHaveTextContent('v3');

    // Independent death review E02-A v2
    fireEvent.click(screen.getByTestId('fh-go-medical-btn'));
    fireEvent.click(screen.getByTestId('fh-request-death-review-btn'));
    expect(screen.getByTestId('fh-death-review-result')).toHaveTextContent('20:52—21:00');

    // 5. Lawyer, Legal Rights & Commercial Motive (T06 -> T07)
    fireEvent.click(screen.getByTestId('fh-medical-to-lawyer-btn'));
    expect(screen.getByTestId('fh-lawyer-act')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('fh-filter-overlap-btn'));
    fireEvent.click(screen.getByTestId('fh-confront-elliot-btn'));
    expect(screen.getByTestId('fh-t06-done')).toBeInTheDocument();

    // T07 requires both E08-A binding instrument & Daniel's signed receipt WO-03
    fireEvent.click(screen.getByTestId('fh-submit-t07-btn'));
    expect(screen.getByTestId('fh-t07-feedback')).toHaveTextContent('请同时确认');
    fireEvent.click(screen.getByTestId('fh-pick-e08a-btn'));
    fireEvent.click(screen.getByTestId('fh-order-WO-03'));
    fireEvent.click(screen.getByTestId('fh-submit-t07-btn'));
    expect(screen.getByTestId('fh-t07-handoff-card')).toBeInTheDocument();

    // 6. Natural narrative chapter transition (zero dev/debug jargon)
    fireEvent.click(screen.getByTestId('fh-go-handoff-btn'));
    const transitionEl = screen.getByTestId('fh-handoff-act');
    expect(transitionEl).toBeInTheDocument();
    expect(transitionEl).toHaveTextContent('认罪之后');
    expect(transitionEl).toHaveTextContent('他承认了意图');
    expect(transitionEl).not.toHaveTextContent(
      /Schema|JSON|Codex|T0[1-9]|T1[0-1]|S5|S6/i,
    );
    expect(screen.getByTestId('fh-case-summary-ledger')).toHaveTextContent(
      '商业动机与风险知情记录',
    );
    fireEvent.click(screen.getByTestId('fh-continue-case'));
    expect(await screen.findByText(/我认罪/)).toBeVisible();
    expect(screen.queryByText(/独立试玩/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Daniel Reed/ }));
    fireEvent.click(screen.getByRole('button', { name: '直接结案' }));
    fireEvent.click(screen.getByRole('button', { name: '签署报告' }));
    expect(screen.getByText(/END-C/)).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: '回到提交前' }));
    fireEvent.click(screen.getByRole('button', { name: '返回调查' }));
    fireEvent.click(screen.getByRole('button', { name: '重新开始调查' }));
    expect(screen.getByTestId('fh-opening-scene')).toBeVisible();
    expect(screen.queryByText(/我认罪/)).toBeNull();
  });
});
