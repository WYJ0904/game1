import type { CaseProgressState, EvidenceItemId } from '@/content';
import type { StageLeadCard, StageMissionBrief } from './types';

/**
 * Neutral, non-leading mission briefs & focused lead sets across ALL 6 stages (S1–S6).
 * Core rules:
 * - Tell players WHAT problem needs solving, never WHERE the exact answer pair lives.
 * - No "建议优先 / Recommended" badges spoiling optimal paths.
 * - Only show unlocked records (respecting strict non-spoiler gating).
 * - Always keep the full Library accessible so non-linear / pre-confession paths stay open.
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

  // Stage 6 / Endgame Review (once S6 or any of T08/T09/T10/T11 reached)
  if (
    progress.unlockedStageIds.includes('S6') ||
    resolved.has('T08') ||
    resolved.has('T09') ||
    resolved.has('T10') ||
    resolved.has('T11')
  ) {
    const leads = [
      pickLead(
        's6-audit-mgmt',
        '01',
        'E10-A',
        '管理端审计记录',
        'Management Audit Log',
        '核查请求受理记录与事件标识。',
        'Review request acceptance records and event IDs.',
        '查阅记录 →',
        'Open Log →',
      ),
      pickLead(
        's6-audit-dev',
        '02',
        'E10-B',
        '底层设备审计记录',
        'Device-Tier Audit Log',
        '对照同一事件标识在设备端的实际状态。',
        'Inspect device-side execution status for the same event ID.',
        '查阅记录 →',
        'Open Log →',
      ),
      pickLead(
        's6-accident',
        '03',
        'E09-B',
        '现场事故鉴定',
        'Accident Forensics',
        '核验独立安全鉴定结论与伤情相符性。',
        'Verify independent technical forensics and injury alignment.',
        '查阅鉴定 →',
        'Open Forensics →',
      ),
    ].filter((x): x is StageLeadCard => x !== null);

    return {
      stageId: 'S6',
      question: {
        'zh-CN': '已受理的操作是否等于造成死亡的原因？各人的行为分别导致了什么结果？',
        'en-US':
          'Does an accepted request prove actual causation? What did each person’s actions really cause?',
      },
      context: {
        'zh-CN':
          '对照独立时间先后、底层设备执行状态、事故鉴定与死亡时间复核，完成最终结案判断。',
        'en-US':
          'Cross-check timing order, device execution logs, accident forensics, and the death-timing review before closing the case.',
      },
      leads,
    };
  }

  // Stage 5: CEO Motive, Maintenance Risk & Confession
  if (progress.unlockedStageIds.includes('S5') || resolved.has('T06')) {
    const leads = [
      pickLead(
        's5-maint',
        '01',
        'E09-A',
        '设备维修历史档案',
        'Maintenance History',
        '核查事发前与办公区相关的历史风险记录。',
        'Review pre-incident maintenance risk notes for the office.',
        '查看档案 →',
        'Open File →',
      ),
      pickLead(
        's5-ceo',
        '02',
        'E10-C',
        'CEO 访谈与供述',
        'CEO Interview & Statements',
        '了解公司经营背景及当晚的相关陈述。',
        'Review leadership context and statements about that evening.',
        '查看访谈 →',
        'Open Interview →',
      ),
      pickLead(
        's5-env',
        '03',
        'E05-B',
        '环境控制原始日志',
        'Environmental Event Log',
        '核对办公区自动运行任务的时间顺序。',
        'Inspect automated office task timestamps and states.',
        '查看日志 →',
        'Open Log →',
      ),
    ].filter((x): x is StageLeadCard => x !== null);

    return {
      stageId: 'S5',
      question: {
        'zh-CN': '是谁知道风险并采取了行动？认罪供述是否足以单独说明死亡原因？',
        'en-US':
          'Who knew about the risks and acted? Is a confession alone enough to establish cause of death?',
      },
      context: {
        'zh-CN':
          '维修记录、环境日志与双层审计已逐步开放。无论是否听取认罪，均可独立核查原始记录。',
        'en-US':
          'Maintenance logs, environmental records, and audits are open. Raw records may be verified before or after any confession.',
      },
      leads,
    };
  }

  // Stage 4: Lawyer Contacts & Equity/Will Background
  if (
    progress.unlockedStageIds.includes('S4') ||
    (resolved.has('T02') && unlocked.has('E07-A'))
  ) {
    const leads = [
      pickLead(
        's4-contact',
        '01',
        'E07-A',
        '律师与管理层往来',
        'Lawyer–CEO Contact Log',
        '检查近期私下联系频率与时间节点。',
        'Examine timing and frequency of private communications.',
        '查看记录 →',
        'Open Log →',
      ),
      pickLead(
        's4-lawyer',
        '02',
        'E07-B',
        '律师问询记录',
        'Lawyer Interview',
        '询问往来原因并留意保留的历史版本。',
        'Question the reason for contact; prior versions stay preserved.',
        '查看问询 →',
        'Open Interview →',
      ),
      pickLead(
        's4-equity',
        '03',
        'E08-A',
        '技术权益与遗嘱资料',
        'Equity & Will Records',
        '核实当前有效安排与尚未生效的变更计划。',
        'Check active legal terms vs. pending draft changes.',
        '查看资料 →',
        'Open Records →',
      ),
    ].filter((x): x is StageLeadCard => x !== null);

    return {
      stageId: 'S4',
      question: {
        'zh-CN': '技术权益归属与私下往来之间存在何种利益关系？谁掌握了关键信息？',
        'en-US':
          'What ties link equity rights to private communications, and who held sensitive plans?',
      },
      context: {
        'zh-CN': '区分已生效的权益事实与尚未完成的计划，同步留意其他已开放的技术档案。',
        'en-US':
          'Separate active legal facts from unexecuted plans while keeping technical files open for cross-check.',
      },
      leads,
    };
  }

  // Stage 3: Telemetry & Research Dossier
  if (progress.unlockedStageIds.includes('S3') || resolved.has('T03')) {
    const leads = [
      pickLead(
        's3-rules',
        '01',
        'E06-A',
        '未公开研究档案',
        'Private Research Dossier',
        '阅读已开放的机制说明与适用边界。',
        'Read unlocked mechanics and documented limits.',
        '查阅档案 →',
        'Open Dossier →',
      ),
      pickLead(
        's3-lab',
        '02',
        'E02-B',
        '检验征象附件',
        'Lab Findings Addendum',
        '对照尚未解释的检验记录。',
        'Review unresolved lab observations for cross-checking.',
        '查阅附件 →',
        'Open Addendum →',
      ),
      pickLead(
        's3-partner',
        '03',
        'E04-B',
        '伴侣多版本证词',
        'Partner Statements',
        '回看已保留的全部证词版本与细节。',
        'Re-examine all preserved statement versions.',
        '查阅证词 →',
        'Open Statements →',
      ),
    ].filter((x): x is StageLeadCard => x !== null);

    return {
      stageId: 'S3',
      question: {
        'zh-CN': '异常生理数据、检验征象与死者的实际状态之间该如何解释？',
        'en-US':
          'How do physiological anomalies, lab observations, and the victim’s state connect?',
      },
      context: {
        'zh-CN': '请勿仅凭外观或单条陈述作出归因；结合独立研究档案与客观检查交叉核验。',
        'en-US':
          'Avoid attributing causes from appearance or a single claim; corroborate across research and lab records.',
      },
      leads,
    };
  }

  // Stage 2: Elevator Stranger & Contradictions
  if (
    progress.unlockedStageIds.includes('S2') ||
    resolved.has('T01') ||
    resolved.has('T02')
  ) {
    const leads = [
      pickLead(
        's2-partner',
        '01',
        'E04-B',
        '伴侣访谈记录',
        'Partner Interview',
        '核实当晚行踪与原始陈述，留意所有补充版本。',
        'Verify evening whereabouts while keeping prior statements intact.',
        '查看访谈 →',
        'Open Interview →',
      ),
      pickLead(
        's2-log',
        '02',
        'E03-C',
        '电梯精确时间日志',
        'Calibrated Elevator Log',
        '核对访客出入楼层的校对时钟记录。',
        'Check calibrated arrival and departure timestamps.',
        '核查日志 →',
        'Open Log →',
      ),
      pickLead(
        's2-extra',
        '03',
        unlocked.has('E05-A') ? 'E05-A' : 'E04-A',
        unlocked.has('E05-A') ? '生理监测记录' : '晚餐预约回执',
        unlocked.has('E05-A') ? 'Physiological Telemetry' : 'Dinner Reservation',
        unlocked.has('E05-A')
          ? '查验案发当晚办公区的监测波动。'
          : '核对预约本身能证实与不能证实的范围。',
        unlocked.has('E05-A')
          ? 'Examine office sensor fluctuations on incident night.'
          : 'Check what a reservation proves—and what it cannot.',
        '查看记录 →',
        'Open Record →',
      ),
    ].filter((x): x is StageLeadCard => x !== null);

    return {
      stageId: 'S2',
      question: {
        'zh-CN': '已有的口头证词与客观时间记录是否一致？还遗留了哪些异常？',
        'en-US':
          'Do verbal statements match objective timing logs? Which anomalies remain unexplained?',
      },
      context: {
        'zh-CN': '所有证词均保留历史版本。请自主提取具体细节并比对可能存在的矛盾或关联。',
        'en-US':
          'All statements preserve version history. Extract concrete details to test potential links or contradictions.',
      },
      leads,
    };
  }

  // Stage 1: Initial Intake — neutral, non-leading!
  const s1Leads = [
    pickLead(
      's1-scene',
      '01',
      'E01-B',
      '案发现场与初查',
      'Scene & Initial File',
      '检视现场平面示意，区分观察事实与初始假说。',
      'Review the floor schematic; separate observed facts from theories.',
      '进入勘查 →',
      'Inspect Scene →',
    ),
    pickLead(
      's1-autopsy',
      '02',
      'E02-A',
      '初始尸检摘要',
      'Preliminary Autopsy',
      '核查估计死亡时间区间与待复核项目说明。',
      'Check the estimated death window and pending review notes.',
      '查阅摘要 →',
      'Read Summary →',
    ),
    pickLead(
      's1-cctv',
      '03',
      'E03-A',
      '电梯监控档案',
      'Elevator CCTV Archive',
      '观察案发前后出入楼层的监控资料与记录。',
      'Examine building elevator surveillance materials and logs.',
      '查验监控 →',
      'Review CCTV →',
    ),
  ].filter((x): x is StageLeadCard => x !== null);

  return {
    stageId: 'S1',
    question: {
      'zh-CN': '现场表象与已知记录之间是否存在值得核查的疑点？',
      'en-US':
        'Which details between the scene surface and existing records merit verification?',
    },
    context: {
      'zh-CN':
        '所有警方初始假说都尚未证实。请自行观察材料、提取具体线索，再决定将哪些记录纳入检验台。',
      'en-US':
        'All initial police theories remain unproven. Observe materials, extract concrete clues, and decide what to compare.',
    },
    leads: s1Leads,
  };
}
