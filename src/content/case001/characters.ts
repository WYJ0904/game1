import type { CharacterProfile, CharacterRelationship } from '../caseSchema.ts';

/**
 * Formal Case 001 characters & relationships aligned with plan Section 3.
 * Initial public profiles contain zero hidden truths or spoilers.
 */
export const CASE_001_CHARACTERS: readonly CharacterProfile[] = [
  {
    id: 'CHAR-ALEX',
    name: {
      'zh-CN': 'Alex Morgan',
      'en-US': 'Alex Morgan',
    },
    age: 38,
    role: {
      'zh-CN': 'Veyl Systems 联合创始人 / CTO',
      'en-US': 'Co-Founder & CTO, Veyl Systems',
    },
    isPlayer: false,
    publicProfile: {
      visibility: 'initial',
      identity: {
        'zh-CN': '男性公开身份、公司联合创始人及核心技术权益个人持有者。',
        'en-US':
          'Publicly male co-founder of Veyl Systems and personal holder of the company’s core technical IP.',
      },
      background: {
        'zh-CN': '主导公司智能环境设备核心研发，案发当晚在 CTO 办公室被发现身亡。',
        'en-US':
          'Led core R&D for smart environmental hardware; found deceased in the CTO office on the night of the incident.',
      },
      publicNotes: {
        'zh-CN': '外部形象克制务实，掌握公司赖以经营的核心技术专利与控制权益。',
        'en-US':
          'Known publicly as reserved and pragmatic, holding the core technical rights on which the business depends.',
      },
    },
    hiddenFacts: [
      {
        id: 'HF-ALEX-IDENTITY',
        visibility: 'conditional',
        unlockCondition: { triggersResolved: ['T02'] },
        epistemicStatus: 'witness_testimony',
        summary: {
          'zh-CN': 'Alex 的真实性别认同为跨性别女性，长期在私下以女性身份生活。',
          'en-US':
            'Alex is a transgender woman who lived privately under her authentic gender identity.',
        },
        knowledgeBoundaryNote: {
          'zh-CN': '性别认同、装扮与私人秘密不构成任何嫌疑或犯罪事实。',
          'en-US':
            'Gender identity, attire, and personal privacy do not constitute suspicion or wrongdoing.',
        },
      },
      {
        id: 'HF-ALEX-DRUG',
        visibility: 'conditional',
        unlockCondition: { triggersResolved: ['T04'] },
        epistemicStatus: 'objective_fact',
        summary: {
          'zh-CN':
            '秘密研发虚构体征转换药物 CF-RX-07，并本人使用；药物具有不可逆生育影响及活体生理监测异常副作用。',
          'en-US':
            'Secretly developed and personally used the fictional somatic-conversion agent CF-RX-07, which carries irreversible fertility loss and live physiological side effects.',
        },
      },
      {
        id: 'HF-ALEX-DEPARTURE',
        visibility: 'conditional',
        unlockCondition: { triggersResolved: ['T06'] },
        epistemicStatus: 'objective_fact',
        summary: {
          'zh-CN': '计划离职独立创业并修改遗嘱，新草案尚未生效。',
          'en-US':
            'Was preparing to resign, launch an independent venture, and revise the will; the draft amendment had not taken legal effect.',
        },
      },
    ],
    knowledgeLimits: {
      'zh-CN': '不知道 CEO Daniel Reed 的危险设备操作企图。',
      'en-US': 'Unaware of CEO Daniel Reed’s hazardous device-operation attempt.',
    },
    portraitAssetIds: {
      publicPortraitId: 'ASSET-CHAR-ALEX-PUBLIC',
      privatePortraitId: 'ASSET-CHAR-ALEX-PRIVATE',
      referenceSheetIds: [
        'ASSET-CHAR-ALEX-PUBLIC-SHEET',
        'ASSET-CHAR-ALEX-PRIVATE-SHEET',
      ],
    },
  },
  {
    id: 'CHAR-ROBIN',
    name: {
      'zh-CN': 'Robin Hale',
      'en-US': 'Robin Hale',
    },
    age: 34,
    role: {
      'zh-CN': 'CTO 伴侣',
      'en-US': 'CTO’s Partner',
    },
    isPlayer: false,
    publicProfile: {
      visibility: 'initial',
      identity: {
        'zh-CN': '女性公开身份，Alex Morgan 的长期伴侣。',
        'en-US': 'Publicly female long-term partner of Alex Morgan.',
      },
      background: {
        'zh-CN': '出身富裕家庭；案发当晚与 Alex 有晚餐预约，初次询问时声称始终在家等候。',
        'en-US':
          'From a wealthy family; had a dinner reservation with Alex on the incident evening and initially stated she stayed home waiting.',
      },
      publicNotes: {
        'zh-CN': '待核查其当晚实际行踪与通讯记录。',
        'en-US':
          'Actual whereabouts and communication records that evening require verification.',
      },
    },
    hiddenFacts: [
      {
        id: 'HF-ROBIN-IDENTITY',
        visibility: 'conditional',
        unlockCondition: { triggersResolved: ['T02'] },
        epistemicStatus: 'witness_testimony',
        summary: {
          'zh-CN':
            '跨性别男性，是案发当晚 21:10 进入公司电梯的来访者与第一发现人，曾隐瞒到访经历。',
          'en-US':
            'A transgender man; the unidentified visitor seen in the elevator at ~21:10 and the first finder, who initially concealed the visit.',
        },
        knowledgeBoundaryNote: {
          'zh-CN': '存在隐瞒到访行为，但单凭身份或到访不能推断造成死亡。',
          'en-US':
            'Concealed the visit, yet identity or presence alone cannot establish responsibility for the death.',
        },
      },
      {
        id: 'HF-ROBIN-PRESSURE',
        visibility: 'conditional',
        unlockCondition: { triggersResolved: ['T05'] },
        epistemicStatus: 'witness_testimony',
        summary: {
          'zh-CN':
            '与 Alex 共同使用 CF-RX-07；富裕家庭存在继承与生育压力。在发现 Alex 已身亡后出于恐惧与隐私压力使用药物改变死者外观，并匿名报警。',
          'en-US':
            'Used CF-RX-07 alongside Alex while facing family inheritance and fertility pressure. Upon finding Alex already deceased, altered the body’s appearance out of fear and privacy pressure before placing the anonymous call.',
        },
        knowledgeBoundaryNote: {
          'zh-CN':
            '改变现场与未及时公开到访属于不当行为，不作美化；经独立鉴定确认未造成死亡。',
          'en-US':
            'Altering the scene and withholding the visit remain improper actions; independent forensics confirm this did not cause the death.',
        },
      },
    ],
    knowledgeLimits: {
      'zh-CN': '不知道 CEO 的犯罪企图，也不知道智能玻璃组件独立事故全貌。',
      'en-US':
        'Unaware of the CEO’s criminal attempt and the full mechanics of the independent smart-glass accident.',
    },
    portraitAssetIds: {
      publicPortraitId: 'ASSET-CHAR-ROBIN-PUBLIC',
      privatePortraitId: 'ASSET-CHAR-ROBIN-PRIVATE',
      referenceSheetIds: [
        'ASSET-CHAR-ROBIN-PUBLIC-SHEET',
        'ASSET-CHAR-ROBIN-PRIVATE-SHEET',
      ],
    },
  },
  {
    id: 'CHAR-DANIEL',
    name: {
      'zh-CN': 'Daniel Reed',
      'en-US': 'Daniel Reed',
    },
    age: 43,
    role: {
      'zh-CN': 'Veyl Systems 联合创始人 / CEO',
      'en-US': 'Co-Founder & CEO, Veyl Systems',
    },
    isPlayer: false,
    publicProfile: {
      visibility: 'initial',
      identity: {
        'zh-CN': '已婚男性、公司联合创始人，负责商业经营与外部合作。',
        'en-US':
          'Married male co-founder overseeing business operations and partnerships.',
      },
      background: {
        'zh-CN': '与 Claire Reed 为真实婚姻关系；与 Alex 共同创立 Veyl Systems 多年。',
        'en-US':
          'In a genuine marriage with Claire Reed; co-founded Veyl Systems with Alex years ago.',
      },
      publicNotes: {
        'zh-CN': '公司日常管理层成员，可访问办公区管理端审计摘要。',
        'en-US':
          'Senior executive with access to management-tier office status summaries.',
      },
    },
    hiddenFacts: [
      {
        id: 'HF-DANIEL-MOTIVE',
        visibility: 'conditional',
        unlockCondition: { triggersResolved: ['T07'] },
        epistemicStatus: 'objective_fact',
        summary: {
          'zh-CN':
            '公司经营高度依赖 Alex 的核心技术权益；知悉现行遗嘱若生效前无修改则权益归公司，同时曾掌握智能玻璃组件的历史安全风险。',
          'en-US':
            'The company relies heavily on Alex’s core IP; knew the active will left those rights to the company and was previously briefed on the smart-glass assembly’s safety risk.',
        },
      },
      {
        id: 'HF-DANIEL-ATTEMPT',
        visibility: 'conditional',
        unlockCondition: { triggersResolved: ['T07'] },
        epistemicStatus: 'witness_testimony',
        summary: {
          'zh-CN':
            '在 20:51 提交未经适当授权的危险设备操作请求 R-8841，看到“已受理”与随后的事故告警后误以为请求生效并造成死亡，遂主动认罪。',
          'en-US':
            'Submitted an unauthorized hazardous request (R-8841) at 20:51; upon seeing it marked Accepted followed by an alarm, falsely believed it killed Alex and confessed.',
        },
        knowledgeBoundaryNote: {
          'zh-CN': '具有真实犯罪企图与真诚认罪，但不等于实际造成死亡。',
          'en-US':
            'Actual criminal attempt and sincere confession do not equal proof of causation.',
        },
      },
    ],
    knowledgeLimits: {
      'zh-CN': '不知道 Alex 研发或使用秘密药物，也未核查设备端底层“未执行／已终止”状态。',
      'en-US':
        'Unaware of the secret drug and never checked the device-tier non-execution status.',
    },
    portraitAssetIds: {
      publicPortraitId: 'ASSET-CHAR-DANIEL',
      referenceSheetIds: ['ASSET-CHAR-DANIEL-SHEET'],
    },
  },
  {
    id: 'CHAR-ELLIOT',
    name: {
      'zh-CN': 'Elliot Shaw',
      'en-US': 'Elliot Shaw',
    },
    age: 39,
    role: {
      'zh-CN': 'Alex 私人律师（曾任公司早期法务）',
      'en-US': 'Alex’s Private Lawyer (Former Early Company Counsel)',
    },
    isPlayer: false,
    publicProfile: {
      visibility: 'initial',
      identity: {
        'zh-CN': 'Alex 的私人律师，早年曾为 Veyl Systems 提供法务支持。',
        'en-US':
          'Alex’s personal attorney who previously served as early legal counsel to Veyl Systems.',
      },
      background: {
        'zh-CN': '熟悉公司创立初期的股权及核心技术权益架构，仍与公司管理层保持工作往来。',
        'en-US':
          'Familiar with the company’s founding IP structure and maintains contact with leadership.',
      },
      publicNotes: {
        'zh-CN': '负责 Alex 个人法律事务，包括遗嘱草案咨询。',
        'en-US':
          'Handles Alex’s personal legal matters, including consultation on will drafts.',
      },
    },
    hiddenFacts: [
      {
        id: 'HF-ELLIOT-PAST',
        visibility: 'conditional',
        unlockCondition: { triggersResolved: ['T06'] },
        epistemicStatus: 'witness_testimony',
        summary: {
          'zh-CN':
            '过去曾因重大疏忽卷入冤案，Daniel 曾协助平反并保住其职业声誉。出于感激及对公司存亡的忧虑，向 Daniel 透露了 Alex 离职与改遗嘱的计划。',
          'en-US':
            'Previously made a grave negligent error in a wrongful conviction case; Daniel helped clear the error and preserve his career. Out of gratitude and concern for the company, tipped Daniel off about Alex’s departure and draft will.',
        },
        knowledgeBoundaryNote: {
          'zh-CN': '存在不当泄密，但不知道 Daniel 的犯罪意图，也未参与造成死亡。',
          'en-US':
            'Committed improper disclosure, yet had no knowledge of Daniel’s intent and played no causal role in the death.',
        },
      },
    ],
    knowledgeLimits: {
      'zh-CN': '完全不知道 Daniel 存在杀人意图或危险操作请求。',
      'en-US':
        'Completely unaware of any murderous intent or hazardous request by Daniel.',
    },
    portraitAssetIds: {
      publicPortraitId: 'ASSET-CHAR-ELLIOT',
      referenceSheetIds: ['ASSET-CHAR-ELLIOT-SHEET'],
    },
  },
  {
    id: 'CHAR-CLAIRE',
    name: {
      'zh-CN': 'Claire Reed',
      'en-US': 'Claire Reed',
    },
    age: 41,
    role: {
      'zh-CN': 'Daniel Reed 的配偶',
      'en-US': 'Spouse of Daniel Reed',
    },
    isPlayer: false,
    publicProfile: {
      visibility: 'initial',
      identity: {
        'zh-CN': 'Daniel Reed 的真实配偶，普通背景人物。',
        'en-US': 'Genuine spouse of Daniel Reed; an ordinary citizen.',
      },
      background: {
        'zh-CN': '与 Daniel 为正常婚姻关系，不参与 Veyl Systems 技术或经营事务。',
        'en-US':
          'Shares a genuine marriage with Daniel and is not involved in Veyl Systems operations.',
      },
      publicNotes: {
        'zh-CN': '不设隐秘恋情、协议婚姻或强制嫌疑线。',
        'en-US': 'No secret affair, sham marriage, or artificial suspect storyline.',
      },
    },
    hiddenFacts: [],
    knowledgeLimits: {
      'zh-CN': '对公司内部冲突、秘密药物及案发经过均不知情。',
      'en-US': 'Unaware of internal conflicts, secret research, or incident details.',
    },
    portraitAssetIds: {
      publicPortraitId: 'ASSET-CHAR-CLAIRE',
      referenceSheetIds: ['ASSET-CHAR-CLAIRE-SHEET'],
    },
  },
  {
    id: 'CHAR-PLAYER',
    name: {
      'zh-CN': '外部技术调查顾问',
      'en-US': 'External Technical Investigator',
    },
    age: null,
    role: {
      'zh-CN': '玩家扮演角色（无固定姓名）',
      'en-US': 'Player Role (Unnamed)',
    },
    isPlayer: true,
    publicProfile: {
      visibility: 'initial',
      identity: {
        'zh-CN': '警方聘请的第一人称外部技术调查顾问，无强制头像、背景或超能力。',
        'en-US':
          'First-person external technical consultant retained by police; no mandatory avatar, backstory, or special powers.',
      },
      background: {
        'zh-CN':
          '受邀协助复核 Veyl Systems 案发案卷、监控、鉴定及日志记录，独立形成结案建议。',
        'en-US':
          'Invited to review case files, CCTV, forensics, and system logs at Veyl Systems and submit an independent report.',
      },
      publicNotes: {
        'zh-CN': '结论须以可核验证据为准，技术报告不等同法院定罪。',
        'en-US':
          'Conclusions rest on verifiable evidence; technical reports do not equate to judicial conviction.',
      },
    },
    hiddenFacts: [],
    knowledgeLimits: {
      'zh-CN': '只能依据已解锁并核实的证据与推理形成结论。',
      'en-US': 'Limited strictly to unlocked, verifiable evidence and deductions.',
    },
    portraitAssetIds: {
      referenceSheetIds: [],
    },
  },
];

