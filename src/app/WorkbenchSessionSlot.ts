import { createContext, useContext } from 'react';

/**
 * Zero-dependency in-memory session slot kept above routes so navigating
 * between / and /workbench preserves workbench progress without eagerly
 * bundling CASE_001_CONTENT_PACK on the homepage.
 */
export interface WorkbenchSessionSlot {
  readonly state: unknown;
  readonly setState: (updater: unknown) => void;
  readonly uxState?: unknown;
  readonly setUxState?: (updater: unknown) => void;
}

export const WorkbenchSessionSlotContext = createContext<WorkbenchSessionSlot | null>(
  null,
);

export function useWorkbenchSessionSlot(): WorkbenchSessionSlot | null {
  return useContext(WorkbenchSessionSlotContext);
}
