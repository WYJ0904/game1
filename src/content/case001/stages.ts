import type { CaseStage } from '../caseSchema.ts';

/**
 * Six formal investigation stages (S1–S6) strictly matching plan Section 4.
 * Stage accessibility supports non-linear verification: E05, E09, and E10 audit
 * tabs can be investigated before CEO confession (S5).
 */
export const CASE_001_STAGES: readonly CaseStage[] = [
  {
    id: 'S1',
    order: 1,
    title: {
      'zh-CN': '阶段 1 · 异常尸体',
      'en-US': 'Stage 1 · The Anomalous Body',
    },
    visibility: 'initial',
    initialState: {
      'zh-CN':
        '警方接到匿名报警并在 CTO 办公室发现尸体；现场留有碎玻璃、异常穿着与凌乱痕迹，初始假说均为待检验推测。',
      'en-US':
        'Police responded to an anonymous call and found the CTO deceased in the office amid shattered glass and unusual attire. Initial theories remain untested hypotheses.',
    },
    summary: {
      'zh-CN':
        '阅览案情摘要、初始尸检与电梯监控，区分观察事实与警方推测，锁定案发后到访的未知人物线索。',
      'en-US':
        'Review the case summary, preliminary autopsy, and elevator CCTV; separate observed facts from hypotheses and examine the post-incident visitor.',
    },
    objectives: [
      {
        id: 'OBJ-S1-1',
        text: {
          'zh-CN': '阅读案情卷宗与现场摘要，确认待复核鉴定入口。',
          'en-US':
            'Read the case file and scene summary; note supplemental review entries.',
        },
      },
      {
        id: 'OBJ-S1-2',
        text: {
          'zh-CN': '查阅电梯连续监控录像与历史关键帧，核查案发后来访者的行为特征。',
          'en-US':
            'Inspect the elevator CCTV video and historical keyframes and examine post-incident visitor details.',
        },
        completionTriggers: ['T01'],
      },
    ],
    accessiblePackageIds: ['E01', 'E02', 'E03', 'E04'],
    narrativeTransitionNote: {
      'zh-CN': '监控中的重复腕部动作提示身份联系，但仍需结合时间与证词验证。',
      'en-US':
        'The repeated wrist gesture hints at an identity link, requiring timing and testimony to verify.',
    },
  },
  {
    id: 'S2',
    order: 2,
    title: {
      'zh-CN': '阶段 2 · 电梯中的陌生人',
      'en-US': 'Stage 2 · The Stranger in the Elevator',
    },
    visibility: 'conditional',
    unlockCondition: {
      anyOfTriggersResolved: ['T01', 'T02'],
    },
    initialState: {
      'zh-CN':
        '伴侣确认当晚有晚餐预约，但初次证词声称一直在家等候；电梯时间日志显示存在明显矛盾。',
      'en-US':
        'The partner confirms a dinner reservation but initially claims to have waited at home; elevator logs present a clear contradiction.',
    },
    summary: {
      'zh-CN':
        '以到访时间与原始证词进行质证，确认第一发现人身份与隐瞒经过，并核查仍未解释的身体征象。',
      'en-US':
        'Cross-check arrival timestamps against the original statement to identify the first finder and concealed visit, leaving unexplained bodily findings open.',
    },
    objectives: [
      {
        id: 'OBJ-S2-1',
        text: {
          'zh-CN': '核验伴侣当晚实际行踪与原始证词之间是否存在矛盾。',
          'en-US':
            'Verify whether objective evening records contradict the partner’s original statement.',
        },
        completionTriggers: ['T02'],
      },
      {
        id: 'OBJ-S2-2',
        text: {
          'zh-CN': '查阅已开放的办公区监测记录，追查尚未解释的生理与检验征象。',
          'en-US':
            'Inspect newly opened office telemetry and investigate unexplained physiological and lab findings.',
        },
        completionTriggers: ['T03'],
      },
    ],
    accessiblePackageIds: ['E01', 'E02', 'E03', 'E04', 'E05'],
    narrativeTransitionNote: {
      'zh-CN': '伴侣坦白了部分事实，但仍未解释死者的生理异常与身体变化原因。',
      'en-US':
        'The partner admits part of the truth, leaving physiological anomalies and physical-state changes unexplained.',
    },
  },
  {
    id: 'S3',
    order: 3,
    title: {
      'zh-CN': '阶段 3 · 藏在档案中的技术',
      'en-US': 'Stage 3 · Technology Hidden in the Files',
    },
    visibility: 'conditional',
    unlockCondition: {
      triggersResolved: ['T03'],
    },
    initialState: {
      'zh-CN':
        'E05 异常生理记录与 E02 未解释征象指向一项未公开研究项目，研究档案的查阅权限已开放。',
      'en-US':
        'Physiological anomalies in E05 and findings in E02 point toward an undisclosed research archive now open for review.',
    },
    summary: {
      'zh-CN':
        '比对研究档案法则、检查征象与伴侣证词，还原死后外观变化原因并申请独立的死亡时间复核。',
      'en-US':
        'Match research rules against medical findings and testimony to explain post-mortem changes and request an independent death-window review.',
    },
    objectives: [
      {
        id: 'OBJ-S3-1',
        text: {
          'zh-CN': '核查秘密研究档案中的机制法则，并与既有法医检查记录交叉对照。',
          'en-US':
            'Examine the rules in the secret research archive against existing forensic findings.',
        },
        completionTriggers: ['T04'],
      },
      {
        id: 'OBJ-S3-2',
        text: {
          'zh-CN': '追查死后外观变化的真实经过，并核实独立死亡时间复核记录。',
          'en-US':
            'Investigate how post-mortem appearance changed and verify the independent death-timing review.',
        },
        completionTriggers: ['T05'],
      },
    ],
    accessiblePackageIds: ['E01', 'E02', 'E03', 'E04', 'E05', 'E06'],
    narrativeTransitionNote: {
      'zh-CN': '药物并非本案直接死因；接下来须追溯公司权益与人员往来线索。',
      'en-US':
        'The drug is not the direct cause of death; investigation turns to company rights and communications.',
    },
  },
  {
    id: 'S4',
    order: 4,
    title: {
      'zh-CN': '阶段 4 · 律师的沉默',
      'en-US': 'Stage 4 · The Lawyer’s Silence',
    },
    visibility: 'conditional',
    unlockCondition: {
      triggersResolved: ['T02'],
    },
    initialState: {
      'zh-CN':
        '商业背景档案与往来记录开放；律师与 CEO 的私下接触频繁，表面存在利益冲突疑点。',
      'en-US':
        'Corporate background records and contact logs open; frequent private meetings between the lawyer and CEO invite scrutiny.',
    },
    summary: {
      'zh-CN':
        '核查律师往来、现行遗嘱与未生效草案，区分私人联系、商业利益冲突与实际因果关系。',
      'en-US':
        'Examine lawyer communications, the active will, and the draft amendment to distinguish private contacts, commercial conflict, and actual causation.',
    },
    objectives: [
      {
        id: 'OBJ-S4-1',
        text: {
          'zh-CN': '追查律师与公司高层的私下往来，核实其与离职及遗嘱动向的时间关联。',
          'en-US':
            'Investigate private contacts between counsel and leadership, checking their timing against departure and will plans.',
        },
        completionTriggers: ['T06'],
      },
      {
        id: 'OBJ-S4-2',
        text: {
          'zh-CN': '核查公司核心技术权益归属，以及管理层事前是否掌握相关安全隐患。',
          'en-US':
            'Verify how core technical rights are allocated and whether leadership knew of prior safety risks.',
        },
        completionTriggers: ['T07'],
      },
    ],
    accessiblePackageIds: ['E07', 'E08', 'E09', 'E10'],
    narrativeTransitionNote: {
      'zh-CN': '管理端与设备端审计记录均已开放，可随时同步交叉比对。',
      'en-US':
        'Management and device audit records are accessible and can be cross-checked directly.',
    },
  },
  {
    id: 'S5',
    order: 5,
    title: {
      'zh-CN': '阶段 5 · 认罪',
      'en-US': 'Stage 5 · The Confession',
    },
    visibility: 'conditional',
    unlockCondition: {
      triggersResolved: ['T07'],
    },
    initialState: {
      'zh-CN':
        '面对动机与维修风险记录，CEO 主动承认犯罪企图并认定自己的请求造成了死亡。此时可提交结案，亦可继续复核。',
      'en-US':
        'Confronted with motive and risk records, the CEO confesses to an attempt and believes his request caused the death. You may file a report or keep checking.',
    },
    summary: {
      'zh-CN':
        '审视认罪笔录与管理端“已受理”记录的局限：认罪本身不能替代对实际因果与设备执行状态的独立验证。',
      'en-US':
        'Test the limits of the confession and management Accepted status: a confession alone does not prove actual execution or causation.',
    },
    objectives: [
      {
        id: 'OBJ-S5-1',
        text: {
          'zh-CN': '复核案发当晚自动运行任务与管理端操作之间的先后时间顺序。',
          'en-US':
            'Re-examine the chronological order between automated facility tasks and management actions on incident night.',
        },
        completionTriggers: ['T08'],
      },
      {
        id: 'OBJ-S5-2',
        text: {
          'zh-CN': '交叉比对不同层级的系统审计记录，核实相关请求的最终执行结果。',
          'en-US':
            'Cross-check system audit layers to verify the actual execution outcome of the submitted request.',
        },
        completionTriggers: ['T09'],
      },
    ],
    accessiblePackageIds: ['E05', 'E08', 'E09', 'E10'],
    narrativeTransitionNote: {
      'zh-CN': '表面完美的供述与底层记录存在时间及状态裂痕。',
      'en-US':
        'A gap separates the seemingly airtight confession from underlying timing and execution logs.',
    },
  },
  {
    id: 'S6',
    order: 6,
    title: {
      'zh-CN': '阶段 6 · 真相复核',
      'en-US': 'Stage 6 · Truth Review',
    },
    internalCodename: '错误的凶手',
    internalCodenameIsSpoiler: true,
    visibility: 'conditional',
    unlockCondition: {
      anyOfTriggersResolved: ['T08', 'T09'],
    },
    initialState: {
      'zh-CN':
        '系统运行链与审计记录已开放核查；在确认管理端请求的实际执行状态前，仍需保持审慎核验。',
      'en-US':
        'System runtime and audit records are open for review; keep verifying until the actual execution status of the management request is established.',
    },
    summary: {
      'zh-CN':
        '交叉核验管理端与本地设备端审计记录，并结合工程事故复核与法医死亡区间，梳理各方行为边界。',
      'en-US':
        'Cross-check management and device-tier audit records alongside engineering forensics and the death window to clarify each person’s conduct.',
    },
    objectives: [
      {
        id: 'OBJ-S6-1',
        text: {
          'zh-CN': '对照管理端与本地设备端审计记录，核实相关请求的实际执行状态。',
          'en-US':
            'Cross-check management and device audit logs to verify whether the request actually executed.',
        },
        completionTriggers: ['T09'],
      },
      {
        id: 'OBJ-S6-2',
        text: {
          'zh-CN': '结合工程事故复核与设备运行日志核验实际故障过程。',
          'en-US': 'Corroborate engineering safety forensics with device runtime logs.',
        },
        completionTriggers: ['T10'],
      },
      {
        id: 'OBJ-S6-3',
        text: {
          'zh-CN': '核对补充尸检死亡区间与伴侣到访时间，完善调查记录。',
          'en-US': 'Reconcile supplemental death window with partner arrival timing.',
        },
        completionTriggers: ['T11'],
      },
    ],
    accessiblePackageIds: [
      'E01',
      'E02',
      'E03',
      'E04',
      'E05',
      'E06',
      'E07',
      'E08',
      'E09',
      'E10',
    ],
    narrativeTransitionNote: {
      'zh-CN': '本报告仅作事实与责任边界梳理，司法处置由虚构世界的主管机关依法裁定。',
      'en-US':
        'This report outlines facts and boundaries of conduct; judicial disposition rests with competent authorities in the fictional world.',
    },
  },
];
