import type {
  CaseContentPack,
  CaseEnding,
  CaseTrigger,
  CharacterProfile,
  EvidenceItemId,
  EvidenceVersion,
  EvidenceVersionId,
  ExpectedReportVerdict,
  InsufficientReportFeedback,
  ReportSubmission,
  UnlockCondition,
} from './caseSchema.ts';
import type { CaseStageId, CharacterId, DeductionRule, TriggerId } from './schema.ts';

export interface CaseProgressState {
  readonly unlockedStageIds: readonly CaseStageId[];
  readonly unlockedItemIds: readonly EvidenceItemId[];
  readonly unlockedVersionKeys: readonly string[];
  readonly resolvedTriggerIds: readonly TriggerId[];
  readonly unlockedHiddenFactIds: readonly string[];
  readonly unlockedRelationshipIds: readonly string[];
  readonly unlockedPortraitAssetIds: readonly string[];
  readonly attemptCount: number;
}

export type TriggerEvaluationStatus =
  | 'need_two_distinct'
  | 'locked_item'
  | 'prerequisite_missing'
  | 'required_version_locked'
  | 'matched'
  | 'already_resolved'
  | 'insufficient';

export interface TriggerEvaluationResult {
  readonly status: TriggerEvaluationStatus;
  readonly trigger?: CaseTrigger;
  readonly missingPrerequisites?: readonly TriggerId[];
  readonly missingVersions?: ReadonlyArray<{
    readonly itemId: EvidenceItemId;
    readonly versionId: EvidenceVersionId;
  }>;
  readonly resolvedTriggerIds: readonly TriggerId[];
}

export type ReportEvaluationResult =
  | {
      readonly status: 'ending_reached';
      readonly ending: CaseEnding;
    }
  | {
      readonly status: 'insufficient';
      readonly feedback: InsufficientReportFeedback;
      readonly reasons: readonly string[];
    };

export function versionKey(itemId: EvidenceItemId, versionId: EvidenceVersionId): string {
  return `${itemId}@${versionId}`;
}

function normalizePair(a: string, b: string): string {
  return a < b ? `${a}::${b}` : `${b}::${a}`;
}

function dedupe<T>(values: readonly T[]): readonly T[] {
  return Array.from(new Set(values));
}

export function isUnlockConditionSatisfied(
  condition: UnlockCondition | undefined,
  state: CaseProgressState,
): boolean {
  if (!condition) return true;
  if (
    condition.stagesUnlocked &&
    !condition.stagesUnlocked.every((id) => state.unlockedStageIds.includes(id))
  ) {
    return false;
  }
  if (
    condition.itemsUnlocked &&
    !condition.itemsUnlocked.every((id) => state.unlockedItemIds.includes(id))
  ) {
    return false;
  }
  if (
    condition.versionsUnlocked &&
    !condition.versionsUnlocked.every((v) =>
      state.unlockedVersionKeys.includes(versionKey(v.itemId, v.versionId)),
    )
  ) {
    return false;
  }
  if (
    condition.triggersResolved &&
    !condition.triggersResolved.every((id) => state.resolvedTriggerIds.includes(id))
  ) {
    return false;
  }
  if (
    condition.anyOfTriggersResolved &&
    condition.anyOfTriggersResolved.length > 0 &&
    !condition.anyOfTriggersResolved.some((id) => state.resolvedTriggerIds.includes(id))
  ) {
    return false;
  }
  return true;
}

export function createInitialCaseProgress(pack: CaseContentPack): CaseProgressState {
  const unlockedStageIds = pack.stages
    .filter((stage) => stage.visibility === 'initial')
    .map((stage) => stage.id);

  const unlockedItemIds = pack.evidenceItems
    .filter((item) => item.visibility === 'initial')
    .map((item) => item.id);

  const unlockedVersionKeys: string[] = [];
  for (const item of pack.evidenceItems) {
    if (item.visibility !== 'initial') continue;
    for (const version of item.versions) {
      if (version.visibility === 'initial') {
        unlockedVersionKeys.push(versionKey(item.id, version.versionId));
      }
    }
  }

  const unlockedRelationshipIds = pack.relationships
    .filter((rel) => rel.visibility === 'initial')
    .map((rel) => rel.id);

  const unlockedPortraitAssetIds = pack.assets
    .filter(
      (asset) =>
        asset.kind === 'character_portrait' &&
        asset.runtimeVisible &&
        asset.visibility === 'initial',
    )
    .map((asset) => asset.id);

  return {
    unlockedStageIds: dedupe(unlockedStageIds),
    unlockedItemIds: dedupe(unlockedItemIds),
    unlockedVersionKeys: dedupe(unlockedVersionKeys),
    resolvedTriggerIds: [],
    unlockedHiddenFactIds: [],
    unlockedRelationshipIds: dedupe(unlockedRelationshipIds),
    unlockedPortraitAssetIds: dedupe(unlockedPortraitAssetIds),
    attemptCount: 0,
  };
}

