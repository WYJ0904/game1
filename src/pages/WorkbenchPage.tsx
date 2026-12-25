import { useCallback, useEffect, useRef, useState, type SetStateAction } from 'react';
import { useLocation } from 'react-router-dom';
import { useWorkbenchSessionSlot } from '@/app/WorkbenchSessionSlot';
import { InvestigationExperience } from '@/components/investigation/InvestigationExperience';
import { CASE_001_CONTENT_PACK } from '@/content';
import {
  createInitialInvestigationUxState,
  type InvestigationUxState,
} from '@/modules/investigation';
import {
  createInitialWorkbenchState,
  dismissOpening,
  skipWorkbenchTutorial,
  type InvestigationWorkbenchState,
} from '@/modules/workbench';
import '@/styles/investigation.css';

interface WorkbenchRouteState {
  readonly selectItemId?: string;
  readonly skipOpening?: boolean;
}

/**
 * Formal player route for Case 001 investigation workbench (Task 21-A unified UX).
 * Lazily mounted so the public homepage does not download CASE_001_CONTENT_PACK
 * or workbench components. Persists in-memory guest state across / and /workbench
 * via WorkbenchSessionSlotContext (no localStorage, no network).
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
      return skipOpening ? skipWorkbenchTutorial(dismissOpening(initial)) : initial;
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
  useEffect(() => {
    if (!slotSetState) return;
    const isFreshSkip = skipOpening && appliedSkipKeyRef.current !== location.key;
    if (isFreshSkip) {
      appliedSkipKeyRef.current = location.key;
    }
    slotSetState((prev: unknown) => {
      if (prev === null) {
        const seeded = createInitialWorkbenchState(CASE_001_CONTENT_PACK);
        return isFreshSkip ? skipWorkbenchTutorial(dismissOpening(seeded)) : seeded;
      }
      if (isFreshSkip) {
        return skipWorkbenchTutorial(dismissOpening(prev as InvestigationWorkbenchState));
      }
      return prev;
    });
  }, [location.key, skipOpening, slotSetState]);

  const [localFallbackUx, setLocalFallbackUx] = useState<InvestigationUxState>(() =>
    createInitialInvestigationUxState(),
  );
  const uxState =
    slot && slot.uxState !== null && slot.uxState !== undefined
      ? (slot.uxState as InvestigationUxState)
      : localFallbackUx;
  const slotSetUxState = slot?.setUxState;
  const setUxState = useCallback<React.Dispatch<SetStateAction<InvestigationUxState>>>(
    (updater) => {
      if (slotSetUxState) {
        slotSetUxState((prev: unknown) => {
          const current =
            prev !== null && prev !== undefined
              ? (prev as InvestigationUxState)
              : createInitialInvestigationUxState();
          return typeof updater === 'function' ? updater(current) : updater;
        });
      } else {
        setLocalFallbackUx(updater);
      }
    },
    [slotSetUxState],
  );

  return (
    <InvestigationExperience
      pack={CASE_001_CONTENT_PACK}
      state={state}
      onStateChange={setState}
      initialSelectedItemId={routeState?.selectItemId}
      uxState={uxState}
      onUxStateChange={setUxState}
    />
  );
}

export default WorkbenchPage;
