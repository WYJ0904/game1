import { render, screen } from '@testing-library/react';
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

describe('routes & workbench prototype interactions', () => {
  it('renders spoiler-free home page and navigates to workbench without login', async () => {
    const user = userEvent.setup();
    renderAt('/');

    expect(screen.getByRole('heading', { name: '裂痕档案' })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: '进入工作台原型' }));
    expect(
      screen.getByRole('heading', { name: '最小可操作工作台原型' }),
    ).toBeInTheDocument();
  });

  it('supports version switching, pinning, order-independent deduction, and live locale switch without resetting state', async () => {
    const user = userEvent.setup();
    renderAt('/workbench');

    // Pin REF-01 after switching to v2
    await user.click(screen.getByRole('button', { name: /v2 · 修订补充/ }));
    expect(screen.getByText(/版本化测试/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '固定到比对栏' }));

    // Select REF-02 and pin it (reverse order test)
    await user.click(screen.getByRole('button', { name: /REF-02/ }));
    await user.click(screen.getByRole('button', { name: '固定到比对栏' }));

    // Submit check and expect matched feedback
    await user.click(screen.getByRole('button', { name: '提交比对' }));
    expect(screen.getByText('匹配成功（合成规则）')).toBeInTheDocument();

    // Switch language to English WITHOUT losing pinned items or resolved deduction
    await user.click(screen.getByRole('button', { name: '切换语言' }));
    expect(screen.getByText('Matched (Synthetic Rule)')).toBeInTheDocument();
    expect(screen.getByTestId('pin-slot-0')).toHaveTextContent('REF-01');
    expect(screen.getByTestId('pin-slot-1')).toHaveTextContent('REF-02');
    expect(document.documentElement.lang).toBe('en-US');
  });

  it('renders 404 fallback route cleanly', () => {
    renderAt('/does-not-exist');
    expect(screen.getByRole('heading', { name: '未找到页面' })).toBeInTheDocument();
  });
});
