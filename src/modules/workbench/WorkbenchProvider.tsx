import { useMemo, useState, type ReactNode } from 'react';
import { CASE_001_CONTENT_PACK } from '@/content';
import type { CaseContentPack, CaseProgressState } from '@/content';
import { createInitialWorkbenchState } from './state';
import type { InvestigationWorkbenchState } from './types';
import { WorkbenchContext } from './WorkbenchContext';

export interface WorkbenchProviderProps {
  readonly children: ReactNode;
  readonly pack?: CaseContentPack;
  readonly initialProgress?: CaseProgressState;
}

/**
 * In-memory session provider for the formal investigation workbench.
 * Strictly avoids localStorage, cookies, or account persistence (Task 16 boundary).
 * Preserves state across route switches and live zh-CN / en-US locale toggling.
 */
export function WorkbenchProvider({
  children,
  pack = CASE_001_CONTENT_PACK,
  initialProgress,
}: WorkbenchProviderProps) {
  const [state, setState] = useState<InvestigationWorkbenchState>(() =>
    createInitialWorkbenchState(pack, initialProgress),
  );

  const value = useMemo(() => ({ pack, state, setState }), [pack, state]);

  return <WorkbenchContext.Provider value={value}>{children}</WorkbenchContext.Provider>;
}
