import { useContext } from 'react';
import { TelemetryContext, type TelemetryContextValue } from './TelemetryContext';

const FALLBACK_TELEMETRY: TelemetryContextValue = {
  isConfigured: false,
  optedOut: true,
  setOptedOut: () => {},
  track: () => {},
  markCaseStart: () => {},
  elapsedSinceCaseStartMs: () => undefined,
};

export function useTelemetry(): TelemetryContextValue {
  return useContext(TelemetryContext) ?? FALLBACK_TELEMETRY;
}
