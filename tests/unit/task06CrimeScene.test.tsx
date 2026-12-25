import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { appRoutes } from '@/app/routes';
import { I18nProvider } from '@/modules/i18n';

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

describe('Task 06 Chapter 1 opening, crime scene schematic, E02, and victim dossier', () => {
  it('plays the 3-beat cinematic opening without spoilers, preserves beat across locale switch, and enters E01-B', async () => {
    const user = userEvent.setup();
    renderAt('/');

    await user.click(screen.getByRole('link', { name: '进入调查' }));

    const opening = screen.getByTestId('case-opening-sequence');
    expect(opening).toHaveAttribute('data-beat', '0');
    expect(within(opening).getByText('你接手了这起案件')).toBeInTheDocument();

    // Ensure zero spoilers or engineering task numbers inside the opening
    const openingText = opening.textContent ?? '';
    for (const forbidden of [
      'CF-RX-07',
      'R-8841',
      '未执行',
      '跨性别',
      '认罪',
      '错误的凶手',
      '复合事故',
      '面板破裂',
      '秘密研究档案',
      'Task 06',
      'Task 07',
      'Task 18',
      'Robin',
    ]) {
      expect(openingText).not.toContain(forbidden);
    }

    // Advance to beat 2 and switch language to en-US — beat must persist
    await user.click(screen.getByTestId('opening-next-btn'));
    expect(screen.getByTestId('case-opening-sequence')).toHaveAttribute('data-beat', '1');

    await user.click(screen.getByRole('button', { name: '切换语言' }));
    expect(document.documentElement.lang).toBe('en-US');
    expect(screen.getByTestId('case-opening-sequence')).toHaveAttribute('data-beat', '1');
    expect(
      screen.getByRole('heading', { name: 'Surface Facts & Open Hypotheses' }),
    ).toBeInTheDocument();

    // Advance to beat 3 and enter the crime scene (lands directly on E01-B)
    await user.click(screen.getByTestId('opening-next-btn'));
    expect(screen.getByTestId('case-opening-sequence')).toHaveAttribute('data-beat', '2');
    await user.click(screen.getByTestId('opening-enter-btn'));

    expect(screen.queryByTestId('case-opening-sequence')).not.toBeInTheDocument();
    expect(screen.getByTestId('crime-scene-floorplan')).toBeInTheDocument();
    expect(screen.getByTestId('e01-facts-vs-hypotheses')).toBeInTheDocument();
  });

  it('supports skipping and replaying the opening without losing pinned evidence or state', async () => {
    const user = userEvent.setup();
    renderAt('/workbench');

    // Skip immediately
    expect(screen.getByTestId('case-opening-sequence')).toBeInTheDocument();
    await user.click(screen.getByTestId('opening-skip-btn'));
    expect(screen.queryByTestId('case-opening-sequence')).not.toBeInTheDocument();

    // Pin E01-A@v1
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' }));
    expect(screen.getByTestId('pin-slot-0')).toHaveTextContent('E01-A');

    // Replay opening — pin must stay intact
    await user.click(screen.getByTestId('replay-opening-btn'));
    expect(screen.getByTestId('case-opening-sequence')).toHaveAttribute('data-beat', '0');
    expect(screen.getByTestId('pin-slot-0')).toHaveTextContent('E01-A');

    // Skip again — pin remains
    await user.click(screen.getByTestId('opening-skip-btn'));
    expect(screen.getByTestId('pin-slot-0')).toHaveTextContent('E01-A');
  });

  it('navigates scene hotspots across E01, E02, Alex Morgan public dossier, and E03 CCTV without spoilers or fake players', async () => {
    const user = userEvent.setup();
    renderAt('/workbench');
    await user.click(screen.getByTestId('opening-skip-btn'));

    // Floor plan is visible on E01-A
    const floorPlan = screen.getByTestId('crime-scene-floorplan');
    expect(floorPlan).toBeInTheDocument();
    expect(floorPlan.textContent ?? '').toContain('不作为决定性证据');

    // Hotspot 02 -> E01-B (facts vs unproven hypotheses)
    await user.click(screen.getByTestId('hotspot-E01-B'));
    const splitPanel = screen.getByTestId('e01-facts-vs-hypotheses');
    expect(splitPanel).toHaveTextContent('已观察到的事实');
    expect(splitPanel).toHaveTextContent('警方初始推测（均未证实，绝非结论）');
    expect(splitPanel.textContent ?? '').not.toContain('Task 18');

    // Hotspot 03 -> E02-A preliminary forensic summary (no v2, no CF-RX-07)
    await user.click(screen.getByTestId('hotspot-E02-A'));
    expect(
      screen.getByRole('heading', { name: '伤情与死亡时间区间鉴定' }),
    ).toBeInTheDocument();
    expect(screen.getByTestId('e02-scope-note')).toHaveTextContent('虚构剧情设定');
    expect(document.body.textContent ?? '').not.toContain('v2 · 补充时间与伤情复核');
    expect(document.body.textContent ?? '').not.toContain('CF-RX-07');

    // Open E02-B cross-link from E02-A
    await user.click(screen.getByRole('button', { name: /查看未解释征象附件（E02-B）/ }));
    expect(
      screen.getByRole('heading', { name: '未解释的生殖系统征象' }),
    ).toBeInTheDocument();
    expect(document.body.textContent ?? '').not.toContain('v2 · 与研究档案交叉印证');

    // Jump straight to Alex Morgan public dossier (official public portrait, zero secrets)
    await user.click(screen.getByRole('button', { name: /查看 Alex Morgan 公开档案/ }));
    expect(screen.getByRole('heading', { name: 'Alex Morgan' })).toBeInTheDocument();
    expect(screen.getByTestId('character-portrait-CHAR-ALEX')).toHaveAttribute(
      'src',
      '/assets/characters/alex_public.webp',
    );
    expect(screen.getByText(/暂无已核实的补充信息/)).toBeInTheDocument();
    const profileText = document.body.textContent ?? '';
    expect(profileText).not.toContain('跨性别');
    expect(profileText).not.toContain('CF-RX-07');
    expect(profileText).not.toContain('独立创业');

    // Navigate back to E01-B and enter E03 via natural CCTV lead button
    await user.click(screen.getByRole('button', { name: '证据档案' }));
    await user.click(screen.getByRole('button', { name: /E01-B/ }));
    await user.click(screen.getByTestId('e01-open-e03-btn'));

    expect(
      screen.getByRole('heading', { name: '案发当晚电梯监控片段' }),
    ).toBeInTheDocument();
    expect(screen.getByTestId('cctv-player-panel')).toBeInTheDocument();
    expect(screen.getByTestId('cctv-video-E03-A')).toBeInTheDocument();
    expect(screen.getByTestId('e03-archive-notice')).toHaveTextContent(
      '短片播放时长仅代表截取片段',
    );
    // Transcript stays collapsed by default so players observe the clip first
    expect(screen.queryByTestId('cctv-transcript-body-E03-A')).not.toBeInTheDocument();
  });

  it('skips opening when entering directly from a homepage preview plate', async () => {
    const user = userEvent.setup();
    renderAt('/');

    await user.click(screen.getByRole('link', { name: /伤情与死亡时间区间鉴定/ }));
    expect(screen.queryByTestId('case-opening-sequence')).not.toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: '伤情与死亡时间区间鉴定' }),
    ).toBeInTheDocument();
  });
});