function applyUnlocks(
  pack: CaseContentPack,
  base: CaseProgressState,
  trigger: CaseTrigger,
): CaseProgressState {
  const resolvedTriggerIds = dedupe([...base.resolvedTriggerIds, trigger.id]);
  let next: CaseProgressState = {
    ...base,
    resolvedTriggerIds,
    unlockedStageIds: dedupe([...base.unlockedStageIds, ...trigger.unlocks.stageIds]),
    unlockedItemIds: dedupe([
      ...base.unlockedItemIds,
      ...trigger.unlocks.evidenceItemIds,
    ]),
    unlockedVersionKeys: dedupe([
      ...base.unlockedVersionKeys,
      ...trigger.unlocks.evidenceVersions.map((v) => versionKey(v.itemId, v.versionId)),
    ]),
    unlockedHiddenFactIds: dedupe([
      ...base.unlockedHiddenFactIds,
      ...trigger.unlocks.hiddenFactIds,
    ]),
    unlockedRelationshipIds: dedupe([
      ...base.unlockedRelationshipIds,
      ...trigger.unlocks.relationshipIds,
    ]),
    unlockedPortraitAssetIds: dedupe([
      ...base.unlockedPortraitAssetIds,
      ...trigger.unlocks.portraitAssetIds,
    ]),
  };

  // Also ensure any declarative unlock conditions now satisfied become visible.
  const newlyUnlockedStages = pack.stages
    .filter(
      (stage) =>
        !next.unlockedStageIds.includes(stage.id) &&
        isUnlockConditionSatisfied(stage.unlockCondition, next),
    )
    .map((stage) => stage.id);

  const newlyUnlockedItems = pack.evidenceItems
    .filter(
      (item) =>
        !next.unlockedItemIds.includes(item.id) &&
        isUnlockConditionSatisfied(item.unlockCondition, next),
    )
    .map((item) => item.id);

  const newItemSet = new Set([...next.unlockedItemIds, ...newlyUnlockedItems]);
  const newlyUnlockedVersions: string[] = [];
  for (const item of pack.evidenceItems) {
    if (!newItemSet.has(item.id)) continue;
    for (const version of item.versions) {
      const key = versionKey(item.id, version.versionId);
      if (
        !next.unlockedVersionKeys.includes(key) &&
        isUnlockConditionSatisfied(version.unlockCondition, next)
      ) {
        newlyUnlockedVersions.push(key);
      }
    }
  }

  const newlyUnlockedHiddenFacts = pack.characters.flatMap((ch) =>
    ch.hiddenFacts
      .filter(
        (fact) =>
          !next.unlockedHiddenFactIds.includes(fact.id) &&
          isUnlockConditionSatisfied(fact.unlockCondition, next),
      )
      .map((fact) => fact.id),
  );

  const newlyUnlockedRelationships = pack.relationships
    .filter(
      (rel) =>
        !next.unlockedRelationshipIds.includes(rel.id) &&
        isUnlockConditionSatisfied(rel.unlockCondition, next),
    )
    .map((rel) => rel.id);

  const newlyUnlockedPortraits = pack.assets
    .filter(
      (asset) =>
        asset.kind === 'character_portrait' &&
        asset.runtimeVisible &&
        !next.unlockedPortraitAssetIds.includes(asset.id) &&
        isUnlockConditionSatisfied(asset.unlockCondition, next),
    )
    .map((asset) => asset.id);

  next = {
    ...next,
    unlockedStageIds: dedupe([...next.unlockedStageIds, ...newlyUnlockedStages]),
    unlockedItemIds: dedupe([...next.unlockedItemIds, ...newlyUnlockedItems]),
    unlockedVersionKeys: dedupe([...next.unlockedVersionKeys, ...newlyUnlockedVersions]),
    unlockedHiddenFactIds: dedupe([
      ...next.unlockedHiddenFactIds,
      ...newlyUnlockedHiddenFacts,
    ]),
    unlockedRelationshipIds: dedupe([
      ...next.unlockedRelationshipIds,
      ...newlyUnlockedRelationships,
    ]),
    unlockedPortraitAssetIds: dedupe([
      ...next.unlockedPortraitAssetIds,
      ...newlyUnlockedPortraits,
    ]),
  };

  return next;
}

