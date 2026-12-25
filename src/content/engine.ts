import type { LocalizedText } from '../modules/i18n/types.ts';
import type {
  AssetId,
  CaseContentPack,
  CaseEnding,
  CaseTrigger,
  CharacterHiddenFact,
  CharacterProfile,
  DeductionPropositionId,
  EndingVerificationPath,
  EndingVerificationPathId,
  EvidenceCitation,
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

export interface UnlockedDelta {
  readonly stageIds: readonly CaseStageId[];
  readonly evidenceItemIds: readonly EvidenceItemId[];
  readonly evidenceVersions: readonly EvidenceCitation[];
  readonly hiddenFactIds: readonly string[];
  readonly relationshipIds: readonly string[];
  readonly portraitAssetIds: readonly string[];
}

export type TriggerEvaluationStatus =
  | 'need_two_distinct'
  | 'invalid_citation'
  | 'locked_item'
  | 'locked_version'
  | 'prerequisite_missing'
  | 'required_version_locked'
  | 'version_mismatch'
  | 'proposition_mismatch'
  | 'matched'
  | 'already_resolved'
  | 'insufficient';

/**
 * Discriminated union preventing un-unlocked trigger payloads, hints, conclusions,
 * expected propositions, required versions, or prerequisite IDs from leaking before
 * the player satisfies required conditions.
 */
export type TriggerEvaluationResult =
  | {
      readonly status:
        | 'need_two_distinct'
        | 'invalid_citation'
        | 'locked_item'
        | 'locked_version'
        | 'version_mismatch'
        | 'proposition_mismatch'
        | 'insufficient';
      readonly resolvedTriggerIds: readonly TriggerId[];
    }
  | {
      readonly status: 'prerequisite_missing';
      readonly missingPrerequisiteCount: number;
      readonly resolvedTriggerIds: readonly TriggerId[];
    }
  | {
      readonly status: 'required_version_locked';
      readonly missingVersionCount: number;
      readonly resolvedTriggerIds: readonly TriggerId[];
    }
  | {
      readonly status: 'matched';
      readonly trigger: CaseTrigger;
      readonly unlockedDelta: UnlockedDelta;
      readonly resolvedTriggerIds: readonly TriggerId[];
    }
  | {
      readonly status: 'already_resolved';
      readonly trigger: CaseTrigger;
      readonly resolvedTriggerIds: readonly TriggerId[];
    };

export interface CitationTriggerEvaluationOptions {
  readonly propositionId?: DeductionPropositionId;
  readonly expectedPropositionForTrigger?: (
    triggerId: TriggerId,
  ) => DeductionPropositionId | undefined;
}

/**
 * Public, leak-free reason codes returned by evaluateCaseReport on insufficient submissions.
 * Never exposes locked trigger, item, or version identifiers.
 */
export type ReportFailureReasonCode =
  | 'death_nature_marked_insufficient'
  | 'no_evidence_cited'
  | 'invalid_or_locked_citation'
  | 'verdict_combination_unmatched'
  | 'missing_required_deductions'
  | 'missing_required_evidence'
  | 'missing_required_citations'
  | 'citation_version_mismatch';

export type ReportEvaluationResult =
  | {
      readonly status: 'ending_reached';
      readonly ending: CaseEnding;
      readonly matchedPathId?: EndingVerificationPathId;
      readonly resolvedSummary: LocalizedText;
      readonly resolvedNarrative: LocalizedText;
    }
  | {
      readonly status: 'insufficient';
      readonly feedback: InsufficientReportFeedback;
      readonly reasons: readonly ReportFailureReasonCode[];
    };

export interface ResolvedEndingRequirements {
  readonly pathId?: EndingVerificationPathId;
  readonly requiredTriggerIds: readonly TriggerId[];
  readonly requiredItemIds: readonly EvidenceItemId[];
  readonly requiredVersions: Readonly<Record<EvidenceItemId, EvidenceVersionId>>;
  readonly summary: LocalizedText;
  readonly narrative: LocalizedText;
}

/**
 * Single source of truth selecting the active verification path for an ending.
 * For END-D, selects `post_confession` when T07 is resolved, or `objective_pre_confession`
 * when T07 has not been resolved.
 */
export function resolveEndingVerificationPath(
  ending: CaseEnding,
  progress: CaseProgressState,
): ResolvedEndingRequirements {
  const paths: readonly EndingVerificationPath[] | undefined = ending.verificationPaths;
  if (paths && paths.length > 0) {
    const resolvedSet = new Set(progress.resolvedTriggerIds);
    const preferred =
      paths.find(
        (path) =>
          path.requiresTriggerIds !== undefined &&
          path.requiresTriggerIds.length > 0 &&
          path.requiresTriggerIds.every((id) => resolvedSet.has(id)),
      ) ??
      paths.find(
        (path) =>
          path.requiresTriggerIds === undefined || path.requiresTriggerIds.length === 0,
      ) ??
      paths[0]!;
    return {
      pathId: preferred.id,
      requiredTriggerIds: preferred.requiredTriggerIds,
      requiredItemIds: preferred.requiredItemIds,
      requiredVersions: preferred.requiredVersions ?? {},
      summary: preferred.summary,
      narrative: preferred.narrative,
    };
  }
  return {
    requiredTriggerIds: ending.requiredTriggerIds,
    requiredItemIds: ending.requiredItemIds,
    requiredVersions: ending.requiredVersions ?? {},
    summary: ending.summary,
    narrative: ending.narrative,
  };
}

/**
 * Strictly filtered character view safe for UI rendering.
 * Omits raw CharacterProfile, locked hiddenFacts, knowledgeLimits,
 * locked private portraits, and behind-the-scenes reference sheets.
 */
export interface VisibleCharacterState {
  readonly id: CharacterId;
  readonly name: LocalizedText;
  readonly age: number | null;
  readonly role: LocalizedText;
  readonly isPlayer: boolean;
  readonly publicProfile: CharacterProfile['publicProfile'];
  readonly visiblePortraitIds: readonly AssetId[];
  readonly visibleHiddenFacts: readonly CharacterHiddenFact[];
}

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

function computeUnlockedDelta(
  before: CaseProgressState,
  after: CaseProgressState,
): UnlockedDelta {
  const beforeStages = new Set(before.unlockedStageIds);
  const beforeItems = new Set(before.unlockedItemIds);
  const beforeVersions = new Set(before.unlockedVersionKeys);
  const beforeFacts = new Set(before.unlockedHiddenFactIds);
  const beforeRels = new Set(before.unlockedRelationshipIds);
  const beforePortraits = new Set(before.unlockedPortraitAssetIds);

  const evidenceVersions: EvidenceCitation[] = [];
  for (const key of after.unlockedVersionKeys) {
    if (beforeVersions.has(key)) continue;
    const sep = key.indexOf('@');
    if (sep <= 0) continue;
    evidenceVersions.push({
      itemId: key.slice(0, sep),
      versionId: key.slice(sep + 1),
    });
  }

  return {
    stageIds: after.unlockedStageIds.filter((id) => !beforeStages.has(id)),
    evidenceItemIds: after.unlockedItemIds.filter((id) => !beforeItems.has(id)),
    evidenceVersions,
    hiddenFactIds: after.unlockedHiddenFactIds.filter((id) => !beforeFacts.has(id)),
    relationshipIds: after.unlockedRelationshipIds.filter((id) => !beforeRels.has(id)),
    portraitAssetIds: after.unlockedPortraitAssetIds.filter(
      (id) => !beforePortraits.has(id),
    ),
  };
}

/**
 * Strict, versioned, order-independent, idempotent evaluator for Task 05+
 * formal contradiction deductions using EvidenceCitation { itemId, versionId }.
 *
 * Checks:
 * 1. Exactly two distinct items (rejects duplicate items even with different versions).
 * 2. Both citations exist in the pack (rejects unknown itemId or versionId).
 * 3. Both items AND cited versions are unlocked in currentState.
 * 4. Order-independent match against trigger.acceptedPairs (including alternates).
 * 5. Trigger prerequisites resolved (count only on failure — never leaks IDs).
 * 6. Trigger requiredVersions are both unlocked AND actually matched by cited versionId.
 * 7. Optional propositionId matches the trigger's expected proposition.
 * 8. Idempotent on already_resolved triggers (no duplicate unlocks or facts).
 */
export function evaluateCaseTriggerCitations(
  pack: CaseContentPack,
  currentState: CaseProgressState,
  selectedCitations: readonly EvidenceCitation[],
  options?: CitationTriggerEvaluationOptions,
): { readonly nextState: CaseProgressState; readonly result: TriggerEvaluationResult } {
  if (selectedCitations.length !== 2) {
    return {
      nextState: currentState,
      result: {
        status: 'need_two_distinct',
        resolvedTriggerIds: currentState.resolvedTriggerIds,
      },
    };
  }

  const first = selectedCitations[0];
  const second = selectedCitations[1];
  if (
    !first ||
    !second ||
    !first.itemId.trim() ||
    !first.versionId.trim() ||
    !second.itemId.trim() ||
    !second.versionId.trim() ||
    first.itemId === second.itemId
  ) {
    return {
      nextState: currentState,
      result: {
        status: 'need_two_distinct',
        resolvedTriggerIds: currentState.resolvedTriggerIds,
      },
    };
  }

  const itemById = new Map(pack.evidenceItems.map((entry) => [entry.id, entry]));
  const firstItem = itemById.get(first.itemId);
  const secondItem = itemById.get(second.itemId);

  if (
    !firstItem ||
    !secondItem ||
    !firstItem.versions.some((v) => v.versionId === first.versionId) ||
    !secondItem.versions.some((v) => v.versionId === second.versionId)
  ) {
    return {
      nextState: currentState,
      result: {
        status: 'invalid_citation',
        resolvedTriggerIds: currentState.resolvedTriggerIds,
      },
    };
  }

  if (
    !currentState.unlockedItemIds.includes(first.itemId) ||
    !currentState.unlockedItemIds.includes(second.itemId)
  ) {
    return {
      nextState: currentState,
      result: {
        status: 'locked_item',
        resolvedTriggerIds: currentState.resolvedTriggerIds,
      },
    };
  }

  if (
    !currentState.unlockedVersionKeys.includes(
      versionKey(first.itemId, first.versionId),
    ) ||
    !currentState.unlockedVersionKeys.includes(
      versionKey(second.itemId, second.versionId),
    )
  ) {
    return {
      nextState: currentState,
      result: {
        status: 'locked_version',
        resolvedTriggerIds: currentState.resolvedTriggerIds,
      },
    };
  }

  const pairKey = normalizePair(first.itemId, second.itemId);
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
        missingPrerequisiteCount: missingPrerequisites.length,
        resolvedTriggerIds: currentState.resolvedTriggerIds,
      },
    };
  }

  const requiredEntries = Object.entries(trigger.requiredVersions ?? {});
  const missingVersions = requiredEntries.filter(
    ([itemId, reqVer]) =>
      !currentState.unlockedVersionKeys.includes(versionKey(itemId, reqVer)),
  );

  const requiredOptionEntries = Object.entries(trigger.requiredVersionOptions ?? {});
  const missingOptionVersions = requiredOptionEntries.filter(
    ([itemId, allowedVers]) =>
      !allowedVers.some((ver) =>
        currentState.unlockedVersionKeys.includes(versionKey(itemId, ver)),
      ),
  );

  const totalMissingVersions = missingVersions.length + missingOptionVersions.length;
  if (totalMissingVersions > 0) {
    return {
      nextState: {
        ...currentState,
        attemptCount: nextAttemptCount,
      },
      result: {
        status: 'required_version_locked',
        missingVersionCount: totalMissingVersions,
        resolvedTriggerIds: currentState.resolvedTriggerIds,
      },
    };
  }

  // Strictly verify the player's actual cited version matches trigger.requiredVersions
  // and any allowed version sets in trigger.requiredVersionOptions.
  const citedByItem = new Map<EvidenceItemId, EvidenceVersionId>([
    [first.itemId, first.versionId],
    [second.itemId, second.versionId],
  ]);
  for (const [reqItemId, reqVer] of requiredEntries) {
    const citedVer = citedByItem.get(reqItemId);
    if (citedVer !== undefined && citedVer !== reqVer) {
      return {
        nextState: {
          ...currentState,
          attemptCount: nextAttemptCount,
        },
        result: {
          status: 'version_mismatch',
          resolvedTriggerIds: currentState.resolvedTriggerIds,
        },
      };
    }
  }
  for (const [reqItemId, allowedVers] of requiredOptionEntries) {
    const citedVer = citedByItem.get(reqItemId);
    if (citedVer !== undefined && !allowedVers.includes(citedVer)) {
      return {
        nextState: {
          ...currentState,
          attemptCount: nextAttemptCount,
        },
        result: {
          status: 'version_mismatch',
          resolvedTriggerIds: currentState.resolvedTriggerIds,
        },
      };
    }
  }

  // Check claimed investigative proposition when provided.
  const expectedProposition = options?.expectedPropositionForTrigger?.(trigger.id);
  if (
    expectedProposition !== undefined &&
    options?.propositionId !== expectedProposition
  ) {
    return {
      nextState: {
        ...currentState,
        attemptCount: nextAttemptCount,
      },
      result: {
        status: 'proposition_mismatch',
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
      unlockedDelta: computeUnlockedDelta(currentState, nextState),
      resolvedTriggerIds: nextState.resolvedTriggerIds,
    },
  };
}

