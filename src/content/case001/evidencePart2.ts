import type { EvidenceItem, EvidencePackage } from '../caseSchema.ts';

export const CASE_001_PACKAGES_PART2: readonly EvidencePackage[] = [
  {
    id: 'E06',
    order: 6,
    stageId: 'S3',
    title: {
      'zh-CN': 'E06 · 秘密研究档案',
      'en-US': 'E06 · Secret Research Dossier',
    },
    initialAccessNote: {
      'zh-CN': '由 E05 生理异常与 E02 未解释征象交叉触发后开放；公开明确虚构药物法则。',
      'en-US':
        'Unlocks after cross-checking E05 anomalies and E02 findings; formally defines the fictional drug rules.',
    },
    itemIds: ['E06-A', 'E06-B', 'E06-C'],
  },
  {
    id: 'E07',
    order: 7,
    stageId: 'S4',
    title: {
      'zh-CN': 'E07 · 律师与 CEO 往来记录',
      'en-US': 'E07 · Lawyer–CEO Communications',
    },
    initialAccessNote: {
      'zh-CN': '调查技术权益与商业背景时开放；保留律师初次说明与补充供述两个版本。',
      'en-US':
        'Opens during corporate background review; preserves both initial and supplemental lawyer statements.',
    },
    itemIds: ['E07-A', 'E07-B'],
  },
  {
    id: 'E08',
    order: 8,
    stageId: 'S4',
    title: {
      'zh-CN': 'E08 · 技术权益与遗嘱资料',
      'en-US': 'E08 · IP Rights & Will Documents',
    },
    initialAccessNote: {
      'zh-CN': '调查商业背景后取得；明确区分现行有效遗嘱与尚未生效的修改草案。',
      'en-US':
        'Available during corporate background review; distinguishes legally active terms from unenacted drafts.',
    },
    itemIds: ['E08-A', 'E08-B'],
  },
  {
    id: 'E09',
    order: 9,
    stageId: 'S4',
    title: {
      'zh-CN': 'E09 · 维修与现场事故鉴定',
      'en-US': 'E09 · Maintenance & Scene Accident Forensics',
    },
    initialAccessNote: {
      'zh-CN': '包含设施维修历史与工程事故复核档案，可通过正常查证访问。',
      'en-US':
        'Contains facility maintenance history and engineering accident review records accessible via normal review.',
    },
    itemIds: ['E09-A', 'E09-B'],
  },
  {
    id: 'E10',
    order: 10,
    stageId: 'S4',
    title: {
      'zh-CN': 'E10 · 系统审计与 CEO 访谈',
      'en-US': 'E10 · System Audits & CEO Interviews',
    },
    initialAccessNote: {
      'zh-CN': '包含管理端与本地设备端两层审计记录以及相关人物访谈笔录，需分别查阅核对。',
      'en-US':
        'Contains management-tier and local device-tier audit records alongside interview transcripts for independent review.',
    },
    itemIds: ['E10-A', 'E10-B', 'E10-C'],
  },
];

