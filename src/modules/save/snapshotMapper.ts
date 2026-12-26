import type {
  CaseContentPack,
  CaseProgressState,
  CaseStageId,
  EndingId,
  EvidenceItemId,
  TriggerId,
} from '@/content';
import { createInitialCaseProgress, versionKey } from '@/content';
import type { Locale } from '@/modules/i18n/types';
import {
  createInitialWorkbenchState,
  type InvestigationWorkbenchState,
} from '@/modules/workbench';
import type { ProgressSnapshot } from './types';

export const SUPPORTED_SAVE_CONTENT_VERSION = '1.0.0';

const STAGE_ORDER: readonly CaseStageId[] = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'];

function deriveHighestStage(progress: CaseProgressState): CaseStageId {
  let highestIdx = 0;
  for (const stage of progress.unlockedStageIds) {
    const idx = STAGE_ORDER.indexOf(stage);
    if (idx > highestIdx) highestIdx = idx;
  }
  return STAGE_ORDER[highestIdx] ?? 'S1';
}

function deriveHintLevelByStage(
  pack: CaseContentPack,
  state: InvestigationWorkbenchState,
): Readonly<Record<string, number>> {
  const byStage: Record<string, number> = {};
  const revealed = state.guidance.hints.revealedTierByTrigger;
  for (const trigger of pack.triggers) {
    const tier = revealed[trigger.id];
    if (typeof tier === 'number' && tier > 0) {
      const existing = byStage[trigger.stageId] ?? 0;
      if (tier > existing) {
        byStage[trigger.stageId] = Math.min(3, tier);
      }
    }
  }
  return byStage;
}

/**
 * Projects live investigation workbench state into a strictly minimized ProgressSnapshot.
 * Excludes all testimony prose, free notes, PII, credentials, and transient UI scroll offsets.
 */
export function workbenchStateToSnapshot(
  pack: CaseContentPack,
  state: InvestigationWorkbenchState,
  locale: Locale,
  revision = 0,
): ProgressSnapshot {
  const unlockedEvidenceIds = [
    ...new Set([
      ...state.progress.unlockedItemIds,
      ...state.progress.unlockedVersionKeys,
    ]),
  ].sort();

  const resolvedTriggerIds = [...new Set(state.progress.resolvedTriggerIds)].sort();
  const endingId: EndingId | null = state.closingReport.activeEnding?.endingId ?? null;

  return {
    caseId: pack.metadata.caseId,
    contentVersion: pack.metadata.contentVersion,
    locale,
    stage: deriveHighestStage(state.progress),
    unlockedEvidenceIds,
    resolvedTriggerIds,
    hintLevelByStage: deriveHintLevelByStage(pack, state),
    endingId,
    revision,
    updatedAt: new Date().toISOString(),
  };
}

export function checkSnapshotCompatibility(
  pack: CaseContentPack,
  snapshot: ProgressSnapshot,
):
  | { readonly compatible: true }
  | {
      readonly compatible: false;
      readonly reason: 'case_mismatch' | 'version_mismatch';
    } {
  if (snapshot.caseId !== pack.metadata.caseId) {
    return { compatible: false, reason: 'case_mismatch' };
  }
  if (snapshot.contentVersion !== pack.metadata.contentVersion) {
    return { compatible: false, reason: 'version_mismatch' };
  }
  return { compatible: true };
}

/**
 * Reconstructs a valid InvestigationWorkbenchState from a compatible minimized snapshot.
 * Safely intersects unlocked IDs with the active content pack so stale/unknown IDs never crash.
 */
export function snapshotToWorkbenchState(
  pack: CaseContentPack,
  snapshot: ProgressSnapshot,
): InvestigationWorkbenchState {
  const compatibility = checkSnapshotCompatibility(pack, snapshot);
  if (!compatibility.compatible) {
    throw new Error(`Incompatible cloud save snapshot: ${compatibility.reason}`);
  }

  const base = createInitialCaseProgress(pack);
  const validItemIds = new Set(pack.evidenceItems.map((i) => i.id));
  const validVersionKeys = new Set(
    pack.evidenceItems.flatMap((i) =>
      i.versions.map((v) => versionKey(i.id, v.versionId)),
    ),
  );
  const validTriggers = new Set<string>(pack.triggers.map((t) => t.id));

  const restoredItems = new Set<EvidenceItemId>(base.unlockedItemIds);
  const restoredVersions = new Set<string>(base.unlockedVersionKeys);

  for (const id of snapshot.unlockedEvidenceIds) {
    if (id.includes('@')) {
      if (validVersionKeys.has(id)) restoredVersions.add(id);
    } else if (validItemIds.has(id)) {
      restoredItems.add(id);
    }
  }

  const restoredTriggers = snapshot.resolvedTriggerIds.filter((t): t is TriggerId =>
    validTriggers.has(t),
  );

  const unlockedStageIdx = Math.max(0, STAGE_ORDER.indexOf(snapshot.stage));
  const unlockedStageIds = new Set<CaseStageId>(
    STAGE_ORDER.slice(0, unlockedStageIdx + 1),
  );
  const unlockedHiddenFactIds = new Set<string>(base.unlockedHiddenFactIds);
  const unlockedRelationshipIds = new Set<string>(base.unlockedRelationshipIds);
  const unlockedPortraitAssetIds = new Set<string>(base.unlockedPortraitAssetIds);

  for (const triggerId of restoredTriggers) {
    const trigger = pack.triggers.find((t) => t.id === triggerId);
    if (!trigger) continue;
    for (const st of trigger.unlocks.stageIds) {
      unlockedStageIds.add(st);
    }
    for (const item of trigger.unlocks.evidenceItemIds) {
      restoredItems.add(item);
    }
    for (const ev of trigger.unlocks.evidenceVersions) {
      restoredVersions.add(versionKey(ev.itemId, ev.versionId));
    }
    for (const fact of trigger.unlocks.hiddenFactIds) {
      unlockedHiddenFactIds.add(fact);
    }
    for (const rel of trigger.unlocks.relationshipIds) {
      unlockedRelationshipIds.add(rel);
    }
    for (const asset of trigger.unlocks.portraitAssetIds) {
      unlockedPortraitAssetIds.add(asset);
    }
  }

  const restoredProgress: CaseProgressState = {
    unlockedStageIds: STAGE_ORDER.filter((s) => unlockedStageIds.has(s)),
    unlockedItemIds: [...restoredItems],
    unlockedVersionKeys: [...restoredVersions],
    resolvedTriggerIds: restoredTriggers,
    unlockedHiddenFactIds: [...unlockedHiddenFactIds],
    unlockedRelationshipIds: [...unlockedRelationshipIds],
    unlockedPortraitAssetIds: [...unlockedPortraitAssetIds],
    attemptCount: restoredTriggers.length,
  };

  return createInitialWorkbenchState(pack, restoredProgress);
}

/** Lightweight fingerprint for coalescing identical save writes. */
export function snapshotFingerprint(snapshot: ProgressSnapshot): string {
  return JSON.stringify({
    c: snapshot.caseId,
    v: snapshot.contentVersion,
    l: snapshot.locale,
    s: snapshot.stage,
    e: snapshot.unlockedEvidenceIds,
    t: snapshot.resolvedTriggerIds,
    h: snapshot.hintLevelByStage,
    end: snapshot.endingId,
  });
}

export function hasMeaningfulProgress(snapshot: ProgressSnapshot): boolean {
  return (
    snapshot.resolvedTriggerIds.length > 0 ||
    snapshot.endingId !== null ||
    snapshot.stage !== 'S1'
  );
}
