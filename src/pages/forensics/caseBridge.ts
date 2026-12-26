import { CASE_001_CONTENT_PACK as pack } from '@/content/case001';
import { evaluateCaseTriggerCitations } from '@/content/engine';
import type { EvidenceCitation } from '@/content/caseSchema';
import type { TriggerId } from '@/content/schema';
import { isVersionUnlocked } from '@/modules/workbench/selectors';
import { applyCaseProgressUpdate } from '@/modules/workbench/state';
import { submitClosingReport } from '@/modules/workbench/closingReport';
import type { InvestigationWorkbenchState as State } from '@/modules/workbench/types';
import { requestId, type Findings, type Theory } from './investigation';

export type { State };
export interface ChapterProps {
  state: State;
  onChange: (next: State) => void;
  onExit: () => void;
}

export function has(state: State, id: TriggerId) {
  return state.progress.resolvedTriggerIds.includes(id);
}
export function available(state: State, itemId: string, versionId = 'v1') {
  return isVersionUnlocked(pack, state.progress, itemId, versionId);
}

const inherited = [
  'E02-B@v2',
  'E03-C',
  'E04-B@v2',
  'E04-B@v3',
  'E05-A',
  'E06-A',
  'E06-B',
  'E06-C',
  'E07-A',
  'E07-B@v2',
  'E08-A',
  'E08-B',
];
function citation(ref: string): EvidenceCitation {
  const [itemId, versionId = 'v1'] = ref.split('@');
  return { itemId: itemId!, versionId };
}
export function ready(state: State) {
  return (
    (['T02', 'T03', 'T04', 'T05', 'T06'] as const).every((id) => has(state, id)) &&
    [
      ...inherited,
      'E02-A',
      'E02-A@v2',
      'E05-B',
      'E09-A',
      'E09-B',
      'E10-A',
      'E10-B',
      'E10-C',
      ...(has(state, 'T07') ? ['E10-C@v2'] : []),
    ]
      .map(citation)
      .every((c) => available(state, c.itemId, c.versionId))
  );
}

const links = {
  T07: ['E08-A', 'E09-A'],
  T08: ['E05-B', 'E10-A'],
  T09: ['E10-A', 'E10-B'],
  T10: ['E09-B', 'E10-B'],
  T11: ['E02-A@v2', 'E03-C'],
} as const;
export function resolve(state: State, id: keyof typeof links): State {
  if (has(state, id)) return state;
  const { result, nextState } = evaluateCaseTriggerCitations(
    pack,
    state.progress,
    links[id].map(citation),
  );
  if (result.status !== 'matched' || result.trigger.id !== id) return state;
  return applyCaseProgressUpdate(pack, state, nextState);
}

// Only unfinished manipulations live in the view. Committed deductions belong to the host.
export function resume(state: State): Findings {
  const control = has(state, 'T08'),
    outcome = has(state, 'T09'),
    cause = has(state, 'T10');
  return {
    tracedId: control || outcome ? requestId : undefined,
    alarm: control,
    origin: control,
    control,
    terminal: outcome,
    outcome,
    damage: cause,
    risk: cause,
    telemetry: cause,
  };
}
export function recordAudit(state: State, f: Findings) {
  if (f.tracedId !== requestId) return state;
  const next = f.alarm && f.origin && f.control ? resolve(state, 'T08') : state;
  return f.terminal && f.outcome ? resolve(next, 'T09') : next;
}

export type Verdict = Theory | 'accident' | 'open';
export function sourcesForReport(state: State) {
  // Preserve exact editions. The primary and supplemental statements can coexist.
  const refs = [...inherited, 'E09-A', 'E10-A', 'E10-C'];
  if (has(state, 'T07')) refs.push('E10-C@v2');
  if (has(state, 'T11')) refs.push('E02-A@v2');
  if (has(state, 'T08')) refs.push('E05-B');
  if (has(state, 'T09')) refs.push('E10-B');
  if (has(state, 'T10')) refs.push('E09-B');
  return refs.map(citation).filter((c) => available(state, c.itemId, c.versionId));
}
export function fileReport(
  state: State,
  verdict: Verdict,
  citations: readonly EvidenceCitation[],
) {
  const attempt = verdict === 'ceo' || verdict === 'accident';
  return submitClosingReport(pack, {
    ...state,
    closingReport: {
      ...state.closingReport,
      draft: {
        deathNature:
          verdict === 'accident'
            ? 'accident'
            : verdict === 'open'
              ? 'insufficient_evidence'
              : 'intentional_homicide',
        ceo: {
          hasIntent: attempt,
          committedAttempt: attempt,
          causedDeath: verdict === 'ceo',
        },
        partner: {
          isFirstResponder: true,
          concealedOrAlteredScene: true,
          causedDeath: verdict === 'partner',
        },
        lawyer: {
          leakedInfo: verdict !== 'partner',
          knewCriminalIntent: verdict === 'lawyer',
          causedDeath: verdict === 'lawyer',
        },
        citations,
      },
    },
  });
}
