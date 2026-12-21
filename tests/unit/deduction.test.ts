import { describe, expect, it } from 'vitest';
import { DEMO_CONTENT_PACK } from '@/content';
import { createInitialDeductionState, evaluatePairSubmission } from '@/modules/deduction';

describe('deduction engine boundary', () => {
  it('requires two distinct items', () => {
    const state = createInitialDeductionState();
    const resEmpty = evaluatePairSubmission(DEMO_CONTENT_PACK.rules, state, []);
    const resDup = evaluatePairSubmission(DEMO_CONTENT_PACK.rules, state, [
      'DEMO-01',
      'DEMO-01',
    ]);
    expect(resEmpty.result.status).toBe('need_two_distinct');
    expect(resDup.result.status).toBe('need_two_distinct');
    expect(resDup.nextState.attemptCount).toBe(0);
  });

  it('matches pairs regardless of selection order and is idempotent', () => {
    const initial = createInitialDeductionState();
    const first = evaluatePairSubmission(DEMO_CONTENT_PACK.rules, initial, [
      'DEMO-02',
      'DEMO-01',
    ]);
    expect(first.result.status).toBe('matched');
    expect(first.nextState.resolvedRuleIds).toEqual(['DEMO-T01']);

    const second = evaluatePairSubmission(DEMO_CONTENT_PACK.rules, first.nextState, [
      'DEMO-01',
      'DEMO-02',
    ]);
    expect(second.result.status).toBe('already_resolved');
    expect(second.nextState.resolvedRuleIds).toEqual(['DEMO-T01']);
  });

  it('returns non-punitive insufficient status for unrelated records', () => {
    const initial = createInitialDeductionState();
    const outcome = evaluatePairSubmission(DEMO_CONTENT_PACK.rules, initial, [
      'DEMO-01',
      'DEMO-03',
    ]);
    expect(outcome.result.status).toBe('insufficient');
    expect(outcome.nextState.resolvedRuleIds).toEqual([]);
    expect(outcome.nextState.attemptCount).toBe(1);
  });
});
