import { createContext } from 'react';
import type { AnonymousTelemetryEvent } from './types';

export interface TelemetryContextValue {
  readonly isConfigured: boolean;
  readonly optedOut: boolean;
  readonly setOptedOut: (value: boolean) => void;
  readonly track: (event: Omit<AnonymousTelemetryEvent, 'timestamp'>) => void;
  readonly markCaseStart: () => void;
  readonly elapsedSinceCaseStartMs: () => number | undefined;
}

export const TelemetryContext = createContext<TelemetryContextValue | null>(null);
