import type { CaseTrigger } from '../caseSchema.ts';

/**
 * All 11 formal contradiction triggers (T01–T11) strictly matching plan Section 7.
 * Pairs are order-independent, idempotent, acyclic, and keep T08–T10 resolvable
 * BEFORE CEO confession (T07 / E10-C v2).
 */
export const CASE_001_TRIGGERS: readonly CaseTrigger[] = [
  {
    id: 'T01',
    stageId: 'S1',
    acceptedPairs: [['E03-A', 'E03-B']],
    prerequisiteTriggerIds: [],
    canResolveBeforeConfession: true,
    epistemicStatus: 'investigation_hypothesis',
    hypothesisLabel: {
      'zh-CN': '两名外观不同的电梯来访者可能存在身份联系',
      'en-US': 'Two different-looking elevator visitors may share an identity link',
    },
    playerJudgment: {
      'zh-CN':
        '案发当晚的陌生男性与历史监控关键帧中的女性具有完全相同的无意识腕部习惯动作。',
      'en-US':
        'The unidentified visitor on incident night shares the exact unconscious wrist gesture of the female visitor in the historical CCTV keyframes.',
    },
    resultConclusion: {
      'zh-CN':
        '形成待验证身份假说：仅凭单一习惯动作不能直接断定为同一人，须结合到访时间与伴侣证词进一步核实。',
      'en-US':
        'Forms a pending identity hypothesis: a single habit cannot confirm identity alone and must be corroborated with timestamps and testimony.',
    },
    successFeedback: {
      'zh-CN':
        '已记录身份联系待验证假说：已开放伴侣补充询问，单凭单一习惯动作不足以确认身份，请结合客观记录继续核验。',
      'en-US':
        'Identity-link hypothesis recorded. Supplemental partner inquiry is now open; a single habit cannot confirm identity alone—keep corroborating against objective records.',
    },
    insufficientHint: {
      'zh-CN': '这两条记录不足以建立行为比对假说，请留意监控中的重复肢体习惯。',
      'en-US':
        'These two records do not support a behavioral comparison hypothesis yet. Look closely at repeated gestures in the CCTV archive.',
    },
    unlocks: {
      stageIds: ['S2'],
      evidenceItemIds: [],
      evidenceVersions: [],
      hiddenFactIds: [],
      relationshipIds: [],
      portraitAssetIds: [],
    },
    hints: [
      {
        tier: 1,
        label: { 'zh-CN': '提示 1 · 证据类别', 'en-US': 'Hint 1 · Category' },
        text: {
          'zh-CN': '先聚焦电梯监控档案中不同日期的连续监控录像与历史监控关键帧。',
          'en-US':
            'Focus on the continuous CCTV video and historical CCTV keyframes from different dates inside the elevator archive.',
        },
      },
      {
        tier: 2,
        label: { 'zh-CN': '提示 2 · 关注字段', 'en-US': 'Hint 2 · Field' },
        text: {
          'zh-CN':
            '对比两位来访者刚进入轿厢时的左腕习惯动作，即使未佩戴手表也重复了同一动作。',
          'en-US':
            'Compare the left-wrist habit as each visitor steps into the elevator, even when no watch is worn.',
        },
      },
      {
        tier: 3,
        label: { 'zh-CN': '提示 3 · 尝试组合', 'en-US': 'Hint 3 · Pair Suggestion' },
        text: {
          'zh-CN':
            '尝试将案发当晚连续监控录像（E03-A）与历史监控关键帧（E03-B）放在一起比对。',
          'en-US':
            'Try comparing the incident-night continuous CCTV video (E03-A) with the historical CCTV keyframes (E03-B).',
        },
      },
    ],
  },
  {
    id: 'T02',
    stageId: 'S2',
    acceptedPairs: [['E03-C', 'E04-B']],
    requiredVersions: { 'E04-B': 'v1' },
    prerequisiteTriggerIds: [],
    canResolveBeforeConfession: true,
    epistemicStatus: 'witness_testimony',
    hypothesisLabel: {
      'zh-CN': '伴侣关于当晚所在位置的原始说法不完整',
      'en-US': 'The partner’s original account of whereabouts that evening is incomplete',
    },
    playerJudgment: {
      'zh-CN': '校准后的电梯到访时间与伴侣“始终在家等候”的原始证词直接矛盾。',
      'en-US':
        'Calibrated elevator arrival logs directly contradict the partner’s original claim of waiting at home all evening.',
    },
    resultConclusion: {
      'zh-CN':
        '确认 Robin Hale 为案发当晚电梯来访者与第一发现人，曾隐瞒到访；同时披露两人真实性别认同。本案未解检验征象与死亡原因仍待核查。',
      'en-US':
        'Confirms Robin Hale as the elevator visitor and first finder who concealed the visit, disclosing their gender identities. Unexplained forensic findings and cause of death remain unverified.',
    },
    successFeedback: {
      'zh-CN':
        '质证成立：已追加 E04-B 补充证词（v2），保留 v1 原始记录；已解锁阶段 3/4 调查入口及 Robin 另一状态肖像。',
      'en-US':
        'Contradiction resolved: E04-B v2 added while preserving v1. Unlocked Stages 3/4 and Robin’s alternate-state portrait.',
    },
    insufficientHint: {
      'zh-CN':
        '预约记录只能说明有过约定，不能推翻位置陈述；需要能直接证明到访时间与楼层停留的记录。',
      'en-US':
        'A reservation only proves a plan existed. You need a calibrated timestamp record showing actual arrival and floor stay.',
    },
    unlocks: {
      stageIds: ['S2', 'S4'],
      evidenceItemIds: [
        'E05-A',
        'E05-B',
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
      evidenceVersions: [
        { itemId: 'E04-B', versionId: 'v2' },
        { itemId: 'E07-B', versionId: 'v1' },
        { itemId: 'E10-C', versionId: 'v1' },
      ],
      hiddenFactIds: ['HF-ALEX-IDENTITY', 'HF-ROBIN-IDENTITY'],
      relationshipIds: [],
      portraitAssetIds: ['ASSET-CHAR-ROBIN-PRIVATE'],
    },
    hints: [
      {
        tier: 1,
        label: { 'zh-CN': '提示 1 · 证据类别', 'en-US': 'Hint 1 · Category' },
        text: {
          'zh-CN': '将监控系统的时间记录与伴侣问询笔录放在一起检查。',
          'en-US':
            'Review the elevator timing log alongside the partner’s interview transcript.',
        },
      },
      {
        tier: 2,
        label: { 'zh-CN': '提示 2 · 关注字段', 'en-US': 'Hint 2 · Field' },
        text: {
          'zh-CN':
            '注意 21:10—21:17 的校对楼层停留记录，以及伴侣 v1 证词中“始终在家”的说法。',
          'en-US':
            'Compare the calibrated 21:10–21:17 floor stay against the “waited at home” claim in v1.',
        },
      },
      {
        tier: 3,
        label: { 'zh-CN': '提示 3 · 尝试组合', 'en-US': 'Hint 3 · Pair Suggestion' },
        text: {
          'zh-CN': '尝试比对电梯时间日志（E03-C）与伴侣原始证词（E04-B v1）。',
          'en-US':
            'Try pairing the calibrated elevator timestamp log (E03-C) with the partner’s original statement (E04-B v1).',
        },
      },
    ],
  },
  {
    id: 'T03',
    stageId: 'S2',
    acceptedPairs: [['E05-A', 'E02-B']],
    prerequisiteTriggerIds: ['T02'],
    canResolveBeforeConfession: true,
    epistemicStatus: 'investigation_hypothesis',
    hypothesisLabel: {
      'zh-CN': '既有生理数据与未解释检验征象未能被原假说解释',
      'en-US':
        'Physiological telemetry and lab findings cannot be explained by the original theory',
    },
    playerJudgment: {
      'zh-CN':
        '20:47 的突发异常生理反应与尸检中的未解释生殖系统征象指向某项未公开技术因素。',
      'en-US':
        'The 20:47 physiological spike and unexplained reproductive findings point to an undisclosed technical factor.',
    },
    resultConclusion: {
      'zh-CN': '提出药物影响的待证假说，并取得秘密研究档案 E06-A 与 E06-B 的查阅权限。',
      'en-US':
        'Establishes a working hypothesis around an undisclosed research agent and unlocks E06-A and E06-B.',
    },
    successFeedback: {
      'zh-CN':
        '已建立药物影响待验证假说，并开放秘密研究档案 E06（CF-RX-07 机制法则与不可逆生育影响条目）。请独立查阅并继续交叉印证。',
      'en-US':
        'Working hypothesis on an undisclosed research agent recorded; unlocked E06 (CF-RX-07 rules and irreversible fertility record). Review independently and keep cross-checking.',
    },
    insufficientHint: {
      'zh-CN': '仅看外部装扮无法解释内在数据异常，请结合生理监测与实验室异常征象。',
      'en-US':
        'External attire alone cannot explain internal data anomalies. Pair telemetry with unexplained lab findings.',
    },
    unlocks: {
      stageIds: ['S3'],
      evidenceItemIds: ['E06-A', 'E06-B'],
      evidenceVersions: [],
      hiddenFactIds: [],
      relationshipIds: [],
      portraitAssetIds: [],
    },
    hints: [
      {
        tier: 1,
        label: { 'zh-CN': '提示 1 · 证据类别', 'en-US': 'Hint 1 · Category' },
        text: {
          'zh-CN': '查阅已授权的技术监测记录（E05）与法医实验室附件（E02）。',
          'en-US':
            'Inspect the authorized telemetry file (E05) alongside the forensic lab addendum (E02).',
        },
      },
      {
        tier: 2,
        label: { 'zh-CN': '提示 2 · 关注字段', 'en-US': 'Hint 2 · Field' },
        text: {
          'zh-CN':
            '关注 20:47 的生理异常曲线，以及法医标注“须结合研究档案比对”的未解释征象。',
          'en-US':
            'Note the 20:47 physiological anomaly and the lab note requiring research cross-verification.',
        },
      },
      {
        tier: 3,
        label: { 'zh-CN': '提示 3 · 尝试组合', 'en-US': 'Hint 3 · Pair Suggestion' },
        text: {
          'zh-CN': '尝试比对生理监测异常记录（E05-A）与未解释生殖系统征象（E02-B）。',
          'en-US':
            'Try pairing the physiological anomaly record (E05-A) with the unexplained reproductive findings (E02-B).',
        },
      },
    ],
  },
  {
    id: 'T04',
    stageId: 'S3',
    acceptedPairs: [['E06-B', 'E02-B']],
    prerequisiteTriggerIds: ['T03'],
    canResolveBeforeConfession: true,
    epistemicStatus: 'objective_fact',
    hypothesisLabel: {
      'zh-CN': '秘密研究档案与死者的未解释检查征象高度一致',
      'en-US':
        'Secret research findings align directly with the deceased’s lab anomalies',
    },
    playerJudgment: {
      'zh-CN':
        '研究记录明确指出反复使用会导致不可逆生育能力损失，与实验室检查征象相互印证。',
      'en-US':
        'Research records document irreversible fertility loss under repeated use, matching the forensic lab observations.',
    },
    resultConclusion: {
      'zh-CN':
        '确认药物研究与 Alex 个人状况的关联，开放死后效应条目 E06-C、E02-B v2 及 Alex 另一状态肖像。药物自身仍非直接死因。',
      'en-US':
        'Confirms the research link, unlocking post-mortem clause E06-C, E02-B v2, and Alex’s alternate-state portrait. The drug itself is not the direct cause of death.',
    },
    successFeedback: {
      'zh-CN':
        '研究关联已确认：特殊条项（E06-C）、检验印证（E02-B v2）及 Alex 另一身体状态肖像已解锁。药物本身仍非本案直接死因。',
      'en-US':
        'Research link confirmed: post-mortem clause (E06-C), lab cross-check (E02-B v2), and Alex’s alternate physical-state portrait are now open. The agent itself is not the direct cause of death.',
    },
    insufficientHint: {
      'zh-CN': '必须使用记载“不可逆生育影响”的具体附表与法医检验结果相互印证。',
      'en-US':
        'Match the specific annex documenting irreversible fertility loss against the lab examination addendum.',
    },
    unlocks: {
      stageIds: [],
      evidenceItemIds: ['E06-C'],
      evidenceVersions: [{ itemId: 'E02-B', versionId: 'v2' }],
      hiddenFactIds: ['HF-ALEX-DRUG'],
      relationshipIds: [],
      portraitAssetIds: ['ASSET-CHAR-ALEX-PRIVATE'],
    },
    hints: [
      {
        tier: 1,
        label: { 'zh-CN': '提示 1 · 证据类别', 'en-US': 'Hint 1 · Category' },
        text: {
          'zh-CN':
            '在秘密研究档案（E06）中寻找可与法医实验室（E02）直接对应的副作用附表。',
          'en-US':
            'Look in the research dossier (E06) for a side-effect annex that matches forensic lab data (E02).',
        },
      },
      {
        tier: 2,
        label: { 'zh-CN': '提示 2 · 关注字段', 'en-US': 'Hint 2 · Field' },
        text: {
          'zh-CN': '核对“不可逆”这一属性是否能同时解释 E02-B 中标注的检验异常。',
          'en-US':
            'Check whether the “irreversible” property directly aligns with the findings flagged in E02-B.',
        },
      },
      {
        tier: 3,
        label: { 'zh-CN': '提示 3 · 尝试组合', 'en-US': 'Hint 3 · Pair Suggestion' },
        text: {
          'zh-CN': '尝试比对不可逆生育影响记录（E06-B）与生殖系统征象（E02-B）。',
          'en-US':
            'Try pairing the irreversible fertility record (E06-B) with the reproductive findings (E02-B).',
        },
      },
    ],
  },
  {
    id: 'T05',
    stageId: 'S3',
    acceptedPairs: [['E06-C', 'E04-B']],
    requiredVersions: { 'E04-B': 'v2' },
    prerequisiteTriggerIds: ['T04'],
    canResolveBeforeConfession: true,
    epistemicStatus: 'witness_testimony',
    hypothesisLabel: {
      'zh-CN': '伴侣可能隐瞒了死者外观变化的真正原因',
      'en-US':
        'The partner may have withheld the real reason behind the body’s appearance',
    },
    playerJudgment: {
      'zh-CN': '死后效应规则与伴侣仅以“装扮”解释现场外观的 v2 证词存在关键缺口。',
      'en-US':
        'The post-mortem effect rule exposes a gap in the partner’s v2 claim attributing scene appearance strictly to attire.',
    },
    resultConclusion: {
      'zh-CN': '解锁伴侣最终补充供述（E04-B v3）并开放申请死亡时间独立复核（E02-A v2）。',
      'en-US':
        'Unlocks the partner’s final statement (E04-B v3) and opens the independent death-timing forensic review (E02-A v2).',
    },
    successFeedback: {
      'zh-CN':
        '已取得伴侣最终补充供述（E04-B v3），并开放独立死亡时间复核入口（E02-A v2）。伴侣自述不能替代客观法医核查。',
      'en-US':
        'Final partner statement (E04-B v3) recorded, and the independent death-timing review entry (E02-A v2) is now open. Witness self-report cannot substitute for objective forensics.',
    },
    insufficientHint: {
      'zh-CN':
        '需要用研究档案中的“死后效应”条目质证伴侣承认第一发现人身份后的证词（v2）。',
      'en-US':
        'Pair the post-mortem effect specification with the partner’s supplemental statement (v2) after admitting first-finder status.',
    },
    unlocks: {
      stageIds: [],
      evidenceItemIds: [],
      evidenceVersions: [
        { itemId: 'E04-B', versionId: 'v3' },
        { itemId: 'E02-A', versionId: 'v2' },
      ],
      hiddenFactIds: ['HF-ROBIN-PRESSURE'],
      relationshipIds: ['REL-ALEX-ROBIN-SHARED-SECRET'],
      portraitAssetIds: [],
    },
    hints: [
      {
        tier: 1,
        label: { 'zh-CN': '提示 1 · 证据类别', 'en-US': 'Hint 1 · Category' },
        text: {
          'zh-CN': '结合刚解锁的研究档案特殊条项与伴侣的最新证词版本。',
          'en-US':
            'Compare the newly unlocked research clause with the partner’s latest testimony version.',
        },
      },
      {
        tier: 2,
        label: { 'zh-CN': '提示 2 · 关注字段', 'en-US': 'Hint 2 · Field' },
        text: {
          'zh-CN':
            '注意 E04-B v2 中“未提及任何药物”的缺口，以及死后仍可改变部分性征的设定规则。',
          'en-US':
            'Note the omission of any drug in E04-B v2 alongside the rule allowing limited post-mortem physical shifts.',
        },
      },
      {
        tier: 3,
        label: { 'zh-CN': '提示 3 · 尝试组合', 'en-US': 'Hint 3 · Pair Suggestion' },
        text: {
          'zh-CN': '尝试比对死后效应说明（E06-C）与伴侣补充证词（E04-B v2）。',
          'en-US':
            'Try pairing the post-mortem effect specification (E06-C) with the partner’s supplemental statement (E04-B v2).',
        },
      },
    ],
  },
  {
    id: 'T06',
    stageId: 'S4',
    acceptedPairs: [['E07-A', 'E08-B']],
    prerequisiteTriggerIds: ['T02'],
    canResolveBeforeConfession: true,
    epistemicStatus: 'witness_testimony',
    hypothesisLabel: {
      'zh-CN': '律师在私下接触中可能向 CEO 传递了离职与遗嘱计划',
      'en-US':
        'The lawyer may have disclosed departure and draft-will plans during private contacts',
    },
    playerJudgment: {
      'zh-CN':
        '律师与 CEO 的未记录会面时段与 Alex 起草离职及遗嘱修改草案的时间高度重合。',
      'en-US':
        'Unlogged private contacts between the lawyer and CEO tightly overlap the drafting of Alex’s departure and will amendment.',
    },
    resultConclusion: {
      'zh-CN':
        '解锁律师补充供述（E07-B v2）：揭示旧冤案与报恩信任关系，明确其不知犯罪意图；同时显现 CEO 商业动机线。',
      'en-US':
        'Unlocks E07-B v2: reveals the past-case gratitude bond and confirms the lawyer had no knowledge of criminal intent, while illuminating the CEO’s commercial motive.',
    },
    successFeedback: {
      'zh-CN':
        '已取得律师补充供述（E07-B v2）与关系更新；仍需独立核查动机是否等同于造成死亡。',
      'en-US':
        'Lawyer supplemental statement (E07-B v2) unlocked and relationship graph updated. Keep testing motive separately from causation.',
    },
    insufficientHint: {
      'zh-CN': '仅看接触次数不够，请将其与尚未生效的修改草案时间点放在一起对照。',
      'en-US':
        'Contact count alone is insufficient. Pair it with the timeline of the unenacted draft will and departure plan.',
    },
    unlocks: {
      stageIds: [],
      evidenceItemIds: [],
      evidenceVersions: [{ itemId: 'E07-B', versionId: 'v2' }],
      hiddenFactIds: ['HF-ALEX-DEPARTURE', 'HF-ELLIOT-PAST'],
      relationshipIds: ['REL-ALEX-DANIEL-CONFLICT', 'REL-ELLIOT-DANIEL-TRUST'],
      portraitAssetIds: [],
    },
    hints: [
      {
        tier: 1,
        label: { 'zh-CN': '提示 1 · 证据类别', 'en-US': 'Hint 1 · Category' },
        text: {
          'zh-CN': '对照通讯往来记录（E07）与私人法务草稿文件（E08）。',
          'en-US':
            'Compare communication logs (E07) against personal legal draft records (E08).',
        },
      },
      {
        tier: 2,
        label: { 'zh-CN': '提示 2 · 关注字段', 'en-US': 'Hint 2 · Field' },
        text: {
          'zh-CN': '核查律师与 CEO 私下通话及会面的时段与什么法律文件高度重合。',
          'en-US':
            'Check which legal draft coincides with the lawyer’s private meetings with the CEO.',
        },
      },
      {
        tier: 3,
        label: { 'zh-CN': '提示 3 · 尝试组合', 'en-US': 'Hint 3 · Pair Suggestion' },
        text: {
          'zh-CN': '尝试比对私下接触记录（E07-A）与未生效修改草案及离职计划（E08-B）。',
          'en-US':
            'Try pairing the private contact log (E07-A) with the unenacted draft will & departure plan (E08-B).',
        },
      },
    ],
  },
  {
    id: 'T07',
    stageId: 'S4',
    acceptedPairs: [['E08-A', 'E09-A']],
    prerequisiteTriggerIds: ['T06'],
    canResolveBeforeConfession: true,
    epistemicStatus: 'witness_testimony',
    hypothesisLabel: {
      'zh-CN': 'CEO 同时拥有商业动机并掌握设备历史安全风险',
      'en-US':
        'The CEO held both a commercial motive and prior knowledge of equipment safety risk',
    },
    playerJudgment: {
      'zh-CN':
        '现行有效遗嘱使公司能在修改前获得核心权益，而历史维修工单证实 CEO 早已签收智能玻璃组件高风险报告。',
      'en-US':
        'The active will favored the company if Alex died before amendment, and maintenance tickets confirm the CEO acknowledged prior smart-glass risk.',
    },
    resultConclusion: {
      'zh-CN':
        '足以向 CEO 提出具体质证并解锁认罪笔录（E10-C v2）。注意：认罪仅证明意图与企图，不能替代对设备执行状态的核查。',
      'en-US':
        'Sufficient to confront the CEO, unlocking confession transcript E10-C v2. Note: confession alone proves intent and attempt, not actual causation.',
    },
    successFeedback: {
      'zh-CN':
        '已解锁阶段 5 及 CEO 认罪笔录（E10-C v2）。此时可选择提交结案报告，亦可继续核查双层审计记录与独立事故鉴定。',
      'en-US':
        'Stage 5 and CEO confession (E10-C v2) unlocked. You may submit a report now, or continue inspecting dual-tier audit logs and independent forensics.',
    },
    insufficientHint: {
      'zh-CN': '需要同时把“现行有效权益归属”与“管理层事前风险知情”两项证据结合起来。',
      'en-US':
        'Combine both the legally active IP/will terms and proof of prior executive awareness of safety risk.',
    },
    unlocks: {
      stageIds: ['S5'],
      evidenceItemIds: [],
      evidenceVersions: [{ itemId: 'E10-C', versionId: 'v2' }],
      hiddenFactIds: ['HF-DANIEL-MOTIVE', 'HF-DANIEL-ATTEMPT'],
      relationshipIds: [],
      portraitAssetIds: [],
    },
    hints: [
      {
        tier: 1,
        label: { 'zh-CN': '提示 1 · 证据类别', 'en-US': 'Hint 1 · Category' },
        text: {
          'zh-CN':
            '从现行法律权益文件（E08）和设施维修历史（E09）中寻找管理层的利益与知情交集。',
          'en-US':
            'Combine active IP/will documents (E08) with facility maintenance history (E09).',
        },
      },
      {
        tier: 2,
        label: { 'zh-CN': '提示 2 · 关注字段', 'en-US': 'Hint 2 · Field' },
        text: {
          'zh-CN':
            '留意“现行有效”的权益归属条款，以及维修工单上的“Daniel Reed 已签收”字段。',
          'en-US':
            'Look at the “currently active” IP clause and the “acknowledged by Daniel Reed” field on the risk ticket.',
        },
      },
      {
        tier: 3,
        label: { 'zh-CN': '提示 3 · 尝试组合', 'en-US': 'Hint 3 · Pair Suggestion' },
        text: {
          'zh-CN': '尝试比对现行权益与遗嘱安排（E08-A）与历史维修风险工单（E09-A）。',
          'en-US':
            'Try pairing active core IP/will terms (E08-A) with the prior risk work orders (E09-A).',
        },
      },
    ],
  },
  {
    id: 'T08',
    stageId: 'S5',
    acceptedPairs: [['E05-B', 'E10-A']],
    prerequisiteTriggerIds: [],
    canResolveBeforeConfession: true,
    epistemicStatus: 'objective_fact',
    hypothesisLabel: {
      'zh-CN': '事故前存在另一条早于管理端请求的独立运行链',
      'en-US': 'Another active task chain started BEFORE the management request',
    },
    playerJudgment: {
      'zh-CN': '20:49 的自动环境任务已先于 20:51 的管理端请求启动并取得独占控制。',
      'en-US':
        'The 20:49 automated environmental task launched and took exclusive control before the 20:51 management request.',
    },
    resultConclusion: {
      'zh-CN':
        '揭示时间先后矛盾：自动任务先于管理端请求启动，仍须核查同一事件标识 R-8841 在底层设备端的实际执行状态。',
      'en-US':
        'Reveals a critical timing conflict: the automated task preceded the management request; verify the device-tier execution status for event ID R-8841.',
    },
    successFeedback: {
      'zh-CN':
        '时间先后核验成立：自动任务（20:49）早于管理端请求（20:51）。请前往 E10-B 核对 R-8841 的底层状态。',
      'en-US':
        'Timing verified: the 20:49 automated task preceded the 20:51 request. Inspect E10-B for the device-tier status of R-8841.',
    },
    insufficientHint: {
      'zh-CN': '请把自动任务启动日志与管理端请求受理记录放在同一时间轴上比较。',
      'en-US':
        'Compare the automated task startup log against the management-tier acceptance record on the same calibrated timeline.',
    },
    unlocks: {
      stageIds: ['S6'],
      evidenceItemIds: [],
      evidenceVersions: [],
      hiddenFactIds: [],
      relationshipIds: [],
      portraitAssetIds: [],
    },
    hints: [
      {
        tier: 1,
        label: { 'zh-CN': '提示 1 · 证据类别', 'en-US': 'Hint 1 · Category' },
        text: {
          'zh-CN': '把技术环境日志（E05）与管理端审计摘要（E10）的时间戳放在一起核对。',
          'en-US':
            'Compare timestamps across environmental telemetry (E05) and management audit logs (E10).',
        },
      },
      {
        tier: 2,
        label: { 'zh-CN': '提示 2 · 关注字段', 'en-US': 'Hint 2 · Field' },
        text: {
          'zh-CN': '注意 20:49 与 20:51 之间的先后顺序，以及“独占控制”字段。',
          'en-US':
            'Note the order between 20:49 and 20:51 and the “exclusive control” status field.',
        },
      },
      {
        tier: 3,
        label: { 'zh-CN': '提示 3 · 尝试组合', 'en-US': 'Hint 3 · Pair Suggestion' },
        text: {
          'zh-CN': '尝试比对自动环境任务日志（E05-B）与管理端审计记录（E10-A）。',
          'en-US':
            'Try pairing the automated task log (E05-B) with the management-tier audit record (E10-A).',
        },
      },
    ],
  },
  {
    id: 'T09',
    stageId: 'S5',
    acceptedPairs: [['E10-A', 'E10-B']],
    prerequisiteTriggerIds: [],
    canResolveBeforeConfession: true,
    epistemicStatus: 'objective_fact',
    hypothesisLabel: {
      'zh-CN': '管理端“已受理”不能证明执行，同一请求在设备端实际未被执行',
      'en-US':
        'Management acceptance does not prove execution; the same request never ran on the device',
    },
    playerJudgment: {
      'zh-CN':
        '同一事件标识 R-8841 在管理端显示“已受理”，在设备端却明确显示“未执行／已终止”且无延迟执行。',
      'en-US':
        'Under the exact same event ID R-8841, management logged Accepted while the device logged Not Executed / Terminated with zero delayed execution.',
    },
    resultConclusion: {
      'zh-CN':
        '核实同一事件标识 R-8841 在管理端显示“已受理”、在设备端却“未执行／已终止”且无延迟执行。须明确区分：犯罪意图、犯罪企图与实际执行结果彼此独立——未执行请求并不等于责任人毫无过错，而真实死因仍需独立工程物证确认。',
      'en-US':
        'Confirms shared event ID R-8841 showed Accepted in management yet Not Executed / Terminated on the device with zero delayed execution. Distinguishes intent, attempt, and actual outcome: an unexecuted request does not absolve improper intent or attempt, and actual cause of death still requires independent engineering forensics.',
    },
    successFeedback: {
      'zh-CN':
        '核心数字取证反转成立：R-8841 从未在设备端执行，亦无延迟执行。请继续结合独立工程鉴定与实际自动任务记录确认真实事故链；切勿将“未造成死亡”等同于“毫无责任”。',
      'en-US':
        'Core digital forensics contradiction verified: R-8841 never executed on the device, with zero delayed execution. Now corroborate independent engineering forensics with active runtime logs; non-causation never means zero responsibility.',
    },
    insufficientHint: {
      'zh-CN': '必须将管理端与设备端两层记录按同一事件标识 R-8841 直接对照。',
      'en-US':
        'Directly compare the management-tier and device-tier audit logs sharing event ID R-8841.',
    },
    unlocks: {
      stageIds: ['S6'],
      evidenceItemIds: [],
      evidenceVersions: [],
      hiddenFactIds: [],
      relationshipIds: [],
      portraitAssetIds: [],
    },
    hints: [
      {
        tier: 1,
        label: { 'zh-CN': '提示 1 · 证据类别', 'en-US': 'Hint 1 · Category' },
        text: {
          'zh-CN': '在 E10 证据包内切换查看管理端与底层设备端两个页签。',
          'en-US':
            'Check both the management-tier tab and the secondary device-tier tab inside E10.',
        },
      },
      {
        tier: 2,
        label: { 'zh-CN': '提示 2 · 关注字段', 'en-US': 'Hint 2 · Field' },
        text: {
          'zh-CN': '对照同一事件标识 R-8841 在两层日志中的状态文字是否一致。',
          'en-US':
            'Compare the status logged for the exact same event ID R-8841 across both tiers.',
        },
      },
      {
        tier: 3,
        label: { 'zh-CN': '提示 3 · 尝试组合', 'en-US': 'Hint 3 · Pair Suggestion' },
        text: {
          'zh-CN': '尝试比对管理端审计（E10-A）与设备端底层审计（E10-B）。',
          'en-US':
            'Try pairing management-tier audit (E10-A) with device-tier audit (E10-B).',
        },
      },
    ],
  },
  {
    id: 'T10',
    stageId: 'S6',
    acceptedPairs: [
      ['E09-B', 'E05-B'],
      ['E09-B', 'E10-B'],
    ],
    prerequisiteTriggerIds: ['T09'],
    canResolveBeforeConfession: true,
    epistemicStatus: 'final_conclusion',
    hypothesisLabel: {
      'zh-CN': '故障发生于独立自动运行链，与未执行的管理请求无因果联系',
      'en-US':
        'The failure occurred inside the independent automated task chain, unrelated to the unexecuted request',
    },
    playerJudgment: {
      'zh-CN':
        '独立事故鉴定确认智能玻璃组件在自动任务运行期间发生自身电气故障与面板破裂复合事故。',
      'en-US':
        'Independent forensics confirm an internal electrical fault and panel fracture occurred during the active automated task.',
    },
    resultConclusion: {
      'zh-CN': '完整建立独立事故链并纳入终局设备证据，与未执行请求 R-8841 彻底分离。',
      'en-US':
        'Establishes the complete independent accident chain as final equipment evidence, fully decoupled from R-8841.',
    },
    successFeedback: {
      'zh-CN': '独立事故链已建立：请继续确认法医死亡区间与伴侣到访时间线是否已完整核验。',
      'en-US':
        'Independent accident chain established. Confirm that the forensic death window and partner arrival timeline have also been fully reconciled.',
    },
    insufficientHint: {
      'zh-CN':
        '请将独立现场事故鉴定结论（E09-B）与实际运行的自动任务记录（E05-B 或 E10-B）结合核验。',
      'en-US':
        'Corroborate the independent accident report (E09-B) with the active automated task log (E05-B or E10-B).',
    },
    unlocks: {
      stageIds: [],
      evidenceItemIds: [],
      evidenceVersions: [],
      hiddenFactIds: [],
      relationshipIds: [],
      portraitAssetIds: [],
    },
    hints: [
      {
        tier: 1,
        label: { 'zh-CN': '提示 1 · 证据类别', 'en-US': 'Hint 1 · Category' },
        text: {
          'zh-CN': '将独立安全事故鉴定报告（E09）与实际运行任务的设备记录放在一起核查。',
          'en-US':
            'Cross-check the independent accident report (E09) against the log of the task actually running.',
        },
      },
      {
        tier: 2,
        label: { 'zh-CN': '提示 2 · 关注字段', 'en-US': 'Hint 2 · Field' },
        text: {
          'zh-CN':
            '核对 20:52 的事故告警归属任务，并查看鉴定报告中的“事故类型”与“外部请求核验”字段。',
          'en-US':
            'Check which task raised the 20:52 alarm alongside the “Accident Mechanism” and “External Request Check” fields in the report.',
        },
      },
      {
        tier: 3,
        label: { 'zh-CN': '提示 3 · 尝试组合', 'en-US': 'Hint 3 · Pair Suggestion' },
        text: {
          'zh-CN':
            '尝试比对独立事故鉴定（E09-B）与自动任务日志（E05-B）或设备端审计（E10-B）。',
          'en-US':
            'Try pairing independent forensics (E09-B) with the automated task log (E05-B) or device audit (E10-B).',
        },
      },
    ],
  },
  {
    id: 'T11',
    stageId: 'S6',
    acceptedPairs: [
      ['E02-A', 'E03-C'],
      ['E02-A', 'E04-B'],
    ],
    requiredVersions: { 'E02-A': 'v2' },
    requiredVersionOptions: { 'E04-B': ['v2', 'v3'] },
    prerequisiteTriggerIds: ['T05'],
    canResolveBeforeConfession: true,
    epistemicStatus: 'final_conclusion',
    hypothesisLabel: {
      'zh-CN': '伴侣到达时死亡已经发生，其后的现场行为未造成本次死亡',
      'en-US':
        'Death had already occurred before the partner arrived; subsequent conduct did not cause death',
    },
    playerJudgment: {
      'zh-CN':
        '独立补充鉴定确认死亡区间早于约 21:10 的电梯到访记录，排除伴侣造成本案死亡。',
      'en-US':
        'Supplemental forensics independently confirm the death window preceded the ~21:10 arrival, ruling out the partner as the cause of death.',
    },
    resultConclusion: {
      'zh-CN':
        '伴侣线客观核验完整：未造成死亡，但仍保留其隐瞒到访及改变现场的不当行为记录。',
      'en-US':
        'Partner timeline fully verified: did not cause death, while retaining accountability for concealing the visit and altering the scene.',
    },
    successFeedback: {
      'zh-CN':
        '死亡时间与伴侣到访互证完成：伴侣到场前死亡已发生，其后续改变现场行为未造成本次死亡，但仍保留其隐瞒与改变现场的责任记录。其余事实链是否齐备，请查看终局事实链状态。',
      'en-US':
        'Death-window and partner-arrival cross-check complete: death preceded arrival, so subsequent scene alteration did not cause death, while concealment and alteration remain recorded. Check endgame fact-chain readiness for overall closing requirements.',
    },
    insufficientHint: {
      'zh-CN':
        '须先完成并选用补充死亡时间复核（E02-A v2），再与电梯到访记录或伴侣供述比对。',
      'en-US':
        'Ensure supplemental death-timing review (E02-A v2) is unlocked and compare it with elevator arrival logs or partner testimony.',
    },
    unlocks: {
      stageIds: [],
      evidenceItemIds: [],
      evidenceVersions: [],
      hiddenFactIds: [],
      relationshipIds: [],
      portraitAssetIds: [],
    },
    hints: [
      {
        tier: 1,
        label: { 'zh-CN': '提示 1 · 证据类别', 'en-US': 'Hint 1 · Category' },
        text: {
          'zh-CN': '使用法医补充复核后的死亡时间区间，与伴侣的到访时间证据比对。',
          'en-US':
            'Compare the supplemental forensic death window against partner arrival evidence.',
        },
      },
      {
        tier: 2,
        label: { 'zh-CN': '提示 2 · 关注字段', 'en-US': 'Hint 2 · Field' },
        text: {
          'zh-CN': '注意 20:52—21:00 的估计死亡区间与约 21:10 的电梯上行记录之间的间隔。',
          'en-US':
            'Look at the gap between the 20:52–21:00 death interval and the ~21:10 elevator arrival.',
        },
      },
      {
        tier: 3,
        label: { 'zh-CN': '提示 3 · 尝试组合', 'en-US': 'Hint 3 · Pair Suggestion' },
        text: {
          'zh-CN':
            '尝试比对补充尸检报告（E02-A v2）与电梯时间日志（E03-C）或伴侣证词（E04-B）。',
          'en-US':
            'Try pairing supplemental autopsy (E02-A v2) with calibrated elevator logs (E03-C) or partner testimony (E04-B).',
        },
      },
    ],
  },
];
