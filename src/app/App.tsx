import { RouterProvider } from 'react-router-dom';
import { appConfig } from '@/config/env';
import { I18nProvider } from '@/modules/i18n';
import { ErrorBoundary } from './ErrorBoundary';
import { createAppRouter } from './router';

const router = createAppRouter();

export function App() {
  return (
    <I18nProvider defaultLocale={appConfig.defaultLocale}>
      <ErrorBoundary>
        <RouterProvider router={router} />
      </ErrorBoundary>
    </I18nProvider>
  );
}