export const CASE_001_ITEMS_PART2: readonly EvidenceItem[] = [
  // --- E06 ---
  {
    id: 'E06-A',
    packageId: 'E06',
    code: 'E06-A',
    category: 'research',
    visibility: 'conditional',
    unlockCondition: { triggersResolved: ['T03'] },
    source: {
      'zh-CN': 'Alex Morgan 未公开研发库',
      'en-US': 'Alex Morgan Private Research Archive',
    },
    title: {
      'zh-CN': 'CF-RX-07 机制与活体副作用法则',
      'en-US': 'CF-RX-07 Mechanism & Live Side-Effect Rules',
    },
    tags: [
      { 'zh-CN': '虚构法则', 'en-US': 'Fictional Rule' },
      { 'zh-CN': '研究档案', 'en-US': 'Research' },
    ],
    relatedCharacterIds: ['CHAR-ALEX'],
    versions: [
      {
        versionId: 'v1',
        versionOrder: 1,
        versionLabel: { 'zh-CN': 'v1 · 研发摘要', 'en-US': 'v1 · R&D Summary' },
        recordedAt: '研究归档',
        epistemicStatus: 'objective_fact',
        visibility: 'conditional',
        unlockCondition: { triggersResolved: ['T03'] },
        summary: {
          'zh-CN':
            '明确记录虚构药物法则：改变身体性征直至再次使用；活体可引发监测异常与大量出汗；非本案直接死因。',
          'en-US':
            'Defines fictional rules: alters sex characteristics until reuse; causes live monitoring spikes and heavy sweating; not the direct cause of death.',
        },
        body: {
          'zh-CN':
            '虚构研究代号 CF-RX-07（纯虚构世界观设定，不代表现实医学可行性，亦不涉及任何现实药物配方或操作方法）：1) 改变人体身体性征，转换状态持续至再次使用；2) 反复使用无法逆转既有生育能力损失；3) 活体使用可能引发生理监测异常及大量出汗；4) 特殊条项暂待交叉印证后解锁；5) 药物自身不是本案直接死因，其活体生理反应须与后续环境事件及死亡原因分别独立核查。',
          'en-US':
            'Fictional project code CF-RX-07 (strictly sci-fi worldbuilding—contains no real-world medical formulas or procedures): 1) alters physical sex characteristics persistently until reuse; 2) repeated use cannot reverse prior fertility loss; 3) living use can cause physiological monitoring anomalies and heavy perspiration; 4) special clause pending cross-verification; 5) the agent itself is not the direct cause of death, and its live physiological reactions must be examined separately from subsequent events and cause of death.',
        },
        keyFields: [
          {
            label: { 'zh-CN': '研究代号', 'en-US': 'Project Code' },
            value: { 'zh-CN': 'CF-RX-07（纯虚构设定）', 'en-US': 'CF-RX-07 (Fictional)' },
          },
          {
            label: { 'zh-CN': '活体副作用', 'en-US': 'Live Side Effect' },
            value: {
              'zh-CN': '生理监测异常与大量出汗',
              'en-US': 'Telemetry spike & sweating',
            },
          },
        ],
      },
    ],
  },
  {
    id: 'E06-B',
    packageId: 'E06',
    code: 'E06-B',
    category: 'research',
    visibility: 'conditional',
    unlockCondition: { triggersResolved: ['T03'] },
    source: {
      'zh-CN': 'Alex Morgan 未公开研发库 · 副作用附表',
      'en-US': 'Alex Morgan Research Archive · Side-Effect Annex',
    },
    title: {
      'zh-CN': '不可逆生育能力影响记录',
      'en-US': 'Irreversible Fertility Impact Record',
    },
    tags: [
      { 'zh-CN': '虚构法则', 'en-US': 'Fictional Rule' },
      { 'zh-CN': '交叉印证', 'en-US': 'Cross-Check' },
    ],
    relatedCharacterIds: ['CHAR-ALEX', 'CHAR-ROBIN'],
    versions: [
      {
        versionId: 'v1',
        versionOrder: 1,
        versionLabel: { 'zh-CN': 'v1 · 附表条目', 'en-US': 'v1 · Annex Entry' },
        recordedAt: '研究归档',
        epistemicStatus: 'objective_fact',
        visibility: 'conditional',
        unlockCondition: { triggersResolved: ['T03'] },
        summary: {
          'zh-CN':
            '档案明确记录：反复使用药物无法逆转已发生的生育能力损失，且仅凭外部体貌无法判断是否发生此类影响。',
          'en-US':
            'Documents that repeated use cannot reverse prior fertility loss; external appearance alone cannot indicate whether this effect occurred.',
        },
        body: {
          'zh-CN':
            '研究备忘指出，长期或反复使用 CF-RX-07 导致的生育能力损失不可逆，即使再次转换回原身体性征也不会恢复。档案同时注明：此类不可逆生理影响不能单凭外观或表面印象推断，必须结合客观医学检验记录相互印证。',
          'en-US':
            'Research notes confirm fertility loss from prolonged or repeated CF-RX-07 use is irreversible even after shifting back. The file stresses that such irreversible findings cannot be inferred from external appearance alone and require corroboration with objective medical examination records.',
        },
        keyFields: [
          {
            label: { 'zh-CN': '可逆性', 'en-US': 'Reversibility' },
            value: { 'zh-CN': '不可逆', 'en-US': 'Irreversible' },
          },
          {
            label: { 'zh-CN': '核验原则', 'en-US': 'Verification Rule' },
            value: {
              'zh-CN': '须与客观医学检查记录互证',
              'en-US': 'Requires medical exam corroboration',
            },
          },
        ],
      },
    ],
  },
  {
    id: 'E06-C',
    packageId: 'E06',
    code: 'E06-C',
    category: 'research',
    visibility: 'conditional',
    unlockCondition: { triggersResolved: ['T04'] },
    source: {
      'zh-CN': 'Alex Morgan 未公开研发库 · 特殊条项',
      'en-US': 'Alex Morgan Research Archive · Special Clause',
    },
    title: {
      'zh-CN': '死后性征转换效应说明',
      'en-US': 'Post-Mortem Effect Specification',
    },
    tags: [
      { 'zh-CN': '虚构法则', 'en-US': 'Fictional Rule' },
      { 'zh-CN': '死后效应', 'en-US': 'Post-Mortem' },
    ],
    relatedCharacterIds: ['CHAR-ALEX', 'CHAR-ROBIN'],
    versions: [
      {
        versionId: 'v1',
        versionOrder: 1,
        versionLabel: { 'zh-CN': 'v1 · 特殊条项', 'en-US': 'v1 · Special Clause' },
        recordedAt: '研究归档',
        epistemicStatus: 'objective_fact',
        visibility: 'conditional',
        unlockCondition: { triggersResolved: ['T04'] },
        summary: {
          'zh-CN':
            '在该虚构设定中，死亡后使用仍可改变部分身体性征，但不会使死者复活，也不会产生与活体相同的生理反应。',
          'en-US':
            'Within this fictional world, post-mortem use can still shift certain physical sex characteristics, without revival or living physiological reactions.',
        },
        body: {
          'zh-CN':
            '档案特别注明第 4 条规则：在短时间死后窗口内使用 CF-RX-07，仍可改变部分外部与身体性征，但绝不会使死者复活，也不产生心率、出汗等活体生理反应。该规则提前公平披露，为复核伴侣首次发现经过及身体状态变化提供客观依据。',
          'en-US':
            'Special clause (Rule 4): applying CF-RX-07 shortly after death can alter certain physical sex characteristics, yet never revives the deceased or triggers living physiological signals. Disclosed fairly to allow reassessment of the first-finder testimony and scene alterations.',
        },
        keyFields: [
          {
            label: { 'zh-CN': '死后效果', 'en-US': 'Post-Mortem Effect' },
            value: {
              'zh-CN': '部分性征可转换（不复活）',
              'en-US': 'Partial shift (no revival)',
            },
          },
          {
            label: { 'zh-CN': '活体反应', 'en-US': 'Living Response' },
            value: { 'zh-CN': '无', 'en-US': 'None' },
          },
        ],
      },
    ],
  },

  // --- E07 ---
  {
    id: 'E07-A',
    packageId: 'E07',
    code: 'E07-A',
    category: 'communication',
    visibility: 'conditional',
    unlockCondition: { triggersResolved: ['T02'] },
    source: {
      'zh-CN': '通讯及访客登记调取件',
      'en-US': 'Communication & Visitor Log Extract',
    },
    title: {
      'zh-CN': '律师 Elliot 与 CEO Daniel 私下接触记录',
      'en-US': 'Private Contact Log: Elliot & Daniel',
    },
    tags: [
      { 'zh-CN': '客观事实', 'en-US': 'Objective Fact' },
      { 'zh-CN': '往来记录', 'en-US': 'Contacts' },
    ],
    relatedCharacterIds: ['CHAR-ELLIOT', 'CHAR-DANIEL'],
    versions: [
      {
        versionId: 'v1',
        versionOrder: 1,
        versionLabel: { 'zh-CN': 'v1 · 通讯摘要', 'en-US': 'v1 · Contact Summary' },
        recordedAt: '案发前 30 天',
        epistemicStatus: 'objective_fact',
        visibility: 'initial',
        summary: {
          'zh-CN':
            'Alex 的私人律师 Elliot 近期与 CEO Daniel 存在多次未记录于常规法务系统的私下接触。',
          'en-US':
            'Alex’s private lawyer Elliot held multiple unlogged private contacts with CEO Daniel prior to the incident.',
        },
        body: {
          'zh-CN':
            '记录显示在案发前一个月内，Elliot Shaw 与 Daniel Reed 共计进行 6 次私人通话与 2 次非工作地点会面，时间与 Alex 筹备新遗嘱草案高度重合。本记录证明存在私下接触，不直接证明密谋伤害或死亡因果。',
          'en-US':
            'Records list 6 private calls and 2 off-site meetings between Elliot Shaw and Daniel Reed in the month prior to the incident, overlapping with the draft will timeline. This establishes private contact, not conspiracy or causation.',
        },
        keyFields: [
          {
            label: { 'zh-CN': '私下接触次数', 'en-US': 'Private Contacts' },
            value: { 'zh-CN': '通话 6 次 / 会面 2 次', 'en-US': '6 calls / 2 meetings' },
          },
          {
            label: { 'zh-CN': '时间重叠', 'en-US': 'Timeline Overlap' },
            value: {
              'zh-CN': '与遗嘱修改草案同期',
              'en-US': 'Overlaps draft will period',
            },
          },
        ],
      },
    ],
  },
  {
    id: 'E07-B',
    packageId: 'E07',
    code: 'E07-B',
    category: 'statement',
    visibility: 'conditional',
    unlockCondition: { triggersResolved: ['T02'] },
    source: {
      'zh-CN': '警方问询笔录（版本化归档）',
      'en-US': 'Police Interview Transcripts (Versioned)',
    },
    title: {
      'zh-CN': '律师 Elliot Shaw 证词档案',
      'en-US': 'Lawyer Elliot Shaw Statement History',
    },
    tags: [
      { 'zh-CN': '人物证词', 'en-US': 'Testimony' },
      { 'zh-CN': '多版本保留', 'en-US': 'Multi-Version' },
    ],
    relatedCharacterIds: ['CHAR-ELLIOT', 'CHAR-DANIEL', 'CHAR-ALEX'],
    versions: [
      {
        versionId: 'v1',
        versionOrder: 1,
        versionLabel: { 'zh-CN': 'v1 · 初次说明', 'en-US': 'v1 · Initial Statement' },
        recordedAt: '调查第 2 日',
        epistemicStatus: 'witness_testimony',
        visibility: 'initial',
        summary: {
          'zh-CN':
            'Elliot 将与 Daniel 的接触淡化为普通早期法务沟通，未提及离职消息传递。',
          'en-US':
            'Elliot minimizes his contacts with Daniel as routine historical legal coordination, omitting any leak.',
        },
        body: {
          'zh-CN':
            '“我以前担任过公司早期法务，和 Daniel 偶尔联络只是核对旧协议的常规沟通，没有什么特别需要说明的。”',
          'en-US':
            '“I served as early counsel to the company. Checking in with Daniel occasionally was just routine follow-up on old agreements—nothing unusual.”',
        },
        keyFields: [
          {
            label: { 'zh-CN': '说明口径', 'en-US': 'Stated Reason' },
            value: { 'zh-CN': '常规法务沟通', 'en-US': 'Routine legal check-in' },
          },
          {
            label: { 'zh-CN': '是否承认泄密', 'en-US': 'Admitted Leak' },
            value: { 'zh-CN': '否', 'en-US': 'No' },
          },
        ],
      },
      {
        versionId: 'v2',
        versionOrder: 2,
        versionLabel: {
          'zh-CN': 'v2 · 补充供述（旧案与报恩）',
          'en-US': 'v2 · Supplemental (Past Case)',
        },
        recordedAt: '往来质证后',
        epistemicStatus: 'witness_testimony',
        visibility: 'conditional',
        unlockCondition: { triggersResolved: ['T06'] },
        supersedesVersionId: 'v1',
        changeReason: {
          'zh-CN': '面对 E07-A 接触记录与 E08-B 离职／遗嘱草案重合质证。',
          'en-US':
            'Provided after cross-checking E07-A private contacts against E08-B departure/draft will records.',
        },
        summary: {
          'zh-CN':
            'Elliot 承认透露了 Alex 离职及改遗嘱计划；说明因 Daniel 曾助其走出旧冤案疏忽风波，但完全不知杀人意图。',
          'en-US':
            'Elliot admits tipping off Alex’s departure and draft will out of gratitude after Daniel helped him survive a past wrongful-conviction negligence error; completely unaware of criminal intent.',
        },
        body: {
          'zh-CN':
            '“多年前我曾在一桩冤案中犯下重大疏忽，是 Daniel 出面帮我推动纠错并保住了我的职业声誉。我欠他一份人情，也真心担心 Alex 骤然离职会拖垮整家公司，所以我私下告诉他 Alex 准备独立创业并修改遗嘱，希望他们坐下来谈商业方案。我发誓我完全不知道他会有伤害 Alex 的念头。”',
          'en-US':
            '“Years ago I made a terrible negligent error in a wrongful conviction case. Daniel stepped in to help correct it and saved my career. Out of gratitude and fear that an abrupt exit would collapse the company, I told him about Alex’s startup and draft will plans, hoping for a business compromise. I swear I had no idea he intended harm.”',
        },
        keyFields: [
          {
            label: { 'zh-CN': '信息传递', 'en-US': 'Info Leaked' },
            value: {
              'zh-CN': '承认透露离职与草案计划',
              'en-US': 'Admitted disclosing plans',
            },
          },
          {
            label: { 'zh-CN': '知情边界', 'en-US': 'Knowledge Limit' },
            value: { 'zh-CN': '不知任何犯罪意图', 'en-US': 'Unaware of criminal intent' },
          },
        ],
      },
    ],
  },

  // --- E08 ---
  {
    id: 'E08-A',
    packageId: 'E08',
    code: 'E08-A',
    category: 'legal',
    visibility: 'conditional',
    unlockCondition: { triggersResolved: ['T02'] },
    source: {
      'zh-CN': '公司章程与现行公证遗嘱副本',
      'en-US': 'Corporate Charter & Active Will Extract',
    },
    title: {
      'zh-CN': '现行有效核心技术权益与遗嘱安排',
      'en-US': 'Active Core IP Rights & Will Terms',
    },
    tags: [
      { 'zh-CN': '客观事实', 'en-US': 'Objective Fact' },
      { 'zh-CN': '现行有效', 'en-US': 'Legally Active' },
    ],
    relatedCharacterIds: ['CHAR-ALEX', 'CHAR-DANIEL'],
    versions: [
      {
        versionId: 'v1',
        versionOrder: 1,
        versionLabel: { 'zh-CN': 'v1 · 现行条款', 'en-US': 'v1 · Active Terms' },
        recordedAt: '现行生效',
        epistemicStatus: 'objective_fact',
        visibility: 'initial',
        summary: {
          'zh-CN':
            '核心技术权益由 Alex 个人持有；依据现行有效遗嘱，若其在修改前身故，相关核心权益将归属 Veyl Systems。',
          'en-US':
            'Core IP is held personally by Alex; under the active will, if Alex dies before amendment, those rights transfer to Veyl Systems.',
        },
        body: {
          'zh-CN':
            '虚构世界权益文件显示：Veyl Systems 经营高度依赖 Alex 个人掌握的核心技术。现行有效遗嘱规定，若 Alex 在未完成修改前身故，该核心技术权益归属公司。说明：本条仅界定动机与利益冲突，不直接等同现实法律结论或犯罪因果。',
          'en-US':
            'Fictional rights filings establish that Veyl Systems depends on core IP personally held by Alex. The active will assigns those rights to the company if Alex passes before amendment. Note: this documents conflict and motive only, not causation.',
        },
        keyFields: [
          {
            label: { 'zh-CN': '效力状态', 'en-US': 'Legal Status' },
            value: { 'zh-CN': '现行有效', 'en-US': 'Currently Active' },
          },
          {
            label: { 'zh-CN': '身故归属', 'en-US': 'On Death' },
            value: { 'zh-CN': '归属 Veyl Systems', 'en-US': 'Transfers to Veyl Systems' },
          },
        ],
      },
    ],
  },
  {
    id: 'E08-B',
    packageId: 'E08',
    code: 'E08-B',
    category: 'legal',
    visibility: 'conditional',
    unlockCondition: { triggersResolved: ['T02'] },
    source: {
      'zh-CN': 'Alex 私人文件与法务草稿箱',
      'en-US': 'Alex Private Files & Legal Draft Folder',
    },
    title: {
      'zh-CN': '未生效遗嘱修改草案与离职创业意向',
      'en-US': 'Unenacted Draft Will & Departure Plan',
    },
    tags: [
      { 'zh-CN': '客观事实', 'en-US': 'Objective Fact' },
      { 'zh-CN': '未生效草案', 'en-US': 'Unenacted Draft' },
    ],
    relatedCharacterIds: ['CHAR-ALEX', 'CHAR-ELLIOT', 'CHAR-DANIEL'],
    versions: [
      {
        versionId: 'v1',
        versionOrder: 1,
        versionLabel: { 'zh-CN': 'v1 · 草案摘录', 'en-US': 'v1 · Draft Extract' },
        recordedAt: '案发前 14 天',
        epistemicStatus: 'objective_fact',
        visibility: 'initial',
        summary: {
          'zh-CN':
            'Alex 准备离职独立创业并修改遗嘱将核心权益移出公司，但该修改草案尚未签署生效。',
          'en-US':
            'Alex planned to resign, start an independent venture, and amend the will to redirect core IP; the draft was not yet enacted.',
        },
        body: {
          'zh-CN':
            '草稿文件清晰标注“待签署／未生效”：Alex 计划在下一季度离职创立新公司，并把原本归属 Veyl Systems 的核心技术权益重新指定。该草案由 Elliot 协助起草。明确区分：已存在离职计划，但修改条款在案发时并未生效。',
          'en-US':
            'Draft clearly stamped “Unsigned / Not Enacted”: Alex intended to resign next quarter, launch an independent company, and redirect core IP away from Veyl Systems, drafted with Elliot’s help. Distinguishes active plans from legally ineffective drafts.',
        },
        keyFields: [
          {
            label: { 'zh-CN': '效力状态', 'en-US': 'Legal Status' },
            value: { 'zh-CN': '尚未生效（待签署）', 'en-US': 'Unenacted (unsigned)' },
          },
          {
            label: { 'zh-CN': '经办律师', 'en-US': 'Draft Counsel' },
            value: { 'zh-CN': 'Elliot Shaw', 'en-US': 'Elliot Shaw' },
          },
        ],
      },
    ],
  },

  // --- E09 ---
  {
    id: 'E09-A',
    packageId: 'E09',
    code: 'E09-A',
    category: 'maintenance',
    visibility: 'conditional',
    unlockCondition: { triggersResolved: ['T02'] },
    source: {
      'zh-CN': '设施安全与维修历史档案',
      'en-US': 'Facility Safety & Maintenance History',
    },
    title: {
      'zh-CN': '智能玻璃组件历史风险与维修工单',
      'en-US': 'Smart-Glass Assembly Prior Risk & Work Orders',
    },
    requestGuide: {
      'zh-CN': '可与工程事故复核档案（E09-B）对照查阅。',
      'en-US':
        'Can be reviewed alongside the engineering accident forensics file (E09-B).',
    },
    tags: [
      { 'zh-CN': '客观事实', 'en-US': 'Objective Fact' },
      { 'zh-CN': '维修历史', 'en-US': 'Maintenance' },
    ],
    relatedCharacterIds: ['CHAR-DANIEL'],
    versions: [
      {
        versionId: 'v1',
        versionOrder: 1,
        versionLabel: { 'zh-CN': 'v1 · 历史工单', 'en-US': 'v1 · Prior Work Orders' },
        recordedAt: '案发前 3 周',
        epistemicStatus: 'objective_fact',
        visibility: 'initial',
        summary: {
          'zh-CN':
            '维修报告早就记录了该虚构智能玻璃组件存在重大电气与结构安全隐患，且 CEO Daniel 曾签收知悉。',
          'en-US':
            'Maintenance reports flagged severe prior electrical and panel-integrity risk in the fictional smart-glass assembly; CEO Daniel acknowledged the briefing.',
        },
        body: {
          'zh-CN':
            '工单显示 CTO 办公室所装虚构智能玻璃组件在过往巡检中被标记为“高风险／待更换”，存在自身电气异常与面板承压脆弱隐患。抄送记录证实 Daniel Reed 曾于案发前知悉该风险报告，但维修排期尚未执行。（注：不含任何现实硬件型号、接线图或危险参数。）',
          'en-US':
            'Work orders mark the fictional smart-glass assembly in the CTO office as “High Risk / Pending Replacement” due to internal electrical and structural vulnerability. Distribution logs confirm Daniel Reed acknowledged the risk prior to the incident. (No real hardware models, wiring, or hazardous parameters.)',
        },
        keyFields: [
          {
            label: { 'zh-CN': '风险评级', 'en-US': 'Risk Rating' },
            value: { 'zh-CN': '高风险／待更换', 'en-US': 'High Risk / Pending' },
          },
          {
            label: { 'zh-CN': '管理层知悉', 'en-US': 'Executive Receipt' },
            value: {
              'zh-CN': 'Daniel Reed 已签收',
              'en-US': 'Acknowledged by Daniel Reed',
            },
          },
        ],
      },
    ],
  },
  {
    id: 'E09-B',
    packageId: 'E09',
    code: 'E09-B',
    category: 'forensic',
    visibility: 'conditional',
    unlockCondition: { triggersResolved: ['T02'] },
    source: {
      'zh-CN': '独立工程安全事故鉴定组',
      'en-US': 'Independent Safety Accident Review Panel',
    },
    title: {
      'zh-CN': '工程安全事故复核报告',
      'en-US': 'Engineering Safety Accident Review Report',
    },
    requestGuide: {
      'zh-CN': '可通过正常复核入口查阅，结合系统与设备日志交叉核验。',
      'en-US':
        'Accessible through normal review for cross-checking against system and device logs.',
    },
    tags: [
      { 'zh-CN': '事故鉴定', 'en-US': 'Accident Forensics' },
      { 'zh-CN': '工程复核', 'en-US': 'Engineering Review' },
    ],
    relatedCharacterIds: ['CHAR-ALEX'],
    versions: [
      {
        versionId: 'v1',
        versionOrder: 1,
        versionLabel: { 'zh-CN': 'v1 · 事故鉴定书', 'en-US': 'v1 · Forensics Report' },
        recordedAt: '事故复核完成',
        epistemicStatus: 'objective_fact',
        visibility: 'initial',
        summary: {
          'zh-CN':
            '独立工程鉴定记录了智能玻璃组件自身电气故障与面板破裂特征，并与历史风险工单及伤情相符；是否涉及外部管理请求须结合系统与设备日志交叉核验。',
          'en-US':
            'Independent engineering forensics document an internal electrical fault and panel fracture matching prior risk tickets and injuries; whether any external request participated requires cross-checking system and device logs.',
        },
        body: {
          'zh-CN':
            '现场残骸与保护记录客观鉴定：这套虚构智能玻璃组件于 20:52 的运行窗口内出现了组件自身的电气故障及伴随面板破裂的复合损坏特征。损坏形态与 E09-A 历史风险工单记录一致，并与 Alex 的伤情特征相符。说明：本鉴定仅呈报现场物证、组件故障及伤情对应事实；若要确认外部管理请求是否参与本次事故，须与自动运行记录及双层系统审计日志（E05-B / E10-A / E10-B）交叉印证。不含任何现实危险装置参数、接线或操作指令。',
          'en-US':
            'Objective physical trace and protection review: within the 20:52 operational window, the fictional smart-glass assembly exhibited an internal electrical fault accompanied by panel fracture. Failure signatures match prior risk ticket E09-A and Alex’s injury pattern. Note: this report documents physical traces, component failure, and injury correspondence only; determining whether any external management request participated requires cross-verification against runtime logs and both audit tiers (E05-B / E10-A / E10-B). Contains zero real-world hazard parameters, wiring, or operational instructions.',
        },
        keyFields: [
          {
            label: { 'zh-CN': '事故类型', 'en-US': 'Accident Mechanism' },
            value: {
              'zh-CN': '自身电气故障＋面板破裂复合损坏特征',
              'en-US': 'Electrical fault + panel fracture signatures',
            },
          },
          {
            label: { 'zh-CN': '外部请求核验', 'en-US': 'External Request Check' },
            value: {
              'zh-CN': '须结合双层审计与运行日志交叉核验',
              'en-US': 'Requires cross-check with audit & runtime logs',
            },
          },
        ],
      },
    ],
  },

  // --- E10 ---
  {
    id: 'E10-A',
    packageId: 'E10',
    code: 'E10-A',
    category: 'audit',
    visibility: 'conditional',
    unlockCondition: { triggersResolved: ['T02'] },
    source: {
      'zh-CN': 'Veyl Systems 管理端审计摘要',
      'en-US': 'Veyl Systems Management-Tier Audit',
    },
    title: {
      'zh-CN': '管理端审计记录',
      'en-US': 'Management-Tier Audit Record',
    },
    requestGuide: {
      'zh-CN': '请配合同档案包次级页签（E10-B）对照核查两层记录。',
      'en-US':
        'Cross-check alongside companion secondary tab (E10-B) to compare both audit tiers.',
    },
    tags: [
      { 'zh-CN': '客观事实', 'en-US': 'Objective Fact' },
      { 'zh-CN': '管理端审计', 'en-US': 'Management Audit' },
    ],
    relatedCharacterIds: ['CHAR-DANIEL'],
    linkedEventId: 'R-8841',
    versions: [
      {
        versionId: 'v1',
        versionOrder: 1,
        versionLabel: { 'zh-CN': 'v1 · 管理端视图', 'en-US': 'v1 · Management View' },
        recordedAt: '20:50—20:51',
        epistemicStatus: 'objective_fact',
        visibility: 'initial',
        summary: {
          'zh-CN':
            '20:50 Daniel 查看办公区占用；20:51 危险请求 R-8841 显示“已受理”。注意：受理并不等于实际执行。',
          'en-US':
            'At 20:50 Daniel checked office occupancy; at 20:51 hazardous request R-8841 was marked Accepted. Note: acceptance does NOT prove execution.',
        },
        body: {
          'zh-CN':
            '管理控制台审计摘录（纯虚构数据）：20:50 CEO 账号查看 CTO 办公室占用状态；20:51 提交未经适当授权的危险设备操作请求，系统分配统一事件标识 R-8841，管理端状态停留为“已受理”。入口提示：请切换查阅同包次级页签【E10-B 设备端底层审计】，核对同一事件标识 R-8841 的实际执行结果。',
          'en-US':
            'Management console extract (fictional data): at 20:50 the CEO account checked CTO office occupancy; at 20:51 an unauthorized hazardous request was submitted under event ID R-8841, displaying status “Accepted” at the management tier. Inspect companion tab [E10-B Device-Tier Audit] to verify whether R-8841 actually executed.',
        },
        keyFields: [
          {
            label: { 'zh-CN': '统一事件标识', 'en-US': 'Shared Event ID' },
            value: { 'zh-CN': 'R-8841', 'en-US': 'R-8841' },
          },
          {
            label: { 'zh-CN': '管理端状态', 'en-US': 'Management Status' },
            value: {
              'zh-CN': '已受理（不证明已执行）',
              'en-US': 'Accepted (not proof of execution)',
            },
          },
        ],
        auditRows: [
          {
            time: '20:50',
            source: { 'zh-CN': '管理端', 'en-US': 'Management' },
            eventLabel: {
              'zh-CN': '查看办公区占用信息',
              'en-US': 'Check office occupancy',
            },
            status: { 'zh-CN': '已记录', 'en-US': 'Logged' },
            tier: 'management',
          },
          {
            time: '20:51',
            source: { 'zh-CN': '管理端', 'en-US': 'Management' },
            eventLabel: { 'zh-CN': '事件 R-8841', 'en-US': 'Event R-8841' },
            status: { 'zh-CN': '已受理', 'en-US': 'Accepted' },
            sharedEventId: 'R-8841',
            tier: 'management',
          },
        ],
      },
    ],
  },
  {
    id: 'E10-B',
    packageId: 'E10',
    code: 'E10-B',
    category: 'audit',
    visibility: 'conditional',
    unlockCondition: { triggersResolved: ['T02'] },
    source: {
      'zh-CN': '本地设备底层审计导出（次级页签）',
      'en-US': 'Local Device-Tier Audit Export (Secondary Tab)',
    },
    title: {
      'zh-CN': '本地设备端审计记录',
      'en-US': 'Local Device-Tier Audit Record',
    },
    requestGuide: {
      'zh-CN': '保存本地设备的原始运行与响应记录，可用于与管理端日志交叉比对。',
      'en-US':
        'Holds raw local device runtime and response records for cross-checking against management logs.',
    },
    tags: [
      { 'zh-CN': '客观事实', 'en-US': 'Objective Fact' },
      { 'zh-CN': '设备端审计', 'en-US': 'Device Audit' },
    ],
    relatedCharacterIds: ['CHAR-DANIEL', 'CHAR-ALEX'],
    linkedEventId: 'R-8841',
    versions: [
      {
        versionId: 'v1',
        versionOrder: 1,
        versionLabel: { 'zh-CN': 'v1 · 底层原始表', 'en-US': 'v1 · Device Raw Log' },
        recordedAt: '20:49—20:52',
        epistemicStatus: 'objective_fact',
        visibility: 'initial',
        summary: {
          'zh-CN':
            '同一事件 R-8841 在设备端显示“未执行／已终止”，且无延迟执行；20:52 实际运行的是 20:49 启动的自动环境任务。',
          'en-US':
            'For the exact same event ID R-8841, the device tier logged “Not Executed / Terminated” with zero delayed execution; the 20:49 automated task remained active at 20:52.',
        },
        body: {
          'zh-CN':
            '底层审计表（纯虚构示例，不连接真实设备接口）：20:49 本地设备自动环境任务“已启动／独占控制”；20:51 管理端受理的同一事件 R-8841 因独占互斥在设备端“未执行／已终止”，且后续不存在任何延迟执行记录；20:52 上报事故告警的仍是该独立自动环境任务。',
          'en-US':
            'Device-tier audit extract (strictly fictional): at 20:49 the local automated environmental task entered “Started / Exclusive Control”. At 20:51, shared event R-8841 was logged “Not Executed / Terminated” due to mutual exclusion, with zero delayed execution. At 20:52, the independent automated task raised the accident alarm.',
        },
        keyFields: [
          {
            label: { 'zh-CN': '统一事件标识', 'en-US': 'Shared Event ID' },
            value: { 'zh-CN': 'R-8841', 'en-US': 'R-8841' },
          },
          {
            label: { 'zh-CN': '实际执行结果', 'en-US': 'Execution Outcome' },
            value: {
              'zh-CN': '未执行／已终止（无延迟执行）',
              'en-US': 'Not Executed / Terminated (no delay)',
            },
          },
        ],
        auditRows: [
          {
            time: '20:49',
            source: { 'zh-CN': '本地设备', 'en-US': 'Local Device' },
            eventLabel: { 'zh-CN': '自动环境任务', 'en-US': 'Automated Env Task' },
            status: {
              'zh-CN': '已启动／独占控制',
              'en-US': 'Started / Exclusive Control',
            },
            tier: 'device',
          },
          {
            time: '20:51',
            source: { 'zh-CN': '管理端', 'en-US': 'Management' },
            eventLabel: { 'zh-CN': '事件 R-8841', 'en-US': 'Event R-8841' },
            status: { 'zh-CN': '已受理', 'en-US': 'Accepted' },
            sharedEventId: 'R-8841',
            tier: 'management',
          },
          {
            time: '20:51',
            source: { 'zh-CN': '本地设备', 'en-US': 'Local Device' },
            eventLabel: { 'zh-CN': '事件 R-8841', 'en-US': 'Event R-8841' },
            status: { 'zh-CN': '未执行／已终止', 'en-US': 'Not Executed / Terminated' },
            sharedEventId: 'R-8841',
            tier: 'device',
          },
          {
            time: '20:52',
            source: { 'zh-CN': '本地设备', 'en-US': 'Local Device' },
            eventLabel: { 'zh-CN': '自动环境任务', 'en-US': 'Automated Env Task' },
            status: { 'zh-CN': '发生事故告警', 'en-US': 'Accident Alarm Raised' },
            tier: 'device',
          },
        ],
      },
    ],
  },
  {
    id: 'E10-C',
    packageId: 'E10',
    code: 'E10-C',
    category: 'statement',
    visibility: 'conditional',
    unlockCondition: { triggersResolved: ['T02'] },
    source: {
      'zh-CN': '警方问询笔录（版本化归档）',
      'en-US': 'Police Interview Transcripts (Versioned)',
    },
    title: {
      'zh-CN': 'CEO Daniel Reed 访谈笔录',
      'en-US': 'CEO Daniel Reed Interview Transcript',
    },
    tags: [
      { 'zh-CN': '人物证词', 'en-US': 'Testimony' },
      { 'zh-CN': '访谈档案', 'en-US': 'Interview Record' },
    ],
    relatedCharacterIds: ['CHAR-DANIEL'],
    linkedEventId: 'R-8841',
    versions: [
      {
        versionId: 'v1',
        versionOrder: 1,
        versionLabel: { 'zh-CN': 'v1 · 初始访谈', 'en-US': 'v1 · Initial Interview' },
        recordedAt: '调查第 2 日',
        epistemicStatus: 'witness_testimony',
        visibility: 'initial',
        summary: {
          'zh-CN':
            'Daniel 将 20:50 的办公状态查看解释为管理层日常巡检，未提及后续操作请求。',
          'en-US':
            'Daniel frames the 20:50 occupancy check as routine executive oversight, omitting the later request.',
        },
        body: {
          'zh-CN':
            '“公司失去 Alex 对所有人都是巨大打击。20:50 我只是例行查看一下谁还在楼里加班，之后一直停留在管理界面。”',
          'en-US':
            '“Losing Alex is devastating for everyone. At 20:50 I simply checked who was still working late—just routine oversight.”',
        },
        keyFields: [
          {
            label: { 'zh-CN': '说明口径', 'en-US': 'Stated Account' },
            value: { 'zh-CN': '日常管理查看', 'en-US': 'Routine check' },
          },
          {
            label: { 'zh-CN': '是否承认异常操作', 'en-US': 'Admitted Irregular Action' },
            value: { 'zh-CN': '否', 'en-US': 'No' },
          },
        ],
      },
      {
        versionId: 'v2',
        versionOrder: 2,
        versionLabel: { 'zh-CN': 'v2 · 认罪笔录', 'en-US': 'v2 · Confession Statement' },
        recordedAt: '动机与风险质证后',
        epistemicStatus: 'witness_testimony',
        visibility: 'conditional',
        unlockCondition: { triggersResolved: ['T07'] },
        supersedesVersionId: 'v1',
        changeReason: {
          'zh-CN': '结合现行遗嘱权益与维修风险知情记录向 CEO 提出质证。',
          'en-US':
            'Recorded after confronting Daniel with active will terms and prior maintenance risk awareness.',
        },
        summary: {
          'zh-CN':
            'Daniel 承认犯罪企图：看到“已受理”与事故告警后认定自己造成死亡。警示：真诚认罪不能替代设备端执行与因果证明。',
          'en-US':
            'Daniel confesses to the attempt, believing Accepted + alarm meant he caused the death. Note: a sincere confession never replaces device-tier proof of causation.',
        },
        body: {
          'zh-CN':
            '“我从 Elliot 那里得知 Alex 要带走核心技术并改遗嘱。公司离了他根本撑不下去，而我也早知道那套玻璃组件有风险……20:51 我在管理端提交了危险操作请求 R-8841。界面跳出‘已受理’，紧接着就响起了事故告警。是我杀了他——我认罪。”（案卷审慎提示：证词仅证实动机、意图与犯罪企图，以及被告人主观认知；客观执行结果仍须核验 E10-B 设备端记录。）',
          'en-US':
            '“Elliot told me Alex was leaving with the core IP and amending the will. The company couldn’t survive, and I already knew the glass assembly was risky… At 20:51 I submitted hazardous request R-8841. The console flashed Accepted, and moments later the alarm fired. I killed him—I confess.” (Caution: confession establishes intent, attempt, and subjective belief—actual execution must be verified in E10-B.)',
        },
        keyFields: [
          {
            label: { 'zh-CN': '承认事项', 'en-US': 'Admitted' },
            value: {
              'zh-CN': '意图、企图及主观认罪',
              'en-US': 'Intent, attempt & belief',
            },
          },
          {
            label: { 'zh-CN': '客观因果效力', 'en-US': 'Causal Proof' },
            value: {
              'zh-CN': '须核验 E10-B 与 E09-B',
              'en-US': 'Must verify E10-B & E09-B',
            },
          },
        ],
      },
    ],
  },
];
