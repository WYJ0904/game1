import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { appRoutes } from '@/app/routes';
import { I18nProvider } from '@/modules/i18n';

function renderWorkbench() {
  const router = createMemoryRouter(appRoutes, {
    initialEntries: ['/workbench'],
  });
  return render(
    <I18nProvider defaultLocale="zh-CN">
      <RouterProvider router={router} />
    </I18nProvider>,
  );
}

describe('Task 07 CCTV video (E03-A), historical keyframes (E03-B), dual comparison, and T01 wiring', () => {
  it('uses neutral spoiler-free E03 titles and collapses transcripts by default on both feeds', async () => {
    const user = userEvent.setup();
    renderWorkbench();
    await user.click(screen.getByTestId('opening-skip-btn'));

    // Archive rail must NOT contain premature gesture spoilers in E03 titles
    const recordsText = screen.getByLabelText('已开放证据档案').textContent ?? '';
    expect(recordsText).toContain('案发当晚电梯监控片段');
    expect(recordsText).toContain('历史电梯监控参照片段');
    expect(recordsText).not.toContain('腕部动作');
    expect(recordsText).not.toContain('相同习惯动作');

    // E03-A is continuous video with transcript collapsed by default
    await user.click(screen.getByRole('button', { name: /E03-A/ }));
    expect(screen.getByTestId('cctv-feed-E03-A')).toHaveAttribute('data-mode', 'video');
    expect(screen.getByTestId('cctv-mode-E03-A')).toHaveTextContent('连续监控录像');
    expect(screen.getByTestId('cctv-video-E03-A')).toBeInTheDocument();
    expect(screen.getByTestId('cctv-feed-E03-A')).toHaveTextContent(
      '案发当日 · 约 21:10',
    );
    expect(screen.getByTestId('cctv-feed-E03-A')).toHaveTextContent(
      '21:10—21:17 见 E03-C',
    );
    expect(screen.queryByTestId('cctv-transcript-body-E03-A')).not.toBeInTheDocument();
    expect(screen.getByTestId('cctv-feed-E03-A').textContent ?? '').not.toContain(
      '未佩戴手表',
    );

    // Expanding transcript reveals original archived text equivalent
    await user.click(screen.getByTestId('cctv-transcript-toggle-E03-A'));
    expect(screen.getByTestId('cctv-transcript-body-E03-A')).toHaveTextContent(
      '未佩戴手表',
    );
  });

  it('presents E03-B strictly as historical keyframes (no fake video/clock) with stepping, manual zoom, and fallback', async () => {
    const user = userEvent.setup();
    renderWorkbench();
    await user.click(screen.getByTestId('opening-skip-btn'));

    const archive = screen.getByLabelText('已开放证据档案');
    await user.click(within(archive).getByRole('button', { name: /E03-B/ }));

    const feedB = screen.getByTestId('cctv-feed-E03-B');
    expect(feedB).toHaveAttribute('data-mode', 'keyframes');
    expect(screen.getByTestId('cctv-mode-E03-B')).toHaveTextContent('历史监控关键帧');
    expect(feedB).toHaveTextContent('案发前两周 · 未记录精确时刻');
    expect(feedB).toHaveTextContent('非连续录像');
    // Must NOT mount a video tag or fake play/replay button or fake clip duration
    expect(screen.queryByTestId('cctv-video-E03-B')).not.toBeInTheDocument();
    expect(screen.queryByTestId('cctv-play-E03-B')).not.toBeInTheDocument();
    expect(screen.queryByTestId('cctv-seek-E03-B')).not.toBeInTheDocument();
    // Transcript stays collapsed by default so players examine the keyframes first
    expect(screen.queryByTestId('cctv-transcript-body-E03-B')).not.toBeInTheDocument();
    expect(feedB.textContent ?? '').not.toContain('反戴手表');

    // Step forward/backward across the 4 formal keyframes
    expect(screen.getByTestId('cctv-counter-E03-B')).toHaveTextContent('帧 01 / 04');
    await user.click(screen.getByTestId('cctv-next-E03-B'));
    await user.click(screen.getByTestId('cctv-next-E03-B'));
    expect(screen.getByTestId('cctv-counter-E03-B')).toHaveTextContent('帧 03 / 04');
    expect(screen.getByTestId('cctv-keyframe-img-E03-B')).toHaveAttribute(
      'src',
      '/assets/cctv/e03b-frame-03.jpg',
    );
    await user.click(screen.getByTestId('cctv-prev-E03-B'));
    expect(screen.getByTestId('cctv-counter-E03-B')).toHaveTextContent('帧 02 / 04');

    // Manual zoom 1x -> 2x -> 3x -> zoom out -> reset
    expect(screen.getByTestId('cctv-zoom-value-E03-B')).toHaveTextContent('1×');
    await user.click(screen.getByTestId('cctv-zoom-in-E03-B'));
    expect(screen.getByTestId('cctv-zoom-value-E03-B')).toHaveTextContent('2×');
    await user.click(screen.getByTestId('cctv-zoom-in-E03-B'));
    expect(screen.getByTestId('cctv-zoom-value-E03-B')).toHaveTextContent('3×');
    await user.click(screen.getByTestId('cctv-zoom-reset-E03-B'));
    expect(screen.getByTestId('cctv-zoom-value-E03-B')).toHaveTextContent('1×');

    // Image load error gracefully expands transcript equivalent
    fireEvent.error(screen.getByTestId('cctv-keyframe-img-E03-B'));
    expect(screen.getByTestId('cctv-fallback-notice-E03-B')).toBeInTheDocument();
    expect(screen.getByTestId('cctv-transcript-body-E03-B')).toHaveTextContent(
      '反戴手表',
    );
  });

  it('supports E03-A seeking, keyframe zoom inspection, and graceful fallback when video errors', async () => {
    const user = userEvent.setup();
    renderWorkbench();
    await user.click(screen.getByTestId('opening-skip-btn'));
    await user.click(screen.getByRole('button', { name: /E03-A/ }));

    // Select keyframe 03 -> updates clip indicator to Frame 03
    await user.click(screen.getByTestId('cctv-kf-E03-A-03'));
    expect(screen.getByTestId('cctv-feed-E03-A')).toHaveTextContent('帧 03');
    expect(screen.getByTestId('cctv-kf-E03-A-03')).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    // Manual zoom switches E03-A to crisp keyframe zoom view & back to video
    await user.click(screen.getByTestId('cctv-zoom-in-E03-A'));
    expect(screen.getByTestId('cctv-zoom-value-E03-A')).toHaveTextContent('2×');
    expect(screen.getByTestId('cctv-keyframe-img-E03-A')).toHaveAttribute(
      'src',
      '/assets/cctv/e03a-frame-03.jpg',
    );
    await user.click(screen.getByTestId('cctv-exit-zoom-E03-A'));
    expect(screen.getByTestId('cctv-video-E03-A')).toBeInTheDocument();

    // Seek via range slider
    fireEvent.change(screen.getByTestId('cctv-seek-E03-A'), { target: { value: '7.4' } });
    expect(screen.getByTestId('cctv-kf-E03-A-04')).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    // Trigger video error -> switches to fallback keyframe image & opens transcript
    fireEvent.error(screen.getByTestId('cctv-video-E03-A'));
    expect(screen.getByTestId('cctv-fallback-img-E03-A')).toBeInTheDocument();
    expect(screen.getByTestId('cctv-fallback-notice-E03-A')).toBeInTheDocument();
    expect(screen.getByTestId('cctv-transcript-body-E03-A')).toBeInTheDocument();
  });

  it('supports dual video-vs-keyframe comparison, reverse pinning (E03-B then E03-A), T01 submission, and locale preservation', async () => {
    const user = userEvent.setup();
    renderWorkbench();
    await user.click(screen.getByTestId('opening-skip-btn'));
    await user.click(screen.getByRole('button', { name: /E03-A/ }));

    // Open dual comparison mode
    await user.click(screen.getByTestId('cctv-compare-toggle'));
    const grid = screen.getByTestId('cctv-compare-grid');
    expect(within(grid).getByTestId('cctv-feed-E03-A')).toHaveAttribute(
      'data-mode',
      'video',
    );
    expect(within(grid).getByTestId('cctv-feed-E03-B')).toHaveAttribute(
      'data-mode',
      'keyframes',
    );
    expect(within(grid).getByTestId('cctv-video-E03-A')).toBeInTheDocument();
    expect(within(grid).getByTestId('cctv-keyframe-img-E03-B')).toBeInTheDocument();

    // Switch mobile compare tab without losing E03-B frame/zoom or E03-A frame selection
    await user.click(screen.getByTestId('cctv-kf-E03-A-03'));
    await user.click(screen.getByTestId('cctv-mobile-tab-E03-B'));
    expect(grid).toHaveAttribute('data-mobile-feed', 'E03-B');
    await user.click(screen.getByTestId('cctv-kf-E03-B-03'));
    await user.click(screen.getByTestId('cctv-zoom-in-E03-B'));
    await user.click(screen.getByTestId('cctv-mobile-tab-E03-A'));
    expect(screen.getByTestId('cctv-kf-E03-A-03')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByTestId('cctv-kf-E03-B-03')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByTestId('cctv-zoom-value-E03-B')).toHaveTextContent('2×');

    // Pin in REVERSE order: E03-B first, then E03-A — must NOT auto-submit or declare identity
    await user.click(screen.getByTestId('cctv-pin-E03-B'));
    await user.click(screen.getByTestId('cctv-pin-E03-A'));
    expect(screen.queryByTestId('deduction-feedback')).not.toBeInTheDocument();
    expect(screen.getByTestId('pin-slot-0')).toHaveTextContent('E03-B');
    expect(screen.getByTestId('pin-slot-1')).toHaveTextContent('E03-A');

    // Switch language live — dual comparison, pins, mode labels, and zoom persist
    await user.click(screen.getByRole('button', { name: '切换语言' }));
    expect(document.documentElement.lang).toBe('en-US');
    expect(screen.getByTestId('cctv-compare-grid')).toBeInTheDocument();
    expect(screen.getByTestId('cctv-mode-E03-A')).toHaveTextContent('Continuous Video');
    expect(screen.getByTestId('cctv-mode-E03-B')).toHaveTextContent(
      'Historical Keyframes',
    );
    expect(screen.getByTestId('cctv-zoom-value-E03-B')).toHaveTextContent('2×');
    expect(screen.getByTestId('pin-slot-0')).toHaveTextContent('E03-B');
    expect(screen.getByTestId('pin-slot-1')).toHaveTextContent('E03-A');

    // Switch back to Chinese and explicitly submit T01 identity_link hypothesis
    await user.click(screen.getByRole('button', { name: 'Switch language' }));
    await user.click(screen.getByTestId('proposition-identity_link'));
    await user.click(screen.getByRole('button', { name: '提交推理指证' }));

    const feedback = screen.getByTestId('deduction-feedback');
    expect(feedback).toHaveAttribute('data-status', 'matched');
    expect(feedback).toHaveTextContent('已建立待验证假说');

    // Verify E03-C calibrated clock log stays intact and accessible
    await user.click(screen.getByTestId('cctv-open-log-btn'));
    expect(
      screen.getByRole('heading', { name: '电梯到访与离开精确时间日志' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: '固定此版本至比对栏' }),
    ).toBeInTheDocument();
  });
});
