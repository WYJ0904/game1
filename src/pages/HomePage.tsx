import { Link } from 'react-router-dom';
import { StatusBadge } from '@/components/StatusBadge';
import { useI18n } from '@/modules/i18n';

export function HomePage() {
  const { messages } = useI18n();

  const boundaries = [
    {
      label: messages.homeBoundaryI18n,
      badge: messages.statusActiveLocal,
      tone: 'success' as const,
    },
    {
      label: messages.homeBoundaryDeduction,
      badge: messages.statusActiveLocal,
      tone: 'success' as const,
    },
    {
      label: messages.homeBoundaryAuth,
      badge: messages.statusUnconfigured,
      tone: 'info' as const,
    },
    {
      label: messages.homeBoundarySave,
      badge: messages.statusGuestMode,
      tone: 'warn' as const,
    },
    {
      label: messages.homeBoundaryTelemetry,
      badge: messages.statusNoOp,
      tone: 'neutral' as const,
    },
  ];

  return (
    <div className="home-layout">
      <section className="hero-panel" aria-labelledby="home-title">
        <p className="hero-kicker">{messages.homeKicker}</p>
        <h1 id="home-title" className="hero-title">
          {messages.homeTitle}
        </h1>
        <p className="hero-subtitle">{messages.brandSubtitle}</p>
        <p className="hero-hook">{messages.homeHook}</p>
        <p className="hero-note">{messages.homeScopeNote}</p>

        <div className="hero-actions">
          <Link to="/workbench" className="btn btn-primary">
            {messages.homeStartAction}
          </Link>
          <button
            type="button"
            className="btn btn-ghost"
            disabled
            aria-describedby="aeris-stub-hint"
          >
            {messages.authGuestLabel}
          </button>
        </div>
        <p id="aeris-stub-hint" className="hero-guest-note">
          {messages.homeGuestNote} {messages.authDisabledHint}.
        </p>
      </section>

      <aside className="boundary-panel" aria-labelledby="boundary-heading">
        <h2 id="boundary-heading" className="panel-heading">
          {messages.homeBoundaryHeading}
        </h2>
        <ul className="boundary-list">
          {boundaries.map((item) => (
            <li key={item.label} className="boundary-item">
              <span>{item.label}</span>
              <StatusBadge tone={item.tone}>{item.badge}</StatusBadge>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
