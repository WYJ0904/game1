import type {
  GuidanceLocalStats,
  GuidanceState,
  ProgressiveHintsState,
  TutorialState,
  TutorialStepDefinition,
  TutorialStepId,
} from './types';

/**
 * Six concise, spoiler-free onboarding steps integrated directly into the live workbench.
 * Strictly prohibits auto-circling wrists, confirming identities, auto-pinning target pairs,
 * auto-selecting correct propositions, or auto-submitting deductions.
 */
export const TUTORIAL_STEPS: readonly TutorialStepDefinition[] = [
  {
    id: 'open_archive',
    index: 0,
    title: {
      'zh-CN': '浏览案件档案',
      'en-US': 'Open Case Archive',
    },
    body: {
      'zh-CN':
        '左侧（移动端为“档案”页签）列出当前已开放的卷宗。建议先查看案情摘要，再切入电梯监控录像与历史关键帧。',
      'en-US':
        'The archive rail (Records tab on mobile) lists unlocked files. Start with the case summary, then explore the elevator CCTV video and historical keyframes.',
    },
    actionHint: {
      'zh-CN': '可随时点击任意已解锁条目阅读详情。',
      'en-US': 'Select any unlocked entry at any time to inspect it.',
    },
    targetView: 'evidence',
  },
  {
    id: 'inspect_cctv',
    index: 1,
    title: {
      'zh-CN': '查看监控与关键帧',
      'en-US': 'Inspect CCTV & Keyframes',
    },
    body: {
      'zh-CN':
        '打开 E03 监控条目后，E03-A 为可播放/暂停/拖动的连续监控录像，E03-B 为可逐帧切换与放大的历史监控关键帧（非连续录像）；请自行观察人物入梯时的行为细节。',
      'en-US':
        'In E03 CCTV items, E03-A is a continuous video (play, pause, seek) and E03-B is a set of historical keyframes (step frame-by-frame and zoom, not continuous video). Observe how visitors behave on entry yourself.',
    },
    actionHint: {
      'zh-CN': '系统不会自动圈出线索或替你确认人物身份。',
      'en-US': 'The system never highlights the answer or confirms identity for you.',
    },
    targetView: 'evidence',
  },
  {
    id: 'pin_version',
    index: 2,
    title: {
      'zh-CN': '固定具体证据版本',
      'en-US': 'Pin a Specific Version',
    },
    body: {
      'zh-CN':
        '在证据阅读器点击“固定至比对栏”，锁定的是当前正在阅读的具体版本（例如 v1 或 v2）。切换阅读版本不会改动已固定条目。',
      'en-US':
        'Pinning saves the exact version you are viewing (such as v1 or v2). Switching reading tabs never mutates an already pinned citation.',
    },
    actionHint: {
      'zh-CN': '部分证词会随调查追加新版本，原始版本始终保留。',
      'en-US': 'Supplemental testimony adds new versions while preserving the original.',
    },
    targetView: 'evidence',
  },
  {
    id: 'compare_two',
    index: 3,
    title: {
      'zh-CN': '比对两份证据',
      'en-US': 'Compare Two Records',
    },
    body: {
      'zh-CN':
        '从两份不同证据条目中各固定一个版本到比对栏（移动端在“比对”页签）。比对顺序无关紧要，可随时移除或替换。',
      'en-US':
        'Pin one version from each of two distinct records into the comparison slots (Comparison tab on mobile). Order never matters.',
    },
    actionHint: {
      'zh-CN': '提示：单一观察无法定论，需与另一份记录交叉核对。',
      'en-US': 'Tip: a single clue is not proof; pair it with a second record.',
    },
    targetView: 'comparison',
  },
  {
    id: 'select_proposition_submit',
    index: 4,
    title: {
      'zh-CN': '选择命题并提交',
      'en-US': 'Choose Claim & Submit',
    },
    body: {
      'zh-CN':
        '在比对栏中自行判断这两份证据的关系类型，选中一个待验证命题后再点击“提交比对”。',
      'en-US':
        'Choose which investigative claim describes the relationship between your two records, then submit the comparison manually.',
    },
    actionHint: {
      'zh-CN': '本引导不会替你选定命题或提交推理。',
      'en-US': 'This guide never selects a claim or submits a deduction for you.',
    },
    targetView: 'comparison',
  },
  {
    id: 'continue_when_insufficient',
    index: 5,
    title: {
      'zh-CN': '证据不足时继续调查',
      'en-US': 'Keep Investigating Safely',
    },
    body: {
      'zh-CN':
        '提交不匹配不会扣除任何进度或资源，你可以无限重试、更换版本或返回档案继续查证；卡关时可主动展开底部渐进提示。',
      'en-US':
        'An unmatched pair carries zero penalty and unlimited retries. Return to the archive anytime, or open optional hints only if you want a nudge.',
    },
    actionHint: {
      'zh-CN': '你随时可以在顶栏重新查看“操作引导”。',
      'en-US': 'Reopen the Tutorial anytime from the header bar.',
    },
    targetView: 'evidence',
  },
];

