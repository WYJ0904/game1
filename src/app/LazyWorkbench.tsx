import { Suspense, lazy, useState, type ComponentType } from 'react';
import { useI18n } from '@/modules/i18n';
import { RouteErrorBoundary } from './ErrorBoundary';

export type WorkbenchLoader = () => Promise<{ default: ComponentType }>;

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

/**
 * Wraps React.lazy so a rejected dynamic import does not permanently lock the
 * route into an error state when the player clicks Retry after network recovery.
 */
export function RetryableLazyWorkbench({ loader }: { readonly loader: WorkbenchLoader }) {
  const [attempt, setAttempt] = useState(0);
  const [LazyComponent, setLazyComponent] = useState(() => lazy(loader));

  const handleRetry = () => {
    setAttempt((n) => n + 1);
    setLazyComponent(() => lazy(loader));
  };

  return (
    <RouteErrorBoundary key={attempt} onRetry={handleRetry}>
      <Suspense fallback={<WorkbenchLoadingFallback />}>
        <LazyComponent />
      </Suspense>
    </RouteErrorBoundary>
  );
}
