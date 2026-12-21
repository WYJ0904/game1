import type { AnonymousTelemetryEvent, TelemetryAdapter } from './types';

/**
 * Task 01 no-op telemetry adapter.
 * Telemetry failures or disabled states MUST never interrupt gameplay.
 */
export function createNoOpTelemetryAdapter(): TelemetryAdapter {
  return {
    isConfigured: false,
    track(_event: AnonymousTelemetryEvent): void {
      // Intentionally no-op until Task 21 privacy-reviewed endpoint is connected.
    },
  };
}
