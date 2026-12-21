import { describe, expect, it } from 'vitest';
import { resolveAppConfig } from '@/config/env';

describe('resolveAppConfig', () => {
  it('defaults safely to development with external integrations disabled', () => {
    const config = resolveAppConfig({});
    expect(config.env).toBe('development');
    expect(config.defaultLocale).toBe('zh-CN');
    expect(config.features.aerisAuth).toBe(false);
    expect(config.features.cloudSave).toBe(false);
    expect(config.features.telemetry).toBe(false);
    expect(config.endpoints.aerisAuthBaseUrl).toBeNull();
    expect(config.endpoints.saveApiBaseUrl).toBeNull();
    expect(config.endpoints.telemetryEndpoint).toBeNull();
  });

  it('keeps feature flags disabled if flag is true without an endpoint URL', () => {
    const config = resolveAppConfig({
      VITE_APP_ENV: 'production',
      VITE_ENABLE_AERIS_AUTH: 'true',
      VITE_ENABLE_CLOUD_SAVE: 'true',
      VITE_ENABLE_TELEMETRY: 'true',
    });
    expect(config.env).toBe('production');
    expect(config.features.aerisAuth).toBe(false);
    expect(config.features.cloudSave).toBe(false);
    expect(config.features.telemetry).toBe(false);
  });

  it('supports preview mode and en-US default locale', () => {
    const config = resolveAppConfig({
      VITE_APP_ENV: 'preview',
      VITE_APP_ORIGIN: 'https://game-thewyj-uk.pages.dev',
      VITE_DEFAULT_LOCALE: 'en-US',
    });
    expect(config.env).toBe('preview');
    expect(config.appOrigin).toBe('https://game-thewyj-uk.pages.dev');
    expect(config.defaultLocale).toBe('en-US');
  });
});
