import { Outlet, useLocation } from 'react-router-dom';
import { FooterNotice } from '@/components/FooterNotice';
import { HeaderBar } from '@/components/HeaderBar';
import { useI18n } from '@/modules/i18n';

export function WorkbenchShell() {
  const { messages } = useI18n();
  const { pathname } = useLocation();
  const isHome = pathname === '/';

  return (
    <>
      <a href="#main-content" className="skip-link">
        {messages.skipToMain}
      </a>
      <HeaderBar />
      <main
        id="main-content"
        className={`app-main${isHome ? '' : ' app-main--inset'}`}
        tabIndex={-1}
      >
        <Outlet />
      </main>
      <FooterNotice />
    </>
  );
}
