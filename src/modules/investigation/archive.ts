import type { DeductionPropositionId, EvidenceCitation } from '@/content';
import type { DeductionFeedbackRecord } from '@/modules/deduction';
import type { ArchivedDeduction, ExtractedClue, InvestigationCue } from './types';

export interface InvestigationUxState {
  readonly extractedByVersion: Readonly<Record<string, readonly ExtractedClue[]>>;
  readonly archivedDeductions: readonly ArchivedDeduction[];
  readonly archiveSeq: number;
  readonly tutorialCompleted?: boolean;
}

export function createInitialInvestigationUxState(): InvestigationUxState {
  return {
    extractedByVersion: {},
    archivedDeductions: [],
    archiveSeq: 0,
    tutorialCompleted: false,
  };
}

export function archiveMatchedDeduction(
  existing: readonly ArchivedDeduction[],
  feedback: DeductionFeedbackRecord,
  propositionId: DeductionPropositionId,
  citations: readonly [EvidenceCitation, EvidenceCitation],
  seq: number,
): readonly ArchivedDeduction[] {
  if (feedback.status !== 'matched') return existing;
  if (existing.some((entry) => entry.triggerId === feedback.triggerId)) {
    return existing;
  }
  const entry: ArchivedDeduction = {
    id: `arch-${feedback.triggerId}-${seq}`,
    triggerId: feedback.triggerId,
    propositionId,
    citations,
    epistemicStatus: feedback.epistemicStatus,
    conclusion: feedback.resultConclusion,
    feedback: feedback.successFeedback,
    archivedAtSeq: seq,
  };
  return [entry, ...existing];
}

/**
 * Computes a calm, non-leading single-line contextual status cue strictly from live state.
 * Never names which exact file holds an answer; never gets stuck at 1/6.
 */
export function deriveInvestigationCue(opts: {
  readonly pinnedCount: number;
  readonly extractedCount: number;
  readonly lastMatchedLabel?: string | null;
  readonly activeItemIsExtracted: boolean;
  readonly isInspectingEvidence: boolean;
  readonly archivedCount: number;
  readonly deductionOpen: boolean;
  readonly recentStageAdvanced: boolean;
}): InvestigationCue {
  if (opts.recentStageAdvanced) {
    return {
      isTransition: true,
      prefix: { 'zh-CN': '已归档', 'en-US': 'Archived' },
      text: {
        'zh-CN': '新发现已写入推理档案，检验台已清空。当前阶段的可执行行动已更新。',
        'en-US':
          'Finding archived and dock cleared. Available actions for the current phase are updated.',
      },
    };
  }

  if (opts.pinnedCount >= 2 && !opts.deductionOpen) {
    return {
      isTransition: true,
      prefix: { 'zh-CN': '检验台 2/2', 'en-US': 'Dock 2/2' },
      text: {
        'zh-CN': '已放入 2 条已提取线索的记录。打开比对面板选择待验证判断并提交。',
        'en-US':
          '2 clue-backed records are docked. Open Compare to choose a claim and submit.',
      },
      ctaLabel: { 'zh-CN': '打开比对 →', 'en-US': 'Open Compare →' },
    };
  }

  if (opts.pinnedCount === 1) {
    return {
      isTransition: false,
      prefix: { 'zh-CN': '检验台 1/2', 'en-US': 'Dock 1/2' },
      text: {
        'zh-CN': '再从另一份记录中提取具体线索并加入检验台，即可发起交叉核验。',
        'en-US':
          'Extract a clue from one more distinct record and dock it to cross-check.',
      },
    };
  }

  if (opts.isInspectingEvidence && !opts.activeItemIsExtracted) {
    return {
      isTransition: false,
      prefix: { 'zh-CN': '自主取证', 'en-US': 'Observe' },
      text: {
        'zh-CN': '先在画面或记录中标记一处具体观察细节，才可将此版本加入检验台。',
        'en-US':
          'Mark a concrete detail in the media or text before docking this version.',
      },
    };
  }

  if (opts.extractedCount > 0 && opts.pinnedCount === 0) {
    return {
      isTransition: false,
      prefix: { 'zh-CN': '已提取线索', 'en-US': 'Clue Ready' },
      text: {
        'zh-CN': '可将带有观察标记的记录放入检验台，或继续查阅其他资料。',
        'en-US': 'Dock a record with extracted clues, or continue inspecting freely.',
      },
    };
  }

  if (opts.archivedCount > 0) {
    return {
      isTransition: false,
      prefix: {
        'zh-CN': `已归档 ${opts.archivedCount}`,
        'en-US': `Archived ${opts.archivedCount}`,
      },
      text: {
        'zh-CN': '随时可查看当前阶段问题，或从档案库自由回查与重新引用历史记录。',
        'en-US':
          'Review the active question or revisit any unlocked record from the Library.',
      },
    };
  }

  return {
    isTransition: false,
    prefix: { 'zh-CN': '开始调查', 'en-US': 'Ready' },
    text: {
      'zh-CN':
        '阅读当前需要解决的问题，自主选择行动取证；如需方向指引可随时开启「提示」。',
      'en-US':
        'Review the problem to solve and pick any lead. Optional 3-tier hints remain available on demand.',
    },
  };
}
