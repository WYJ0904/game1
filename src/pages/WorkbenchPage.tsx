import { useLocation } from 'react-router-dom';
import { InvestigationWorkbench } from '@/components/workbench/InvestigationWorkbench';
import { useWorkbenchSession } from '@/modules/workbench';

interface WorkbenchRouteState {
  readonly selectItemId?: string;
}

/**
 * Formal player route for Case 001 investigation workbench.
 * Uses only CASE_001_CONTENT_PACK and createInitialCaseProgress via WorkbenchProvider.
 * Exposes zero test-unlock controls or mock fixtures.
 */
export function WorkbenchPage() {
  const { pack, state, setState } = useWorkbenchSession();
  const location = useLocation();
  const routeState = (location.state ?? null) as WorkbenchRouteState | null;

  return (
    <InvestigationWorkbench
      pack={pack}
      state={state}
      onStateChange={setState}
      initialSelectedItemId={routeState?.selectItemId}
    />
  );
}