/**
 * Legacy item-ID-only evaluator retained for Task 02 validation & backwards compatibility.
 * New gameplay callers MUST use evaluateCaseTriggerCitations() with exact EvidenceCitation.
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
        missingPrerequisiteCount: missingPrerequisites.length,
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

  const missingOptionCount = Object.entries(trigger.requiredVersionOptions ?? {}).filter(
    ([itemId, allowedVers]) =>
      !allowedVers.some((ver) =>
        currentState.unlockedVersionKeys.includes(versionKey(itemId, ver)),
      ),
  ).length;

  const totalMissingVersions = missingVersions.length + missingOptionCount;
  if (totalMissingVersions > 0) {
    return {
      nextState: {
        ...currentState,
        attemptCount: nextAttemptCount,
      },
      result: {
        status: 'required_version_locked',
        missingVersionCount: totalMissingVersions,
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
      unlockedDelta: computeUnlockedDelta(currentState, nextState),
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
 * Requires valid, unlocked, versioned evidence citations matching the target ending's
 * required items and versions — unrelated citations or guessed verdicts cannot bypass gating.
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

  if (submission.citations.length === 0) {
    return {
      status: 'insufficient',
      feedback: pack.insufficientFeedback,
      reasons: ['no_evidence_cited'],
    };
  }

  const itemById = new Map(pack.evidenceItems.map((item) => [item.id, item]));
  const citedVersionKeys = new Set<string>();
  const citedItemIds = new Set<string>();

  for (const citation of submission.citations) {
    const item = itemById.get(citation.itemId);
    if (!item || !progress.unlockedItemIds.includes(citation.itemId)) {
      return {
        status: 'insufficient',
        feedback: pack.insufficientFeedback,
        reasons: ['invalid_or_locked_citation'],
      };
    }
    const versionExists = item.versions.some((v) => v.versionId === citation.versionId);
    const key = versionKey(citation.itemId, citation.versionId);
    if (!versionExists || !progress.unlockedVersionKeys.includes(key)) {
      return {
        status: 'insufficient',
        feedback: pack.insufficientFeedback,
        reasons: ['invalid_or_locked_citation'],
      };
    }
    citedItemIds.add(citation.itemId);
    citedVersionKeys.add(key);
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

  const activeRequirements = resolveEndingVerificationPath(matchedEnding, progress);
  const reasons = new Set<ReportFailureReasonCode>();

  for (const triggerId of activeRequirements.requiredTriggerIds) {
    if (!progress.resolvedTriggerIds.includes(triggerId)) {
      reasons.add('missing_required_deductions');
    }
  }

  for (const itemId of activeRequirements.requiredItemIds) {
    if (!progress.unlockedItemIds.includes(itemId)) {
      reasons.add('missing_required_evidence');
    } else if (!citedItemIds.has(itemId)) {
      reasons.add('missing_required_citations');
    }
  }

  for (const [itemId, reqVer] of Object.entries(activeRequirements.requiredVersions)) {
    const key = versionKey(itemId, reqVer);
    if (!progress.unlockedVersionKeys.includes(key)) {
      reasons.add('missing_required_evidence');
    } else if (!citedVersionKeys.has(key)) {
      if (citedItemIds.has(itemId)) {
        reasons.add('citation_version_mismatch');
      } else {
        reasons.add('missing_required_citations');
      }
    }
  }

  if (reasons.size > 0) {
    return {
      status: 'insufficient',
      feedback: pack.insufficientFeedback,
      reasons: Array.from(reasons),
    };
  }

  return {
    status: 'ending_reached',
    ending: matchedEnding,
    matchedPathId: activeRequirements.pathId,
    resolvedSummary: activeRequirements.summary,
    resolvedNarrative: activeRequirements.narrative,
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

/**
 * Returns ONLY the character fields permitted at the player's current investigation state.
 * Never exposes locked hiddenFacts, knowledgeLimits, locked private portraits, or sheets.
 */
export function getVisibleCharacterState(
  pack: CaseContentPack,
  progress: CaseProgressState,
  characterId: CharacterId,
): VisibleCharacterState | null {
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
    id: character.id,
    name: character.name,
    age: character.age,
    role: character.role,
    isPlayer: character.isPlayer,
    publicProfile: character.publicProfile,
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
