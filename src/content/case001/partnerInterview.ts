import type {
  EvidenceItemId,
  EvidenceVersionId,
  UnlockCondition,
} from '../caseSchema.ts';
import type { LocalizedText } from '../../modules/i18n/types.ts';

export type PartnerInterviewPhase =
  'initial' | 't01_hypothesis' | 't02_reversal' | 't05_final_statement';

export type PartnerInterviewTopicId =
  | 'PI-DINNER'
  | 'PI-RESERVATION-SCOPE'
  | 'PI-WHEREABOUTS'
  | 'PI-LAST-CONTACT'
  | 'PI-SCENE-ATTIRE'
  | 'PI-T01-HABIT'
  | 'PI-T01-PRESS'
  | 'PI-T02-VISIT'
  | 'PI-T02-IDENTITY'
  | 'PI-T02-APPEARANCE'
  | 'PI-T02-UNRESOLVED'
  | 'PI-T05-DRUG-CONFESSION'
  | 'PI-T05-PRESSURE'
  | 'PI-T05-CAUSATION-BOUNDARY';

export interface PartnerInterviewLinkedEvidence {
  readonly itemId: EvidenceItemId;
  readonly versionId?: EvidenceVersionId;
  readonly label: LocalizedText;
}

export interface PartnerInterviewPinShortcut {
  readonly itemId: 'E04-B';
  readonly versionId: 'v1' | 'v2' | 'v3';
  readonly label: LocalizedText;
}

export interface PartnerInterviewNode {
  readonly id: PartnerInterviewTopicId;
  readonly phase: PartnerInterviewPhase;
  readonly parentTopicId?: PartnerInterviewTopicId;
  readonly unlockCondition?: UnlockCondition;
  readonly statementVersionRef: 'v1' | 'v2' | 'v3';
  readonly topicLabel: LocalizedText;
  readonly playerQuestion: LocalizedText;
  readonly partnerReply: LocalizedText;
  readonly demeanorNote: LocalizedText;
  readonly investigatorNote?: LocalizedText;
  readonly linkedEvidence?: PartnerInterviewLinkedEvidence;
  readonly pinShortcut?: PartnerInterviewPinShortcut;
}

export const INITIAL_PARTNER_INTERVIEW_TOPIC_ID: PartnerInterviewTopicId = 'PI-DINNER';

/**
 * Deterministic, fixed-script branching interview tree for E04 (Robin Hale).
 * Zero runtime AI calls and zero free-text interrogation inputs.
 *
 * Epistemic & anti-spoiler boundaries (Task 08):
 * - Initial topics leak zero gender-identity secrets, first-finder admissions, or CCTV clues.
 * - T01 branch unlocks ONLY after T01 resolves and explicitly keeps identity as an unconfirmed hypothesis.
 * - T02 branch unlocks ONLY after T02 resolves via formal E03-C + E04-B@v1 contradiction.
 * - All Task 08 dialogue strictly withholds the secret drug, post-mortem effects, and Task 09 plot.
 */
