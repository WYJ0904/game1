import type { CaseEnding, InsufficientReportFeedback } from '../caseSchema.ts';

/**
 * Four formal endings (END-A–END-D) plus non-ending insufficient-evidence feedback,
 * strictly aligned with plan Section 8.
 */
export const CASE_001_ENDINGS: readonly CaseEnding[] = [
  {
    id: 'END-A',
    kind: 'false',
    title: {
      'zh-CN': '结案方向：伴侣涉嫌造成死亡',
      'en-US': 'Closing Report: Partner Implicated',
    },
    internalName: '消失的男人',
    internalNameIsSpoiler: true,
    expectedVerdict: {
      deathNature: 'intentional_homicide',
      ceo: {
        hasIntent: false,
        committedAttempt: false,
        causedDeath: false,
      },
      partner: {
        isFirstResponder: true,
        concealedOrAlteredScene: true,
        causedDeath: true,
      },
      lawyer: {
        leakedInfo: false,
        knewCriminalIntent: false,
        causedDeath: false,
      },
    },
    requiredTriggerIds: ['T02'],
    requiredItemIds: ['E03-C', 'E04-B'],
    requiredVersions: { 'E04-B': 'v2' },
    summary: {
      'zh-CN':
        '你将伴侣的到访隐瞒直接等同为谋杀证据，尚未完成独立的死亡时间与事故原因核查。',
      'en-US':
        'You treated the partner’s concealed visit as direct proof of murder without completing independent timing and accident checks.',
    },
    narrative: {
      'zh-CN':
        '报告把隐瞒行踪与现场异常外观串联成看似合理的指控链，却跳过了“相关性不等于因果关系”的底线。没有独立的死亡时间复核，也没有查清办公区设备本身的状态记录，这份结案建议遗漏了更关键的事实。你随时可以返回提交前继续复核其余卷宗。',
      'en-US':
        'The report stitches concealment and unusual appearance into a plausible accusation, skipping the fundamental rule that correlation is not causation. Without independent death-timing forensics or checking the facility logs, critical facts remain unexamined. You may return to your pre-submission snapshot and investigate further.',
    },
    postEndingGuidance: {
      'zh-CN':
        '建议复查：死亡时间补充鉴定（E02-A）、秘密研究档案（E06）与设备审计记录（E05/E10）。',
      'en-US':
        'Suggested review: supplemental death timing (E02-A), research dossier (E06), and device audits (E05/E10).',
    },
    allowsReturnToSnapshot: true,
    shareCardStatusLabel: {
      'zh-CN': '已提交一种调查结案方向',
      'en-US': 'Submitted one closing hypothesis',
    },
  },
  {
    id: 'END-B',
    kind: 'false',
    title: {
      'zh-CN': '结案方向：商业泄密主导死亡',
      'en-US': 'Closing Report: Corporate Leak Implicated',
    },
    internalName: '商业阴谋',
    internalNameIsSpoiler: true,
    expectedVerdict: {
      deathNature: 'intentional_homicide',
      ceo: {
        hasIntent: false,
        committedAttempt: false,
        causedDeath: false,
      },
      partner: {
        isFirstResponder: true,
        concealedOrAlteredScene: false,
        causedDeath: false,
      },
      lawyer: {
        leakedInfo: true,
        knewCriminalIntent: true,
        causedDeath: true,
      },
    },
    requiredTriggerIds: ['T06'],
    requiredItemIds: ['E07-A', 'E07-B', 'E08-B'],
    requiredVersions: { 'E07-B': 'v2' },
    summary: {
      'zh-CN':
        '你将律师的私人往来与不当泄密直接认定为致死共谋，缺乏支持行为与死亡因果的客观证据。',
      'en-US':
        'You equated the lawyer’s private contacts and leak with fatal conspiracy despite lacking causal evidence.',
    },
    narrative: {
      'zh-CN':
        '私人恩情与商业利益确实构成了令人不安的阴影，但律师的不当信息传递并不能自动证明其知晓犯罪意图，更无法证明其参与造成了死亡。结案建议必须严格区分不当行为、知情边界与实际因果。你可以返回提交前重新核查全部设备与法医材料。',
      'en-US':
        'Personal gratitude and commercial stakes cast a troubling shadow, yet improper disclosure neither proves knowledge of criminal intent nor establishes causation. Closing reports must separate misconduct, knowledge boundaries, and physical cause. You may return prior to submission to review the remaining records.',
    },
    postEndingGuidance: {
      'zh-CN':
        '建议复查：律师知情边界（E07-B v2）、CEO 风险知情记录（E09-A）及底层设备审计（E10-B）。',
      'en-US':
        'Suggested review: lawyer knowledge limit (E07-B v2), executive risk notice (E09-A), and device audit (E10-B).',
    },
    allowsReturnToSnapshot: true,
    shareCardStatusLabel: {
      'zh-CN': '已提交一种调查结案方向',
      'en-US': 'Submitted one closing hypothesis',
    },
  },
  {
    id: 'END-C',
    kind: 'false',
    title: {
      'zh-CN': '结案方向：接受认罪结案',
      'en-US': 'Closing Report: Confession Accepted',
    },
    internalName: '完美的供述',
    internalNameIsSpoiler: true,
    expectedVerdict: {
      deathNature: 'intentional_homicide',
      ceo: {
        hasIntent: true,
        committedAttempt: true,
        causedDeath: true,
      },
      partner: {
        isFirstResponder: true,
        concealedOrAlteredScene: true,
        causedDeath: false,
      },
      lawyer: {
        leakedInfo: true,
        knewCriminalIntent: false,
        causedDeath: false,
      },
    },
    requiredTriggerIds: ['T07'],
    requiredItemIds: ['E08-A', 'E09-A', 'E10-A', 'E10-C'],
    requiredVersions: { 'E10-C': 'v2' },
    summary: {
      'zh-CN':
        '你接受了 CEO 的真诚认罪与管理端“已受理”记录，但忽略了最关键的底层设备执行证据。',
      'en-US':
        'You accepted the CEO’s sincere confession and management-tier “Accepted” log while overlooking the critical device-tier execution record.',
    },
    narrative: {
      'zh-CN':
        '这是一份外在逻辑严密、动机明确、且有当事人亲自认罪的结案报告。然而，管理端界面上的“已受理”永远不能替代底层设备端的实际执行记录。在将这份报告定稿之前，档案室里仍有一组未经充分交叉核验的记录等待复查：同一事件标识在设备端究竟发生了什么？',
      'en-US':
        'On the surface, this report is airtight: clear motive, prior risk awareness, and a sincere confession. Yet a management-tier “Accepted” status never proves device-tier execution. Before treating the case as settled, an unexamined record remains open: what actually happened to that same event ID on the device itself?',
    },
    postEndingGuidance: {
      'zh-CN':
        '复核提示：返回提交前状态，对比 E05-B 启动时间、E10-A 与 E10-B 的同一事件标识及 E09-B 独立事故鉴定。',
      'en-US':
        'Review tip: return to your snapshot and compare E05-B start times, E10-A vs E10-B for the same event ID, and independent forensics E09-B.',
    },
    allowsReturnToSnapshot: true,
    shareCardStatusLabel: {
      'zh-CN': '已提交主要结案分支',
      'en-US': 'Submitted a major closing branch',
    },
  },
  {
    id: 'END-D',
    kind: 'true',
    title: {
      'zh-CN': '真相复核：最后的指令（完整结论）',
      'en-US': 'Truth Verified: The Final Command',
    },
    internalName: '错误的凶手',
    internalNameIsSpoiler: true,
    expectedVerdict: {
      deathNature: 'accident',
      ceo: {
        hasIntent: true,
        committedAttempt: true,
        causedDeath: false,
      },
      partner: {
        isFirstResponder: true,
        concealedOrAlteredScene: true,
        causedDeath: false,
      },
      lawyer: {
        leakedInfo: true,
        knewCriminalIntent: false,
        causedDeath: false,
      },
    },
    requiredTriggerIds: ['T02', 'T03', 'T04', 'T05', 'T06', 'T08', 'T09', 'T10', 'T11'],
    requiredItemIds: [
      'E02-A',
      'E02-B',
      'E03-C',
      'E04-B',
      'E05-A',
      'E05-B',
      'E06-A',
      'E06-B',
      'E06-C',
      'E07-A',
      'E07-B',
      'E08-A',
      'E08-B',
      'E09-A',
      'E09-B',
      'E10-A',
      'E10-B',
      'E10-C',
    ],
    requiredVersions: {
      'E02-A': 'v2',
      'E02-B': 'v2',
      'E04-B': 'v3',
      'E07-B': 'v2',
      'E10-C': 'v2',
    },
    verificationPaths: [
      {
        id: 'post_confession',
        requiresTriggerIds: ['T07'],
        requiredTriggerIds: [
          'T02',
          'T03',
          'T04',
          'T05',
          'T06',
          'T07',
          'T08',
          'T09',
          'T10',
          'T11',
        ],
        requiredItemIds: [
          'E02-A',
          'E02-B',
          'E03-C',
          'E04-B',
          'E05-A',
          'E05-B',
          'E06-A',
          'E06-B',
          'E06-C',
          'E07-A',
          'E07-B',
          'E08-A',
          'E08-B',
          'E09-A',
          'E09-B',
          'E10-A',
          'E10-B',
          'E10-C',
        ],
        requiredVersions: {
          'E02-A': 'v2',
          'E02-B': 'v2',
          'E04-B': 'v3',
          'E07-B': 'v2',
          'E10-C': 'v2',
        },
        summary: {
          'zh-CN':
            '在取得 CEO 认罪笔录（E10-C v2）后继续复核客观证据，完整建立“药物副作用—自动任务—未执行请求—独立复合事故”因果链，并分别界定三人行为与责任边界。',
          'en-US':
            'After obtaining the CEO confession (E10-C v2), continued objective verification establishes the full drug → automated task → unexecuted request → independent compound-accident chain and separates each person’s conduct.',
        },
        narrative: {
          'zh-CN':
            '真相并非“CEO 没有做过错事”，而是“他实施了真实的犯罪企图并真诚认罪（E10-C v2），却并未造成这起死亡”。20:47 的药物副作用触发了 20:49 的独占自动环境任务；20:51 的危险请求 R-8841 仅在管理端显示“已受理”（E10-A），在设备端被终止且无延迟执行（E10-B）；20:52，早有隐患的智能玻璃组件（E09-A）在自动任务期间发生了自身电气故障与面板破裂复合事故（E09-B），导致 Alex 在 20:52—21:00 身亡（E02-A v2）。Robin 约 21:10 到达时死亡已经发生（E03-C），但其隐瞒到访与改变现场（E04-B v3）仍属不当行为；Elliot 泄露计划出于旧案报恩（E07-B v2），却不知犯罪意图。本报告仅呈报经核验的事实与责任边界，后续司法处理留交虚构世界主管机关。',
          'en-US':
            'The truth is not that the CEO did nothing wrong—he committed a real criminal attempt and sincerely confessed (E10-C v2), yet did not cause the death. Side effects at 20:47 preceded the exclusive automated task at 20:49. Hazardous request R-8841 at 20:51 showed Accepted in management (E10-A) yet terminated unexecuted on the device with zero delayed execution (E10-B). At 20:52, the compromised smart-glass assembly (E09-A) suffered an internal electrical fault and panel fracture during the automated task (E09-B), fatally injuring Alex in the 20:52–21:00 window (E02-A v2). Robin arrived around 21:10 after death had occurred (E03-C), yet concealing the visit and altering the scene (E04-B v3) remain improper conduct. Elliot disclosed plans out of gratitude (E07-B v2) with zero knowledge of criminal intent. This report documents verified facts and boundaries; judicial disposition rests with competent authorities.',
        },
      },
      {
        id: 'objective_pre_confession',
        requiredTriggerIds: [
          'T02',
          'T03',
          'T04',
          'T05',
          'T06',
          'T08',
          'T09',
          'T10',
          'T11',
        ],
        requiredItemIds: [
          'E02-A',
          'E02-B',
          'E03-C',
          'E04-B',
          'E05-A',
          'E05-B',
          'E06-A',
          'E06-B',
          'E06-C',
          'E07-A',
          'E07-B',
          'E08-A',
          'E08-B',
          'E09-A',
          'E09-B',
          'E10-A',
          'E10-B',
          'E10-C',
        ],
        requiredVersions: {
          'E02-A': 'v2',
          'E02-B': 'v2',
          'E04-B': 'v3',
          'E07-B': 'v2',
          'E10-C': 'v1',
        },
        summary: {
          'zh-CN':
            '未依赖 CEO 认罪供述，直接凭完整客观证据链核实商业动机、事前风险知情、未执行请求与独立复合事故链，并分别界定三人行为与责任边界。',
          'en-US':
            'Without relying on a CEO confession statement, directly establishes commercial motive, prior risk awareness, the unexecuted request, and the independent compound-accident chain purely from objective records.',
        },
        narrative: {
          'zh-CN':
            '即使尚未开展针对 CEO 的认罪质证，现有客观档案已足以独立查明全部事实。现行有效遗嘱与核心权益归属（E08-A）、未生效修改草案（E08-B）与律师往来披露（E07-A / E07-B v2）确立了 Daniel Reed 的商业动机；历史高风险维修工单签收记录（E09-A）证实其事前知悉设备隐患；管理端审计（E10-A）记载其 20:50 查看占用并于 20:51 提交危险请求 R-8841，与其初始访谈口径（E10-C v1）直接冲突，独立证实了犯罪企图。然而，20:47 生理异常（E05-A）引发 20:49 独占自动环境任务（E05-B），R-8841 在设备端被终止且无延迟执行（E10-B）；20:52，早有隐患的智能玻璃组件发生自身电气故障与面板破裂复合事故（E09-B），导致 Alex 在 20:52—21:00 身亡（E02-A v2）。Robin 约 21:10 到达时死亡已经发生（E03-C），但其隐瞒到访与改变现场（E04-B v3）仍属不当行为；Elliot 泄露计划出于旧案报恩，不知犯罪意图。本报告仅呈报经核验的客观事实与责任边界，后续问询与司法处理留交虚构世界主管机关。',
          'en-US':
            'Even without obtaining a confession interview, the objective case file independently establishes every material fact. Active IP/will terms (E08-A), the unenacted amendment draft (E08-B), and lawyer disclosure records (E07-A / E07-B v2) prove Daniel Reed’s commercial motive; signed prior risk tickets (E09-A) prove prior awareness of hazards; management audit logs (E10-A) record his 20:50 occupancy check and 20:51 hazardous request R-8841, contradicting his initial oversight statement (E10-C v1) and independently proving the criminal attempt. Yet 20:47 telemetry anomalies (E05-A) preceded the 20:49 exclusive automated task (E05-B), and R-8841 terminated unexecuted on the device with zero delayed execution (E10-B). At 20:52, the compromised smart-glass assembly suffered an internal electrical fault and panel fracture (E09-B), fatally injuring Alex in the 20:52–21:00 window (E02-A v2). Robin arrived around 21:10 after death had occurred (E03-C), yet concealing the visit and altering the scene (E04-B v3) remain improper conduct. Elliot disclosed plans out of past-case gratitude with zero knowledge of criminal intent. This report documents verified objective facts and boundaries; further questioning and judicial disposition rest with competent authorities.',
        },
      },
    ],
    summary: {
      'zh-CN':
        '完整建立“药物副作用—自动任务—未执行请求—独立复合事故”因果链，并分别界定三人行为与责任边界。',
      'en-US':
        'Establishes the full drug → automated task → unexecuted request → independent compound-accident chain while accurately separating each person’s conduct.',
    },
    narrative: {
      'zh-CN':
        '真相并非“CEO 没有做过错事”，而是“他实施了真实的犯罪企图并真诚认罪，却并未造成这起死亡”。20:47 的药物副作用触发了 20:49 的独占自动环境任务；20:51 的危险请求 R-8841 仅在管理端显示“已受理”，在设备端被终止且无延迟执行；20:52，早有隐患的智能玻璃组件在自动任务期间发生了自身电气故障与面板破裂复合事故，导致 Alex 在 20:52—21:00 身亡。Robin 约 21:10 到达时死亡已经发生，但其隐瞒到访与改变现场仍属不当行为；Elliot 泄露计划出于旧案报恩，却不知犯罪意图。本报告仅呈报经核验的事实与责任边界，后续司法处理留交虚构世界主管机关。',
      'en-US':
        'The truth is not that the CEO did nothing wrong—he committed a real criminal attempt and sincerely confessed, yet did not cause the death. Side effects at 20:47 preceded the exclusive automated task at 20:49. Hazardous request R-8841 at 20:51 showed Accepted in management yet terminated unexecuted on the device with zero delayed execution. At 20:52, the compromised smart-glass assembly suffered an internal electrical fault and panel fracture during the automated task, fatally injuring Alex in the 20:52–21:00 window. Robin arrived around 21:10 after death had occurred, yet concealing the visit and altering the scene remain improper conduct. Elliot disclosed plans out of gratitude with zero knowledge of criminal intent. This report documents verified facts and boundaries; judicial disposition rests with competent authorities.',
    },
    postEndingGuidance: {
      'zh-CN':
        '你已完成《裂痕档案》第 001 案全部核心推理与真相复核。可查看完整时间线或生成无剧透分享卡。',
      'en-US':
        'You have completed every core deduction and verified the full truth of Case 001. View the complete timeline or share a spoiler-free summary card.',
    },
    allowsReturnToSnapshot: true,
    shareCardStatusLabel: {
      'zh-CN': '已完成全部真相复核',
      'en-US': 'Completed full truth verification',
    },
  },
];

export const CASE_001_INSUFFICIENT_FEEDBACK: InsufficientReportFeedback = {
  code: 'INSUFFICIENT_EVIDENCE',
  title: {
    'zh-CN': '材料不足，继续调查',
    'en-US': 'Insufficient Evidence — Continue Investigation',
  },
  body: {
    'zh-CN':
      '当前提交的报告结论尚缺乏足够的已核验证据或存在前后矛盾，系统不会将其记为正式结案结局或无证据定罪。',
    'en-US':
      'The submitted conclusions lack sufficient verified evidence or contradict one another. No formal ending or unsupported conviction will be recorded.',
  },
  guidance: {
    'zh-CN':
      '请回到调查工作台继续比对已解锁条目，确认必要推理链与关联版本后重新提交结案报告。',
    'en-US':
      'Return to the workbench to verify additional items, complete required deductions and versions, and resubmit your report.',
  },
};
