import {
  createBrowserRouter,
  createHashRouter,
  type RouteObject,
} from 'react-router-dom';
import { HomePage } from '@/pages/HomePage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { LazyFirstHalfPage } from './LazyFirstHalf';
import { LazyPrototypePage } from './LazyPrototype';
import { RetryableLazyWorkbench, type WorkbenchLoader } from './LazyWorkbench';
import {
  resolveRouterBasename,
  resolveRouterMode,
  type RouterResolutionInput,
} from './routerMode';
import { WorkbenchShell } from './WorkbenchShell';

const defaultWorkbenchLoader: WorkbenchLoader = () => import('@/pages/WorkbenchPage');

export function createAppRoutes(
  workbenchLoader: WorkbenchLoader = defaultWorkbenchLoader,
): RouteObject[] {
  return [
    {
      path: '/forensics',
      hydrateFallbackElement: <div className="route-loading" />,
      lazy: () => import('@/pages/forensics/ForensicsPage'),
    },
    {
      path: '/',
      element: <WorkbenchShell />,
      children: [
        { index: true, element: <HomePage /> },
        {
          path: 'workbench',
          element: <RetryableLazyWorkbench loader={workbenchLoader} />,
        },
        {
          path: 'play',
          element: <LazyFirstHalfPage />,
        },
        {
          path: 'prototype',
          element: <LazyPrototypePage />,
        },
        { path: '*', element: <NotFoundPage /> },
      ],
    },
  ];
}

export function createAppRouter(
  input: RouterResolutionInput = {
    baseUrl: import.meta.env.BASE_URL,
    pathname: typeof window !== 'undefined' ? window.location.pathname : '/',
    protocol: typeof window !== 'undefined' ? window.location.protocol : 'https:',
    explicitMode: import.meta.env.VITE_ROUTER_MODE,
  },
  workbenchLoader: WorkbenchLoader = defaultWorkbenchLoader,
) {
  const routes = createAppRoutes(workbenchLoader);
  const mode = resolveRouterMode(input);
  if (mode === 'hash') {
    return createHashRouter(routes);
  }
  return createBrowserRouter(routes, {
    basename: resolveRouterBasename(input.baseUrl),
  });
}
