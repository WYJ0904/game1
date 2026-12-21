import { Outlet } from 'react-router-dom';
import { FooterNotice } from '@/components/FooterNotice';
import { HeaderBar } from '@/components/HeaderBar';
import { useI18n } from '@/modules/i18n';

export function WorkbenchShell() {
  const { messages } = useI18n();

  return (
    <>
      <a href="#main-content" className="skip-link">
        {messages.skipToMain}
      </a>
      <HeaderBar />
      <main id="main-content" className="app-main" tabIndex={-1}>
        <Outlet />
      </main>
      <FooterNotice />
    </>
  );
}
