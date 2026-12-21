export { createInitialDeductionState, evaluatePairSubmission } from './engine';
export {
  CASE_001_TRIGGER_PROPOSITIONS,
  DEDUCTION_PROPOSITIONS,
  HYPOTHESIS_CORROBORATION_MAP,
  getExpectedPropositionForTrigger,
} from './propositions';
export type { DeductionPropositionOption } from './propositions';
export { deriveEpistemicBoard, submitFormalDeduction } from './stateMachine';
export type {
  ActiveStageObjectiveView,
  DeductionFeedbackRecord,
  EpistemicBoardEntry,
  EpistemicBoardView,
  FollowUpRequestView,
  FormalDeductionFeedbackStatus,
  FormalDeductionOutcome,
  FormalDeductionSubmission,
} from './stateMachine';
export type {
  DeductionEvaluationResult,
  DeductionEvaluationStatus,
  DeductionState,
} from './types';
