import type {
  CaseContentPack,
  CaseProgressState,
  CaseTrigger,
  EvidenceItemId,
  EvidenceVersionId,
  HintTier,
  TriggerId,
} from '@/content';
import { versionKey } from '@/content';
import type { LocalizedText } from '@/modules/i18n/types';
import type { EligibleHintTarget, GuidanceState, ResolvedHintTierView } from './types';

/**
 * Neutral, spoiler-free direction labels for T01–T11.
 * Displayed before a player expands any hint tier so no hidden fact, secret identity,
 * locked evidence ID, or ending twist is revealed prematurely.
 */
const NEUTRAL_DIRECTION_LABELS: Readonly<Record<TriggerId, LocalizedText>> = {
  T01: {
    'zh-CN': '监控行为比对方向',
    'en-US': 'CCTV Behavior Comparison',
  },
  T02: {
    'zh-CN': '到访时间与位置陈述',
    'en-US': 'Arrival Log vs. Statement',
  },
  T03: {
    'zh-CN': '生理监测与法医异常',
    'en-US': 'Telemetry & Lab Anomalies',
  },
  T04: {
    'zh-CN': '研究档案与检验印证',
    'en-US': 'Research & Lab Cross-Check',
  },
  T05: {
    'zh-CN': '补充条项与证词缺口',
    'en-US': 'New Clause vs. Testimony',
  },
  T06: {
    'zh-CN': '私下往来与法务草案',
    'en-US': 'Contacts & Legal Draft',
  },
  T07: {
    'zh-CN': '现行权益与风险记录',
    'en-US': 'Active Rights & Risk Logs',
  },
  T08: {
    'zh-CN': '运行任务与请求时序',
    'en-US': 'Task & Request Timing',
  },
  T09: {
    'zh-CN': '双层审计执行状态',
    'en-US': 'Dual-Tier Audit Status',
  },
  T10: {
    'zh-CN': '事故鉴定与运行链条',
    'en-US': 'Forensics & Active Task',
  },
  T11: {
    'zh-CN': '死亡区间与到访先后',
    'en-US': 'Death Window vs. Arrival',
  },
};

function isItemUnlockedLocal(
  progress: CaseProgressState,
  itemId: EvidenceItemId,
): boolean {
  return progress.unlockedItemIds.includes(itemId);
}

function isVersionUnlockedLocal(
  progress: CaseProgressState,
  itemId: EvidenceItemId,
  versionId: EvidenceVersionId,
): boolean {
  return (
    isItemUnlockedLocal(progress, itemId) &&
    progress.unlockedVersionKeys.includes(versionKey(itemId, versionId))
  );
}

function getUnlockedRequiredVersions(
  progress: CaseProgressState,
  trigger: CaseTrigger,
  itemId: EvidenceItemId,
): readonly EvidenceVersionId[] | null {
  const fixedReq = trigger.requiredVersions?.[itemId];
  if (fixedReq) {
    return isVersionUnlockedLocal(progress, itemId, fixedReq) ? [fixedReq] : null;
  }
  const optReqs = trigger.requiredVersionOptions?.[itemId];
  if (optReqs && optReqs.length > 0) {
    const unlockedOpts = optReqs.filter((v) =>
      isVersionUnlockedLocal(progress, itemId, v),
    );
    return unlockedOpts.length > 0 ? unlockedOpts : null;
  }
  return [];
}

function getEligiblePairsForTrigger(
  progress: CaseProgressState,
  trigger: CaseTrigger,
): ReadonlyArray<{
  readonly itemA: EvidenceItemId;
  readonly versionsA: readonly EvidenceVersionId[];
  readonly itemB: EvidenceItemId;
  readonly versionsB: readonly EvidenceVersionId[];
}> {
  const out: Array<{
    readonly itemA: EvidenceItemId;
    readonly versionsA: readonly EvidenceVersionId[];
    readonly itemB: EvidenceItemId;
    readonly versionsB: readonly EvidenceVersionId[];
  }> = [];

  for (const [itemA, itemB] of trigger.acceptedPairs) {
    if (!isItemUnlockedLocal(progress, itemA) || !isItemUnlockedLocal(progress, itemB)) {
      continue;
    }
    const versionsA = getUnlockedRequiredVersions(progress, trigger, itemA);
    const versionsB = getUnlockedRequiredVersions(progress, trigger, itemB);
    if (versionsA === null || versionsB === null) continue;
    out.push({ itemA, versionsA, itemB, versionsB });
  }
  return out;
}

