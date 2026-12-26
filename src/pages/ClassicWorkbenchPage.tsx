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
 * Classic 3-column InvestigationWorkbench wrapper preserved strictly for existing
 * module/component regression tests (src/app/routes.tsx). Production /workbench
 * renders the unified Task 21-A InvestigationExperience.
 */
export function ClassicWorkbenchPage() {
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
