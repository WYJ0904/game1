import { useCallback, useEffect, useState, type SetStateAction } from 'react';
import { useWorkbenchSessionSlot } from '@/app/WorkbenchSessionSlot';
import { FirstHalfGameContainer } from '@/components/firstHalf/FirstHalfGameContainer';
import { CASE_001_CONTENT_PACK } from '@/content';
import {
  createInitialWorkbenchState,
  type InvestigationWorkbenchState,
} from '@/modules/workbench';
import '@/styles/investigation.css';
import '@/styles/verticalSlice.css';
import '@/styles/firstHalf.css';

/**
 * Official First-Half Game Route (/play).
 * Shares live in-memory session state with /workbench via WorkbenchSessionSlotContext
 * (zero localStorage for guests, zero backend required).
 */
export function FirstHalfPage() {
  const slot = useWorkbenchSessionSlot();

  const [localFallbackState, setLocalFallbackState] =
    useState<InvestigationWorkbenchState>(() =>
      createInitialWorkbenchState(CASE_001_CONTENT_PACK),
    );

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
    slotSetState((prev: unknown) =>
      prev === null ? createInitialWorkbenchState(CASE_001_CONTENT_PACK) : prev,
    );
  }, [slotSetState]);

  return (
    <FirstHalfGameContainer
      pack={CASE_001_CONTENT_PACK}
      state={state}
      onStateChange={setState}
    />
  );
}

export default FirstHalfPage;
