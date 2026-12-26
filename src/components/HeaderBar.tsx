import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { resolvePublicAssetUrl } from '@/app/assetUrl';
import { AudioControl } from '@/components/audio/AudioControl';
import { useAuth } from '@/modules/auth';
import { useI18n } from '@/modules/i18n';
import { useTelemetry } from '@/modules/telemetry';

export interface HeaderBarProps {
  readonly syncLabel?: string | null;
}

export function HeaderBar({ syncLabel }: HeaderBarProps = {}) {
  const { locale, messages, toggleLocale } = useI18n();
  const isZh = locale === 'zh-CN';
  const { session, openAuthModal, signOut } = useAuth();
  const { track } = useTelemetry();
  const { pathname } = useLocation();
  const isHome = pathname === '/';
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const headerClass = [
    'app-header',
    isHome ? 'is-overlay' : '',
    scrolled ? 'is-scrolled' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const handleOpenAuth = (mode: 'sign_in' | 'register') => {
    track({
      name: 'auth_entry',
      actionKind: mode === 'register' ? 'register_click' : 'signin_click',
    });
    openAuthModal(mode);
  };

  return (
    <header className={headerClass}>
      <div className="app-header-inner">
        <Link to="/" className="brand-link">
          <img
            src={resolvePublicAssetUrl('/favicon.svg')}
            alt=""
            className="brand-mark"
            width={24}
            height={24}
          />
          <span className="brand-title">{messages.brandTitle}</span>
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
          {session.status === 'authenticated' ? (
            <div className="header-auth-controls" data-testid="auth-authenticated-bar">
              <span className="header-sync-hint">
                {syncLabel ?? (isZh ? '已登录' : 'Signed in')}
              </span>
              <button
                type="button"
                className="locale-toggle"
                data-testid="auth-signout-btn"
                onClick={() => void signOut()}
              >
                {isZh ? '退出' : 'Sign out'}
              </button>
            </div>
          ) : (
            <div className="header-auth-controls">
              <span className="header-meta-label">{messages.authGuestLabel}</span>
              <button
                type="button"
                className="locale-toggle"
                data-testid="auth-signin-btn"
                onClick={() => handleOpenAuth('sign_in')}
              >
                {isZh ? '登录' : 'Sign in'}
              </button>
            </div>
          )}

          <AudioControl />

          <button
            type="button"
            className="locale-toggle"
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