export const CASE_001_RELATIONSHIPS: readonly CharacterRelationship[] = [
  {
    id: 'REL-ALEX-DANIEL-COFOUNDER',
    fromCharacterId: 'CHAR-ALEX',
    toCharacterId: 'CHAR-DANIEL',
    visibility: 'initial',
    epistemicStatus: 'objective_fact',
    label: {
      'zh-CN': '联合创始人 / 技术与经营搭档',
      'en-US': 'Co-Founders (Tech & Business)',
    },
    description: {
      'zh-CN': '共同创立 Veyl Systems；Alex 掌握核心技术权益，Daniel 负责公司经营。',
      'en-US':
        'Co-founded Veyl Systems; Alex holds core IP while Daniel oversees operations.',
    },
  },
  {
    id: 'REL-ALEX-DANIEL-CONFLICT',
    fromCharacterId: 'CHAR-ALEX',
    toCharacterId: 'CHAR-DANIEL',
    visibility: 'conditional',
    unlockCondition: { triggersResolved: ['T06'] },
    epistemicStatus: 'objective_fact',
    label: {
      'zh-CN': '核心权益与离职冲突',
      'en-US': 'Core IP & Departure Conflict',
    },
    description: {
      'zh-CN': 'Alex 计划离职独立创业并修改遗嘱，威胁到公司对核心技术权益的依赖。',
      'en-US':
        'Alex’s plan to leave and amend the will threatened the company’s reliance on core IP.',
    },
  },
  {
    id: 'REL-ALEX-ROBIN-PARTNER',
    fromCharacterId: 'CHAR-ALEX',
    toCharacterId: 'CHAR-ROBIN',
    visibility: 'initial',
    epistemicStatus: 'objective_fact',
    label: {
      'zh-CN': '长期伴侣',
      'en-US': 'Long-Term Partners',
    },
    description: {
      'zh-CN': '案发当晚有晚餐预约，对外以异性伴侣关系相处。',
      'en-US': 'Had a dinner reservation that evening; publicly known as partners.',
    },
  },
  {
    id: 'REL-ALEX-ROBIN-SHARED-SECRET',
    fromCharacterId: 'CHAR-ALEX',
    toCharacterId: 'CHAR-ROBIN',
    visibility: 'conditional',
    unlockCondition: { triggersResolved: ['T05'] },
    epistemicStatus: 'witness_testimony',
    label: {
      'zh-CN': '共同使用秘密药物 / 第一发现人',
      'en-US': 'Shared Drug Use / First Finder',
    },
    description: {
      'zh-CN':
        '双方私下共享真实的性别认同与秘密药物；Robin 在发现 Alex 已身亡后隐瞒到访并改变现场状态。',
      'en-US':
        'Shared private gender identities and drug use; Robin found Alex already deceased, concealed the visit, and altered the scene.',
    },
  },
  {
    id: 'REL-ALEX-ELLIOT-COUNSEL',
    fromCharacterId: 'CHAR-ALEX',
    toCharacterId: 'CHAR-ELLIOT',
    visibility: 'initial',
    epistemicStatus: 'objective_fact',
    label: {
      'zh-CN': '委托人与私人律师',
      'en-US': 'Client & Private Counsel',
    },
    description: {
      'zh-CN': 'Elliot 负责 Alex 的个人法律事务及早年公司法务支持。',
      'en-US': 'Elliot handles Alex’s personal legal matters and early company counsel.',
    },
  },
  {
    id: 'REL-ELLIOT-DANIEL-TRUST',
    fromCharacterId: 'CHAR-ELLIOT',
    toCharacterId: 'CHAR-DANIEL',
    visibility: 'conditional',
    unlockCondition: { triggersResolved: ['T06'] },
    epistemicStatus: 'witness_testimony',
    label: {
      'zh-CN': '旧案报恩与私人信任',
      'en-US': 'Past-Case Gratitude & Private Trust',
    },
    description: {
      'zh-CN':
        'Daniel 曾协助平反 Elliot 卷入的旧冤案；Elliot 出于感激和公司存亡担忧通风报信，但不知犯罪意图。',
      'en-US':
        'Daniel helped clear Elliot’s past negligence case; Elliot shared departure plans out of gratitude without knowing any criminal intent.',
    },
  },
  {
    id: 'REL-DANIEL-CLAIRE-MARRIAGE',
    fromCharacterId: 'CHAR-DANIEL',
    toCharacterId: 'CHAR-CLAIRE',
    visibility: 'initial',
    epistemicStatus: 'objective_fact',
    label: {
      'zh-CN': '真实婚姻',
      'en-US': 'Genuine Marriage',
    },
    description: {
      'zh-CN': '两人为正常夫妻关系，不涉及隐秘恋情或协议婚姻。',
      'en-US': 'A genuine marriage with no hidden affair or sham arrangement.',
    },
  },
];