/**
 * Pure, order-independent, idempotent evaluator for Case 001+ contradiction rules.
 * Runs locally with zero auth, network, or cloud-save dependency.
 */
export function evaluateCaseTrigger(
  pack: CaseContentPack,
  currentState: CaseProgressState,
  selectedPair: readonly EvidenceItemId[],
): { readonly nextState: CaseProgressState; readonly result: TriggerEvaluationResult } {
  const uniqueIds = Array.from(new Set(selectedPair));
  if (uniqueIds.length !== 2) {
    return {
      nextState: currentState,
      result: {
        status: 'need_two_distinct',
        resolvedTriggerIds: currentState.resolvedTriggerIds,
      },
    };
  }

  const [first, second] = uniqueIds;
  if (!first || !second) {
    return {
      nextState: currentState,
      result: {
        status: 'need_two_distinct',
        resolvedTriggerIds: currentState.resolvedTriggerIds,
      },
    };
  }

  if (
    !currentState.unlockedItemIds.includes(first) ||
    !currentState.unlockedItemIds.includes(second)
  ) {
    return {
      nextState: currentState,
      result: {
        status: 'locked_item',
        resolvedTriggerIds: currentState.resolvedTriggerIds,
      },
    };
  }

  const pairKey = normalizePair(first, second);
  const trigger = pack.triggers.find((entry) =>
    entry.acceptedPairs.some((pair) => normalizePair(pair[0], pair[1]) === pairKey),
  );

  const nextAttemptCount = currentState.attemptCount + 1;
  if (!trigger) {
    return {
      nextState: {
        ...currentState,
        attemptCount: nextAttemptCount,
      },
      result: {
        status: 'insufficient',
        resolvedTriggerIds: currentState.resolvedTriggerIds,
      },
    };
  }

  if (currentState.resolvedTriggerIds.includes(trigger.id)) {
    return {
      nextState: {
        ...currentState,
        attemptCount: nextAttemptCount,
      },
      result: {
        status: 'already_resolved',
        trigger,
        resolvedTriggerIds: currentState.resolvedTriggerIds,
      },
    };
  }

  const missingPrerequisites = trigger.prerequisiteTriggerIds.filter(
    (id) => !currentState.resolvedTriggerIds.includes(id),
  );
  if (missingPrerequisites.length > 0) {
    return {
      nextState: {
        ...currentState,
        attemptCount: nextAttemptCount,
      },
      result: {
        status: 'prerequisite_missing',
        trigger,
        missingPrerequisites,
        resolvedTriggerIds: currentState.resolvedTriggerIds,
      },
    };
  }

  const missingVersions = Object.entries(trigger.requiredVersions ?? {})
    .filter(
      ([itemId, reqVer]) =>
        !currentState.unlockedVersionKeys.includes(versionKey(itemId, reqVer)),
    )
    .map(([itemId, versionId]) => ({ itemId, versionId }));

  if (missingVersions.length > 0) {
    return {
      nextState: {
        ...currentState,
        attemptCount: nextAttemptCount,
      },
      result: {
        status: 'required_version_locked',
        trigger,
        missingVersions,
        resolvedTriggerIds: currentState.resolvedTriggerIds,
      },
    };
  }

  const nextState = applyUnlocks(
    pack,
    {
      ...currentState,
      attemptCount: nextAttemptCount,
    },
    trigger,
  );

  return {
    nextState,
    result: {
      status: 'matched',
      trigger,
      resolvedTriggerIds: nextState.resolvedTriggerIds,
    },
  };
}

function verdictMatches(
  submission: ExpectedReportVerdict,
  expected: ExpectedReportVerdict,
): boolean {
  return (
    submission.deathNature === expected.deathNature &&
    submission.ceo.hasIntent === expected.ceo.hasIntent &&
    submission.ceo.committedAttempt === expected.ceo.committedAttempt &&
    submission.ceo.causedDeath === expected.ceo.causedDeath &&
    submission.partner.isFirstResponder === expected.partner.isFirstResponder &&
    submission.partner.concealedOrAlteredScene ===
      expected.partner.concealedOrAlteredScene &&
    submission.partner.causedDeath === expected.partner.causedDeath &&
    submission.lawyer.leakedInfo === expected.lawyer.leakedInfo &&
    submission.lawyer.knewCriminalIntent === expected.lawyer.knewCriminalIntent &&
    submission.lawyer.causedDeath === expected.lawyer.causedDeath
  );
}

