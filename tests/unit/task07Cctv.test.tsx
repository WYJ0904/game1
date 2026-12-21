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

describe('Task 07 CCTV player, dual comparison, anti-spoiler rules, and T01 wiring', () => {
  it('uses neutral spoiler-free E03 titles and collapses gesture transcript by default', async () => {
    const user = userEvent.setup();
    renderWorkbench();
    await user.click(screen.getByTestId('opening-skip-btn'));

    // Archive rail must NOT contain premature gesture spoilers in E03 titles
    const recordsText = screen.getByLabelText('已开放证据档案').textContent ?? '';
    expect(recordsText).toContain('案发当晚电梯监控片段');
    expect(recordsText).toContain('历史电梯监控参照片段');
    expect(recordsText).not.toContain('腕部动作');
    expect(recordsText).not.toContain('相同习惯动作');

    // Open E03-A — video is mounted, transcript is collapsed, zero premature gesture text
    await user.click(screen.getByRole('button', { name: /E03-A/ }));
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

    // Expanding transcript manually reveals the original archived text equivalent
    await user.click(screen.getByTestId('cctv-transcript-toggle-E03-A'));
    expect(screen.getByTestId('cctv-transcript-body-E03-A')).toHaveTextContent(
      '未佩戴手表',
    );
  });

  it('supports keyframe selection, seeking, and graceful fallback when video errors', async () => {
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

    // Seek via range slider
    const seek = screen.getByTestId('cctv-seek-E03-A');
    fireEvent.change(seek, { target: { value: '6.6' } });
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

  it('supports dual CCTV comparison, reverse-order pinning (E03-B then E03-A), T01 submission, and locale preservation', async () => {
    const user = userEvent.setup();
    renderWorkbench();
    await user.click(screen.getByTestId('opening-skip-btn'));
    await user.click(screen.getByRole('button', { name: /E03-A/ }));

    // Open dual comparison mode
    await user.click(screen.getByTestId('cctv-compare-toggle'));
    const grid = screen.getByTestId('cctv-compare-grid');
    expect(within(grid).getByTestId('cctv-feed-E03-A')).toBeInTheDocument();
    expect(within(grid).getByTestId('cctv-feed-E03-B')).toBeInTheDocument();

    // E03-B must NEVER fabricate a wall-clock timestamp and uses safe empty-elevator fallback while pending regeneration
    expect(within(grid).getByTestId('cctv-feed-E03-B')).toHaveTextContent(
      '案发前两周 · 未记录精确时刻',
    );
    expect(within(grid).getByTestId('cctv-fallback-img-E03-B')).toBeInTheDocument();
    expect(within(grid).getByTestId('cctv-transcript-body-E03-B')).toBeInTheDocument();

    // Switch mobile compare tab without losing E03-A frame selection
    await user.click(screen.getByTestId('cctv-kf-E03-A-03'));
    await user.click(screen.getByTestId('cctv-mobile-tab-E03-B'));
    expect(grid).toHaveAttribute('data-mobile-feed', 'E03-B');
    await user.click(screen.getByTestId('cctv-mobile-tab-E03-A'));
    expect(screen.getByTestId('cctv-kf-E03-A-03')).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    // Pin in REVERSE order: E03-B first, then E03-A — must NOT auto-submit or declare identity
    await user.click(screen.getByTestId('cctv-pin-E03-B'));
    await user.click(screen.getByTestId('cctv-pin-E03-A'));
    expect(screen.queryByTestId('deduction-feedback')).not.toBeInTheDocument();
    expect(screen.getByTestId('pin-slot-0')).toHaveTextContent('E03-B');
    expect(screen.getByTestId('pin-slot-1')).toHaveTextContent('E03-A');

    // Switch language live — dual compare mode, pins, and neutral titles persist
    await user.click(screen.getByRole('button', { name: '切换语言' }));
    expect(document.documentElement.lang).toBe('en-US');
    expect(screen.getByTestId('cctv-compare-grid')).toBeInTheDocument();
    expect(screen.getByTestId('pin-slot-0')).toHaveTextContent('E03-B');
    expect(screen.getByTestId('pin-slot-1')).toHaveTextContent('E03-A');
    expect(screen.getByTestId('cctv-feed-E03-B')).toHaveTextContent(
      'Two Weeks Prior · Time Unrecorded',
    );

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
