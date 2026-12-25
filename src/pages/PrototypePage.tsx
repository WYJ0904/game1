import { useCallback, useState, type SetStateAction } from 'react';
import { useWorkbenchSessionSlot } from '@/app/WorkbenchSessionSlot';
import { StageOneInvestigationPrototype } from '@/components/prototype/StageOneInvestigationPrototype';
import { CASE_001_CONTENT_PACK } from '@/content';
import {
  createInitialWorkbenchState,
  dismissOpening,
  type InvestigationWorkbenchState,
} from '@/modules/workbench';
import '@/styles/prototype.css';

/**
 * Task 21-A Stage 1 playable desktop UX prototype route (/prototype).
 * Shares the exact same Case 001 content pack, deduction engine, and in-memory
 * guest session slot as /workbench without modifying any existing /workbench code.
 */
export function PrototypePage() {
  const slot = useWorkbenchSessionSlot();
  const [localFallbackState, setLocalFallbackState] =
    useState<InvestigationWorkbenchState>(() =>
      dismissOpening(createInitialWorkbenchState(CASE_001_CONTENT_PACK)),
    );

  const state =
    slot && slot.state !== null
      ? dismissOpening(slot.state as InvestigationWorkbenchState)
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
              ? dismissOpening(prev as InvestigationWorkbenchState)
              : dismissOpening(createInitialWorkbenchState(CASE_001_CONTENT_PACK));
          return typeof updater === 'function' ? updater(current) : updater;
        });
      } else {
        setLocalFallbackState(updater);
      }
    },
    [slotSetState],
  );

  return (
    <StageOneInvestigationPrototype
      pack={CASE_001_CONTENT_PACK}
      state={state}
      onStateChange={setState}
    />
  );
}

export default PrototypePage;
