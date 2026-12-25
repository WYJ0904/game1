import { useCallback, useEffect, useRef, useState, type SetStateAction } from 'react';
import { useLocation } from 'react-router-dom';
import { useWorkbenchSessionSlot } from '@/app/WorkbenchSessionSlot';
import { InvestigationWorkbench } from '@/components/workbench/InvestigationWorkbench';
import { CASE_001_CONTENT_PACK } from '@/content';
import {
  createInitialWorkbenchState,
  dismissOpening,
  type InvestigationWorkbenchState,
} from '@/modules/workbench';

interface WorkbenchRouteState {
  readonly selectItemId?: string;
  readonly skipOpening?: boolean;
}

/**
 * Formal player route for Case 001 investigation workbench.
 * Lazily mounted so the public homepage does not download CASE_001_CONTENT_PACK
 * or the 27 workbench components. Persists in-memory guest state across / and
 * /workbench via WorkbenchSessionSlotContext (no localStorage, no network).
 */
export function WorkbenchPage() {
  const slot = useWorkbenchSessionSlot();
  const location = useLocation();
  const routeState = (location.state ?? null) as WorkbenchRouteState | null;
  const skipOpening = Boolean(routeState?.skipOpening);
  const appliedSkipKeyRef = useRef<string | null>(null);

  const [localFallbackState, setLocalFallbackState] =
    useState<InvestigationWorkbenchState>(() => {
      const initial = createInitialWorkbenchState(CASE_001_CONTENT_PACK);
      return skipOpening ? dismissOpening(initial) : initial;
    });

  const state =
    slot && slot.state !== null
      ? (slot.state as InvestigationWorkbenchState)
      : localFallbackState;

  const slotSetState = slot?.setState;
  const setState = useCallback<
    React.Dispatch<SetStateAction<InvestigationWorkbenchState>>
  >(
    (updater) => {
      if (slotSetState) {
        slotSetState((prev: unknown) => {
          const current =
            prev !== null
              ? (prev as InvestigationWorkbenchState)
              : createInitialWorkbenchState(CASE_001_CONTENT_PACK);
          return typeof updater === 'function' ? updater(current) : updater;
        });
      } else {
        setLocalFallbackState(updater);
      }
    },
    [slotSetState],
  );

  // Seed parent session slot and consume skipOpening exactly once per navigation key
  // so clicking "Replay Opening" on the same route entry still works normally.
  useEffect(() => {
    if (!slotSetState) return;
    const isFreshSkip = skipOpening && appliedSkipKeyRef.current !== location.key;
    if (isFreshSkip) {
      appliedSkipKeyRef.current = location.key;
    }
    slotSetState((prev: unknown) => {
      if (prev === null) {
        const seeded = createInitialWorkbenchState(CASE_001_CONTENT_PACK);
        return isFreshSkip ? dismissOpening(seeded) : seeded;
      }
      if (isFreshSkip) {
        return dismissOpening(prev as InvestigationWorkbenchState);
      }
      return prev;
    });
  }, [location.key, skipOpening, slotSetState]);

  return (
    <InvestigationWorkbench
      pack={CASE_001_CONTENT_PACK}
      state={state}
      onStateChange={setState}
      initialSelectedItemId={routeState?.selectItemId}
    />
  );
}

export default WorkbenchPage;
