import { Link, NavLink } from 'react-router-dom';
import { useI18n } from '@/modules/i18n';
import { StatusBadge } from './StatusBadge';

export function HeaderBar() {
  const { messages, toggleLocale } = useI18n();

  return (
    <header className="app-header">
      <div className="app-header-inner">
        <Link to="/" className="brand-link">
          <img src="/favicon.svg" alt="" className="brand-mark" width={30} height={30} />
          <span className="brand-text">
            <span className="brand-title">{messages.brandTitle}</span>
            <span className="brand-subtitle">{messages.brandSubtitle}</span>
          </span>
        </Link>

        <nav className="header-nav" aria-label="Primary">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          >
            {messages.navHome}
          </NavLink>
          <NavLink
            to="/workbench"
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          >
            {messages.navWorkbench}
          </NavLink>
        </nav>

        <div className="header-actions">
          <StatusBadge tone="evidence" className="header-badge-desktop">
            {messages.envBadgeDemo}
          </StatusBadge>
          <StatusBadge tone="info" className="header-badge-desktop">
            {messages.authGuestLabel}
          </StatusBadge>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={toggleLocale}
            aria-label={messages.localeToggleLabel}
          >
            {messages.localeSwitchTo}
          </button>
        </div>
      </div>
    </header>
  );
}
