import { evaluateCaseTriggerCitations } from '@/content';
import type {
  CaseContentPack,
  CaseProgressState,
  DeductionPropositionId,
  EpistemicStatus,
  EvidenceCitation,
  EvidenceItemId,
  StageObjective,
  TriggerEvaluationStatus,
  UnlockedDelta,
} from '@/content';
import type { CaseStageId, TriggerId } from '@/content/schema';
import type { LocalizedText } from '@/modules/i18n/types';
import {
  getExpectedPropositionForTrigger,
  HYPOTHESIS_CORROBORATION_MAP,
} from './propositions';

export type FormalDeductionFeedbackStatus = TriggerEvaluationStatus | 'need_proposition';

export interface FormalDeductionSubmission {
  readonly citations: readonly EvidenceCitation[];
  readonly propositionId: DeductionPropositionId | null;
}

/**
 * Leak-free feedback snapshot stored in session state after a submission.
 * Never carries locked trigger IDs, expected propositions, hints, or unreleased conclusions.
 * Stores bilingual LocalizedText directly so live zh-CN / en-US toggling updates cleanly.
 */
export type DeductionFeedbackRecord =
  | {
      readonly status: 'matched';
      readonly sequence: number;
      readonly triggerId: TriggerId;
      readonly epistemicStatus: EpistemicStatus;
      readonly hypothesisLabel: LocalizedText;
      readonly resultConclusion: LocalizedText;
      readonly successFeedback: LocalizedText;
      readonly unlockedDelta: UnlockedDelta;
    }
  | {
      readonly status: 'already_resolved';
      readonly sequence: number;
      readonly triggerId: TriggerId;
      readonly epistemicStatus: EpistemicStatus;
      readonly hypothesisLabel: LocalizedText;
    }
  | {
      readonly status:
        | 'need_two_distinct'
        | 'need_proposition'
        | 'invalid_citation'
        | 'locked_item'
        | 'locked_version'
        | 'prerequisite_missing'
        | 'required_version_locked'
        | 'version_mismatch'
        | 'proposition_mismatch'
        | 'insufficient';
      readonly sequence: number;
    };

export interface FormalDeductionOutcome {
  readonly nextState: CaseProgressState;
  readonly feedback: DeductionFeedbackRecord;
  readonly resolvedTriggerId?: TriggerId;
  readonly unlockedDelta?: UnlockedDelta;
}

/**
 * Pure, atomic formal deduction evaluator combining exact EvidenceCitation matching
 * with static investigative proposition validation.
 */
export function submitFormalDeduction(
  pack: CaseContentPack,
  currentState: CaseProgressState,
  submission: FormalDeductionSubmission,
  sequence: number,
): FormalDeductionOutcome {
  if (submission.citations.length !== 2) {
    return {
      nextState: currentState,
      feedback: { status: 'need_two_distinct', sequence },
    };
  }

  const first = submission.citations[0];
  const second = submission.citations[1];
  if (!first || !second || first.itemId === second.itemId) {
    return {
      nextState: currentState,
      feedback: { status: 'need_two_distinct', sequence },
    };
  }

  if (submission.propositionId === null) {
    return {
      nextState: currentState,
      feedback: { status: 'need_proposition', sequence },
    };
  }

  const evaluation = evaluateCaseTriggerCitations(
    pack,
    currentState,
    submission.citations,
    {
      propositionId: submission.propositionId,
      expectedPropositionForTrigger: getExpectedPropositionForTrigger,
    },
  );

  const { result, nextState } = evaluation;

  if (result.status === 'matched') {
    return {
      nextState,
      resolvedTriggerId: result.trigger.id,
      unlockedDelta: result.unlockedDelta,
      feedback: {
        status: 'matched',
        sequence,
        triggerId: result.trigger.id,
        epistemicStatus: result.trigger.epistemicStatus,
        hypothesisLabel: result.trigger.hypothesisLabel,
        resultConclusion: result.trigger.resultConclusion,
        successFeedback: result.trigger.successFeedback,
        unlockedDelta: result.unlockedDelta,
      },
    };
  }

  if (result.status === 'already_resolved') {
    return {
      nextState,
      resolvedTriggerId: result.trigger.id,
      feedback: {
        status: 'already_resolved',
        sequence,
        triggerId: result.trigger.id,
        epistemicStatus: result.trigger.epistemicStatus,
        hypothesisLabel: result.trigger.hypothesisLabel,
      },
    };
  }

  return {
    nextState,
    feedback: {
      status: result.status,
      sequence,
    },
  };
}

