import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { appRoutes } from '@/app/routes';
import { InvestigationWorkbench } from '@/components/workbench/InvestigationWorkbench';
import {
  CASE_001_CONTENT_PACK,
  createInitialCaseProgress,
  evaluateCaseTrigger,
} from '@/content';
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

function buildControlledStateAfterT05() {
  let progress = createInitialCaseProgress(CASE_001_CONTENT_PACK);
  for (const pair of [
    ['E03-C', 'E04-B'], // T02
    ['E05-A', 'E02-B'], // T03
    ['E06-B', 'E02-B'], // T04
    ['E06-C', 'E04-B'], // T05
  ] as const) {
    const out = evaluateCaseTrigger(CASE_001_CONTENT_PACK, progress, pair);
    expect(out.result.status).toBe('matched');
    progress = out.nextState;
  }
  return progress;
}

describe('formal Case 001 routes & investigation workbench UI', () => {
  it('renders spoiler-free formal home page and enters Case 001 without login or prototype labels', async () => {
    const user = userEvent.setup();
    renderAt('/');

    expect(screen.getByRole('heading', { name: '裂痕档案' })).toBeInTheDocument();
    expect(screen.getByText('第001案 · 最后的指令')).toBeInTheDocument();

    const bodyText = document.body.textContent ?? '';
    expect(bodyText).not.toContain('Task 01');
    expect(bodyText).not.toContain('Task 16');
    expect(bodyText).not.toContain('Task 18');
    expect(bodyText).not.toContain('REF-01');
    expect(bodyText).not.toContain('DEMO-01');
    expect(bodyText).not.toContain('错误的凶手');
    expect(bodyText).not.toContain('R-8841');
    expect(bodyText).not.toContain('CF-RX-07');

    await user.click(screen.getByRole('link', { name: '进入调查' }));
    expect(
      screen.getByRole('heading', { name: '第001案 · 最后的指令' }),
    ).toBeInTheDocument();
    expect(screen.getByText('阶段 1 · 异常尸体')).toBeInTheDocument();

    // Ensure Stage 1 workbench leaks zero locked packages, task markers, or spoilers
    const wbText = document.body.textContent ?? '';
    expect(wbText).not.toContain('Task 18');
    expect(wbText).not.toContain('Task 05');
    expect(wbText).not.toContain('秘密研究档案');
    expect(wbText).not.toContain('未执行／已终止');
    expect(wbText).not.toContain('CF-RX-07');
    expect(wbText).not.toContain('R-8841');
    expect(wbText).not.toContain('跨性别');
    expect(wbText).not.toContain('placeholder.mp4');
  });

  it('supports cross-file versioned pinning, source jump, character dossier view, and live locale switching without state loss', async () => {
    const user = userEvent.setup();
    renderAt('/workbench');

    // Pin E01-A@v1
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' }));
    expect(screen.getByTestId('pin-slot-0')).toHaveTextContent('E01-A');
    expect(screen.getByTestId('pin-slot-0')).toHaveTextContent('v1');

    // Switch to E04-B and pin E04-B@v1
    await user.click(screen.getByRole('button', { name: /E04-B/ }));
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' }));
    expect(screen.getByTestId('pin-slot-1')).toHaveTextContent('E04-B');
    expect(screen.getByTestId('pin-slot-1')).toHaveTextContent('v1');

    // Reserved Task 05 submit button must remain honestly disabled (no fake unlock)
    expect(screen.getByRole('button', { name: '提交比对（暂未开放）' })).toBeDisabled();

    // Switch to Character Archive and back — pins must persist
    await user.click(screen.getByRole('button', { name: '人物档案' }));
    expect(screen.getByRole('heading', { name: 'Alex Morgan' })).toBeInTheDocument();
    expect(
      screen.getByText('暂无已核实的补充信息', { exact: false }),
    ).toBeInTheDocument();
    expect(screen.getByTestId('pin-slot-0')).toHaveTextContent('E01-A');
    expect(screen.getByTestId('pin-slot-1')).toHaveTextContent('E04-B');

    // Jump straight back to E01-A@v1 from the comparison rail
    const slot0 = screen.getByTestId('pin-slot-0');
    await user.click(within(slot0).getByRole('button', { name: '定位原文' }));
    expect(
      screen.getByRole('heading', { name: '接警记录与案情摘要' }),
    ).toBeInTheDocument();

    // Toggle language to English without losing pinned items or selected file
    await user.click(screen.getByRole('button', { name: '切换语言' }));
    expect(document.documentElement.lang).toBe('en-US');
    expect(screen.getByTestId('pin-slot-0')).toHaveTextContent('E01-A');
    expect(screen.getByTestId('pin-slot-1')).toHaveTextContent('E04-B');
    expect(
      screen.getByRole('heading', { name: 'Dispatch Record & Case Summary' }),
    ).toBeInTheDocument();
  });

  it('handles archive filtering empty state and reset cleanly', async () => {
    const user = userEvent.setup();
    renderAt('/workbench');

    // Filter package E01 + category 证词 -> empty state
    await user.click(screen.getByRole('button', { name: 'E01' }));
    await user.click(screen.getByRole('button', { name: '证词' }));
    expect(screen.getByText('无匹配档案')).toBeInTheDocument();

    // Reset restores accessible items
    await user.click(screen.getByRole('button', { name: '重置筛选' }));
    expect(screen.getByRole('button', { name: /E04-B/ })).toBeInTheDocument();
  });

  it('renders E01–E10, version comparison, audit rows, and unlocked character facts under controlled test state', async () => {
    const user = userEvent.setup();
    const controlledProgress = buildControlledStateAfterT05();

    render(
      <I18nProvider defaultLocale="zh-CN">
        <InvestigationWorkbench
          pack={CASE_001_CONTENT_PACK}
          initialProgress={controlledProgress}
        />
      </I18nProvider>,
    );

    // All 10 packages (E01–E10) are accessible under controlled progressed state
    for (const pkgId of [
      'E01',
      'E02',
      'E03',
      'E04',
      'E05',
      'E06',
      'E07',
      'E08',
      'E09',
      'E10',
    ]) {
      expect(screen.getByRole('button', { name: pkgId })).toBeInTheDocument();
    }

    // Open E04-B, pin v1, switch to v3, confirm slot keeps v1 and compare mode works
    await user.click(screen.getByRole('button', { name: /E04-B/ }));
    await user.click(screen.getByRole('button', { name: '固定此版本至比对栏' }));
    await user.click(screen.getByRole('button', { name: /v3 · 最终供述/ }));

    expect(screen.getByTestId('pin-slot-0')).toHaveTextContent('v1');
    expect(screen.getByTestId('pin-slot-0')).not.toHaveTextContent('v3');

    await user.click(screen.getByRole('button', { name: '对照阅读' }));
    expect(screen.getByTestId('active-version-v3')).toBeInTheDocument();
    expect(screen.getByTestId('compare-version-v1')).toBeInTheDocument();

    // Open E10-B and verify structured audit table renders R-8841 rows
    await user.click(screen.getByRole('button', { name: /E10-B/ }));
    expect(screen.getByText('审计日志明细')).toBeInTheDocument();
    expect(screen.getAllByText('事件 R-8841').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('未执行／已终止').length).toBeGreaterThanOrEqual(1);

    // Check Character Archive shows unlocked supplemental notes cleanly
    await user.click(screen.getByRole('button', { name: '人物档案' }));
    expect(screen.getByText('已核实的补充信息')).toBeInTheDocument();
    expect(screen.getByText(/Alex 的真实性别认同为跨性别女性/)).toBeInTheDocument();
  });

  it('renders 404 fallback route cleanly', () => {
    renderAt('/does-not-exist');
    expect(screen.getByRole('heading', { name: '未找到页面' })).toBeInTheDocument();
  });
});
