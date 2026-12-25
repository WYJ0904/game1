import { versionKey } from '@/content';
import type {
  CaseContentPack,
  CaseProgressState,
  EvidenceCitation,
  EvidenceItemId,
} from '@/content';
import type { TriggerId } from '@/content/schema';
import type { LocalizedText } from '@/modules/i18n/types';

export type EndgamePillarId =
  | 'death_and_accident'
  | 'ceo_attempt_and_outcome'
  | 'partner_visit_and_conduct'
  | 'lawyer_disclosure_and_boundary';

export interface EndgamePillarSpec {
  readonly id: EndgamePillarId;
  readonly neutralLabel: LocalizedText;
  readonly completedLabel: LocalizedText;
  readonly incompleteSummary: LocalizedText;
  readonly completedSummary: LocalizedText;
  readonly requiredTriggerIds: readonly TriggerId[];
  readonly requiredItemIds: readonly EvidenceItemId[];
  readonly requiredCitations: readonly EvidenceCitation[];
  readonly revealCompletedLabelAfterTriggerIds?: readonly TriggerId[];
}

export interface EndgamePillarStatus {
  readonly id: EndgamePillarId;
  readonly label: LocalizedText;
  readonly summary: LocalizedText;
  readonly completed: boolean;
}

export interface EndgameFactChainReadiness {
  readonly pillars: readonly EndgamePillarStatus[];
  readonly completedCount: number;
  readonly totalCount: number;
  readonly readyForTrueEndingReport: boolean;
}

/**
 * Pure four-pillar endgame fact-chain checklist aligned exactly with END-D.
 * Incomplete pillars use spoiler-free neutral labels so players never learn
 * undisclosed secrets (lawyer disclosure, CEO attempt, or independent accident)
 * before establishing the corresponding evidence.
 */
const ENDGAME_PILLAR_SPECS: readonly EndgamePillarSpec[] = [
  {
    id: 'death_and_accident',
    neutralLabel: {
      'zh-CN': '死亡性质与事故成因',
      'en-US': 'Nature of Death & Accident Cause',
    },
    completedLabel: {
      'zh-CN': '死亡性质及独立事故链（已核实）',
      'en-US': 'Death Nature & Independent Accident Chain (Verified)',
    },
    incompleteSummary: {
      'zh-CN': '待完整核验生理监测、研究关联、设备运行链与独立工程鉴定。',
      'en-US':
        'Pending full verification of telemetry, research links, runtime logs, and engineering forensics.',
    },
    completedSummary: {
      'zh-CN':
        '已建立独立复合事故链：20:47 异常→20:49 自动任务独占→20:52 自身电气故障与面板破裂，与未执行的 R-8841 无因果联系。',
      'en-US':
        'Independent compound accident chain verified: 20:47 anomaly → 20:49 exclusive auto-task → 20:52 internal fault & panel fracture, decoupled from unexecuted R-8841.',
    },
    requiredTriggerIds: ['T03', 'T04', 'T08', 'T09', 'T10'],
    requiredItemIds: [
      'E05-A',
      'E05-B',
      'E06-A',
      'E06-B',
      'E09-A',
      'E09-B',
      'E10-A',
      'E10-B',
    ],
    requiredCitations: [{ itemId: 'E02-B', versionId: 'v2' }],
  },
  {
    id: 'ceo_attempt_and_outcome',
    neutralLabel: {
      'zh-CN': '管理层行为与实际结果',
      'en-US': 'Executive Conduct & Actual Outcome',
    },
    completedLabel: {
      'zh-CN': 'CEO 动机、企图与实际结果（已核实）',
      'en-US': 'CEO Motive, Attempt & Outcome (Verified)',
    },
    incompleteSummary: {
      'zh-CN': '待核实管理层相关动机、行为陈述及底层设备实际执行结果。',
      'en-US':
        'Pending verification of executive motive, statements, and device-tier execution outcome.',
    },
    completedSummary: {
      'zh-CN':
        'CEO 具商业动机并实施了犯罪企图（真诚认罪），但 R-8841 在设备端未执行且无延迟执行；未造成死亡不等于毫无责任。',
      'en-US':
        'CEO held motive and committed an attempt (sincere confession), yet R-8841 never executed with zero delayed execution; non-causation never absolves responsibility.',
    },
    requiredTriggerIds: ['T07', 'T08', 'T09', 'T10'],
    requiredItemIds: ['E08-A', 'E09-A', 'E10-A', 'E10-B', 'E10-C'],
    requiredCitations: [{ itemId: 'E10-C', versionId: 'v2' }],
    revealCompletedLabelAfterTriggerIds: ['T07'],
  },
  {
    id: 'partner_visit_and_conduct',
    neutralLabel: {
      'zh-CN': '伴侣到访与现场行为',
      'en-US': 'Partner Visit & Scene Conduct',
    },
    completedLabel: {
      'zh-CN': '伴侣到访、隐瞒与现场行为（已核实）',
      'en-US': 'Partner Visit, Concealment & Scene Conduct (Verified)',
    },
    incompleteSummary: {
      'zh-CN': '待核实伴侣到访经过、死后外观变化说明及独立死亡时间区间复核。',
      'en-US':
        'Pending verification of partner arrival, post-mortem appearance account, and independent death-window review.',
    },
    completedSummary: {
      'zh-CN':
        '死亡早于约 21:10 到访，排除伴侣造成本次死亡；仍保留其隐瞒到访及改变现场外观的不当行为记录。',
      'en-US':
        'Death preceded the ~21:10 arrival, ruling out the partner as cause of death, while retaining concealment and scene-alteration records.',
    },
    requiredTriggerIds: ['T02', 'T05', 'T11'],
    requiredItemIds: ['E02-A', 'E03-C', 'E04-B', 'E06-C'],
    requiredCitations: [
      { itemId: 'E02-A', versionId: 'v2' },
      { itemId: 'E04-B', versionId: 'v3' },
    ],
  },
  {
    id: 'lawyer_disclosure_and_boundary',
    neutralLabel: {
      'zh-CN': '法律顾问往来与知情范围',
      'en-US': 'Legal Counsel Contact & Scope',
    },
    completedLabel: {
      'zh-CN': '律师泄密及其知情边界（已核实）',
      'en-US': 'Lawyer Disclosure & Knowledge Limit (Verified)',
    },
    incompleteSummary: {
      'zh-CN': '待核实私人律师与公司高层之间的往来性质及知情边界。',
      'en-US':
        'Pending verification of contacts between private counsel and leadership and knowledge boundaries.',
    },
    completedSummary: {
      'zh-CN':
        '律师出于旧案报恩及公司忧虑透露离职与未生效草案计划，但不掌握任何犯罪意图，亦未造成死亡。',
      'en-US':
        'Counsel disclosed departure and draft plans out of past-case gratitude and company concern, with zero knowledge of criminal intent.',
    },
    requiredTriggerIds: ['T06'],
    requiredItemIds: ['E07-B'],
    requiredCitations: [{ itemId: 'E07-B', versionId: 'v2' }],
    revealCompletedLabelAfterTriggerIds: ['T06'],
  },
];

