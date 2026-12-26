import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { TelemetryContext, type TelemetryContextValue } from './TelemetryContext';
import { createNoOpTelemetryAdapter } from './telemetryService';
import type { AnonymousTelemetryEvent, TelemetryAdapter } from './types';

export interface TelemetryProviderProps {
  readonly adapter?: TelemetryAdapter;
  readonly children: ReactNode;
}

export function TelemetryProvider({ adapter, children }: TelemetryProviderProps) {
  const effectiveAdapter = useMemo<TelemetryAdapter>(
    () => adapter ?? createNoOpTelemetryAdapter(),
    [adapter],
  );
  const [optedOut, setOptedOut] = useState(false);
  const caseStartRef = useRef<number | null>(null);
  const openedRef = useRef(false);

  const track = useCallback(
    (event: Omit<AnonymousTelemetryEvent, 'timestamp'>) => {
      if (optedOut) return;
      try {
        effectiveAdapter.track({
          ...event,
          timestamp: new Date().toISOString(),
        });
      } catch {
        // Never interrupt gameplay.
      }
    },
    [effectiveAdapter, optedOut],
  );

  useEffect(() => {
    if (!openedRef.current) {
      openedRef.current = true;
      track({ name: 'game_open' });
    }
  }, [track]);

  const markCaseStart = useCallback(() => {
    if (caseStartRef.current === null) {
      caseStartRef.current = Date.now();
    }
  }, []);

  const elapsedSinceCaseStartMs = useCallback(() => {
    if (caseStartRef.current === null) return undefined;
    return Math.max(0, Date.now() - caseStartRef.current);
  }, []);

  const value = useMemo<TelemetryContextValue>(
    () => ({
      isConfigured: effectiveAdapter.isConfigured,
      optedOut,
      setOptedOut,
      track,
      markCaseStart,
      elapsedSinceCaseStartMs,
    }),
    [
      effectiveAdapter.isConfigured,
      optedOut,
      track,
      markCaseStart,
      elapsedSinceCaseStartMs,
    ],
  );

  return <TelemetryContext.Provider value={value}>{children}</TelemetryContext.Provider>;
}