function isTriggerEligibleForHint(
  progress: CaseProgressState,
  trigger: CaseTrigger,
): boolean {
  if (progress.resolvedTriggerIds.includes(trigger.id)) return false;
  const resolvedSet = new Set(progress.resolvedTriggerIds);
  if (trigger.prerequisiteTriggerIds.some((id) => !resolvedSet.has(id))) {
    return false;
  }
  return getEligiblePairsForTrigger(progress, trigger).length > 0;
}

function formatCitationRef(
  itemId: EvidenceItemId,
  versions: readonly EvidenceVersionId[],
): string {
  if (versions.length === 0) return itemId;
  if (versions.length === 1) return `${itemId} ${versions[0]}`;
  return `${itemId} (${versions.join(' / ')})`;
}

/**
 * Dynamically builds the Tier 3 suggestion strictly from currently unlocked items
 * and versions so locked versions (e.g. E04-B v3 before T05) are never leaked.
 */
function buildDynamicTier3Text(
  pack: CaseContentPack,
  progress: CaseProgressState,
  trigger: CaseTrigger,
): LocalizedText | null {
  const pairs = getEligiblePairsForTrigger(progress, trigger);
  if (pairs.length === 0) return null;

  const baseHint = trigger.hints.find((h) => h.tier === 3);
  // For multi-pair triggers (T10, T11), render strictly the unlocked pairs & versions
  if (trigger.id === 'T10' || trigger.id === 'T11') {
    const itemById = new Map(pack.evidenceItems.map((i) => [i.id, i]));
    const formattedZh = pairs
      .map((p) => {
        const aTitle = itemById.get(p.itemA)?.title['zh-CN'] ?? p.itemA;
        const bTitle = itemById.get(p.itemB)?.title['zh-CN'] ?? p.itemB;
        return `${aTitle}（${formatCitationRef(p.itemA, p.versionsA)}）与 ${bTitle}（${formatCitationRef(p.itemB, p.versionsB)}）`;
      })
      .join('，或 ');
    const formattedEn = pairs
      .map((p) => {
        const aTitle = itemById.get(p.itemA)?.title['en-US'] ?? p.itemA;
        const bTitle = itemById.get(p.itemB)?.title['en-US'] ?? p.itemB;
        return `${aTitle} (${formatCitationRef(p.itemA, p.versionsA)}) with ${bTitle} (${formatCitationRef(p.itemB, p.versionsB)})`;
      })
      .join(', or ');
    return {
      'zh-CN': `可以尝试比对已解锁组合：${formattedZh}。选择合适命题后手动提交。`,
      'en-US': `Try pairing unlocked records: ${formattedEn}. Choose an appropriate claim and submit manually.`,
    };
  }

  return baseHint ? baseHint.text : null;
}

/**
 * Pure, leak-free projection of all currently eligible progressive hint targets.
 *
 * Guarantees:
 * - Covers all triggers T01–T11.
 * - Never returns already resolved triggers.
 * - Never returns triggers with unmet prerequisites or locked items/versions.
 * - Nonlinear paths (T08–T11) are immediately eligible once their own evidence unlocks,
 *   NEVER requiring CEO confession (T07).
 * - Only returns tier texts up to the player's explicitly requested revealedTier.
 */
export function getEligibleHintTargets(
  pack: CaseContentPack,
  progress: CaseProgressState,
  guidance: GuidanceState,
): readonly EligibleHintTarget[] {
  const targets: EligibleHintTarget[] = [];

  for (const trigger of pack.triggers) {
    if (!isTriggerEligibleForHint(progress, trigger)) continue;

    const rawRevealed = guidance.hints.revealedTierByTrigger[trigger.id];
    const revealedTier: 0 | HintTier =
      rawRevealed === 1 || rawRevealed === 2 || rawRevealed === 3 ? rawRevealed : 0;

    const unlockedTiers: ResolvedHintTierView[] = [];
    for (const tier of [1, 2, 3] as const) {
      if (tier > revealedTier) break;
      const base = trigger.hints.find((h) => h.tier === tier);
      if (!base) continue;
      const text =
        tier === 3
          ? (buildDynamicTier3Text(pack, progress, trigger) ?? base.text)
          : base.text;
      unlockedTiers.push({
        tier,
        label: base.label,
        text,
      });
    }

    const nextTier: HintTier | null =
      revealedTier < 3 ? ((revealedTier + 1) as HintTier) : null;

    targets.push({
      triggerId: trigger.id,
      stageId: trigger.stageId,
      directionLabel: NEUTRAL_DIRECTION_LABELS[trigger.id],
      independentOfConfession: trigger.canResolveBeforeConfession,
      revealedTier,
      nextTier,
      unlockedTiers,
    });
  }

  return targets;
}

