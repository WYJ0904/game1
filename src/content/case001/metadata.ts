import type { CaseMetadata } from '../caseSchema.ts';

/**
 * Case 001 metadata baseline strictly aligned with
 * Game1_裂痕档案_V1.0正式开发计划书.txt (Sections 1, 2, 5, 8, 13).
 */
export const CASE_001_METADATA: CaseMetadata = {
  caseId: 'case-001-final-command',
  contentVersion: '1.0.0',
  schemaVersion: '1.0.0',
  settingYear: 2045,
  timezoneLabel: {
    'zh-CN': '案发当日当地时间（统一校对时钟）',
    'en-US': 'Incident-Day Local Time (Calibrated Clock)',
  },
  settingSummary: {
    'zh-CN':
      '2045 年，架空英语国家；不绑定现实国家、真实公司或现行司法制度。全部科技、日志与医疗记录均为虚构剧情设定。',
    'en-US':
      'Year 2045 in an unnamed fictional English-speaking country, unbound to any real state, company, or legal system. All tech, logs, and medical records are strictly fictional.',
  },
  publicTitle: {
    'zh-CN': '第001案 · 最后的指令',
    'en-US': 'Case 001 · The Final Command',
  },
  internalCodename: '错误的凶手',
  internalCodenameIsSpoiler: true,
  publicHook: {
    'zh-CN': '嫌疑人认罪了。证据似乎也全都吻合。你会就此结案吗？',
    'en-US': 'The suspect confessed. The evidence seems to fit. Will you close the case?',
  },
  shareCardCopy: {
    title: {
      'zh-CN': '裂痕档案 · 第001案',
      'en-US': 'Case Fracture · Case 001',
    },
    subtitle: {
      'zh-CN': '最后的指令 — 调查完成记录',
      'en-US': 'The Final Command — Investigation Summary',
    },
    disclaimer: {
      'zh-CN': '本分享卡不包含案件真相、人物秘密或结局剧透。',
      'en-US':
        'This share card contains no plot truth, character secrets, or ending spoilers.',
    },
  },
  fictionalTechnologyRules: {
    somaticDrugCode: 'CF-RX-07',
    somaticDrugDisclaimer: {
      'zh-CN':
        '纯虚构科幻设定，不宣称现实医学可实现；前期档案仅作暗示，研究档案在对应推论后公开明确法则。',
      'en-US':
        'Strictly fictional sci-fi premise with no claim of real medical feasibility; hinted early and formally disclosed in the research dossier before required deductions.',
    },
    somaticDrugRules: [
      {
        id: 'DRUG-RULE-1',
        ruleNumber: 1,
        statement: {
          'zh-CN': '改变人体身体性征，转换状态持续至再次使用。',
          'en-US':
            'Alters human somatic sex characteristics; the transformed state persists until the agent is used again.',
        },
      },
      {
        id: 'DRUG-RULE-2',
        ruleNumber: 2,
        statement: {
          'zh-CN': '反复使用不能逆转已经发生的生育能力损失。',
          'en-US':
            'Repeated use cannot reverse fertility loss that has already occurred.',
        },
      },
      {
        id: 'DRUG-RULE-3',
        ruleNumber: 3,
        statement: {
          'zh-CN': '活体使用可能引发生理监测异常及大量出汗。',
          'en-US':
            'Use in a living body can trigger physiological monitoring anomalies and heavy perspiration.',
        },
      },
      {
        id: 'DRUG-RULE-4',
        ruleNumber: 4,
        statement: {
          'zh-CN':
            '在该虚构世界中，死亡后仍能改变部分身体性征，但不会使死者复活，也不产生与活体相同的生理反应。',
          'en-US':
            'In this fictional world, post-mortem use can still alter certain physical sex characteristics, but it cannot revive the deceased or produce living physiological responses.',
        },
      },
      {
        id: 'DRUG-RULE-5',
        ruleNumber: 5,
        statement: {
          'zh-CN':
            '药物自身不是本案的直接死因；其副作用引发的系统误判属于独立事故链的前置事件。',
          'en-US':
            'The drug itself is not the direct cause of death; its side effects trigger a system misreading that precedes an independent accident chain.',
        },
      },
    ],
    accidentScheme: 'Scheme B — Smart Glass Assembly Electrical Fault & Panel Fracture',
    accidentSummary: {
      'zh-CN':
        '虚构智能玻璃组件的电气故障与面板破裂复合事故。自动环境任务已取得独占控制；CEO 之后的请求仅被管理端受理，设备端从未执行，也没有延迟执行。',
      'en-US':
        'Compound accident involving an electrical fault and panel fracture in a fictional smart glass assembly. An automated environmental task held exclusive control; the CEO request was accepted at the management tier but never executed or delayed at the device tier.',
    },
    safetyBoundaryNote: {
      'zh-CN':
        '仅呈现虚构事故鉴定结论与事件状态，不提供真实设备型号、接线、危险参数或可复用破坏步骤。',
      'en-US':
        'Presents only fictional forensic conclusions and event statuses; contains no real hardware models, wiring, hazardous parameters, or actionable instructions.',
    },
  },
  spoilerGuard: {
    publicForbiddenTerms: [
      '错误的凶手',
      'Wrong Killer',
      'R-8841',
      'CF-RX-07',
      '未执行／已终止',
      'never executed',
      '体征转换',
      'somatic-conversion',
      '跨性别',
      'transgender',
      '面板破裂',
      'panel fracture',
    ],
    initialContentForbiddenTerms: [
      '错误的凶手',
      'Wrong Killer',
      'R-8841',
      'CF-RX-07',
      '未执行／已终止',
      '体征转换药物',
      '跨性别',
      'transgender',
      '复合事故',
      'compound accident',
      '报恩',
      'wrongful conviction',
      '认罪笔录',
    ],
    hintForbiddenTerms: [
      '错误的凶手',
      'Wrong Killer',
      'END-D',
      '真结局',
      'true ending',
      '完全无罪',
      'definitely innocent',
      '是意外不是谋杀',
      'it was an accident, not murder',
    ],
  },
};
