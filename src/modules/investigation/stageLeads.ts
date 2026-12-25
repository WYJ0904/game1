import type { CaseProgressState, EvidenceItemId } from '@/content';
import type { StageLeadCard, StageMissionBrief } from './types';

/**
 * Crisp, low-text, non-leading mission briefs & action cards across ALL 6 stages (S1–S6).
 * - Plain human detective phrasing (≤ ~12 words per card, zero walls of text).
 * - Tells players WHAT problem to investigate, never WHERE the exact answer pair lives.
 * - Zero "建议优先 / Recommended" spoilers; full Library stays freely accessible.
 */
export function buildStageMissionBrief(
  progress: CaseProgressState,
  readItemIds: readonly EvidenceItemId[],
): StageMissionBrief {
  const unlocked = new Set(progress.unlockedItemIds);
  const resolved = new Set(progress.resolvedTriggerIds);
  const read = new Set(readItemIds);

  const pickLead = (
    id: string,
    indexLabel: string,
    itemId: EvidenceItemId,
    titleZh: string,
    titleEn: string,
    descZh: string,
    descEn: string,
    ctaZh: string,
    ctaEn: string,
  ): StageLeadCard | null => {
    if (!unlocked.has(itemId)) return null;
    return {
      id,
      indexLabel,
      itemId,
      title: { 'zh-CN': titleZh, 'en-US': titleEn },
      desc: { 'zh-CN': descZh, 'en-US': descEn },
      ctaLabel: { 'zh-CN': ctaZh, 'en-US': ctaEn },
      isDone: read.has(itemId),
    };
  };

  if (
    progress.unlockedStageIds.includes('S6') ||
    resolved.has('T08') ||
    resolved.has('T09') ||
    resolved.has('T10') ||
    resolved.has('T11')
  ) {
    return {
      stageId: 'S6',
      question: {
        'zh-CN': '已受理的指令，真的执行并导致死亡了吗？',
        'en-US': 'Did the accepted request actually run and cause death?',
      },
      context: {
        'zh-CN': '核对设备审计、事故鉴定与死亡时间。',
        'en-US': 'Verify device logs, forensics, and death timing.',
      },
      leads: [
        pickLead(
          's6-audit-mgmt',
          '01',
          'E10-A',
          '管理端审计',
          'Management Log',
          '查看请求记录与编号',
          'Check request IDs',
          '打开 →',
          'Open →',
        ),
        pickLead(
          's6-audit-dev',
          '02',
          'E10-B',
          '设备端审计',
          'Device Log',
          '查看实际执行状态',
          'Check device status',
          '打开 →',
          'Open →',
        ),
        pickLead(
          's6-accident',
          '03',
          'E09-B',
          '事故鉴定报告',
          'Forensics Report',
          '核查损坏原因结论',
          'Verify damage cause',
          '打开 →',
          'Open →',
        ),
      ].filter((x): x is StageLeadCard => x !== null),
    };
  }

  if (progress.unlockedStageIds.includes('S5') || resolved.has('T06')) {
    return {
      stageId: 'S5',
      question: {
        'zh-CN': '谁早知道风险？认罪本身足以定死因吗？',
        'en-US': 'Who knew the risk? Is a confession proof of cause?',
      },
      context: {
        'zh-CN': '维修史、访谈与原始日志均可独立查证。',
        'en-US': 'Verify maintenance logs, interviews, and raw timestamps.',
      },
      leads: [
        pickLead(
          's5-maint',
          '01',
          'E09-A',
          '维修历史',
          'Maintenance Log',
          '查看事前风险记录',
          'Check prior risk notes',
          '打开 →',
          'Open →',
        ),
        pickLead(
          's5-ceo',
          '02',
          'E10-C',
          'CEO 访谈',
          'CEO Interview',
          '核查当晚陈述',
          'Review CEO claims',
          '打开 →',
          'Open →',
        ),
        pickLead(
          's5-env',
          '03',
          'E05-B',
          '环境日志',
          'Environment Log',
          '查看自动任务时刻',
          'Check auto task time',
          '打开 →',
          'Open →',
        ),
      ].filter((x): x is StageLeadCard => x !== null),
    };
  }

  if (
    progress.unlockedStageIds.includes('S4') ||
    (resolved.has('T02') && unlocked.has('E07-A'))
  ) {
    return {
      stageId: 'S4',
      question: {
        'zh-CN': '私下往来与技术权益之间，谁掌握了关键计划？',
        'en-US': 'How do private contacts link to rights and plans?',
      },
      context: {
        'zh-CN': '区分已生效条款与未签署草案。',
        'en-US': 'Separate active terms from pending drafts.',
      },
      leads: [
        pickLead(
          's4-contact',
          '01',
          'E07-A',
          '往来记录',
          'Contact Log',
          '核查私下联系时段',
          'Check meeting times',
          '打开 →',
          'Open →',
        ),
        pickLead(
          's4-lawyer',
          '02',
          'E07-B',
          '律师问询',
          'Lawyer Interview',
          '追问联系原因',
          'Ask about contacts',
          '打开 →',
          'Open →',
        ),
        pickLead(
          's4-equity',
          '03',
          'E08-A',
          '权益与遗嘱',
          'Equity & Will',
          '查看现行归属条款',
          'Check active terms',
          '打开 →',
          'Open →',
        ),
      ].filter((x): x is StageLeadCard => x !== null),
    };
  }

  if (progress.unlockedStageIds.includes('S3') || resolved.has('T03')) {
    return {
      stageId: 'S3',
      question: {
        'zh-CN': '异常生理数据与检验征象该如何解释？',
        'en-US': 'What explains the telemetry spikes and lab findings?',
      },
      context: {
        'zh-CN': '结合研究档案与多版本证词交叉核验。',
        'en-US': 'Cross-check research files and testimony versions.',
      },
      leads: [
        pickLead(
          's3-rules',
          '01',
          'E06-A',
          '研究档案',
          'Research Dossier',
          '查阅机制说明',
          'Read documented limits',
          '打开 →',
          'Open →',
        ),
        pickLead(
          's3-lab',
          '02',
          'E02-B',
          '检验征象',
          'Lab Addendum',
          '核对未解记录',
          'Check lab anomalies',
          '打开 →',
          'Open →',
        ),
        pickLead(
          's3-partner',
          '03',
          'E04-B',
          '伴侣证词',
          'Partner Testimony',
          '回看历史版本',
          'Compare versions',
          '打开 →',
          'Open →',
        ),
      ].filter((x): x is StageLeadCard => x !== null),
    };
  }

  if (
    progress.unlockedStageIds.includes('S2') ||
    resolved.has('T01') ||
    resolved.has('T02')
  ) {
    return {
      stageId: 'S2',
      question: {
        'zh-CN': '口头证词与客观时间记录一致吗？',
        'en-US': 'Do verbal claims match objective timestamps?',
      },
      context: {
        'zh-CN': '提取细节，比对可能存在的矛盾。',
        'en-US': 'Extract concrete details to spot contradictions.',
      },
      leads: [
        pickLead(
          's2-partner',
          '01',
          'E04-B',
          '伴侣访谈',
          'Partner Interview',
          '核实当晚行踪',
          'Verify whereabouts',
          '打开 →',
          'Open →',
        ),
        pickLead(
          's2-log',
          '02',
          'E03-C',
          '电梯日志',
          'Elevator Log',
          '查看精确进出时刻',
          'Check exact timestamps',
          '打开 →',
          'Open →',
        ),
        pickLead(
          's2-extra',
          '03',
          unlocked.has('E05-A') ? 'E05-A' : 'E04-A',
          unlocked.has('E05-A') ? '生理监测' : '晚餐预约',
          unlocked.has('E05-A') ? 'Telemetry' : 'Reservation',
          unlocked.has('E05-A') ? '查看当晚异常波动' : '核查预约证明范围',
          unlocked.has('E05-A') ? 'Check night spikes' : 'Check proof limits',
          '打开 →',
          'Open →',
        ),
      ].filter((x): x is StageLeadCard => x !== null),
    };
  }

  return {
    stageId: 'S1',
    question: {
      'zh-CN': '现场表象与已知记录之间，有哪些疑点？',
      'en-US': 'Which details conflict with the surface story?',
    },
    context: {
      'zh-CN': '选一份资料打开，提取关键线索再比对。',
      'en-US': 'Open a file, extract a clue, then compare.',
    },
    leads: [
      pickLead(
        's1-scene',
        '01',
        'E01-B',
        '现场与初查',
        'Scene File',
        '查看办公室平面示意',
        'View floor schematic',
        '打开 →',
        'Open →',
      ),
      pickLead(
        's1-autopsy',
        '02',
        'E02-A',
        '初检摘要',
        'Autopsy Summary',
        '查看死亡时间区间',
        'Check death window',
        '打开 →',
        'Open →',
      ),
      pickLead(
        's1-cctv',
        '03',
        'E03-A',
        '电梯监控',
        'Elevator CCTV',
        '观察当晚来访影像',
        'Inspect visitor clips',
        '打开 →',
        'Open →',
      ),
    ].filter((x): x is StageLeadCard => x !== null),
  };
}
