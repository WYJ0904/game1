/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_APP_ENV?: string;
  readonly VITE_APP_ORIGIN?: string;
  readonly VITE_DEFAULT_LOCALE?: string;
  readonly VITE_ENABLE_AERIS_AUTH?: string;
  readonly VITE_ENABLE_CLOUD_SAVE?: string;
  readonly VITE_ENABLE_TELEMETRY?: string;
  readonly VITE_AERIS_AUTH_BASE_URL?: string;
  readonly VITE_SAVE_API_BASE_URL?: string;
  readonly VITE_TELEMETRY_ENDPOINT?: string;
  readonly VITE_ROUTER_MODE?: 'browser' | 'hash';
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
