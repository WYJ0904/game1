import { Suspense, lazy } from 'react';
import { RouterProvider, createBrowserRouter, type RouteObject } from 'react-router-dom';
import { appConfig } from '@/config/env';
import { I18nProvider, useI18n } from '@/modules/i18n';
import { HomePage } from '@/pages/HomePage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { ErrorBoundary } from './ErrorBoundary';
import { WorkbenchShell } from './WorkbenchShell';

const LazyWorkbenchPage = lazy(() => import('@/pages/WorkbenchPage'));

function WorkbenchLoadingFallback() {
  const { locale } = useI18n();
  return (
    <section
      className="minimal-state-view"
      role="status"
      aria-live="polite"
      data-testid="workbench-loading"
    >
      <p>{locale === 'zh-CN' ? '正在调取案卷……' : 'Loading case dossier…'}</p>
    </section>
  );
}

const lazyRoutes: RouteObject[] = [
  {
    path: '/',
    element: <WorkbenchShell />,
    children: [
      { index: true, element: <HomePage /> },
      {
        path: 'workbench',
        element: (
          <Suspense fallback={<WorkbenchLoadingFallback />}>
            <LazyWorkbenchPage />
          </Suspense>
        ),
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];

function resolveRouterBasename(): string | undefined {
  const base = import.meta.env.BASE_URL;
  if (!base || base === '/' || base === './' || base === '.') {
    return undefined;
  }
  return base.endsWith('/') ? base.slice(0, -1) : base;
}

const router = createBrowserRouter(lazyRoutes, {
  basename: resolveRouterBasename(),
});

export function App() {
  return (
    <I18nProvider defaultLocale={appConfig.defaultLocale}>
      <ErrorBoundary>
        <RouterProvider router={router} />
      </ErrorBoundary>
    </I18nProvider>
  );
}
