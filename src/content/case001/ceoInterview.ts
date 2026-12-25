import type {
  EvidenceItemId,
  EvidenceVersionId,
  UnlockCondition,
} from '../caseSchema.ts';
import type { LocalizedText } from '../../modules/i18n/types.ts';

export type CeoInterviewPhase = 'initial' | 't07_confession';

export type CeoInterviewTopicId =
  | 'CI-ROLE'
  | 'CI-OCCUPANCY'
  | 'CI-OCCUPANCY-AFTER'
  | 'CI-SAFETY'
  | 'CI-UNRESOLVED'
  | 'CI-T07-CONFESS'
  | 'CI-T07-BELIEF'
  | 'CI-T07-TIPOFF'
  | 'CI-T07-BOUNDARY';

export interface CeoInterviewLinkedEvidence {
  readonly itemId: EvidenceItemId;
  readonly versionId?: EvidenceVersionId;
  readonly label: LocalizedText;
}

export interface CeoInterviewPinShortcut {
  readonly itemId: 'E10-C';
  readonly versionId: 'v1' | 'v2';
  readonly label: LocalizedText;
}

export interface CeoInterviewNode {
  readonly id: CeoInterviewTopicId;
  readonly phase: CeoInterviewPhase;
  readonly parentTopicId?: CeoInterviewTopicId;
  readonly unlockCondition?: UnlockCondition;
  readonly statementVersionRef: 'v1' | 'v2';
  readonly topicLabel: LocalizedText;
  readonly playerQuestion: LocalizedText;
  readonly ceoReply: LocalizedText;
  readonly demeanorNote: LocalizedText;
  readonly investigatorNote?: LocalizedText;
  readonly linkedEvidence?: CeoInterviewLinkedEvidence;
  readonly pinShortcut?: CeoInterviewPinShortcut;
}

export const INITIAL_CEO_INTERVIEW_TOPIC_ID: CeoInterviewTopicId = 'CI-ROLE';

/**
 * Deterministic, fixed-script branching interview tree for E10-C (Daniel Reed).
 * Runs purely client-side with zero runtime AI calls, backend services, or storage.
 *
 * Epistemic & anti-spoiler boundaries (Task 11):
 * - Initial topics (v1) verify co-founder role, genuine marriage with Claire Reed,
 *   the 20:50 occupancy check, and general maintenance awareness without leaking
 *   R-8841 submission, confession, or commercial confrontation details.
 * - Confession phase (v2) unlocks ONLY after formal T07 resolves (E08-A + E09-A).
 * - Daniel sincerely believes his 20:51 request caused the accident after seeing
 *   "Accepted" and the alarm. His testimony MUST NOT reveal E10-B's device-tier
 *   non-execution outcome — investigators must independently verify audit layers.
 */
