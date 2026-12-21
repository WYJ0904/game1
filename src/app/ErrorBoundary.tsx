import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '@/modules/i18n';

interface ErrorBoundaryState {
  hasError: boolean;
}

function ErrorFallback() {
  const { messages } = useI18n();
  return (
    <main className="app-main">
      <section className="empty-state-card" role="alert">
        <h1>{messages.errorBoundaryTitle}</h1>
        <p>{messages.errorBoundaryBody}</p>
        <Link to="/" className="btn btn-primary">
          {messages.errorBoundaryRetry}
        </Link>
      </section>
    </main>
  );
}

export class ErrorBoundary extends Component<
  { readonly children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Error details intentionally kept out of external telemetry in Task 01.
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return <ErrorFallback />;
    }
    return this.props.children;
  }
}
