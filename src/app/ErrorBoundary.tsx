import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '@/modules/i18n';

interface ErrorBoundaryState {
  hasError: boolean;
}

function OuterErrorFallback({ onRetry }: { readonly onRetry: () => void }) {
  const { messages, locale } = useI18n();
  return (
    <main className="app-main">
      <section
        className="minimal-state-view"
        role="alert"
        data-testid="outer-error-fallback"
      >
        <h1>{messages.errorBoundaryTitle}</h1>
        <p>{messages.errorBoundaryBody}</p>
        <div className="cinema-actions">
          <button
            type="button"
            className="btn-cta"
            onClick={() => {
              onRetry();
              window.location.reload();
            }}
          >
            {locale === 'zh-CN' ? '重新加载页面' : 'Reload page'}
          </button>
          <a href="./" className="btn-text is-bright">
            {messages.errorBoundaryRetry}
          </a>
        </div>
      </section>
    </main>
  );
}

function RouteErrorFallback({ onRetry }: { readonly onRetry: () => void }) {
  const { messages, locale } = useI18n();
  return (
    <section
      className="minimal-state-view"
      role="alert"
      data-testid="route-error-fallback"
    >
      <h1>{messages.errorBoundaryTitle}</h1>
      <p>{messages.errorBoundaryBody}</p>
      <div className="cinema-actions">
        <button
          type="button"
          className="btn-cta"
          data-testid="route-error-retry-btn"
          onClick={onRetry}
        >
          {locale === 'zh-CN' ? '重试加载' : 'Retry loading'}
        </button>
        <Link to="/" className="btn-text is-bright" onClick={onRetry}>
          {messages.errorBoundaryRetry}
        </Link>
      </div>
    </section>
  );
}

/**
 * Top-level boundary outside RouterProvider.
 * Must NEVER render React Router <Link> components here.
 */
export class ErrorBoundary extends Component<
  { readonly children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Error details intentionally kept out of external telemetry.
  }

  private handleReset = (): void => {
    this.setState({ hasError: false });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return <OuterErrorFallback onRetry={this.handleReset} />;
    }
    return this.props.children;
  }
}

/**
 * Router-aware boundary for lazy-loaded route chunks (e.g. WorkbenchPage).
 * Safely renders <Link to="/"> and allows in-place retry without crashing on router context.
 */
export class RouteErrorBoundary extends Component<
  { readonly children: ReactNode; readonly onRetry?: () => void },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Error details intentionally kept out of external telemetry.
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false });
    this.props.onRetry?.();
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return <RouteErrorFallback onRetry={this.handleRetry} />;
    }
    return this.props.children;
  }
}