export const TUTORIAL_STEP_COUNT = TUTORIAL_STEPS.length;

export function createInitialTutorialState(hasDismissedInSession = false): TutorialState {
  return {
    active: false,
    currentStepIndex: 0,
    hasDismissedInSession,
    observedStepIds: [],
    lastOutcome: 'none',
  };
}

export function createInitialHintsState(enabled = true): ProgressiveHintsState {
  return {
    enabled,
    panelOpen: false,
    activeTriggerId: null,
    revealedTierByTrigger: {},
  };
}

export function createInitialGuidanceStats(): GuidanceLocalStats {
  return {
    tutorialStartedCount: 0,
    tutorialCompletedCount: 0,
    tutorialSkippedCount: 0,
    tutorialReplayedCount: 0,
    hintRequests: [],
    hintsDisabledCount: 0,
    hintsReenabledCount: 0,
    sequence: 0,
  };
}

export function createInitialGuidanceState(): GuidanceState {
  return {
    tutorial: createInitialTutorialState(false),
    hints: createInitialHintsState(true),
    stats: createInitialGuidanceStats(),
  };
}

/**
 * Starts the inline tutorial ONLY when the player has not already completed or
 * skipped it in the current session. Never forces a repeat on replay.
 */
export function maybeStartTutorialForNewSession(guidance: GuidanceState): GuidanceState {
  if (guidance.tutorial.hasDismissedInSession || guidance.tutorial.active) {
    return guidance;
  }
  return {
    ...guidance,
    tutorial: {
      ...guidance.tutorial,
      active: true,
      currentStepIndex: 0,
    },
    stats: {
      ...guidance.stats,
      tutorialStartedCount: guidance.stats.tutorialStartedCount + 1,
    },
  };
}

export function goToTutorialStep(
  guidance: GuidanceState,
  stepIndex: number,
): GuidanceState {
  const clamped = Math.max(0, Math.min(TUTORIAL_STEP_COUNT - 1, stepIndex));
  if (guidance.tutorial.currentStepIndex === clamped) return guidance;
  return {
    ...guidance,
    tutorial: {
      ...guidance.tutorial,
      currentStepIndex: clamped,
    },
  };
}

export function completeTutorial(guidance: GuidanceState): GuidanceState {
  return {
    ...guidance,
    tutorial: {
      ...guidance.tutorial,
      active: false,
      hasDismissedInSession: true,
      lastOutcome: 'completed',
    },
    stats: {
      ...guidance.stats,
      tutorialCompletedCount: guidance.stats.tutorialCompletedCount + 1,
    },
  };
}

export function skipTutorial(guidance: GuidanceState): GuidanceState {
  return {
    ...guidance,
    tutorial: {
      ...guidance.tutorial,
      active: false,
      hasDismissedInSession: true,
      lastOutcome: 'skipped',
    },
    stats: {
      ...guidance.stats,
      tutorialSkippedCount: guidance.stats.tutorialSkippedCount + 1,
    },
  };
}

/**
 * Explicitly reopens the tutorial without modifying case progress, notes, or hints.
 */
export function replayTutorial(guidance: GuidanceState): GuidanceState {
  return {
    ...guidance,
    tutorial: {
      ...guidance.tutorial,
      active: true,
      currentStepIndex: 0,
    },
    stats: {
      ...guidance.stats,
      tutorialReplayedCount: guidance.stats.tutorialReplayedCount + 1,
    },
  };
}

/**
 * Records that the player naturally performed an action corresponding to a tutorial step.
 * Never advances or auto-solves any deduction trigger.
 */
export function markTutorialStepObserved(
  guidance: GuidanceState,
  stepId: TutorialStepId,
): GuidanceState {
  if (guidance.tutorial.observedStepIds.includes(stepId)) return guidance;
  return {
    ...guidance,
    tutorial: {
      ...guidance.tutorial,
      observedStepIds: [...guidance.tutorial.observedStepIds, stepId],
    },
  };
}

/**
 * Resets hint progression and current-run stats on case restart while preserving
 * session-level tutorial dismissal and the player's hint enabled/disabled preference.
 */
export function resetGuidanceForCaseRestart(guidance: GuidanceState): GuidanceState {
  return {
    tutorial: {
      ...guidance.tutorial,
      active: false,
      currentStepIndex: 0,
      hasDismissedInSession: true,
    },
    hints: createInitialHintsState(guidance.hints.enabled),
    stats: createInitialGuidanceStats(),
  };
}
