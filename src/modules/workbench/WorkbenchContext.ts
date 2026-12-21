import { createContext } from 'react';
import type { CaseContentPack } from '@/content';
import type { InvestigationWorkbenchState } from './types';

export interface WorkbenchContextValue {
  readonly pack: CaseContentPack;
  readonly state: InvestigationWorkbenchState;
  readonly setState: React.Dispatch<React.SetStateAction<InvestigationWorkbenchState>>;
}

export const WorkbenchContext = createContext<WorkbenchContextValue | null>(null);
