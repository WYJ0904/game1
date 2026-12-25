import { lazy, Suspense } from 'react';

const PrototypeLazy = lazy(() => import('@/pages/PrototypePage'));

export function LazyPrototypePage() {
  return (
    <Suspense fallback={<div className="route-loading" />}>
      <PrototypeLazy />
    </Suspense>
  );
}