/**
 * Evaluates whether the player has satisfied ALL four endgame fact-chain pillars
 * AND every prerequisite declared by the true ending (END-D).
 * Pure, side-effect-free, and reusable by Task 13 closing report gating.
 */
export function evaluateEndgameFactChain(
  pack: CaseContentPack,
  progress: CaseProgressState,
): EndgameFactChainReadiness {
  const resolvedSet = new Set(progress.resolvedTriggerIds);
  const itemSet = new Set(progress.unlockedItemIds);
  const versionSet = new Set(progress.unlockedVersionKeys);

  const pillars: EndgamePillarStatus[] = ENDGAME_PILLAR_SPECS.map((spec) => {
    const triggersOk = spec.requiredTriggerIds.every((id) => resolvedSet.has(id));
    const itemsOk = spec.requiredItemIds.every((id) => itemSet.has(id));
    const versionsOk = spec.requiredCitations.every((cit) =>
      versionSet.has(versionKey(cit.itemId, cit.versionId)),
    );
    const completed = triggersOk && itemsOk && versionsOk;

    const canRevealCompletedLabel =
      completed ||
      (spec.revealCompletedLabelAfterTriggerIds !== undefined &&
        spec.revealCompletedLabelAfterTriggerIds.every((id) => resolvedSet.has(id)));

    return {
      id: spec.id,
      label: canRevealCompletedLabel ? spec.completedLabel : spec.neutralLabel,
      summary: completed ? spec.completedSummary : spec.incompleteSummary,
      completed,
    };
  });

  const completedCount = pillars.filter((p) => p.completed).length;

  const trueEnding = pack.endings.find((e) => e.kind === 'true');
  const endDReady =
    trueEnding !== undefined &&
    trueEnding.requiredTriggerIds.every((id) => resolvedSet.has(id)) &&
    trueEnding.requiredItemIds.every((id) => itemSet.has(id)) &&
    Object.entries(trueEnding.requiredVersions ?? {}).every(([itemId, verId]) =>
      versionSet.has(versionKey(itemId, verId)),
    );

  return {
    pillars,
    completedCount,
    totalCount: pillars.length,
    readyForTrueEndingReport: completedCount === pillars.length && endDReady,
  };
}