/**
 * Drops revealed hint entries for triggers that are no longer eligible (either
 * resolved or locked after a snapshot rollback).
 */
export function reconcileHintsForProgress(
  pack: CaseContentPack,
  progress: CaseProgressState,
  guidance: GuidanceState,
): GuidanceState {
  const eligibleIds = new Set(
    pack.triggers.filter((t) => isTriggerEligibleForHint(progress, t)).map((t) => t.id),
  );

  const nextRevealed: Partial<Record<TriggerId, HintTier>> = {};
  let changed = false;
  for (const [key, val] of Object.entries(guidance.hints.revealedTierByTrigger)) {
    const triggerId = key as TriggerId;
    if (eligibleIds.has(triggerId) && (val === 1 || val === 2 || val === 3)) {
      nextRevealed[triggerId] = val;
    } else {
      changed = true;
    }
  }

  const activeTriggerStillValid =
    guidance.hints.activeTriggerId !== null &&
    eligibleIds.has(guidance.hints.activeTriggerId);
  const nextActiveTriggerId = activeTriggerStillValid
    ? guidance.hints.activeTriggerId
    : null;

  if (!changed && nextActiveTriggerId === guidance.hints.activeTriggerId) {
    return guidance;
  }

  return {
    ...guidance,
    hints: {
      ...guidance.hints,
      activeTriggerId: nextActiveTriggerId,
      revealedTierByTrigger: nextRevealed,
    },
  };
}

export function setHintsPanelOpen(guidance: GuidanceState, open: boolean): GuidanceState {
  if (!guidance.hints.enabled && open) return guidance;
  if (guidance.hints.panelOpen === open) return guidance;
  return {
    ...guidance,
    hints: {
      ...guidance.hints,
      panelOpen: open,
    },
  };
}

export function selectHintTarget(
  pack: CaseContentPack,
  progress: CaseProgressState,
  guidance: GuidanceState,
  triggerId: TriggerId,
): GuidanceState {
  if (!guidance.hints.enabled) return guidance;
  const trigger = pack.triggers.find((t) => t.id === triggerId);
  if (!trigger || !isTriggerEligibleForHint(progress, trigger)) return guidance;
  return {
    ...guidance,
    hints: {
      ...guidance.hints,
      activeTriggerId: triggerId,
    },
  };
}

/**
 * Reveals the next tier (1 -> 2 -> 3) strictly on explicit player request.
 * Never skips directly to Tier 3, never reveals locked triggers, and never
 * submits or alters case progress.
 */
export function requestNextHintTier(
  pack: CaseContentPack,
  progress: CaseProgressState,
  guidance: GuidanceState,
  triggerId: TriggerId,
): GuidanceState {
  if (!guidance.hints.enabled) return guidance;
  const trigger = pack.triggers.find((t) => t.id === triggerId);
  if (!trigger || !isTriggerEligibleForHint(progress, trigger)) return guidance;

  const current = guidance.hints.revealedTierByTrigger[triggerId] ?? 0;
  if (current >= 3) return guidance;
  const nextTier = (current + 1) as HintTier;
  const nextSeq = guidance.stats.sequence + 1;

  return {
    ...guidance,
    hints: {
      ...guidance.hints,
      panelOpen: true,
      activeTriggerId: triggerId,
      revealedTierByTrigger: {
        ...guidance.hints.revealedTierByTrigger,
        [triggerId]: nextTier,
      },
    },
    stats: {
      ...guidance.stats,
      sequence: nextSeq,
      hintRequests: [
        ...guidance.stats.hintRequests,
        {
          triggerId,
          stageId: trigger.stageId,
          tier: nextTier,
          sequence: nextSeq,
        },
      ],
    },
  };
}

export function setHintsEnabled(
  guidance: GuidanceState,
  enabled: boolean,
): GuidanceState {
  if (guidance.hints.enabled === enabled) return guidance;
  return {
    ...guidance,
    hints: {
      ...guidance.hints,
      enabled,
      panelOpen: enabled ? guidance.hints.panelOpen : false,
    },
    stats: {
      ...guidance.stats,
      hintsDisabledCount: enabled
        ? guidance.stats.hintsDisabledCount
        : guidance.stats.hintsDisabledCount + 1,
      hintsReenabledCount: enabled
        ? guidance.stats.hintsReenabledCount + 1
        : guidance.stats.hintsReenabledCount,
    },
  };
}
