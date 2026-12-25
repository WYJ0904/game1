import type { EvidenceItem, EvidencePackage } from '../caseSchema.ts';

export const CASE_001_PACKAGES_PART1: readonly EvidencePackage[] = [
  {
    id: 'E01',
    order: 1,
    stageId: 'S1',
    title: {
      'zh-CN': 'E01 · 案情卷宗与现场',
      'en-US': 'E01 · Case File & Scene',
    },
    initialAccessNote: {
      'zh-CN': '开局立即可查阅；明确区分现场观察事实与警方初始假说。',
      'en-US':
        'Available from the start; separates observed scene facts from untested hypotheses.',
    },
    itemIds: ['E01-A', 'E01-B'],
  },
  {
    id: 'E02',
    order: 2,
    stageId: 'S1',
    title: {
      'zh-CN': 'E02 · 尸检及补充鉴定',
      'en-US': 'E02 · Autopsy & Supplemental Forensics',
    },
    initialAccessNote: {
      'zh-CN': '开局提供初始摘要；发现矛盾后可申请补充复核并保留历史版本。',
      'en-US':
        'Preliminary summary available at start; supplemental forensic reviews unlock after contradictions are raised.',
    },
    itemIds: ['E02-A', 'E02-B'],
  },
  {
    id: 'E03',
    order: 3,
    stageId: 'S1',
    title: {
      'zh-CN': 'E03 · 电梯监控档案',
      'en-US': 'E03 · Elevator CCTV Archive',
    },
    initialAccessNote: {
      'zh-CN': '开局可查；包含案发到访片段、历史参照片段及校对时间日志。',
      'en-US':
        'Available at start; includes incident clip, historical reference clip, and calibrated timestamp log.',
    },
    itemIds: ['E03-A', 'E03-B', 'E03-C'],
  },
  {
    id: 'E04',
    order: 4,
    stageId: 'S2',
    title: {
      'zh-CN': 'E04 · 伴侣访谈及预约',
      'en-US': 'E04 · Partner Interviews & Reservation',
    },
    initialAccessNote: {
      'zh-CN': '首次询问后取得；所有补充证词独立保存为新版本，不覆盖原始说法。',
      'en-US':
        'Obtained upon initial interview; supplemental statements are preserved as new versions without overwriting originals.',
    },
    itemIds: ['E04-A', 'E04-B'],
  },
  {
    id: 'E05',
    order: 5,
    stageId: 'S2',
    title: {
      'zh-CN': 'E05 · 生理监测与环境事件',
      'en-US': 'E05 · Physiological Telemetry & Environmental Events',
    },
    initialAccessNote: {
      'zh-CN': '授权进入技术档案后即可查阅办公区监测与系统运行日志。',
      'en-US':
        'Accessible once technical archive access opens; contains office telemetry and system runtime logs.',
    },
    itemIds: ['E05-A', 'E05-B'],
  },
];

