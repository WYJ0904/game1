import type {
  CaseContentPack,
  DeductionPropositionId,
  EvidenceItemId,
  EvidenceVersionId,
} from '@/content';
import type { TriggerId } from '@/content/schema';
import {
  clearPinnedEvidence,
  requestDeathTimingReview,
  selectEvidenceItem,
  setDeductionProposition,
  submitWorkbenchDeduction,
  togglePinEvidence,
  type InvestigationWorkbenchState,
} from '@/modules/workbench';

/**
 * Resolves a formal Case 001 contradiction trigger strictly through the real
 * deduction engine (togglePinEvidence -> setDeductionProposition -> submitWorkbenchDeduction).
 * Preserves all prerequisites, version guards, idempotency, and audit history.
 * Never bypasses or mutates CaseProgressState directly.
 */
export function resolveTriggerViaRealEngine(
  pack: CaseContentPack,
  state: InvestigationWorkbenchState,
  triggerId: TriggerId,
  pair: readonly [
    { readonly itemId: EvidenceItemId; readonly versionId: EvidenceVersionId },
    { readonly itemId: EvidenceItemId; readonly versionId: EvidenceVersionId },
  ],
  propositionId: DeductionPropositionId,
): InvestigationWorkbenchState {
  if (state.progress.resolvedTriggerIds.includes(triggerId)) {
    return state;
  }

  let working = clearPinnedEvidence(state);
  working = selectEvidenceItem(pack, working, pair[0].itemId, pair[0].versionId);
  working = selectEvidenceItem(pack, working, pair[1].itemId, pair[1].versionId);

  const pin1 = togglePinEvidence(pack, working, pair[0].itemId, pair[0].versionId);
  if (pin1.status !== 'pinned') {
    return state;
  }
  const pin2 = togglePinEvidence(pack, pin1.state, pair[1].itemId, pair[1].versionId);
  if (pin2.status !== 'pinned') {
    return state;
  }
  const withProp = setDeductionProposition(pin2.state, propositionId);
  const submitted = submitWorkbenchDeduction(pack, withProp);
  if (submitted.deductionFeedback?.status === 'matched') {
    return {
      ...clearPinnedEvidence(submitted),
      selectedPropositionId: null,
    };
  }
  return submitted;
}

export function resolveT01ViaEngine(
  pack: CaseContentPack,
  state: InvestigationWorkbenchState,
): InvestigationWorkbenchState {
  return resolveTriggerViaRealEngine(
    pack,
    state,
    'T01',
    [
      { itemId: 'E03-A', versionId: 'v1' },
      { itemId: 'E03-B', versionId: 'v1' },
    ],
    'identity_link',
  );
}

export function resolveT02ViaEngine(
  pack: CaseContentPack,
  state: InvestigationWorkbenchState,
): InvestigationWorkbenchState {
  return resolveTriggerViaRealEngine(
    pack,
    state,
    'T02',
    [
      { itemId: 'E03-C', versionId: 'v1' },
      { itemId: 'E04-B', versionId: 'v1' },
    ],
    'testimony_contradiction',
  );
}

export function resolveT03ViaEngine(
  pack: CaseContentPack,
  state: InvestigationWorkbenchState,
): InvestigationWorkbenchState {
  return resolveTriggerViaRealEngine(
    pack,
    state,
    'T03',
    [
      { itemId: 'E05-A', versionId: 'v1' },
      { itemId: 'E02-B', versionId: 'v1' },
    ],
    'anomaly_correlation',
  );
}

export function resolveT04ViaEngine(
  pack: CaseContentPack,
  state: InvestigationWorkbenchState,
): InvestigationWorkbenchState {
  return resolveTriggerViaRealEngine(
    pack,
    state,
    'T04',
    [
      { itemId: 'E06-B', versionId: 'v1' },
      { itemId: 'E02-B', versionId: 'v1' },
    ],
    'anomaly_correlation',
  );
}

export function resolveT05ViaEngine(
  pack: CaseContentPack,
  state: InvestigationWorkbenchState,
): InvestigationWorkbenchState {
  return resolveTriggerViaRealEngine(
    pack,
    state,
    'T05',
    [
      { itemId: 'E06-C', versionId: 'v1' },
      { itemId: 'E04-B', versionId: 'v2' },
    ],
    'testimony_contradiction',
  );
}

export function resolveT06ViaEngine(
  pack: CaseContentPack,
  state: InvestigationWorkbenchState,
): InvestigationWorkbenchState {
  return resolveTriggerViaRealEngine(
    pack,
    state,
    'T06',
    [
      { itemId: 'E07-A', versionId: 'v1' },
      { itemId: 'E08-B', versionId: 'v1' },
    ],
    'motive_or_contact',
  );
}

export function resolveT07ViaEngine(
  pack: CaseContentPack,
  state: InvestigationWorkbenchState,
): InvestigationWorkbenchState {
  return resolveTriggerViaRealEngine(
    pack,
    state,
    'T07',
    [
      { itemId: 'E08-A', versionId: 'v1' },
      { itemId: 'E09-A', versionId: 'v1' },
    ],
    'motive_or_contact',
  );
}

export function requestForensicDeathReviewViaEngine(
  pack: CaseContentPack,
  state: InvestigationWorkbenchState,
): InvestigationWorkbenchState {
  return requestDeathTimingReview(pack, state);
}
