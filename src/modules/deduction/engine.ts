import type { DeductionRule, RecordId } from '@/content/schema';
import type { DeductionEvaluationResult, DeductionState } from './types';

function normalizePair(a: RecordId, b: RecordId): string {
  return [a, b].sort().join('::');
}

export function createInitialDeductionState(): DeductionState {
  return {
    resolvedRuleIds: [],
    attemptCount: 0,
  };
}

/**
 * Pure, order-independent client-side pair evaluator.
 * Runs with zero authentication, network, or cloud-save dependency.
 */
export function evaluatePairSubmission(
  rules: readonly DeductionRule[],
  currentState: DeductionState,
  selectedPair: readonly RecordId[],
): { readonly nextState: DeductionState; readonly result: DeductionEvaluationResult } {
  const uniqueIds = Array.from(new Set(selectedPair));
  if (uniqueIds.length !== 2) {
    return {
      nextState: currentState,
      result: {
        status: 'need_two_distinct',
        resolvedRuleIds: currentState.resolvedRuleIds,
      },
    };
  }

  const first = uniqueIds[0];
  const second = uniqueIds[1];
  if (first === undefined || second === undefined) {
    return {
      nextState: currentState,
      result: {
        status: 'need_two_distinct',
        resolvedRuleIds: currentState.resolvedRuleIds,
      },
    };
  }

  const key = normalizePair(first, second);
  const matchedRule = rules.find(
    (rule) => normalizePair(rule.pair[0], rule.pair[1]) === key,
  );

  const nextAttemptCount = currentState.attemptCount + 1;

  if (!matchedRule) {
    return {
      nextState: {
        ...currentState,
        attemptCount: nextAttemptCount,
      },
      result: {
        status: 'insufficient',
        resolvedRuleIds: currentState.resolvedRuleIds,
      },
    };
  }

  if (currentState.resolvedRuleIds.includes(matchedRule.id)) {
    return {
      nextState: {
        ...currentState,
        attemptCount: nextAttemptCount,
      },
      result: {
        status: 'already_resolved',
        rule: matchedRule,
        resolvedRuleIds: currentState.resolvedRuleIds,
      },
    };
  }

  const resolvedRuleIds = [...currentState.resolvedRuleIds, matchedRule.id];
  return {
    nextState: {
      resolvedRuleIds,
      attemptCount: nextAttemptCount,
    },
    result: {
      status: 'matched',
      rule: matchedRule,
      resolvedRuleIds,
    },
  };
}
