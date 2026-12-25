import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { resolvePublicAssetUrl } from '@/app/assetUrl';
import { useI18n } from '@/modules/i18n';

export function HeaderBar() {
  const { messages, toggleLocale } = useI18n();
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
          <span className="header-meta-label">{messages.authGuestLabel}</span>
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
