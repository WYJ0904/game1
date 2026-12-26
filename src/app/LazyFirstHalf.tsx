import { lazy, Suspense } from 'react';

const FirstHalfLazy = lazy(() => import('@/pages/FirstHalfPage'));

export function LazyFirstHalfPage() {
  return (
    <Suspense fallback={<div className="route-loading" />}>
      <FirstHalfLazy />
    </Suspense>
  );
}
