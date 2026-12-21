import { RouterProvider, createBrowserRouter } from 'react-router-dom';
import { appConfig } from '@/config/env';
import { I18nProvider } from '@/modules/i18n';
import { ErrorBoundary } from './ErrorBoundary';
import { appRoutes } from './routes';

const router = createBrowserRouter(appRoutes);

export function App() {
  return (
    <I18nProvider defaultLocale={appConfig.defaultLocale}>
      <ErrorBoundary>
        <RouterProvider router={router} />
      </ErrorBoundary>
    </I18nProvider>
  );
}