export interface EpistemicBoardEntry {
  readonly triggerId: TriggerId;
  readonly stageId: CaseStageId;
  readonly epistemicStatus: EpistemicStatus;
  readonly hypothesisLabel: LocalizedText;
  readonly resultConclusion: LocalizedText;
  readonly corroborationState: 'pending' | 'corroborated' | 'established';
  readonly corroboratedByTriggerId?: TriggerId;
}

export interface ActiveStageObjectiveView {
  readonly stageId: CaseStageId;
  readonly stageTitle: LocalizedText;
  readonly objective: StageObjective;
}

export interface FollowUpRequestView {
  readonly itemId: EvidenceItemId;
  readonly code: string;
  readonly title: LocalizedText;
  readonly requestGuide: LocalizedText;
}

/**
 * Strictly filtered epistemic state board derived purely from unlocked progress.
 * Serves Task 05 UI display and provides clean extension contracts for:
 * - Task 14 (Timeline view)
 * - Task 15 (Case notebook / facts vs hypotheses)
 * - Task 17 (Progressive hint system)
 * - Task 06 (Closing report gating)
 */
export interface EpistemicBoardView {
  readonly allEntries: readonly EpistemicBoardEntry[];
  readonly establishedFacts: readonly EpistemicBoardEntry[];
  readonly witnessTestimonies: readonly EpistemicBoardEntry[];
  readonly pendingHypotheses: readonly EpistemicBoardEntry[];
  readonly finalConclusions: readonly EpistemicBoardEntry[];
  readonly activeObjectives: readonly ActiveStageObjectiveView[];
  readonly followUpRequests: readonly FollowUpRequestView[];
}

export function deriveEpistemicBoard(
  pack: CaseContentPack,
  progress: CaseProgressState,
): EpistemicBoardView {
  const resolvedSet = new Set(progress.resolvedTriggerIds);
  const triggerById = new Map(pack.triggers.map((t) => [t.id, t]));

  const allEntries: EpistemicBoardEntry[] = [];
  for (const triggerId of progress.resolvedTriggerIds) {
    const trigger = triggerById.get(triggerId);
    if (!trigger) continue;

    let corroborationState: EpistemicBoardEntry['corroborationState'] = 'established';
    let corroboratedByTriggerId: TriggerId | undefined;

    if (trigger.epistemicStatus === 'investigation_hypothesis') {
      const corroborator = HYPOTHESIS_CORROBORATION_MAP[trigger.id];
      if (corroborator && resolvedSet.has(corroborator)) {
        corroborationState = 'corroborated';
        corroboratedByTriggerId = corroborator;
      } else {
        corroborationState = 'pending';
      }
    }

    allEntries.push({
      triggerId: trigger.id,
      stageId: trigger.stageId,
      epistemicStatus: trigger.epistemicStatus,
      hypothesisLabel: trigger.hypothesisLabel,
      resultConclusion: trigger.resultConclusion,
      corroborationState,
      corroboratedByTriggerId,
    });
  }

  const unlockedStages = pack.stages
    .filter((stage) => progress.unlockedStageIds.includes(stage.id))
    .slice()
    .sort((a, b) => a.order - b.order);

  const activeObjectives: ActiveStageObjectiveView[] = [];
  for (const stage of unlockedStages) {
    for (const objective of stage.objectives) {
      const triggers = objective.completionTriggers;
      const done =
        triggers !== undefined &&
        triggers.length > 0 &&
        triggers.every((tId) => resolvedSet.has(tId));
      if (!done) {
        activeObjectives.push({
          stageId: stage.id,
          stageTitle: stage.title,
          objective,
        });
      }
    }
  }

  const unlockedItemsSet = new Set(progress.unlockedItemIds);
  const followUpRequests: FollowUpRequestView[] = pack.evidenceItems
    .filter((item) => unlockedItemsSet.has(item.id) && item.requestGuide !== undefined)
    .map((item) => ({
      itemId: item.id,
      code: item.code,
      title: item.title,
      requestGuide: item.requestGuide!,
    }));

  return {
    allEntries,
    establishedFacts: allEntries.filter((e) => e.epistemicStatus === 'objective_fact'),
    witnessTestimonies: allEntries.filter(
      (e) => e.epistemicStatus === 'witness_testimony',
    ),
    pendingHypotheses: allEntries.filter(
      (e) => e.epistemicStatus === 'investigation_hypothesis',
    ),
    finalConclusions: allEntries.filter((e) => e.epistemicStatus === 'final_conclusion'),
    activeObjectives,
    followUpRequests,
  };
}
