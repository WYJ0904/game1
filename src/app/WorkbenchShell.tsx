import { useCallback, useMemo, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { FooterNotice } from '@/components/FooterNotice';
import { HeaderBar } from '@/components/HeaderBar';
import { useI18n } from '@/modules/i18n';
import {
  WorkbenchSessionSlotContext,
  type WorkbenchSessionSlot,
} from './WorkbenchSessionSlot';

export function WorkbenchShell() {
  const { messages } = useI18n();
  const { pathname } = useLocation();
  const isHome = pathname === '/';
  const [sessionState, setSessionState] = useState<unknown>(null);
  const [uxState, setUxState] = useState<unknown>(null);

  const handleSetState = useCallback((updater: unknown) => {
    if (typeof updater === 'function') {
      setSessionState((prev: unknown) => (updater as (p: unknown) => unknown)(prev));
    } else {
      setSessionState(updater);
    }
  }, []);

  const handleSetUxState = useCallback((updater: unknown) => {
    if (typeof updater === 'function') {
      setUxState((prev: unknown) => (updater as (p: unknown) => unknown)(prev));
    } else {
      setUxState(updater);
    }
  }, []);

  const slot = useMemo<WorkbenchSessionSlot>(
    () => ({
      state: sessionState,
      setState: handleSetState,
      uxState,
      setUxState: handleSetUxState,
    }),
    [sessionState, handleSetState, uxState, handleSetUxState],
  );

  return (
    <WorkbenchSessionSlotContext.Provider value={slot}>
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
    </WorkbenchSessionSlotContext.Provider>
  );
}
