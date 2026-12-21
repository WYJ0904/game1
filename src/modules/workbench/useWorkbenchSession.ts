import { useContext } from 'react';
import { WorkbenchContext, type WorkbenchContextValue } from './WorkbenchContext';

export function useWorkbenchSession(): WorkbenchContextValue {
  const ctx = useContext(WorkbenchContext);
  if (!ctx) {
    throw new Error('useWorkbenchSession must be used inside <WorkbenchProvider>.');
  }
  return ctx;
}
