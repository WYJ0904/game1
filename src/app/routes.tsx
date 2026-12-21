import type { RouteObject } from 'react-router-dom';
import { WorkbenchShell } from './WorkbenchShell';
import { HomePage } from '@/pages/HomePage';
import { WorkbenchPage } from '@/pages/WorkbenchPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

export const appRoutes: RouteObject[] = [
  {
    path: '/',
    element: <WorkbenchShell />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'workbench', element: <WorkbenchPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
