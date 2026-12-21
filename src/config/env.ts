import type { Locale } from '@/modules/i18n/types';

export type AppEnvironment = 'development' | 'preview' | 'production';

export interface AppConfig {
  readonly env: AppEnvironment;
  readonly appOrigin: string;
  readonly defaultLocale: Locale;
  readonly features: {
    readonly aerisAuth: boolean;
    readonly cloudSave: boolean;
    readonly telemetry: boolean;
  };
  readonly endpoints: {
    readonly aerisAuthBaseUrl: string | null;
    readonly saveApiBaseUrl: string | null;
    readonly telemetryEndpoint: string | null;
  };
}

function parseAppEnv(raw: string | undefined): AppEnvironment {
  if (raw === 'production' || raw === 'preview' || raw === 'development') {
    return raw;
  }
  return 'development';
}

function parseLocale(raw: string | undefined): Locale {
  return raw === 'en-US' ? 'en-US' : 'zh-CN';
}

function parseBoolean(raw: string | undefined): boolean {
  return raw === 'true';
}

function parseOptionalUrl(raw: string | undefined): string | null {
  const trimmed = raw?.trim() ?? '';
  return trimmed.length > 0 ? trimmed : null;
}

export function resolveAppConfig(rawEnv: Partial<ImportMetaEnv>): AppConfig {
  const aerisAuthBaseUrl = parseOptionalUrl(rawEnv.VITE_AERIS_AUTH_BASE_URL);
  const saveApiBaseUrl = parseOptionalUrl(rawEnv.VITE_SAVE_API_BASE_URL);
  const telemetryEndpoint = parseOptionalUrl(rawEnv.VITE_TELEMETRY_ENDPOINT);

  return {
    env: parseAppEnv(rawEnv.VITE_APP_ENV),
    appOrigin: parseOptionalUrl(rawEnv.VITE_APP_ORIGIN) ?? 'http://127.0.0.1:5173',
    defaultLocale: parseLocale(rawEnv.VITE_DEFAULT_LOCALE),
    features: {
      aerisAuth: parseBoolean(rawEnv.VITE_ENABLE_AERIS_AUTH) && aerisAuthBaseUrl !== null,
      cloudSave: parseBoolean(rawEnv.VITE_ENABLE_CLOUD_SAVE) && saveApiBaseUrl !== null,
      telemetry: parseBoolean(rawEnv.VITE_ENABLE_TELEMETRY) && telemetryEndpoint !== null,
    },
    endpoints: {
      aerisAuthBaseUrl,
      saveApiBaseUrl,
      telemetryEndpoint,
    },
  };
}

export const appConfig: AppConfig = resolveAppConfig(import.meta.env);
