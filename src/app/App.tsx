import { useMemo } from 'react';
import { RouterProvider } from 'react-router-dom';
import { appConfig } from '@/config/env';
import { AudioProvider } from '@/modules/audio';
import {
  AuthProvider,
  createAerisAuthStub,
  createHttpAerisAuthAdapter,
} from '@/modules/auth';
import { I18nProvider } from '@/modules/i18n';
import {
  TelemetryProvider,
  createHttpTelemetryAdapter,
  createNoOpTelemetryAdapter,
} from '@/modules/telemetry';
import { ErrorBoundary } from './ErrorBoundary';
import { createAppRouter } from './router';

const router = createAppRouter();

export function App() {
  const authAdapter = useMemo(() => {
    if (appConfig.features.aerisAuth && appConfig.endpoints.aerisAuthBaseUrl) {
      return createHttpAerisAuthAdapter({
        baseUrl:
          appConfig.endpoints.aerisAuthBaseUrl === 'same-origin'
            ? ''
            : appConfig.endpoints.aerisAuthBaseUrl,
      });
    }
    return createAerisAuthStub();
  }, []);

  const telemetryAdapter = useMemo(() => {
    if (appConfig.features.telemetry && appConfig.endpoints.telemetryEndpoint) {
      return createHttpTelemetryAdapter({
        endpoint: appConfig.endpoints.telemetryEndpoint,
        isTest: appConfig.env !== 'production',
      });
    }
    return createNoOpTelemetryAdapter();
  }, []);

  return (
    <I18nProvider defaultLocale={appConfig.defaultLocale}>
      <AudioProvider>
        <TelemetryProvider adapter={telemetryAdapter}>
          <AuthProvider adapter={authAdapter}>
            <ErrorBoundary>
              <RouterProvider router={router} />
            </ErrorBoundary>
          </AuthProvider>
        </TelemetryProvider>
      </AudioProvider>
    </I18nProvider>
  );
}
