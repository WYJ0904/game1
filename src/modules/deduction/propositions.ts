import type { DeductionPropositionId } from '@/content';
import type { TriggerId } from '@/content/schema';
import type { LocalizedText } from '@/modules/i18n/types';

export interface DeductionPropositionOption {
  readonly id: DeductionPropositionId;
  readonly label: LocalizedText;
  readonly shortDesc: LocalizedText;
}

/**
 * Fixed, neutral, spoiler-free set of investigative claim categories.
 * Always presented identically regardless of which two evidence records are pinned,
 * so the UI never hints at the expected answer or exposes hidden rules.
 */
export const DEDUCTION_PROPOSITIONS: readonly DeductionPropositionOption[] = [
  {
    id: 'identity_link',
    label: {
      'zh-CN': '身份关联或行为相似',
      'en-US': 'Identity link or behavioral similarity',
    },
    shortDesc: {
      'zh-CN': '两条记录提示不同外观或片段间可能存在同一人联系（假说）',
      'en-US':
        'Two records suggest a possible identity link across appearances or clips (hypothesis)',
    },
  },
  {
    id: 'testimony_contradiction',
    label: {
      'zh-CN': '证词与客观记录矛盾',
      'en-US': 'Statement contradicts a record',
    },
    shortDesc: {
      'zh-CN': '口头陈述与时间、位置或已知规则之间存在冲突或缺口',
      'en-US': 'A statement conflicts with timestamps, locations, or documented rules',
    },
  },
  {
    id: 'anomaly_correlation',
    label: {
      'zh-CN': '异常征象与既有记录关联',
      'en-US': 'Anomaly correlates with documented record',
    },
    shortDesc: {
      'zh-CN': '两项监测、检验或档案记录指向同一未解释因素',
      'en-US': 'Monitoring, lab, or archive records point to the same unexplained factor',
    },
  },
  {
    id: 'motive_or_contact',
    label: {
      'zh-CN': '利益动机或私下接触重合',
      'en-US': 'Motive, benefit, or private contact overlap',
    },
    shortDesc: {
      'zh-CN': '权益归属、风险知情或未记录接触在时间与利益上交汇',
      'en-US': 'Active rights, prior risk awareness, or unlogged contacts align',
    },
  },
  {
    id: 'timeline_or_causation',
    label: {
      'zh-CN': '时序先后、执行或因果冲突',
      'en-US': 'Timeline order, execution, or causation conflict',
    },
    shortDesc: {
      'zh-CN': '事件先后、系统实际执行状态或因果链条与既有推断不符',
      'en-US': 'Event timing, actual execution status, or causation contradicts a claim',
    },
  },
];

/**
 * Exhaustive mapping from all 11 formal Case 001 triggers (T01–T11) to their
 * expected investigative proposition category.
 * Used exclusively inside the local evaluator — never sent to UI prior to resolution.
 */
export const CASE_001_TRIGGER_PROPOSITIONS: Readonly<
  Record<TriggerId, DeductionPropositionId>
> = {
  T01: 'identity_link',
  T02: 'testimony_contradiction',
  T03: 'anomaly_correlation',
  T04: 'anomaly_correlation',
  T05: 'testimony_contradiction',
  T06: 'motive_or_contact',
  T07: 'motive_or_contact',
  T08: 'timeline_or_causation',
  T09: 'timeline_or_causation',
  T10: 'timeline_or_causation',
  T11: 'timeline_or_causation',
};

/**
 * Tracks working hypotheses that are later corroborated by stronger evidence.
 * Original hypothesis entries retain epistemicStatus = 'investigation_hypothesis'.
 */
export const HYPOTHESIS_CORROBORATION_MAP: Readonly<
  Partial<Record<TriggerId, TriggerId>>
> = {
  T01: 'T02',
  T03: 'T04',
};

export function getExpectedPropositionForTrigger(
  triggerId: TriggerId,
): DeductionPropositionId | undefined {
  return CASE_001_TRIGGER_PROPOSITIONS[triggerId];
}
