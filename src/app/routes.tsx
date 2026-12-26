import type { RouteObject } from 'react-router-dom';
import { WorkbenchShell } from './WorkbenchShell';
import { HomePage } from '@/pages/HomePage';
import { ClassicWorkbenchPage } from '@/pages/ClassicWorkbenchPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

export const appRoutes: RouteObject[] = [
  {
    path: '/',
    element: <WorkbenchShell />,
    children: [
      { index: true, element: <HomePage classicOnly /> },
      { path: 'workbench', element: <ClassicWorkbenchPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
