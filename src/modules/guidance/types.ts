import type { CaseStageId, HintTier, TriggerId } from '@/content';
import type { LocalizedText } from '@/modules/i18n/types';

export type TutorialStepId =
  | 'open_archive'
  | 'inspect_cctv'
  | 'pin_version'
  | 'compare_two'
  | 'select_proposition_submit'
  | 'continue_when_insufficient';

export interface TutorialStepDefinition {
  readonly id: TutorialStepId;
  readonly index: number;
  readonly title: LocalizedText;
  readonly body: LocalizedText;
  readonly actionHint: LocalizedText;
  readonly targetView: 'evidence' | 'comparison';
}

export interface TutorialState {
  readonly active: boolean;
  readonly currentStepIndex: number;
  /** True once the player finishes or skips the tutorial in the current session. */
  readonly hasDismissedInSession: boolean;
  /** Tracked steps the player naturally interacted with (never auto-solves T01). */
  readonly observedStepIds: readonly TutorialStepId[];
  readonly lastOutcome: 'none' | 'completed' | 'skipped';
}

export interface HintUsageRecord {
  readonly triggerId: TriggerId;
  readonly stageId: CaseStageId;
  readonly tier: HintTier;
  readonly sequence: number;
}

/**
 * Reserved local in-memory statistics contract (Task 21 NOT connected).
 * Zero network calls, zero localStorage, zero personal data.
 */
export interface GuidanceLocalStats {
  readonly tutorialStartedCount: number;
  readonly tutorialCompletedCount: number;
  readonly tutorialSkippedCount: number;
  readonly tutorialReplayedCount: number;
  readonly hintRequests: readonly HintUsageRecord[];
  readonly hintsDisabledCount: number;
  readonly hintsReenabledCount: number;
  readonly sequence: number;
}

export interface ProgressiveHintsState {
  /** Player preference: when false, hint entry is disabled/hidden until re-enabled. */
  readonly enabled: boolean;
  /** Always false by default; player must explicitly click to open. */
  readonly panelOpen: boolean;
  /** Currently selected eligible trigger direction inside the hint drawer. */
  readonly activeTriggerId: TriggerId | null;
  /** Highest revealed tier (1..3) per eligible trigger ID. */
  readonly revealedTierByTrigger: Readonly<Partial<Record<TriggerId, HintTier>>>;
}

export interface GuidanceState {
  readonly tutorial: TutorialState;
  readonly hints: ProgressiveHintsState;
  readonly stats: GuidanceLocalStats;
}

export interface ResolvedHintTierView {
  readonly tier: HintTier;
  readonly label: LocalizedText;
  readonly text: LocalizedText;
}

export interface EligibleHintTarget {
  readonly triggerId: TriggerId;
  readonly stageId: CaseStageId;
  /** Neutral, spoiler-free direction label safe to display before expanding tiers. */
  readonly directionLabel: LocalizedText;
  /** True when the trigger is part of the nonlinear path independent of CEO confession. */
  readonly independentOfConfession: boolean;
  readonly revealedTier: 0 | HintTier;
  readonly nextTier: HintTier | null;
  readonly unlockedTiers: readonly ResolvedHintTierView[];
}
