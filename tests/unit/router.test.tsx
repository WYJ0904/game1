import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from '@/app/ErrorBoundary';
import { createAppRoutes } from '@/app/router';
import {
  isRelativeBaseUrl,
  resolveRouterBasename,
  resolveRouterMode,
} from '@/app/routerMode';
import { I18nProvider } from '@/modules/i18n';

describe('Task 20-A — Embedded container router mode & basename resolution', () => {
  it('uses browser routing for standalone root and explicit subpath deployments', () => {
    expect(resolveRouterMode({ baseUrl: '/', pathname: '/', protocol: 'https:' })).toBe(
      'browser',
    );
    expect(
      resolveRouterMode({ baseUrl: '/', pathname: '/workbench', protocol: 'https:' }),
    ).toBe('browser');
    expect(
      resolveRouterMode({
        baseUrl: '/case/',
        pathname: '/case/workbench',
        protocol: 'https:',
      }),
    ).toBe('browser');
    expect(resolveRouterBasename('/')).toBeUndefined();
    expect(resolveRouterBasename('/case/')).toBe('/case');
  });

  it('uses hash routing for relative bases, file://, and direct index.html entries', () => {
    expect(isRelativeBaseUrl('./')).toBe(true);
    expect(isRelativeBaseUrl('.')).toBe(true);
    expect(isRelativeBaseUrl('')).toBe(true);
    expect(isRelativeBaseUrl('/')).toBe(false);

    expect(resolveRouterMode({ baseUrl: './', pathname: '/', protocol: 'http:' })).toBe(
      'hash',
    );
    expect(
      resolveRouterMode({
        baseUrl: './',
        pathname: '/sub/app/index.html',
        protocol: 'https:',
      }),
    ).toBe('hash');
    expect(
      resolveRouterMode({
        baseUrl: '/',
        pathname: '/index.html',
        protocol: 'https:',
      }),
    ).toBe('hash');
    expect(
      resolveRouterMode({
        baseUrl: '/',
        pathname: '/preview/index.html',
        protocol: 'http:',
      }),
    ).toBe('hash');
    expect(
      resolveRouterMode({
        baseUrl: '/',
        pathname: '/C:/dist/index.html',
        protocol: 'file:',
      }),
    ).toBe('hash');
    expect(resolveRouterBasename('./')).toBeUndefined();
    expect(resolveRouterBasename('.')).toBeUndefined();
  });

  it('honors explicit VITE_ROUTER_MODE override when provided', () => {
    expect(
      resolveRouterMode({
        baseUrl: '/',
        pathname: '/',
        protocol: 'https:',
        explicitMode: 'hash',
      }),
    ).toBe('hash');
    expect(
      resolveRouterMode({
        baseUrl: './',
        pathname: '/index.html',
        protocol: 'http:',
        explicitMode: 'browser',
      }),
    ).toBe('browser');
  });
});

describe('Task 20-A — Production lazy routes & recovery boundaries', () => {
  it('loads the lazy WorkbenchPage route cleanly and preserves state across home roundtrip & locale toggle', async () => {
    const user = userEvent.setup();
    const router = createMemoryRouter(createAppRoutes(), { initialEntries: ['/'] });

    render(
      <I18nProvider defaultLocale="zh-CN">
        <ErrorBoundary>
          <RouterProvider router={router} />
        </ErrorBoundary>
      </I18nProvider>,
    );

    expect(screen.getByRole('heading', { name: /裂痕档案/ })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: /进入调查|开始调查/ }));

    await waitFor(
      () => {
        expect(screen.getByTestId('opening-skip-btn')).toBeInTheDocument();
      },
      { timeout: 10000 },
    );
    await user.click(screen.getByTestId('opening-skip-btn'));
    if (screen.queryByTestId('tutorial-skip-btn')) {
      await user.click(screen.getByTestId('tutorial-skip-btn'));
    }

    // Open CCTV lead, extract neutral observation clue, dock E03-A, roundtrip home + toggle locale
    await user.click(screen.getByTestId('inv-lead-E03-A'));
    await user.click(screen.getByTestId('clue-opt-cctv-obs-hand-wrist'));
    await user.click(screen.getByTestId('extractor-dock-btn-E03-A'));
    expect(
      screen.getByRole('region', { name: /证据比对|Comparison/i }),
    ).toHaveTextContent(/E03-A/);

    await user.click(screen.getByRole('link', { name: '首页' }));
    expect(screen.getByRole('heading', { name: /裂痕档案/ })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /切换语言|Switch/i }));
    await user.click(screen.getByRole('link', { name: /Enter Investigation/i }));

    await waitFor(
      () => {
        expect(
          screen.getByRole('region', { name: /Comparison|证据比对/i }),
        ).toHaveTextContent(/E03-A/);
      },
      { timeout: 10000 },
    );
    expect(screen.queryByTestId('opening-skip-btn')).not.toBeInTheDocument();
  });

  it('recovers from a lazy chunk load failure via router-safe RouteErrorBoundary retry', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup();
    let calls = 0;
    const flakyLoader = async () => {
      calls += 1;
      if (calls === 1) {
        throw new Error('Simulated lazy chunk failure');
      }
      const mod = await import('@/pages/WorkbenchPage');
      return { default: mod.default };
    };

    const router = createMemoryRouter(createAppRoutes(flakyLoader), {
      initialEntries: ['/workbench'],
    });

    render(
      <I18nProvider defaultLocale="zh-CN">
        <ErrorBoundary>
          <RouterProvider router={router} />
        </ErrorBoundary>
      </I18nProvider>,
    );

    await waitFor(
      () => {
        expect(screen.getByTestId('route-error-fallback')).toBeInTheDocument();
      },
      { timeout: 10000 },
    );
    // Outer boundary must NOT crash due to Link outside RouterProvider
    expect(screen.queryByTestId('outer-error-fallback')).not.toBeInTheDocument();

    await user.click(screen.getByTestId('route-error-retry-btn'));

    await waitFor(
      () => {
        expect(screen.getByTestId('opening-skip-btn')).toBeInTheDocument();
      },
      { timeout: 10000 },
    );
    expect(calls).toBe(2);
    consoleErrorSpy.mockRestore();
  });

  it('renders OuterErrorFallback without crashing on router hooks when outside RouterProvider', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    function Boom(): never {
      throw new Error('Simulated fatal error');
    }

    render(
      <I18nProvider defaultLocale="zh-CN">
        <ErrorBoundary>
          <Boom />
        </ErrorBoundary>
      </I18nProvider>,
    );

    expect(screen.getByTestId('outer-error-fallback')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '重新加载页面' })).toBeInTheDocument();
    consoleErrorSpy.mockRestore();
  });
});