export const CASE_001_CEO_INTERVIEW_NODES: readonly CeoInterviewNode[] = [
  // --- Phase 1: Initial Interview (E10-C@v1, available once E10-C unlocks after T02) ---
  {
    id: 'CI-ROLE',
    phase: 'initial',
    statementVersionRef: 'v1',
    topicLabel: {
      'zh-CN': '核实你与 Alex Morgan 的分工与近期关系',
      'en-US': 'Verify your co-founder role and recent working relationship with Alex',
    },
    playerQuestion: {
      'zh-CN':
        '请先说明你在 Veyl Systems 的职责范围，以及案发前你与联合创始人 Alex Morgan 的合作状况与个人背景。',
      'en-US':
        'Please outline your responsibilities at Veyl Systems, your recent collaboration with co-founder Alex Morgan, and your personal background.',
    },
    ceoReply: {
      'zh-CN':
        '“我和 Alex 一起创立了 Veyl Systems。我负责经营、市场和外部合作，他主导核心技术研发。我和妻子 Claire 平时不过问公司技术细节，这些年公司一直是这么运转的。失去 Alex 对所有人都是巨大打击。”',
      'en-US':
        '“Alex and I built Veyl Systems together. I handle business operations and partnerships while Alex leads core R&D. My wife Claire stays out of technical matters, and that balance kept the company moving. Losing Alex is devastating for everyone.”',
    },
    demeanorNote: {
      'zh-CN': '语调沉稳克制，谈及公司前景与婚姻家庭时神态自然，强调两位创始人分工明确。',
      'en-US':
        'Measured and composed; speaks naturally about company operations and his genuine marriage, emphasizing clear co-founder roles.',
    },
    investigatorNote: {
      'zh-CN':
        '公司经营依赖核心技术与商业团队的分工；Claire Reed 为正常配偶，不涉及公司事务。须从技术权益与内部记录核查是否存在未公开冲突。',
      'en-US':
        'Operations rely on core technical IP held outside executive oversight. Claire Reed is unrelated to company operations; verify corporate rights and internal logs independently.',
    },
    linkedEvidence: {
      itemId: 'E08-A',
      versionId: 'v1',
      label: {
        'zh-CN': '核查现行核心技术权益与遗嘱（E08-A）',
        'en-US': 'Inspect Active IP & Will Terms (E08-A)',
      },
    },
  },
  {
    id: 'CI-OCCUPANCY',
    phase: 'initial',
    statementVersionRef: 'v1',
    topicLabel: {
      'zh-CN': '询问 20:50 查看 CTO 办公区占用状态的原因',
      'en-US': 'Question the 20:50 check of CTO office occupancy',
    },
    playerQuestion: {
      'zh-CN':
        '管理端记录显示你在案发当晚 20:50 主动查看了 CTO 办公室的占用状态。你当时为什么会查询这一信息？',
      'en-US':
        'Management logs show you checked CTO office occupancy at 20:50 on the night of the incident. Why did you look that up?',
    },
    ceoReply: {
      'zh-CN':
        '“那只是管理层例行巡检。公司晚上经常有加班或设备联调，20:50 我顺手看了一眼还有谁在楼里，确认完就停留在管理界面上，没做其他特别操作。”',
      'en-US':
        '“That was routine executive oversight. People work late and equipment runs tests after hours. At 20:50 I simply checked who was still in the building and stayed on the console—nothing unusual.”',
    },
    demeanorNote: {
      'zh-CN':
        '回答迅速而流畅，将查看时间归结为日常习惯，刻意略过了 20:50 之后的具体操作。',
      'en-US':
        'Answers swiftly and smoothly, framing the lookup as routine habit while glossing over anything that followed 20:50.',
    },
    investigatorNote: {
      'zh-CN':
        '初次访谈（v1）仅承认 20:50 的例行查看。此口头解释应与管理端审计摘要（E10-A）及后续时段记录逐条核对。',
      'en-US':
        'Initial statement (v1) acknowledges only the 20:50 occupancy check. Cross-check this account against management-tier audit records (E10-A).',
    },
    linkedEvidence: {
      itemId: 'E10-A',
      versionId: 'v1',
      label: {
        'zh-CN': '对照管理端审计记录（E10-A）',
        'en-US': 'Inspect Management Audit (E10-A)',
      },
    },
    pinShortcut: {
      itemId: 'E10-C',
      versionId: 'v1',
      label: {
        'zh-CN': '固定 CEO 初始访谈（v1）',
        'en-US': 'Pin Initial Interview (v1)',
      },
    },
  },
  {
    id: 'CI-OCCUPANCY-AFTER',
    phase: 'initial',
    parentTopicId: 'CI-OCCUPANCY',
    statementVersionRef: 'v1',
    topicLabel: {
      'zh-CN': '追问：20:50 之后到告警响起前你做了什么',
      'en-US': 'Follow-up: What did you do between 20:50 and the alarm?',
    },
    playerQuestion: {
      'zh-CN':
        '你说确认完占用后“一直停留在管理界面”。从 20:50 到 20:52 发生异常告警，中间这两分钟你是否提交过任何指令？',
      'en-US':
        'You claim you stayed on the management screen after checking occupancy. Did you submit any action between 20:50 and the 20:52 alarm?',
    },
    ceoReply: {
      'zh-CN':
        '“我当时一边看界面一边回消息，具体点过哪些页面记不太清了。反正公司系统平时都有自动维护程序，你们真要查，直接看后台记录就行。”',
      'en-US':
        '“I was skimming messages while leaving the console open, so I don’t recall every click. Office systems run automated routines anyway—check the system logs if you want exact records.”',
    },
    demeanorNote: {
      'zh-CN':
        '眼神短暂移向桌沿，将关键两分钟模糊处理为“记不太清”，并把视线引向常规自动程序。',
      'en-US':
        'Glances briefly aside, brushing over the critical two-minute gap as vague memory while gesturing toward automated routines.',
    },
    investigatorNote: {
      'zh-CN':
        '口头证词对 20:50—20:52 窗口存在明显回避。勿仅依赖自述，可直接调阅管理端（E10-A）与本地设备端（E10-B）两层记录核验。',
      'en-US':
        'Oral testimony evades the 20:50–20:52 window. Verify objectively against both management (E10-A) and device-tier (E10-B) logs.',
    },
    linkedEvidence: {
      itemId: 'E10-B',
      versionId: 'v1',
      label: {
        'zh-CN': '查阅本地设备端审计（E10-B）',
        'en-US': 'Inspect Device-Tier Audit (E10-B)',
      },
    },
  },
  {
    id: 'CI-SAFETY',
    phase: 'initial',
    statementVersionRef: 'v1',
    topicLabel: {
      'zh-CN': '询问办公区智能玻璃组件的过往安全风险',
      'en-US': 'Ask about prior safety risks on the office smart-glass assembly',
    },
    playerQuestion: {
      'zh-CN':
        '案发前设施团队是否向你汇报过 CTO 办公室智能玻璃组件存在安全隐患？维修排期为什么迟迟没有落实？',
      'en-US':
        'Did facility staff notify you of safety risks on the CTO office smart-glass assembly before the incident? Why was replacement still pending?',
    },
    ceoReply: {
      'zh-CN':
        '“硬件巡检每年都有一长串待更换清单，管理层不可能记住每一张工单。只要没到立刻停用的红线，通常都是交由物业按季度排期处理。”',
      'en-US':
        '“Annual facility inspections produce long replacement lists. Leadership can’t memorize every ticket; unless something triggers an emergency halt, maintenance queues it quarterly.”',
    },
    demeanorNote: {
      'zh-CN': '语气略显防备，试图以“工单过多”淡化个人是否签收过具体风险报告。',
      'en-US':
        'Tone tightens slightly; attempts to dilute personal sign-off behind routine quarterly queues.',
    },
    investigatorNote: {
      'zh-CN':
        '须核对历史维修与风险工单（E09-A）上的签收与抄送记录，确认其是否曾明确知悉高风险状态。',
      'en-US':
        'Check distribution and sign-off records inside maintenance history (E09-A) to test whether Daniel explicitly acknowledged the high-risk ticket.',
    },
    linkedEvidence: {
      itemId: 'E09-A',
      versionId: 'v1',
      label: {
        'zh-CN': '查阅历史维修风险工单（E09-A）',
        'en-US': 'Inspect Maintenance Risk Orders (E09-A)',
      },
    },
  },
  {
    id: 'CI-UNRESOLVED',
    phase: 'initial',
    statementVersionRef: 'v1',
    topicLabel: {
      'zh-CN': '梳理待核实疑点与质证依据',
      'en-US': 'Review unresolved gaps and corroboration requirements',
    },
    playerQuestion: {
      'zh-CN':
        '如果只是普通日常查看，你是否知情 Alex 近期的离职或遗嘱安排？这与你和律师 Elliot 的私下往来有没有关系？',
      'en-US':
        'If everything was routine, were you aware of Alex’s planned departure or will changes? Did that come up in your private contacts with Elliot?',
    },
    ceoReply: {
      'zh-CN':
        '“公司业务和老同事叙旧是很正常的事，我不会打听 Alex 的私人遗嘱。如果没有切实材料，请不要随便把商业猜想安到我头上。”',
      'en-US':
        '“Staying in touch with a former company counsel is normal. I don’t pry into Alex’s private estate. Without concrete records, please don’t pin corporate speculation on me.”',
    },
    demeanorNote: {
      'zh-CN': '神情转冷，以要求“切实材料”结束本轮回应，不再主动展开任何说明。',
      'en-US':
        'Expression cools; ends the line of questioning by demanding concrete records.',
    },
    investigatorNote: {
      'zh-CN':
        '目前尚不足以迫使 CEO 作出实质性说明。请结合现行有效权益与遗嘱条款（E08-A）以及历史维修风险工单（E09-A）进一步核验商业动机与事前风险知情。',
      'en-US':
        'Oral questioning alone is insufficient. Cross-check active IP/will terms (E08-A) with prior risk sign-off records (E09-A) to confront Daniel with concrete evidence.',
    },
    linkedEvidence: {
      itemId: 'E07-A',
      versionId: 'v1',
      label: {
        'zh-CN': '核查律师与 CEO 私下接触（E07-A）',
        'en-US': 'Inspect Private Contacts (E07-A)',
      },
    },
  },

  // --- Phase 2: Confrontation & Confession (E10-C@v2, unlocked ONLY after T07 resolves) ---
  {
    id: 'CI-T07-CONFESS',
    phase: 't07_confession',
    unlockCondition: { triggersResolved: ['T07'] },
    statementVersionRef: 'v2',
    topicLabel: {
      'zh-CN': '质证：现行权益归属与已签收风险工单',
      'en-US': 'Confront: Active IP rights and signed risk ticket',
    },
    playerQuestion: {
      'zh-CN':
        '现行有效遗嘱明确规定：若在修改前身故，核心技术权益归属 Veyl Systems；而历史维修工单也证实你早已签收过玻璃组件高风险报告。面对这两份记录，你还有什么要说明的？',
      'en-US':
        'The active will transfers core IP to Veyl Systems if Alex dies before amendment, and maintenance tickets confirm you signed the smart-glass high-risk warning. Given both records, what do you have to say?',
    },
    ceoReply: {
      'zh-CN':
        '“……停下吧，不用再绕圈子了。是我。我从 Elliot 那里得知 Alex 要带走核心技术并改遗嘱，公司离了他根本撑不下去，而我也早知道那套玻璃组件有风险……20:51 我在管理端提交了危险操作请求 R-8841。界面跳出‘已受理’，紧接着就响起了事故告警。是我杀了他——我认罪。”',
      'en-US':
        '“…Stop, there’s no point circling around it anymore. It was me. Elliot told me Alex was leaving with the core IP and amending the will. The company couldn’t survive, and I already knew the glass assembly was risky… At 20:51 I submitted hazardous request R-8841. The console flashed Accepted, and moments later the alarm fired. I killed him—I confess.”',
    },
    demeanorNote: {
      'zh-CN':
        '短暂沉默后肩膀塌落，不再回避视线，语气低沉而绝望，主动承认操作请求并作出完整认罪陈述。',
      'en-US':
        'After a brief silence, his shoulders drop. He stops avoiding eye contact and delivers a stark, sincere confession.',
    },
    investigatorNote: {
      'zh-CN':
        '重要审慎提示：Daniel 的认罪笔录（v2）已证实商业动机、犯罪意图与 20:51 提交请求的企图；但真诚认罪仍属主观证词，绝不能替代对设备端实际执行状态与事故原因的独立验证。',
      'en-US':
        'Critical caution: the confession (v2) establishes motive, intent, and the 20:51 attempt, yet sincere testimony NEVER substitutes for objective device-tier execution and accident verification.',
    },
    linkedEvidence: {
      itemId: 'E08-A',
      versionId: 'v1',
      label: {
        'zh-CN': '复核现行权益条款（E08-A）',
        'en-US': 'Review Active IP Terms (E08-A)',
      },
    },
    pinShortcut: {
      itemId: 'E10-C',
      versionId: 'v2',
      label: {
        'zh-CN': '固定认罪笔录（v2）',
        'en-US': 'Pin Confession Statement (v2)',
      },
    },
  },
  {
    id: 'CI-T07-BELIEF',
    phase: 't07_confession',
    parentTopicId: 'CI-T07-CONFESS',
    unlockCondition: { triggersResolved: ['T07'] },
    statementVersionRef: 'v2',
    topicLabel: {
      'zh-CN': '追问：你凭什么确认自己的请求真的造成了事故',
      'en-US': 'Follow-up: Why are you certain your request caused the accident?',
    },
    playerQuestion: {
      'zh-CN':
        '你在供述里说提交请求后“界面跳出已受理，紧接着响起事故告警”。你事后有没有查验过本地设备端的底层执行日志？',
      'en-US':
        'You stated the console flashed Accepted and the alarm fired moments later. Did you ever inspect the local device-tier execution log afterward?',
    },
    ceoReply: {
      'zh-CN':
        '“我没有去翻过什么底层设备表。管理端清清楚楚写着‘已受理’，下一分钟就出了事，还有什么可怀疑的？时间全对上了，结果就在那里，我不想再找借口。”',
      'en-US':
        '“I never opened any low-level device export. Management clearly said Accepted, and the very next minute the alarm went off. What else is there to doubt? The timing matched—I’m done making excuses.”',
    },
    demeanorNote: {
      'zh-CN':
        '对管理端“已受理”提示深信不疑，情绪焦灼且反复强调“时间全对上了”，显然未接触底层审计记录。',
      'en-US':
        'Deeply convinced by the management “Accepted” banner; visibly shaken and fixated on the timing match, never having inspected device-tier logs.',
    },
    investigatorNote: {
      'zh-CN':
        '关键缺口：Daniel 的认罪基于管理端视图的“已受理”状态与告警巧合。他从未查看 E10-B 本地设备端记录，也未比对自动环境任务的启动时间。',
      'en-US':
        'Key gap: Daniel’s certainty rests solely on the management-tier Accepted status and timing coincidence. He never checked local device-tier logs (E10-B) or automated task start times.',
    },
    linkedEvidence: {
      itemId: 'E10-A',
      versionId: 'v1',
      label: {
        'zh-CN': '复查管理端审计（E10-A）',
        'en-US': 'Inspect Management Audit (E10-A)',
      },
    },
  },
  {
    id: 'CI-T07-TIPOFF',
    phase: 't07_confession',
    parentTopicId: 'CI-T07-CONFESS',
    unlockCondition: { triggersResolved: ['T07'] },
    statementVersionRef: 'v2',
    topicLabel: {
      'zh-CN': '追问：Elliot 究竟向你透露了多少，是否知情',
      'en-US': 'Follow-up: How much did Elliot disclose, and did he know your intent?',
    },
    playerQuestion: {
      'zh-CN':
        '你刚才提到是从律师 Elliot 那里得知 Alex 打算离职并修改遗嘱。Elliot 是否参与或知晓你提交危险操作请求的决定？',
      'en-US':
        'You said Elliot tipped you off about Alex’s departure and draft will. Did Elliot participate in or know about your hazardous request?',
    },
    ceoReply: {
      'zh-CN':
        '“不要牵连 Elliot。他当年欠我人情，也怕 Alex 突然带走核心技术拖垮公司，才私下跟我提了一句，原本只希望我去找 Alex 谈商业妥协。20:51 的事从头到尾都是我一个人做的，他完全不知情。”',
      'en-US':
        '“Leave Elliot out of this. He owed me from years ago and worried an abrupt exit would sink the company. He only hoped I’d negotiate a business compromise. What I submitted at 20:51 was entirely on my own—he knew nothing.”',
    },
    demeanorNote: {
      'zh-CN': '谈及 Elliot 时骤然激动，明确把对方的不当泄密与自身犯罪企图切割开来。',
      'en-US':
        'Reacts sharply to defend Elliot, drawing a clear boundary between improper disclosure and his own criminal attempt.',
    },
    investigatorNote: {
      'zh-CN':
        'Daniel 的表述与 Elliot 补充供述（E07-B v2）在知情边界上一致：Elliot 存在不当信息传递，但无证据表明其知悉犯罪意图。',
      'en-US':
        'Aligns with Elliot’s supplemental statement (E07-B v2): improper disclosure occurred, with zero evidence that counsel knew of criminal intent.',
    },
    linkedEvidence: {
      itemId: 'E07-B',
      versionId: 'v2',
      label: {
        'zh-CN': '核对律师补充供述（E07-B v2）',
        'en-US': 'Inspect Lawyer Statement (E07-B v2)',
      },
    },
  },
  {
    id: 'CI-T07-BOUNDARY',
    phase: 't07_confession',
    unlockCondition: { triggersResolved: ['T07'] },
    statementVersionRef: 'v2',
    topicLabel: {
      'zh-CN': '调查边界：认罪之后仍须核查什么',
      'en-US': 'Investigation boundary: What still requires verification?',
    },
    playerQuestion: {
      'zh-CN':
        '如果案件仅以“已获认罪”结案，是否会遗漏任何独立记录？下一步应核验哪些客观档案？',
      'en-US':
        'If the case closed solely on this confession, what objective records would remain unchecked?',
    },
    ceoReply: {
      'zh-CN':
        '“我能说的都说了。如果想核实系统里发生了什么，就去查你们自己的记录吧。对我来说，我已经把该承认的都承认了。”',
      'en-US':
        '“I’ve said everything I have to say. If you want to verify what happened inside the system, inspect your own logs. As far as I’m concerned, I’ve confessed to what I did.”',
    },
    demeanorNote: {
      'zh-CN': '神情疲惫地靠回椅背，不再作任何补充。',
      'en-US': 'Leans back exhausted and declines to add further comment.',
    },
    investigatorNote: {
      'zh-CN':
        '复核提示：认罪笔录只能证明意图与企图，无法证明实际执行或因果联系。请独立比对管理端审计（E10-A）、本地设备端审计（E10-B）、自动环境任务（E05-B）与工程事故复核报告（E09-B）。',
      'en-US':
        'Verification note: confession proves intent and attempt, not execution or causation. Independently cross-check management audit (E10-A), local device audit (E10-B), automated task logs (E05-B), and engineering accident forensics (E09-B).',
    },
    linkedEvidence: {
      itemId: 'E10-B',
      versionId: 'v1',
      label: {
        'zh-CN': '前往核验设备端底层审计（E10-B）',
        'en-US': 'Verify Device-Tier Audit (E10-B)',
      },
    },
  },
];