export const CASE_001_ITEMS_PART1: readonly EvidenceItem[] = [
  // --- E01 ---
  {
    id: 'E01-A',
    packageId: 'E01',
    code: 'E01-A',
    category: 'dossier',
    visibility: 'initial',
    source: {
      'zh-CN': '警方接警中心与初查档案',
      'en-US': 'Police Dispatch & Preliminary Case Log',
    },
    title: {
      'zh-CN': '接警记录与案情摘要',
      'en-US': 'Dispatch Record & Case Summary',
    },
    requestGuide: {
      'zh-CN': '本卷宗列明了可申请的补充鉴定（E02）及原始设备审计入口（E10 次级页签）。',
      'en-US':
        'Lists requestable supplemental reviews (E02) and the raw device audit tab (E10 secondary tab).',
    },
    tags: [
      { 'zh-CN': '客观事实', 'en-US': 'Objective Fact' },
      { 'zh-CN': '接警', 'en-US': 'Dispatch' },
    ],
    relatedCharacterIds: ['CHAR-ALEX', 'CHAR-PLAYER'],
    relatedAssetIds: ['ASSET-SCENE-OFFICE-DIAGRAM'],
    versions: [
      {
        versionId: 'v1',
        versionOrder: 1,
        versionLabel: { 'zh-CN': 'v1 · 初始建档', 'en-US': 'v1 · Initial Intake' },
        recordedAt: '约 21:20',
        epistemicStatus: 'objective_fact',
        visibility: 'initial',
        summary: {
          'zh-CN':
            '匿名报警后发现 Veyl Systems CTO Alex Morgan 于办公室内身亡，现场存有碎玻璃及女性化装扮。',
          'en-US':
            'Following an anonymous call, Veyl Systems CTO Alex Morgan was found deceased in the office amid shattered glass and feminine attire.',
        },
        body: {
          'zh-CN':
            '约 21:20，接警中心收到一通匿名报警电话。警员抵达后在 CTO 办公室发现死者 Alex Morgan（公开身份：男性，38 岁）。现场可见大面积碎玻璃与凌乱痕迹，死者留有女性化穿着和妆容。案卷注明：可通过正常授权查阅技术监测记录（E05）、维修与复核申请（E09）及双层审计日志（E10）；任何尚未核验的推断不得直接当作既定事实。',
          'en-US':
            'At approximately 21:20, dispatch received an anonymous emergency call. Officers discovered Alex Morgan (publicly male, 38) deceased in the CTO office amid shattered glass, disorder, and feminine attire and makeup. The file notes that telemetry (E05), maintenance/review requests (E09), and dual-tier audit records (E10) are accessible through normal authorization. Unverified theories are not facts.',
        },
        keyFields: [
          {
            label: { 'zh-CN': '报警时间', 'en-US': 'Dispatch Call' },
            value: { 'zh-CN': '约 21:20（匿名）', 'en-US': '~21:20 (Anonymous)' },
          },
          {
            label: { 'zh-CN': '死者公开身份', 'en-US': 'Public Identity' },
            value: {
              'zh-CN': 'Alex Morgan · CTO（男，38岁）',
              'en-US': 'Alex Morgan · CTO (M, 38)',
            },
          },
          {
            label: { 'zh-CN': '时钟基准', 'en-US': 'Clock Reference' },
            value: {
              'zh-CN': '案发当日当地时间（统一校对）',
              'en-US': 'Incident-day local time (calibrated)',
            },
          },
        ],
      },
    ],
  },
  {
    id: 'E01-B',
    packageId: 'E01',
    code: 'E01-B',
    category: 'dossier',
    visibility: 'initial',
    source: {
      'zh-CN': '初勘现场记录（假说栏）',
      'en-US': 'Preliminary Scene Notes (Hypotheses)',
    },
    title: {
      'zh-CN': '现场图示说明与警方初始假说',
      'en-US': 'Scene Notes & Initial Police Hypotheses',
    },
    tags: [
      { 'zh-CN': '调查推测', 'en-US': 'Hypothesis' },
      { 'zh-CN': '待检验', 'en-US': 'Unverified' },
    ],
    relatedCharacterIds: ['CHAR-ALEX'],
    relatedAssetIds: ['ASSET-SCENE-OFFICE-DIAGRAM'],
    versions: [
      {
        versionId: 'v1',
        versionOrder: 1,
        versionLabel: { 'zh-CN': 'v1 · 初始假说', 'en-US': 'v1 · Initial Theory' },
        recordedAt: '21:45',
        epistemicStatus: 'investigation_hypothesis',
        visibility: 'initial',
        summary: {
          'zh-CN': '警方初期怀疑曾发生争斗或刻意羞辱，但明确保留其为“待检验假说”。',
          'en-US':
            'Initial investigators suspected a struggle or deliberate humiliation, explicitly labeled as untested hypotheses.',
        },
        body: {
          'zh-CN':
            '观察事实：办公室智能玻璃附近存在碎裂痕迹、物品散落、死者外部穿着与公开身份印象不符。待检验假说（绝非结论）：1) 他杀并伴有争斗；2) 凶手刻意改变穿着实施羞辱；3) 案发后出入电梯的不明男性可能与案件直接相关。上述假说须由客观鉴定与时间线交叉验证或推翻。',
          'en-US':
            'Observed facts: glass fragments near the office partition, displaced items, and attire differing from the victim’s public image. Untested hypotheses (NOT conclusions): 1) homicide involving a struggle; 2) deliberate humiliation via attire; 3) the post-incident elevator visitor may be directly linked. Each hypothesis requires forensic and temporal testing.',
        },
        keyFields: [
          {
            label: { 'zh-CN': '信息性质', 'en-US': 'Epistemic Status' },
            value: {
              'zh-CN': '调查推测（未证实）',
              'en-US': 'Working Hypothesis (Unproven)',
            },
          },
          {
            label: { 'zh-CN': '现场视觉', 'en-US': 'Visual Note' },
            value: {
              'zh-CN': '非血腥示意（非实际现场照片）',
              'en-US': 'Non-graphic schematic (not a photo)',
            },
          },
        ],
      },
    ],
  },

  // --- E02 ---
  {
    id: 'E02-A',
    packageId: 'E02',
    code: 'E02-A',
    category: 'forensic',
    visibility: 'initial',
    source: {
      'zh-CN': '法医鉴定中心',
      'en-US': 'Forensic Examination Center',
    },
    title: {
      'zh-CN': '伤情与死亡时间区间鉴定',
      'en-US': 'Injuries & Estimated Death Window',
    },
    requestGuide: {
      'zh-CN': '发现现场与证词的时间矛盾后，可申请补充死亡时间及伤情复核（升级至 v2）。',
      'en-US':
        'Request a supplemental death-timing and injury review once timing contradictions emerge (adds v2).',
    },
    tags: [
      { 'zh-CN': '法医鉴定', 'en-US': 'Forensics' },
      { 'zh-CN': '时间区间', 'en-US': 'Time Window' },
    ],
    relatedCharacterIds: ['CHAR-ALEX'],
    versions: [
      {
        versionId: 'v1',
        versionOrder: 1,
        versionLabel: { 'zh-CN': 'v1 · 初始摘要', 'en-US': 'v1 · Preliminary Summary' },
        recordedAt: '次日 02:10',
        epistemicStatus: 'objective_fact',
        visibility: 'initial',
        summary: {
          'zh-CN': '初步估计死亡时间落于 20:52—21:00 区间；确切死因与时刻尚待补充复核。',
          'en-US':
            'Preliminary forensic estimate places time of death in the 20:52–21:00 window, pending supplemental review.',
        },
        body: {
          'zh-CN':
            '初步检验显示死者存在与碎玻璃及突发外力事件相符的损伤，未见典型近距离搏斗防御伤。死亡时刻以区间表达为 20:52—21:00（严禁将监测信号缺失直接视为死亡瞬间）。本摘要提示：可在取得进一步矛盾线索后申请补充复核，重点验证死亡是否发生于外部访客到达之前，以及伤情与设备故障机制是否吻合。',
          'en-US':
            'Preliminary review shows injuries consistent with shattered glass and a sudden external event, without classic close-quarters defensive wounds. Time of death is estimated as an interval: 20:52–21:00 (loss of signal is never proof of instant death). Supplemental review can be requested to verify timing relative to visitor arrival and compatibility with structural failure.',
        },
        keyFields: [
          {
            label: { 'zh-CN': '估计死亡区间', 'en-US': 'Death Interval' },
            value: {
              'zh-CN': '20:52—21:00（法医估计）',
              'en-US': '20:52–21:00 (Estimate)',
            },
          },
          {
            label: { 'zh-CN': '复核状态', 'en-US': 'Review Status' },
            value: {
              'zh-CN': '待申请补充鉴定',
              'en-US': 'Supplemental review available',
            },
          },
        ],
      },
      {
        versionId: 'v2',
        versionOrder: 2,
        versionLabel: {
          'zh-CN': 'v2 · 补充时间与伤情复核',
          'en-US': 'v2 · Supplemental Timing Review',
        },
        recordedAt: '复核提交后',
        epistemicStatus: 'final_conclusion',
        visibility: 'conditional',
        unlockCondition: { triggersResolved: ['T05'] },
        supersedesVersionId: 'v1',
        changeReason: {
          'zh-CN': '针对伴侣到访时间及死后外观变化申请独立死亡时间复核。',
          'en-US':
            'Independent death-timing review triggered to verify whether death preceded the visitor’s arrival.',
        },
        summary: {
          'zh-CN':
            '独立证据确认 Alex 在伴侣约 21:10 到达前已经死亡；伤情与智能玻璃组件复合事故一致。',
          'en-US':
            'Independent forensics confirm Alex was already deceased before the ~21:10 arrival; injuries align with the smart-glass compound accident.',
        },
        body: {
          'zh-CN':
            '经独立法医与现场物证复核，死者实际死亡落于 20:52—21:00 区间，明确早于约 21:10 的电梯到访记录，非仅凭任何证人的主观陈述判断。伤情形态与电气故障伴随面板破裂产生的突发冲击相一致，不支持“伴侣到场后改变身体状态导致本案死亡”或“人为争斗致死”的解释。',
          'en-US':
            'Independent forensic and physical review places death firmly within 20:52–21:00, clearly preceding the ~21:10 elevator arrival—established objectively rather than via subjective witness claim. Injury patterns match an abrupt electrical-fault and panel-fracture event, refuting post-arrival alteration as the cause of death.',
        },
        keyFields: [
          {
            label: { 'zh-CN': '复核结论', 'en-US': 'Review Conclusion' },
            value: {
              'zh-CN': '死亡早于约 21:10 到访',
              'en-US': 'Death preceded ~21:10 arrival',
            },
          },
          {
            label: { 'zh-CN': '伤情相符性', 'en-US': 'Injury Alignment' },
            value: {
              'zh-CN': '符合复合事故损伤形态',
              'en-US': 'Matches compound accident',
            },
          },
        ],
      },
    ],
  },
  {
    id: 'E02-B',
    packageId: 'E02',
    code: 'E02-B',
    category: 'forensic',
    visibility: 'initial',
    source: {
      'zh-CN': '法医实验室检验附件',
      'en-US': 'Forensic Lab Examination Addendum',
    },
    title: {
      'zh-CN': '未解释的生殖系统征象',
      'en-US': 'Unexplained Reproductive System Findings',
    },
    tags: [
      { 'zh-CN': '客观事实', 'en-US': 'Objective Fact' },
      { 'zh-CN': '待交叉印证', 'en-US': 'Needs Cross-Check' },
    ],
    relatedCharacterIds: ['CHAR-ALEX'],
    versions: [
      {
        versionId: 'v1',
        versionOrder: 1,
        versionLabel: { 'zh-CN': 'v1 · 异常记录', 'en-US': 'v1 · Initial Anomaly' },
        recordedAt: '次日 02:30',
        epistemicStatus: 'objective_fact',
        visibility: 'initial',
        summary: {
          'zh-CN':
            '检验发现难以由外部装扮解释的生殖系统特殊征象，提示需与研究或病史档案交叉印证。',
          'en-US':
            'Lab checks recorded unusual reproductive findings unexplainable by external attire, requiring archival cross-checking.',
        },
        body: {
          'zh-CN':
            '实验室记录到若干与常规生理预期不符的生殖系统征象及既往生育能力受损迹象。报告严正声明：不得仅凭外观穿着或尸检摘要直接推断原因，必须与经核实的医学研究资料或技术记录相互印证。',
          'en-US':
            'Examination recorded reproductive characteristics and indicators of prior fertility loss inconsistent with routine baseline assumptions. The lab explicitly cautions that causes cannot be inferred from appearance or summary notes alone; verified research or medical records are required.',
        },
        keyFields: [
          {
            label: { 'zh-CN': '发现类别', 'en-US': 'Finding Type' },
            value: {
              'zh-CN': '生殖系统异常／待核实',
              'en-US': 'Reproductive anomaly / Pending',
            },
          },
          {
            label: { 'zh-CN': '印证要求', 'en-US': 'Verification Rule' },
            value: {
              'zh-CN': '须结合研究档案比对',
              'en-US': 'Must cross-check research files',
            },
          },
        ],
      },
      {
        versionId: 'v2',
        versionOrder: 2,
        versionLabel: {
          'zh-CN': 'v2 · 与研究档案交叉印证',
          'en-US': 'v2 · Research Cross-Check',
        },
        recordedAt: '交叉验证后',
        epistemicStatus: 'objective_fact',
        visibility: 'conditional',
        unlockCondition: { triggersResolved: ['T04'] },
        supersedesVersionId: 'v1',
        changeReason: {
          'zh-CN': '结合秘密研究档案中的不可逆生育影响条目完成核验。',
          'en-US':
            'Cross-checked against irreversible fertility-impact findings in the secret research dossier.',
        },
        summary: {
          'zh-CN': '检查征象与 CF-RX-07 研究档案记录的不可逆生育能力损失高度一致。',
          'en-US':
            'Exam findings align closely with the irreversible fertility loss documented in CF-RX-07 research records.',
        },
        body: {
          'zh-CN':
            '对照 CF-RX-07 档案规则第 2 条，反复转换性征无法逆转已发生的生育能力损失。实验室征象与研究数据相互印证，解释了此前外观与检验结果之间的矛盾。药物本身仍不构成直接死因。',
          'en-US':
            'Per rule 2 of the CF-RX-07 dossier, repeated shifts cannot reverse prior fertility loss. Lab observations align with research data, resolving the apparent anomaly without establishing the agent as a direct cause of death.',
        },
        keyFields: [
          {
            label: { 'zh-CN': '印证对象', 'en-US': 'Matched Dossier' },
            value: { 'zh-CN': 'CF-RX-07（规则 2）', 'en-US': 'CF-RX-07 (Rule 2)' },
          },
          {
            label: { 'zh-CN': '直接死因评估', 'en-US': 'Direct Cause Check' },
            value: { 'zh-CN': '非直接死因', 'en-US': 'Not direct cause of death' },
          },
        ],
      },
    ],
  },

  // --- E03 ---
  {
    id: 'E03-A',
    packageId: 'E03',
    code: 'E03-A',
    category: 'cctv',
    visibility: 'initial',
    source: {
      'zh-CN': '大楼物业电梯监控系统',
      'en-US': 'Building Elevator CCTV Archive',
    },
    title: {
      'zh-CN': '案发当晚电梯监控片段',
      'en-US': 'Incident-Night Elevator CCTV Clip',
    },
    tags: [
      { 'zh-CN': '监控影像', 'en-US': 'CCTV' },
      { 'zh-CN': '案发当晚', 'en-US': 'Incident Night' },
    ],
    relatedCharacterIds: ['CHAR-ROBIN'],
    relatedAssetIds: ['ASSET-CCTV-INCIDENT-CLIP'],
    versions: [
      {
        versionId: 'v1',
        versionOrder: 1,
        versionLabel: { 'zh-CN': 'v1 · 原始片段说明', 'en-US': 'v1 · Raw Clip Note' },
        recordedAt: '21:10—21:17',
        epistemicStatus: 'objective_fact',
        visibility: 'initial',
        summary: {
          'zh-CN':
            '身份未明的男性进入电梯后抬腕轻触内侧表盘位置，但当晚其手腕并未佩戴手表。',
          'en-US':
            'An unidentified male visitor raises his wrist and touches the inner dial position despite wearing no watch.',
        },
        body: {
          'zh-CN':
            '监控显示一名外观为男性的来访者于约 21:10 进入主电梯，面容因帽檐与视角未能直接辨认。值得注意的是，他刚跨入轿厢便无意识地抬起左腕，用拇指轻触内侧腕部——那里并未佩戴手表。系统提示：单一无意识习惯可形成身份假说，不得单独作为最终身份认定。',
          'en-US':
            'Footage shows a male-presenting visitor entering the main elevator around 21:10 with face obscured. Upon stepping in, he unconsciously lifts his left wrist and touches the inner face position even though no watch is worn. Note: an isolated habit supports a hypothesis, not standalone identity proof.',
        },
        keyFields: [
          {
            label: { 'zh-CN': '动作特征', 'en-US': 'Observed Gesture' },
            value: {
              'zh-CN': '抬腕轻触内侧（未戴表）',
              'en-US': 'Inner-wrist touch (no watch)',
            },
          },
          {
            label: { 'zh-CN': '影像说明', 'en-US': 'Media Note' },
            value: {
              'zh-CN': '含本地监控短片、关键帧与等效文字记录',
              'en-US': 'Includes local CCTV clip, keyframes, and text equivalent',
            },
          },
        ],
      },
    ],
  },
  {
    id: 'E03-B',
    packageId: 'E03',
    code: 'E03-B',
    category: 'cctv',
    visibility: 'initial',
    source: {
      'zh-CN': '大楼物业历史监控备份',
      'en-US': 'Building Historical CCTV Backup',
    },
    title: {
      'zh-CN': '历史电梯监控参照片段',
      'en-US': 'Historical Elevator CCTV Reference',
    },
    tags: [
      { 'zh-CN': '监控影像', 'en-US': 'CCTV' },
      { 'zh-CN': '历史参照', 'en-US': 'Historical Ref' },
    ],
    relatedCharacterIds: ['CHAR-ROBIN'],
    relatedAssetIds: ['ASSET-CCTV-REFERENCE-CLIP'],
    versions: [
      {
        versionId: 'v1',
        versionOrder: 1,
        versionLabel: { 'zh-CN': 'v1 · 历史对照', 'en-US': 'v1 · Historical Ref' },
        recordedAt: '案发前两周',
        epistemicStatus: 'objective_fact',
        visibility: 'initial',
        summary: {
          'zh-CN': '往日画面中一位经常到访的女性进入电梯时会抬腕轻触反戴手表的内侧表盘。',
          'en-US':
            'An earlier clip shows a frequent female visitor touching the inward-facing dial of her wristwatch on entering the elevator.',
        },
        body: {
          'zh-CN':
            '在案发前两周留存的电梯历史监控关键帧中，来访者 Robin Hale（公开女性身份）跨入同一部电梯时，习惯性地抬起左腕、轻触反戴手表的内侧表盘。动作起止节奏与 E03-A 中的不明男性高度一致。该比对仅用于提出待核实的身份假说。',
          'en-US':
            'In routine historical elevator CCTV keyframes from two weeks prior, Robin Hale (publicly female) enters the same elevator and habitually raises her left wrist to touch the inward-facing dial of her watch. The cadence closely mirrors the unidentified visitor in E03-A, suggesting an identity hypothesis requiring corroboration.',
        },
        keyFields: [
          {
            label: { 'zh-CN': '记录对象', 'en-US': 'Recorded Visitor' },
            value: {
              'zh-CN': 'Robin Hale（公开档案对照）',
              'en-US': 'Robin Hale (public ref)',
            },
          },
          {
            label: { 'zh-CN': '动作特征', 'en-US': 'Observed Gesture' },
            value: {
              'zh-CN': '轻触反戴手表内侧表盘',
              'en-US': 'Touches inward watch dial',
            },
          },
          {
            label: { 'zh-CN': '介质类型', 'en-US': 'Media Format' },
            value: {
              'zh-CN': '4 张历史监控关键帧（非连续录像）',
              'en-US': '4 historical CCTV keyframes (still sequence)',
            },
          },
        ],
      },
    ],
  },
  {
    id: 'E03-C',
    packageId: 'E03',
    code: 'E03-C',
    category: 'cctv',
    visibility: 'initial',
    source: {
      'zh-CN': '电梯控制与校对时钟日志',
      'en-US': 'Elevator Access & Calibrated Clock Log',
    },
    title: {
      'zh-CN': '电梯到访与离开精确时间日志',
      'en-US': 'Calibrated Elevator Arrival & Exit Log',
    },
    tags: [
      { 'zh-CN': '客观事实', 'en-US': 'Objective Fact' },
      { 'zh-CN': '时间证据', 'en-US': 'Timestamp' },
    ],
    relatedCharacterIds: ['CHAR-ROBIN'],
    versions: [
      {
        versionId: 'v1',
        versionOrder: 1,
        versionLabel: { 'zh-CN': 'v1 · 校对日志', 'en-US': 'v1 · Calibrated Log' },
        recordedAt: '21:10—21:17',
        epistemicStatus: 'objective_fact',
        visibility: 'initial',
        summary: {
          'zh-CN':
            '校对时钟记录：来访者约 21:10 上行，21:12—21:17 停留于 CTO 办公层，21:17 离开。',
          'en-US':
            'Calibrated clock records arrival ~21:10, floor stay 21:12–21:17 on the CTO level, and exit at 21:17.',
        },
        body: {
          'zh-CN':
            '经物业与警方统一校对，案发当晚电梯记录清晰显示：约 21:10 从大堂上行；21:12 抵达 CTO 办公楼层；21:17 再次乘梯下行并离开大楼。总停留时间约 5 分钟，直接早于约 21:20 的匿名报警。',
          'en-US':
            'Under calibrated facility time, the elevator carried the visitor upward at ~21:10, reached the CTO floor at 21:12, and returned downward at 21:17—a roughly five-minute window immediately preceding the ~21:20 anonymous call.',
        },
        keyFields: [
          {
            label: { 'zh-CN': '上行到达', 'en-US': 'Arrival' },
            value: { 'zh-CN': '约 21:10', 'en-US': '~21:10' },
          },
          {
            label: { 'zh-CN': '楼层停留', 'en-US': 'Floor Stay' },
            value: { 'zh-CN': '21:12—21:17', 'en-US': '21:12–21:17' },
          },
        ],
      },
    ],
  },

  // --- E04 ---
  {
    id: 'E04-A',
    packageId: 'E04',
    code: 'E04-A',
    category: 'reservation',
    visibility: 'initial',
    source: {
      'zh-CN': '餐厅预约平台核验回执',
      'en-US': 'Restaurant Reservation Receipt',
    },
    title: {
      'zh-CN': '案发当晚晚餐预约记录',
      'en-US': 'Incident-Evening Dinner Reservation',
    },
    tags: [
      { 'zh-CN': '客观事实', 'en-US': 'Objective Fact' },
      { 'zh-CN': '核验限度', 'en-US': 'Scope Limit' },
    ],
    relatedCharacterIds: ['CHAR-ALEX', 'CHAR-ROBIN'],
    versions: [
      {
        versionId: 'v1',
        versionOrder: 1,
        versionLabel: { 'zh-CN': 'v1 · 平台回执', 'en-US': 'v1 · Verified Receipt' },
        recordedAt: '案发当日',
        epistemicStatus: 'objective_fact',
        visibility: 'initial',
        summary: {
          'zh-CN':
            '双方确有同一晚的晚餐预约；该记录只能证明预约存在，不能证明伴侣当晚实际所在位置。',
          'en-US':
            'Confirms a dinner reservation for that same evening; proves the booking existed, NOT where the partner physically stayed.',
        },
        body: {
          'zh-CN':
            '经餐厅核实，Alex Morgan 与 Robin Hale 名下确有案发当日晚间的双人预约且未取消。记录备注：预约记录真实有效，但仅证明存在约定，无法作为 Robin 整晚在家等候的在场证明。',
          'en-US':
            'The restaurant confirms an active dinner booking for two under Alex Morgan and Robin Hale on the incident evening. Note: this verifies the plan existed, but offers zero proof of physical location.',
        },
        keyFields: [
          {
            label: { 'zh-CN': '预约日期', 'en-US': 'Booking Date' },
            value: { 'zh-CN': '案发当日晚间', 'en-US': 'Incident Evening' },
          },
          {
            label: { 'zh-CN': '证明效力', 'en-US': 'Evidentiary Scope' },
            value: { 'zh-CN': '不证明实际所在位置', 'en-US': 'Does not prove location' },
          },
        ],
      },
    ],
  },
  {
    id: 'E04-B',
    packageId: 'E04',
    code: 'E04-B',
    category: 'statement',
    visibility: 'initial',
    source: {
      'zh-CN': '警方问询笔录（版本化归档）',
      'en-US': 'Police Interview Transcripts (Versioned)',
    },
    title: {
      'zh-CN': '伴侣 Robin Hale 证词档案',
      'en-US': 'Partner Robin Hale Statement History',
    },
    tags: [
      { 'zh-CN': '人物证词', 'en-US': 'Testimony' },
      { 'zh-CN': '多版本保留', 'en-US': 'Multi-Version' },
    ],
    relatedCharacterIds: ['CHAR-ROBIN', 'CHAR-ALEX'],
    versions: [
      {
        versionId: 'v1',
        versionOrder: 1,
        versionLabel: { 'zh-CN': 'v1 · 原始证词', 'en-US': 'v1 · Original Statement' },
        recordedAt: '案发次日 00:15',
        epistemicStatus: 'witness_testimony',
        visibility: 'initial',
        summary: {
          'zh-CN': 'Robin 承认两人约好晚餐，但坚称自己整晚一直在家等候，从未前往公司。',
          'en-US':
            'Robin confirms the dinner plan but insists she stayed home waiting all evening and never visited the office.',
        },
        body: {
          'zh-CN':
            '“我们确实订了当晚的晚餐。Alex 说处理完一点事就出发，所以我一直在家里等消息，直到后来警方通知我出事。我那天晚上没有去过 Veyl Systems。”（原始证词永久保留，不被后续补充覆盖。）',
          'en-US':
            '“We did book dinner that night. Alex said to expect a message after finishing a task, so I waited at home until police called. I never went to Veyl Systems that evening.” (Original statement is permanently preserved.)',
        },
        keyFields: [
          {
            label: { 'zh-CN': '宣称行踪', 'en-US': 'Claimed Location' },
            value: { 'zh-CN': '始终在家等候', 'en-US': 'Waited at home all night' },
          },
          {
            label: { 'zh-CN': '是否承认到访', 'en-US': 'Admitted Visit' },
            value: { 'zh-CN': '否认', 'en-US': 'Denied' },
          },
        ],
      },
      {
        versionId: 'v2',
        versionOrder: 2,
        versionLabel: {
          'zh-CN': 'v2 · 补充证词（身份与到访）',
          'en-US': 'v2 · Supplemental (Identity & Visit)',
        },
        recordedAt: '质证后补充',
        epistemicStatus: 'witness_testimony',
        visibility: 'conditional',
        unlockCondition: { triggersResolved: ['T02'] },
        supersedesVersionId: 'v1',
        changeReason: {
          'zh-CN': '面对电梯时间日志与原证词矛盾，Robin 承认当晚实际到访。',
          'en-US':
            'Confronted with the contradiction between elevator logs and v1, Robin admits visiting.',
        },
        summary: {
          'zh-CN':
            'Robin 承认自己是电梯来访者及第一发现人，并坦白两人性别认同，将现场外观差异完全归因于私下装扮。',
          'en-US':
            'Robin admits being the elevator visitor and first finder and discloses their gender identities, attributing the scene’s appearance solely to private attire.',
        },
        body: {
          'zh-CN':
            '“联系不上 Alex 后我改变了主意，约 21:10 赶到公司，发现 Alex 倒在办公室里已经没有反应。我太害怕公开我们的真实关系和性别认同——Alex 是跨性别女性，我是跨性别男性——所以我隐瞒了到访。至于现场的穿着和妆容，那是 Alex 私下原本喜欢的装扮。”（注：本版本说明了到访经过与身份隐瞒，但仍未解释法医检验中的未解征象与死因。）',
          'en-US':
            '“When I couldn’t reach Alex, I changed plans and arrived around 21:10, finding Alex unresponsive. I was terrified our real lives and identities—Alex is a trans woman, I am a trans man—would be exposed, so I hid my visit. The attire and makeup were how Alex dressed privately.” (Note: this version accounts for the visit and concealment, while unexplained forensic findings and cause of death remain unresolved.)',
        },
        keyFields: [
          {
            label: { 'zh-CN': '第一发现人', 'en-US': 'First Finder' },
            value: { 'zh-CN': '承认（隐瞒到访）', 'en-US': 'Admitted (visit concealed)' },
          },
          {
            label: { 'zh-CN': '现场外观解释', 'en-US': 'Appearance Explanation' },
            value: {
              'zh-CN': '归因于私下装扮与妆容',
              'en-US': 'Attributed solely to private attire',
            },
          },
        ],
      },
      {
        versionId: 'v3',
        versionOrder: 3,
        versionLabel: {
          'zh-CN': 'v3 · 最终供述（药物与改变现场）',
          'en-US': 'v3 · Final Statement (Post-Mortem Act)',
        },
        recordedAt: '死后效应质证后',
        epistemicStatus: 'witness_testimony',
        visibility: 'conditional',
        unlockCondition: { triggersResolved: ['T05'] },
        supersedesVersionId: 'v2',
        changeReason: {
          'zh-CN': '玩家以研究档案死后效应规则追问首次发现经过。',
          'en-US':
            'Obtained after confronting Robin with the post-mortem effect documented in the research dossier.',
        },
        summary: {
          'zh-CN':
            'Robin 承认 Alex 死亡时处于女性身体状态；出于恐惧与家庭压力使用药物改变死者外观后匿名报警。',
          'en-US':
            'Robin admits Alex was in a female physical state when found deceased, used the drug out of fear and privacy pressure to restore the public physical appearance, then called anonymously.',
        },
        body: {
          'zh-CN':
            '“我到办公室时 Alex 已经去世，当时处于女性身体状态。我家族对继承和生育一直有很大压力，我们也一直共同保密并使用 CF-RX-07。极度恐慌下，我用了药物把 Alex 的身体外观恢复到公开身份的状态，然后慌忙离开并匿名报了警。我知道隐瞒和改变现场是错的，但我到达时 Alex 真的已经没有呼吸了。”（说明：故事不美化隐瞒与改变现场的行为；是否到场前已死亡须由 E02-A v2 独立鉴定确认。）',
          'en-US':
            '“When I entered the office, Alex was already gone, in a female physical state. My family pressures me heavily about inheritance and fertility, and we had secretly shared CF-RX-07. In panic, I used it to restore Alex’s public physical appearance, left, and called police anonymously. I know hiding my visit and altering the scene was wrong, but Alex was already dead before I got there.” (Requires independent forensic proof in E02-A v2.)',
        },
        keyFields: [
          {
            label: { 'zh-CN': '现场行为', 'en-US': 'Scene Conduct' },
            value: {
              'zh-CN': '承认隐瞒到访并改变外观',
              'en-US': 'Admitted concealing & altering scene',
            },
          },
          {
            label: { 'zh-CN': '报警人', 'en-US': 'Anonymous Caller' },
            value: { 'zh-CN': 'Robin Hale（约 21:20）', 'en-US': 'Robin Hale (~21:20)' },
          },
        ],
      },
    ],
  },

  // --- E05 ---
  {
    id: 'E05-A',
    packageId: 'E05',
    code: 'E05-A',
    category: 'telemetry',
    visibility: 'conditional',
    unlockCondition: { triggersResolved: ['T02'] },
    source: {
      'zh-CN': 'Veyl Systems 办公区健康监测缓存',
      'en-US': 'Veyl Systems Office Health Telemetry',
    },
    title: {
      'zh-CN': '20:40—20:47 生理监测异常记录',
      'en-US': '20:40–20:47 Physiological Telemetry Anomaly',
    },
    requestGuide: {
      'zh-CN': '已随授权技术档案开放；保存案发当晚办公区校对后的原始生理监测曲线。',
      'en-US':
        'Open under technical archive access; preserves calibrated office physiological telemetry from incident night.',
    },
    tags: [
      { 'zh-CN': '客观事实', 'en-US': 'Objective Fact' },
      { 'zh-CN': '生理监测', 'en-US': 'Telemetry' },
    ],
    relatedCharacterIds: ['CHAR-ALEX'],
    versions: [
      {
        versionId: 'v1',
        versionOrder: 1,
        versionLabel: { 'zh-CN': 'v1 · 校对监测曲线', 'en-US': 'v1 · Calibrated Trace' },
        recordedAt: '20:40—20:47',
        epistemicStatus: 'objective_fact',
        visibility: 'initial',
        summary: {
          'zh-CN':
            '20:40 显示 CTO 在办公区；20:47 出现心率与出汗指标骤升异常。信号缺失不等于死亡证明。',
          'en-US':
            'Shows presence at 20:40 and a sharp physiological/perspiration anomaly at 20:47. Signal loss is NOT proof of death.',
        },
        body: {
          'zh-CN':
            '经校对时钟记录：20:40 办公区检测到正常在场基线；20:47 出现突发性心率波动与大量出汗等生理指标异常，早于办公区管理层任何操作记录。技术注明：后续信号中断仅代表传感器失联，绝不能等同于医学死亡时间。',
          'en-US':
            'Calibrated logs confirm normal office presence at 20:40, followed at 20:47 by an abrupt physiological spike and heavy perspiration—prior to any management-console action. Technical note: later signal loss only indicates sensor disconnection, never medical time of death.',
        },
        keyFields: [
          {
            label: { 'zh-CN': '在场基线', 'en-US': 'Presence Baseline' },
            value: { 'zh-CN': '20:40', 'en-US': '20:40' },
          },
          {
            label: { 'zh-CN': '异常时刻', 'en-US': 'Anomaly Timestamp' },
            value: {
              'zh-CN': '20:47（早于管理端操作）',
              'en-US': '20:47 (before mgmt access)',
            },
          },
        ],
      },
    ],
  },
  {
    id: 'E05-B',
    packageId: 'E05',
    code: 'E05-B',
    category: 'telemetry',
    visibility: 'conditional',
    unlockCondition: { triggersResolved: ['T02'] },
    source: {
      'zh-CN': '本地智能环境控制系统日志',
      'en-US': 'Local Environmental Control Log',
    },
    title: {
      'zh-CN': '20:49 自动环境任务启动与告警',
      'en-US': '20:49 Automated Task Start & Alarm',
    },
    requestGuide: {
      'zh-CN':
        '保存本地环境控制器的原始任务启动、独占状态与告警时序记录，可供后续系统审计核查。',
      'en-US':
        'Preserves raw local controller task-start, exclusive-control, and alarm timestamps for subsequent system auditing.',
    },
    tags: [
      { 'zh-CN': '客观事实', 'en-US': 'Objective Fact' },
      { 'zh-CN': '系统日志', 'en-US': 'System Log' },
    ],
    relatedCharacterIds: ['CHAR-ALEX'],
    versions: [
      {
        versionId: 'v1',
        versionOrder: 1,
        versionLabel: { 'zh-CN': 'v1 · 原始设备日志', 'en-US': 'v1 · Local Device Log' },
        recordedAt: '20:49—20:52',
        epistemicStatus: 'objective_fact',
        visibility: 'initial',
        summary: {
          'zh-CN':
            '20:49 自动环境任务启动并取得独占控制；20:52 同一自动任务上报事故告警。',
          'en-US':
            'At 20:49 an automated environmental task started and acquired exclusive control; at 20:52 that task raised the accident alarm.',
        },
        body: {
          'zh-CN':
            '本地校对时钟记录：20:49，办公区环境指标出现明显波动后，本地智能环境控制系统自动启动环境调节任务，并取得该区域虚构智能玻璃组件的“独占控制”状态。20:52，运行中的自动环境任务上报安全事故告警。记录完整保留原始设备时钟、来源与任务状态，具体事故成因须另行结合工程与审计记录核实。',
          'en-US':
            'Calibrated local controller logs record an automated environmental task launching at 20:49 following abrupt office condition fluctuations, acquiring “Exclusive Control” over the fictional smart-glass assembly. At 20:52, that active automated task raised a safety fault alarm. Raw timestamps, source identifiers, and states are preserved for independent engineering and system review.',
        },
        keyFields: [
          {
            label: { 'zh-CN': '任务启动', 'en-US': 'Task Start' },
            value: { 'zh-CN': '20:49（独占控制）', 'en-US': '20:49 (Exclusive control)' },
          },
          {
            label: { 'zh-CN': '事故告警', 'en-US': 'Accident Alarm' },
            value: {
              'zh-CN': '20:52（自动环境任务）',
              'en-US': '20:52 (Automated task)',
            },
          },
        ],
      },
    ],
  },
];
