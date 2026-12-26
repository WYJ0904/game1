import { useState } from 'react';
import { CASE_001_CONTENT_PACK as pack } from '@/content/case001';
import { evaluateCaseTriggerCitations } from '@/content/engine';
import { createInitialWorkbenchState } from '@/modules/workbench/state';
import { ForensicChapter } from './ForensicChapter';

// Sandbox only. No production module imports this route or its fixture.
function trial() {
  let state = createInitialWorkbenchState(pack);
  for (const [first, second, version = 'v1'] of [
    ['E03-A', 'E03-B'],
    ['E03-C', 'E04-B'],
    ['E05-A', 'E02-B'],
    ['E06-B', 'E02-B'],
    ['E06-C', 'E04-B', 'v2'],
    ['E07-A', 'E08-B'],
  ] as const) {
    const { result, nextState } = evaluateCaseTriggerCitations(pack, state.progress, [
      { itemId: first, versionId: 'v1' },
      { itemId: second, versionId: version },
    ]);
    if (result.status !== 'matched') throw new Error('Invalid forensic trial entry');
    state = createInitialWorkbenchState(pack, nextState);
  }
  return state;
}
export function Component() {
  const [state, update] = useState(trial);
  const [run, setRun] = useState(0);
  return (
    <ForensicChapter
      key={run}
      state={state}
      onChange={update}
      trial
      onExit={() => {
        update(trial());
        setRun(run + 1);
      }}
    />
  );
}
