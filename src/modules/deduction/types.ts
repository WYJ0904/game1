import type { DeductionRule } from '@/content/schema';

export type DeductionEvaluationStatus =
  'need_two_distinct' | 'matched' | 'already_resolved' | 'insufficient';

export interface DeductionEvaluationResult {
  readonly status: DeductionEvaluationStatus;
  readonly rule?: DeductionRule;
  readonly resolvedRuleIds: readonly string[];
}

export interface DeductionState {
  readonly resolvedRuleIds: readonly string[];
  readonly attemptCount: number;
}