export const CASE_001_PARTNER_INTERVIEW_NODES: readonly PartnerInterviewNode[] = [
  // --- Phase 1: Initial Interview (available from S1, grounded in E04-A & E04-B@v1) ---
  {
    id: 'PI-DINNER',
    phase: 'initial',
    statementVersionRef: 'v1',
    topicLabel: {
      'zh-CN': '核实案发当晚的晚餐预约',
      'en-US': 'Confirm the incident-evening dinner plan',
    },
    playerQuestion: {
      'zh-CN': '你和 Alex 当晚确实订了晚餐，能说说原本的安排吗？',
      'en-US':
        'You and Alex had a dinner reservation that evening. Walk me through the original plan.',
    },
    partnerReply: {
      'zh-CN':
        '“是的，我们订了当晚的双人晚餐。Alex 说在办公室收尾一点事务就出发，让我先在家里等消息。我一直等在家里，直到后来警方联系我。”',
      'en-US':
        '“Yes, we booked dinner for two that night. Alex said to expect a message after wrapping up a task at the office, so I waited at home until police contacted me.”',
    },
    demeanorNote: {
      'zh-CN': '语速平稳，回答顺畅，主动提及餐厅预约作为当晚安排的依据。',
      'en-US':
        'Even cadence, rehearsed composure; volunteers the dinner booking as context for the evening.',
    },
    investigatorNote: {
      'zh-CN': '双方确有当晚预约（E04-A），但预约回执本身并不能证明当晚实际所在位置。',
      'en-US':
        'A booking for that evening is documented (E04-A), yet a reservation alone cannot prove physical location.',
    },
    linkedEvidence: {
      itemId: 'E04-A',
      versionId: 'v1',
      label: {
        'zh-CN': '查阅晚餐预约回执（E04-A）',
        'en-US': 'Inspect Dinner Reservation (E04-A)',
      },
    },
  },
  {
    id: 'PI-RESERVATION-SCOPE',
    phase: 'initial',
    parentTopicId: 'PI-DINNER',
    statementVersionRef: 'v1',
    topicLabel: {
      'zh-CN': '追问：晚餐预约能否证明你整晚都在家',
      'en-US': 'Follow-up: Does the reservation prove you stayed home?',
    },
    playerQuestion: {
      'zh-CN': '餐厅回执只显示预约未取消。除了这份预约，有什么能证明你整晚没离开过家？',
      'en-US':
        'The restaurant receipt only shows an uncancelled booking. Beyond that, what confirms you stayed home all night?',
    },
    partnerReply: {
      'zh-CN':
        '“餐厅确实有我们的预约记录，我原本就在等 Alex 通知再出门。我一个人待在家里，总不会给自己留什么打卡记录。”',
      'en-US':
        '“The restaurant has our reservation on file—I was waiting for Alex’s text before heading out. When you are waiting alone at home, you don’t keep a timecard.”',
    },
    demeanorNote: {
      'zh-CN': '轻微停顿后以常理回应，未提供任何独立在场证明。',
      'en-US':
        'Brief pause before appealing to routine; offers no independent proof of physical presence.',
    },
    investigatorNote: {
      'zh-CN':
        '核验边界：E04-A 仅证明双方存在晚餐约定，不构成不在场证明，也无法独自推翻或证实位置陈述。',
      'en-US':
        'Evidentiary scope: E04-A proves only that a dinner plan existed—never physical whereabouts.',
    },
    linkedEvidence: {
      itemId: 'E04-A',
      versionId: 'v1',
      label: {
        'zh-CN': '核对预约证明限度（E04-A）',
        'en-US': 'Verify Reservation Scope (E04-A)',
      },
    },
  },
  {
    id: 'PI-WHEREABOUTS',
    phase: 'initial',
    statementVersionRef: 'v1',
    topicLabel: {
      'zh-CN': '询问当晚是否前往过 Veyl Systems',
      'en-US': 'Ask whether Robin went to Veyl Systems that night',
    },
    playerQuestion: {
      'zh-CN': '我需要记录明确答复：案发当晚，你有没有去过 Veyl Systems 办公楼？',
      'en-US':
        'For the formal record: did you go to the Veyl Systems office building at any point that evening?',
    },
    partnerReply: {
      'zh-CN':
        '“没有。我那天晚上一直待在家里等消息，根本没有去过 Veyl Systems。你可以按我的原话记进笔录。”',
      'en-US':
        '“No. I stayed home waiting all evening and never went to Veyl Systems. You can put that verbatim in the statement.”',
    },
    demeanorNote: {
      'zh-CN': '否认干脆而坚决；该陈述已完整归档为原始证词（E04-B v1）。',
      'en-US':
        'Immediate, unequivocal denial; logged verbatim as the original statement (E04-B v1).',
    },
    investigatorNote: {
      'zh-CN':
        '原始证词（v1）明确否认当晚到访公司；若客观时间日志与之冲突，可将 v1 固定至比对栏进行质证。',
      'en-US':
        'Original statement (v1) flatly denies visiting the office. Pin v1 in the comparison rail if objective logs contradict it.',
    },
    pinShortcut: {
      itemId: 'E04-B',
      versionId: 'v1',
      label: {
        'zh-CN': '固定原始证词（v1）用于比对',
        'en-US': 'Pin Original Statement (v1)',
      },
    },
  },
  {
    id: 'PI-LAST-CONTACT',
    phase: 'initial',
    parentTopicId: 'PI-WHEREABOUTS',
    statementVersionRef: 'v1',
    topicLabel: {
      'zh-CN': '追问：当晚与 Alex 最后一次联系的情况',
      'en-US': 'Follow-up: When did you last hear from Alex?',
    },
    playerQuestion: {
      'zh-CN': '如果 Alex 一直没有发消息说出发，你当时没有担心或试着联系吗？',
      'en-US':
        'When Alex never messaged to head out, didn’t you grow worried or try reaching out?',
    },
    partnerReply: {
      'zh-CN':
        '“Alex 加班忘记看手机是常有的事。我发过消息，没收到回复，以为只是临时在忙，所以还是留在家里等。”',
      'en-US':
        '“Alex losing track of time at the office happened often. I sent a message, got no reply, assumed work ran late, and stayed home waiting.”',
    },
    demeanorNote: {
      'zh-CN': '提到失去联系时眼神略微移开，但仍坚持未曾出门。',
      'en-US':
        'Glances away briefly when mentioning the unanswered message, yet maintains never leaving home.',
    },
    linkedEvidence: {
      itemId: 'E03-C',
      versionId: 'v1',
      label: {
        'zh-CN': '核对大楼电梯时间日志（E03-C）',
        'en-US': 'Check Elevator Clock Log (E03-C)',
      },
    },
  },
  {
    id: 'PI-SCENE-ATTIRE',
    phase: 'initial',
    statementVersionRef: 'v1',
    topicLabel: {
      'zh-CN': '询问现场记录到的反常穿着',
      'en-US': 'Ask about the unusual attire noted at the scene',
    },
    playerQuestion: {
      'zh-CN': '初勘卷宗提到现场留有与公开印象不符的穿着与妆容，你对此有了解吗？',
      'en-US':
        'Preliminary scene notes mention attire and makeup differing from Alex’s public image. Can you shed light on that?',
    },
    partnerReply: {
      'zh-CN':
        '“Alex 非常看重私人空间。请不要仅凭办公室里的第一印象，就急着编造什么争斗或羞辱的推测。”',
      'en-US':
        '“Alex valued privacy deeply. Please don’t leap from a first impression in that room to theories about a struggle or humiliation.”',
    },
    demeanorNote: {
      'zh-CN': '措辞突然收紧，回避进一步解释细节，未透露任何私人背景。',
      'en-US':
        'Tone tightens abruptly; deflects specifics without disclosing any private details.',
    },
    linkedEvidence: {
      itemId: 'E01-B',
      versionId: 'v1',
      label: {
        'zh-CN': '回看现场事实与初始假说（E01-B）',
        'en-US': 'Review Scene Facts & Hypotheses (E01-B)',
      },
    },
  },

  // --- Phase 2: Supplemental Inquiry unlocked ONLY after T01 working hypothesis ---
  {
    id: 'PI-T01-HABIT',
    phase: 't01_hypothesis',
    unlockCondition: { triggersResolved: ['T01'] },
    statementVersionRef: 'v1',
    topicLabel: {
      'zh-CN': '补充询问：核实电梯影像中的相同腕部习惯',
      'en-US': 'Supplemental Inquiry: The shared wrist gesture in CCTV',
    },
    playerQuestion: {
      'zh-CN':
        '我们比对了大楼电梯的历史监控关键帧与案发当晚连续录像。两位外观不同的来访者跨入轿厢时，都下意识抬起左腕轻触内侧——包括当晚未戴表的来访者。你对这个习惯怎么解释？',
      'en-US':
        'We compared the historical elevator CCTV keyframes with the incident-night continuous video. Both visitors lift their left wrist to touch the inner dial position on entering—even when no watch is worn that night. How do you explain that?',
    },
    partnerReply: {
      'zh-CN':
        '“……很多人都有抬手看表的习惯。一段角度模糊的走廊监控，加上一个碰巧相似的小动作，就能认定那晚去公司的人是我？这顶多只是你的猜测。”',
      'en-US':
        '“…Plenty of people check their wrist out of habit. A dim elevator angle and one similar gesture don’t prove I was in that building. That’s still just a guess.”',
    },
    demeanorNote: {
      'zh-CN': '听见“内侧表盘”时指尖在左腕停顿了一瞬，随即迅速收手，拒绝松口。',
      'en-US':
        'Fingers pause near the left wrist at the mention of the inner dial, then drop back; refuses to concede.',
    },
    investigatorNote: {
      'zh-CN':
        '当前仅建立了待验证的身份联系假说。单凭无意识习惯动作不能直接确认身份，仍须核查能够独立反映当晚行踪的客观记录。',
      'en-US':
        'This establishes a working identity-link hypothesis only. A single unconscious gesture cannot confirm identity without independent objective records of the evening.',
    },
    linkedEvidence: {
      itemId: 'E03-C',
      versionId: 'v1',
      label: {
        'zh-CN': '查阅校对电梯时间日志（E03-C）',
        'en-US': 'Inspect Calibrated Elevator Log (E03-C)',
      },
    },
    pinShortcut: {
      itemId: 'E04-B',
      versionId: 'v1',
      label: {
        'zh-CN': '固定原始证词（v1）以配合质证',
        'en-US': 'Pin Original Statement (v1) to Confront',
      },
    },
  },
  {
    id: 'PI-T01-PRESS',
    phase: 't01_hypothesis',
    parentTopicId: 'PI-T01-HABIT',
    unlockCondition: { triggersResolved: ['T01'] },
    statementVersionRef: 'v1',
    topicLabel: {
      'zh-CN': '继续追问：为何不明来访者恰好出现在报警前',
      'en-US': 'Press Further: Why appear right before the emergency call?',
    },
    playerQuestion: {
      'zh-CN':
        '如果那只是巧合，为什么那位来访者恰好在约 21:10 乘梯上楼，并在约 21:20 匿名报警前离开？',
      'en-US':
        'If that is mere coincidence, why did that visitor ride up around 21:10 and leave minutes before the ~21:20 anonymous call?',
    },
    partnerReply: {
      'zh-CN':
        '“如果你手里真有能推翻我证词的精确时间与楼层记录，就把记录和我的原始笔录摆在一起质证。靠动作相似就想让我承认没做过的事，我不会配合。”',
      'en-US':
        '“If you actually have a verified time and floor record that contradicts my statement, put it beside my original transcript and confront me formally. I won’t concede to guesswork.”',
    },
    demeanorNote: {
      'zh-CN': '正面要求拿出客观时间记录与原始证词对照；此时尚未承认到访或真实身份。',
      'en-US':
        'Directly demands objective timestamp corroboration against v1; neither arrival nor identity is admitted yet.',
    },
    investigatorNote: {
      'zh-CN':
        '伴侣仍坚持当晚未曾离开住所；须核查能够独立证明当晚实际行踪与时间的客观记录，并在比对工作区中检验陈述矛盾。',
      'en-US':
        'Robin still maintains never leaving home that evening. Review objective records that independently verify actual movement and timing to test the statement in the comparison rail.',
    },
    linkedEvidence: {
      itemId: 'E03-C',
      versionId: 'v1',
      label: {
        'zh-CN': '前往电梯时间日志（E03-C）',
        'en-US': 'Open Elevator Timestamp Log (E03-C)',
      },
    },
    pinShortcut: {
      itemId: 'E04-B',
      versionId: 'v1',
      label: {
        'zh-CN': '固定原始证词（v1）',
        'en-US': 'Pin Original Statement (v1)',
      },
    },
  },

  // --- Phase 3: Identity Reversal & Confrontation Aftermath (unlocked ONLY after T02) ---
  {
    id: 'PI-T02-VISIT',
    phase: 't02_reversal',
    unlockCondition: { triggersResolved: ['T02'] },
    statementVersionRef: 'v2',
    topicLabel: {
      'zh-CN': '质证后追问：21:10—21:17 的实际到访经过',
      'en-US': 'Post-Confrontation: What actually happened at 21:10–21:17?',
    },
    playerQuestion: {
      'zh-CN':
        '校对后的电梯日志记录了 21:10 上行、21:12 至 21:17 停留在 CTO 办公层。现在请你如实说明当晚的真实经过。',
      'en-US':
        'Calibrated elevator logs place an ascent at ~21:10 and a 21:12–21:17 stay on the CTO floor. Give me the truthful account of that evening.',
    },
    partnerReply: {
      'zh-CN':
        '“……是我。约好晚餐却一直联系不上 Alex，我放心不下才临时改变计划赶去公司。约 21:10 乘梯上楼，21:12 推开办公室门时，满地都是碎玻璃，Alex 倒在里面已经完全没有反应。我彻底慌了，几分钟后就在 21:17 匆忙离开，最初询问时也隐瞒了到访。”',
      'en-US':
        '“…It was me. When Alex stopped answering before dinner, I changed plans and rushed to the office. I rode up around 21:10, opened the door at 21:12, and found Alex unresponsive amid shattered glass. I panicked, left at 21:17, and hid the visit when first questioned.”',
    },
    demeanorNote: {
      'zh-CN':
        '防线松动，声音发紧；本段补充供述已作为 v2 独立归档，原始证词 v1 完整保留。',
      'en-US':
        'Composure breaks, voice unsteady; logged separately as v2 while preserving original statement v1 intact.',
    },
    investigatorNote: {
      'zh-CN':
        '第一发现人身份及隐瞒到访经过已获证词确认；但单凭到访与隐瞒不能直接等同于造成死亡，仍须继续查证死因。',
      'en-US':
        'First-finder identity and concealed visit are now acknowledged; presence and concealment alone do not prove causation of death.',
    },
    pinShortcut: {
      itemId: 'E04-B',
      versionId: 'v2',
      label: {
        'zh-CN': '固定补充证词（v2）',
        'en-US': 'Pin Supplemental Statement (v2)',
      },
    },
  },
  {
    id: 'PI-T02-IDENTITY',
    phase: 't02_reversal',
    unlockCondition: { triggersResolved: ['T02'] },
    statementVersionRef: 'v2',
    topicLabel: {
      'zh-CN': '质证后追问：为何隐瞒到访与电梯中的外观',
      'en-US': 'Post-Confrontation: Why conceal the visit and appearance?',
    },
    playerQuestion: {
      'zh-CN':
        '既然你是去寻找未赴约的伴侣，为什么不仅隐瞒了到访，当晚在电梯里呈现的外观也与公开档案截然不同？',
      'en-US':
        'If you went looking for your partner, why hide the visit—and why did your appearance in the elevator differ completely from public records?',
    },
    partnerReply: {
      'zh-CN':
        '“因为我们对外一直以相反的公开性别身份生活。Alex 是跨性别女性，我是跨性别男性。我太害怕如果我当场露面，警方和外界会把焦点全部转向我们的私人身份，把一场悲剧当成丑闻甚至直接扣上罪名，所以我选择了隐瞒。”',
      'en-US':
        '“Because publicly we lived under opposite gender roles. Alex is a transgender woman; I am a transgender man. I was terrified that stepping forward would turn a tragedy into scandal and instant suspicion over who we are, so I concealed my visit.”',
    },
    demeanorNote: {
      'zh-CN': '直视询问者，语气克制而沉重；Robin 的另一外观正式肖像已同步归档。',
      'en-US':
        'Meets your gaze steadily, voice heavy; Robin’s alternate-appearance official portrait is now filed.',
    },
    investigatorNote: {
      'zh-CN':
        '记录原则：性别认同、装扮与私人隐私不构成任何嫌疑或犯罪事实；现场穿着不再自动指向“刻意羞辱”假说。',
      'en-US':
        'Investigative boundary: gender identity, attire, and privacy do not imply wrongdoing; scene attire no longer supports the “deliberate humiliation” theory.',
    },
  },
  {
    id: 'PI-T02-APPEARANCE',
    phase: 't02_reversal',
    unlockCondition: { triggersResolved: ['T02'] },
    statementVersionRef: 'v2',
    topicLabel: {
      'zh-CN': '质证后追问：如何解释现场的穿着与妆容',
      'en-US': 'Post-Confrontation: Explain the attire and makeup at the scene',
    },
    playerQuestion: {
      'zh-CN':
        '那么现场发现的女性化穿着与妆容，以及你在电梯中的外观变化，都是如何形成的？',
      'en-US':
        'Then how do you account for the feminine attire and makeup found in the office, as well as the difference in your own appearance?',
    },
    partnerReply: {
      'zh-CN':
        '“办公室里的穿着和妆容，本来就是 Alex 私下里真实的装扮风格。至于我自己，那天出门前换回了私下习惯的穿着和短发造型——仅此而已。除此之外，我没有别的事可以补充。”',
      'en-US':
        '“The clothes and makeup in the office were simply how Alex dressed privately. As for me, I stepped out in my own private styling and wardrobe—nothing more. I have nothing else to add on appearances.”',
    },
    demeanorNote: {
      'zh-CN': '将全部外观差异严格归因于“装扮与造型”，话语在最后明显收住，不再多说。',
      'en-US':
        'Attributes every difference strictly to attire and styling, cutting the answer short with visible restraint.',
    },
    investigatorNote: {
      'zh-CN':
        '注意：v2 证词仅以“私下装扮”解释外观差异，并未回答法医检验记录（E02-B）中的未解征象与办公区技术记录（E05）中的异常。',
      'en-US':
        'Note: v2 explains appearance purely as attire, leaving unexplained forensic findings (E02-B) and office telemetry anomalies (E05) unaddressed.',
    },
    linkedEvidence: {
      itemId: 'E02-B',
      versionId: 'v1',
      label: {
        'zh-CN': '回看法医未解征象附件（E02-B）',
        'en-US': 'Review Unexplained Lab Addendum (E02-B)',
      },
    },
  },
  {
    id: 'PI-T02-UNRESOLVED',
    phase: 't02_reversal',
    parentTopicId: 'PI-T02-APPEARANCE',
    unlockCondition: { triggersResolved: ['T02'] },
    statementVersionRef: 'v2',
    topicLabel: {
      'zh-CN': '继续追问：发现现场时是否动过办公室里的物品',
      'en-US': 'Follow-up: Did you touch or alter anything in the office?',
    },
    playerQuestion: {
      'zh-CN': '从 21:12 到 21:17，你在办公室停留了大约五分钟。这期间你还做过什么？',
      'en-US':
        'You stayed on that floor from 21:12 to 21:17—roughly five minutes. What else happened inside the office during those minutes?',
    },
    partnerReply: {
      'zh-CN':
        '“我确认 Alex 没有反应后整个人都僵住了，满脑子只有恐慌，根本不知道该怎么办。等回过神来我已经退到门外乘电梯离开了。现在我能说的都在这份补充笔录里了。”',
      'en-US':
        '“Once I saw Alex wasn’t responding, I froze in panic and couldn’t think straight. By the time I pulled myself together, I was already stepping back into the elevator. Everything I can say right now is in this statement.”',
    },
    demeanorNote: {
      'zh-CN': '对五分钟内的具体细节含糊带过，拒绝继续展开；此阶段暂无更多口头供述。',
      'en-US':
        'Skims past the exact five-minute sequence and closes off further questioning at this stage.',
    },
    investigatorNote: {
      'zh-CN':
        '伴侣仍是待进一步核查的第一发现人。请转向已新开放的办公区监测与技术档案继续查证。',
      'en-US':
        'Robin remains the first finder pending independent verification. Continue into the newly opened office telemetry and corporate records.',
    },
    linkedEvidence: {
      itemId: 'E05-A',
      versionId: 'v1',
      label: {
        'zh-CN': '查阅办公区生理监测记录（E05-A）',
        'en-US': 'Inspect Office Telemetry (E05-A)',
      },
    },
  },

  // --- Phase 4: Final Supplemental Statement unlocked ONLY after T05 (E04-B@v3) ---
  {
    id: 'PI-T05-DRUG-CONFESSION',
    phase: 't05_final_statement',
    unlockCondition: { triggersResolved: ['T05'] },
    statementVersionRef: 'v3',
    topicLabel: {
      'zh-CN': '最终补充询问：承认隐瞒药物与发现时的真实状态',
      'en-US': 'Final Inquiry: Admitting the concealed agent & state upon discovery',
    },
    playerQuestion: {
      'zh-CN':
        '研究档案记录了 CF-RX-07 的死后性征转换效应。你在之前的证词中把一切归因于装扮，现在请你如实说明 21:12 进入办公室时究竟看到了什么、做过什么。',
      'en-US':
        'The research archive documents CF-RX-07’s post-mortem somatic effect. Your previous statement attributed everything to attire—tell me truthfully what you found and did inside the office after 21:12.',
    },
    partnerReply: {
      'zh-CN':
        '“……好，我全部承认。我 21:12 推开门时，Alex 倒在碎玻璃旁边已经没有呼吸，当时处于女性身体状态。我们一直共同保密并使用 CF-RX-07。极度恐慌下，我用了药物把 Alex 的身体外观恢复回公开身份的状态，然后匆忙离开，在约 21:20 匿名报了警。”',
      'en-US':
        '“…Fine, I’ll admit everything. When I opened the door at 21:12, Alex was already unresponsive amid the glass, in a female physical state. We had secretly shared CF-RX-07. In sheer panic, I used it to restore Alex’s public physical appearance, rushed out, and placed the anonymous call around 21:20.”',
    },
    demeanorNote: {
      'zh-CN':
        '声音彻底发颤，不再回避细节；本段最终供述已独立归档为 E04-B v3，v1 与 v2 历史笔录完整保留。',
      'en-US':
        'Voice breaks, composure fully gone; logged independently as E04-B v3 while preserving v1 and v2 intact.',
    },
    investigatorNote: {
      'zh-CN':
        '人物供述（非已证实死因）：Robin 承认隐瞒用药、改变死者身体外观及匿名报警，上述隐瞒与改变现场属不当行为（不作美化）。其“到场时 Alex 已去世”仅为单方自述，绝不能仅凭自述认定未造成死亡，须以独立法医死亡时间复核查证。',
      'en-US':
        'Witness testimony (NOT proven causation): Robin admits concealing drug use, altering the body’s physical appearance, and calling anonymously—improper scene conduct. The claim that Alex was already deceased upon arrival is self-reported only and must be verified through independent death-timing forensics.',
    },
    linkedEvidence: {
      itemId: 'E02-A',
      versionId: 'v2',
      label: {
        'zh-CN': '前往独立死亡时间复核（E02-A）',
        'en-US': 'Open Independent Death-Timing Review (E02-A)',
      },
    },
    pinShortcut: {
      itemId: 'E04-B',
      versionId: 'v3',
      label: {
        'zh-CN': '固定最终补充供述（v3）',
        'en-US': 'Pin Final Statement (v3)',
      },
    },
  },
  {
    id: 'PI-T05-PRESSURE',
    phase: 't05_final_statement',
    parentTopicId: 'PI-T05-DRUG-CONFESSION',
    unlockCondition: { triggersResolved: ['T05'] },
    statementVersionRef: 'v3',
    topicLabel: {
      'zh-CN': '延伸追问：为何冒险改变现场而不直接报警',
      'en-US': 'Follow-up: Why alter the scene instead of calling immediately?',
    },
    playerQuestion: {
      'zh-CN':
        '如果发现 Alex 时已经没有反应，为什么不立即亮明身份求助，反而动用未公开药物改变现场状态？',
      'en-US':
        'If Alex was already unresponsive when you arrived, why alter the scene with an undisclosed agent instead of calling for help openly?',
    },
    partnerReply: {
      'zh-CN':
        '“因为我彻底怕了。我出身的家族一直给我极大的继承与生育压力，我们共同使用药物、承担不可逆生育影响的事一旦曝光，不只是我和 Alex 的隐私会被撕碎，整个家族都会把我当成丑闻和罪人。我当时只想着替 Alex 守住最后的秘密……我知道隐瞒和改变现场都是错的。”',
      'en-US':
        '“Because I was terrified. My family has placed relentless inheritance and fertility pressure on me for years. If our shared drug use and irreversible fertility loss came out, both our private lives would be torn apart and turned into a scandal. All I could think of was protecting Alex’s secret… I know hiding my visit and altering the scene was wrong.”',
    },
    demeanorNote: {
      'zh-CN': '双手紧握，明确承认隐瞒与改变现场的错误，未替自身行为辩护为正当处置。',
      'en-US':
        'Hands clenched tightly; explicitly acknowledges that concealing the visit and altering the scene was wrong rather than defensible conduct.',
    },
    investigatorNote: {
      'zh-CN':
        '核验边界：恐惧、隐私顾虑与家庭继承/生育压力可解释其隐瞒与恐慌动机，但不将改变现场美化为正当处置；同时，性别认同与私人秘密绝不直接等同于犯罪嫌疑。',
      'en-US':
        'Verification boundary: fear, privacy concerns, and family inheritance/fertility pressure explain panic and concealment without excusing scene alteration; meanwhile, gender identity and personal secrets never equal suspicion of homicide.',
    },
  },
  {
    id: 'PI-T05-CAUSATION-BOUNDARY',
    phase: 't05_final_statement',
    parentTopicId: 'PI-T05-DRUG-CONFESSION',
    unlockCondition: { triggersResolved: ['T05'] },
    statementVersionRef: 'v3',
    topicLabel: {
      'zh-CN': '核查边界：单凭自述能否证明未造成死亡',
      'en-US': 'Verification Boundary: Can self-report alone rule out causation?',
    },
    playerQuestion: {
      'zh-CN':
        '你之前两度隐瞒了关键事实。现在你说自己到达时 Alex 已经去世，除了你自己的说法，有什么客观依据可供核查？',
      'en-US':
        'You withheld key facts twice before. Now you say Alex was already dead when you arrived—beyond your own word, what objective basis can be verified?',
    },
    partnerReply: {
      'zh-CN':
        '“我知道我撒过两次谎，你们不可能只听我一面之词。去查法医的独立死亡时间复核，去对照电梯进出时间——我真的没有伤害 Alex，我赶到的时候一切已经发生了。”',
      'en-US':
        '“I know I lied twice and you can’t just take my word for it. Check the independent forensic death-time review against the calibrated elevator logs—I didn’t hurt Alex. Everything had already happened before I got there.”',
    },
    demeanorNote: {
      'zh-CN': '主动要求以法医复核和客观时间记录查证，态度与此前回避截然不同。',
      'en-US':
        'Directly points to independent forensic and timestamp verification, a sharp departure from earlier evasion.',
    },
    investigatorNote: {
      'zh-CN':
        '三类问题必须严格分别查证：1) 身份与用药事实（已由研究档案与检验互证）；2) 隐瞒到访与改变现场（已由供述与监控核实）；3) 实际死亡时刻与真正死因（严禁仅凭伴侣自述下结论，须通过独立法医死亡时间复核及后续客观记录交叉印证）。',
      'en-US':
        'Three issues must be verified separately: (1) identity and drug use (corroborated across research and lab files); (2) concealing the visit and altering the scene (admitted and logged); (3) actual time and cause of death (must rest on independent forensic death-timing review and objective records, never witness self-report alone).',
    },
    linkedEvidence: {
      itemId: 'E02-A',
      versionId: 'v2',
      label: {
        'zh-CN': '前往死亡时间复核入口（E02-A）',
        'en-US': 'Open Death-Timing Review Entry (E02-A)',
      },
    },
  },
];