/**
 * Evaluates a structured 5-part closing report against formal endings.
 * True ending (END-D) cannot be bypassed by guessing the verdict without required deductions and versions.
 */
export function evaluateCaseReport(
  pack: CaseContentPack,
  progress: CaseProgressState,
  submission: ReportSubmission,
): ReportEvaluationResult {
  if (submission.deathNature === 'insufficient_evidence') {
    return {
      status: 'insufficient',
      feedback: pack.insufficientFeedback,
      reasons: ['death_nature_marked_insufficient'],
    };
  }

  const uniqueCited = dedupe(submission.citedItemIds);
  if (uniqueCited.length === 0) {
    return {
      status: 'insufficient',
      feedback: pack.insufficientFeedback,
      reasons: ['no_evidence_cited'],
    };
  }

  const invalidCitation = uniqueCited.find(
    (itemId) => !progress.unlockedItemIds.includes(itemId),
  );
  if (invalidCitation) {
    return {
      status: 'insufficient',
      feedback: pack.insufficientFeedback,
      reasons: [`cited_locked_or_unknown_item:${invalidCitation}`],
    };
  }

  const matchedEnding = pack.endings.find((ending) =>
    verdictMatches(submission, ending.expectedVerdict),
  );

  if (!matchedEnding) {
    return {
      status: 'insufficient',
      feedback: pack.insufficientFeedback,
      reasons: ['verdict_combination_unmatched'],
    };
  }

  const reasons: string[] = [];
  for (const triggerId of matchedEnding.requiredTriggerIds) {
    if (!progress.resolvedTriggerIds.includes(triggerId)) {
      reasons.push(`missing_trigger:${triggerId}`);
    }
  }
  for (const itemId of matchedEnding.requiredItemIds) {
    if (!progress.unlockedItemIds.includes(itemId)) {
      reasons.push(`missing_item:${itemId}`);
    }
  }
  for (const [itemId, reqVer] of Object.entries(matchedEnding.requiredVersions ?? {})) {
    if (!progress.unlockedVersionKeys.includes(versionKey(itemId, reqVer))) {
      reasons.push(`missing_version:${itemId}@${reqVer}`);
    }
  }

  if (reasons.length > 0) {
    return {
      status: 'insufficient',
      feedback: pack.insufficientFeedback,
      reasons,
    };
  }

  return {
    status: 'ending_reached',
    ending: matchedEnding,
  };
}

export function getVisibleVersions(
  pack: CaseContentPack,
  progress: CaseProgressState,
  itemId: EvidenceItemId,
): readonly EvidenceVersion[] {
  const item = pack.evidenceItems.find((entry) => entry.id === itemId);
  if (!item || !progress.unlockedItemIds.includes(item.id)) return [];
  return item.versions.filter((version) =>
    progress.unlockedVersionKeys.includes(versionKey(item.id, version.versionId)),
  );
}

export function getVisibleCharacterState(
  pack: CaseContentPack,
  progress: CaseProgressState,
  characterId: CharacterId,
): {
  readonly character: CharacterProfile;
  readonly visiblePortraitIds: readonly string[];
  readonly visibleHiddenFacts: CharacterProfile['hiddenFacts'];
} | null {
  const character = pack.characters.find((entry) => entry.id === characterId);
  if (!character) return null;

  const visiblePortraitIds = [
    character.portraitAssetIds.publicPortraitId,
    character.portraitAssetIds.privatePortraitId,
  ].filter(
    (id): id is string =>
      id !== undefined && progress.unlockedPortraitAssetIds.includes(id),
  );

  const visibleHiddenFacts = character.hiddenFacts.filter((fact) =>
    progress.unlockedHiddenFactIds.includes(fact.id),
  );

  return {
    character,
    visiblePortraitIds,
    visibleHiddenFacts,
  };
}

/**
 * Compatibility adapter converting formal CaseTrigger[] pairs into Task 01 DeductionRule[].
 */
export function toLegacyDeductionRules(pack: CaseContentPack): readonly DeductionRule[] {
  return pack.triggers.flatMap((trigger) =>
    trigger.acceptedPairs.map((pair, idx) => ({
      id: idx === 0 ? trigger.id : `${trigger.id}-ALT-${idx}`,
      pair,
      hypothesisLabel: trigger.hypothesisLabel,
      successFeedback: trigger.successFeedback,
      isDemoFixture: false,
    })),
  );
}
