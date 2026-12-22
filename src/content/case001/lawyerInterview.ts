import type {
  EvidenceItemId,
  EvidenceVersionId,
  UnlockCondition,
} from '../caseSchema.ts';
import type { LocalizedText } from '../../modules/i18n/types.ts';

export type LawyerInterviewPhase = 'initial' | 't06_disclosure';

export type LawyerInterviewTopicId =
  | 'LI-RETAINER'
  | 'LI-CONTACTS'
  | 'LI-CONTACTS-OFFSITE'
  | 'LI-PLANS'
  | 'LI-UNRESOLVED-GAPS'
  | 'LI-T06-PAST-CASE'
  | 'LI-T06-DISCLOSURE'
  | 'LI-T06-COMPANY-STAKE'
  | 'LI-T06-BOUNDARY';

export interface LawyerInterviewLinkedEvidence {
  readonly itemId: EvidenceItemId;
  readonly versionId?: EvidenceVersionId;
  readonly label: LocalizedText;
}

export interface LawyerInterviewPinShortcut {
  readonly itemId: 'E07-B';
  readonly versionId: 'v1' | 'v2';
  readonly label: LocalizedText;
}

export interface LawyerInterviewNode {
  readonly id: LawyerInterviewTopicId;
  readonly phase: LawyerInterviewPhase;
  readonly parentTopicId?: LawyerInterviewTopicId;
  readonly unlockCondition?: UnlockCondition;
  readonly statementVersionRef: 'v1' | 'v2';
  readonly topicLabel: LocalizedText;
  readonly playerQuestion: LocalizedText;
  readonly lawyerReply: LocalizedText;
  readonly demeanorNote: LocalizedText;
  readonly investigatorNote?: LocalizedText;
  readonly linkedEvidence?: LawyerInterviewLinkedEvidence;
  readonly pinShortcut?: LawyerInterviewPinShortcut;
}

export const INITIAL_LAWYER_INTERVIEW_TOPIC_ID: LawyerInterviewTopicId = 'LI-RETAINER';

/**
 * Deterministic, fixed-script branching interview tree for E07-B (Elliot Shaw).
 * Zero runtime AI calls and zero free-text interrogation inputs.
 *
 * Epistemic & anti-spoiler boundaries (Task 10):
 * - Initial topics verify the attorney-client relationship, question frequent CEO
 *   contacts, probe awareness of departure/draft-will plans, and leave clear
 *   unresolved doubts without leaking the past wrongful-conviction bond or leak admission.
 * - Supplemental disclosure unlocks ONLY after formal T06 resolves (E07-A + E08-B).
 * - Strictly excludes deprecated storylines (CEO Daniel & Claire share a genuine marriage).
 * - Strictly withholds Task 11/12 facts (CEO confession, hazardous request, device logs,
 *   or actual cause of death).
 */
export const CASE_001_LAWYER_INTERVIEW_NODES: readonly LawyerInterviewNode[] = [
  // --- Phase 1: Initial Inquiry (E07-B@v1, available once E07-B unlocks after T02) ---
  {
    id: 'LI-RETAINER',
    phase: 'initial',
    statementVersionRef: 'v1',
    topicLabel: {
      'zh-CN': '核实你与 Alex Morgan 的委托关系',
      'en-US': 'Verify your attorney-client retainer with Alex Morgan',
    },
    playerQuestion: {
      'zh-CN':
        '请先明确你与死者 Alex Morgan 以及 Veyl Systems 之间的法律执业关系。你目前是以哪一方的身份介入相关事务？',
      'en-US':
        'Clarify your legal relationship with Alex Morgan and Veyl Systems. Whose interests did you represent in recent matters?',
    },
    lawyerReply: {
      'zh-CN':
        '“早年 Veyl Systems 刚创立时，我曾协助处理过公司初期法务和基础协议；但这几年我的正式委托人是 Alex Morgan 个人，主要负责其个人资产、核心技术权益与遗嘱类文件咨询。”',
      'en-US':
        '“In Veyl Systems’ early days I handled founding legal work and baseline agreements. In recent years, however, my formal retainer has been strictly with Alex Morgan personally—covering personal holdings, core technical rights, and estate documents.”',
    },
    demeanorNote: {
      'zh-CN': '坐姿笔直，措辞严谨，刻意把“早期公司法务”与“现行私人律师”划分得十分清楚。',
      'en-US':
        'Posture composed, phrasing precise; draws a sharp formal line between former company counsel and current personal representation.',
    },
    investigatorNote: {
      'zh-CN':
        'Elliot 同时熟悉公司早年核心权益架构，又掌握 Alex 私人法律事务的动向；这一双重背景须结合其对外往来记录核查。',
      'en-US':
        'Elliot knows both the founding corporate IP structure and Alex’s private legal plans—a dual vantage point worth checking against outside contacts.',
    },
    linkedEvidence: {
      itemId: 'E08-A',
      versionId: 'v1',
      label: {
        'zh-CN': '查阅现行核心技术权益与遗嘱（E08-A）',
        'en-US': 'Inspect Active IP & Will Terms (E08-A)',
      },
    },
  },
  {
    id: 'LI-CONTACTS',
    phase: 'initial',
    statementVersionRef: 'v1',
    topicLabel: {
      'zh-CN': '询问近期频繁私下接触 CEO Daniel Reed 的原因',
      'en-US': 'Ask why you frequently contacted CEO Daniel Reed privately',
    },
    playerQuestion: {
      'zh-CN':
        '既然你是 Alex 的私人律师，为什么在案发前一个月内，你与 CEO Daniel Reed 有多达 6 次私人通话和 2 次非工作地点会面？',
      'en-US':
        'If you represent Alex personally, why do records show 6 private calls and 2 off-site meetings with CEO Daniel Reed in the month before the incident?',
    },
    lawyerReply: {
      'zh-CN':
        '“我以前担任过公司早期法务，和 Daniel 相识多年。偶尔联络只是核对旧协议和历史归档条款的常规法务沟通，谈不上什么特别需要说明的事情。”',
      'en-US':
        '“I served as early counsel to the company and have known Daniel for years. Checking in occasionally was routine follow-up on legacy agreements and archival clauses—nothing unusual to report.”',
    },
    demeanorNote: {
      'zh-CN': '语气平缓而克制，轻描淡写地将高频私下接触归结为“旧协议常规沟通”。',
      'en-US':
        'Calm, measured delivery; minimizes frequent private contact as routine coordination over legacy contracts.',
    },
    investigatorNote: {
      'zh-CN':
        '初次说明（v1）完全否认存在泄密或异常沟通；需将此口头解释与通讯及访客登记明细（E07-A）的时间分布逐项核对。',
      'en-US':
        'Initial statement (v1) denies any improper disclosure; test this explanation against the timing pattern in the contact log (E07-A).',
    },
    linkedEvidence: {
      itemId: 'E07-A',
      versionId: 'v1',
      label: {
        'zh-CN': '核对私下接触明细档案（E07-A）',
        'en-US': 'Inspect Private Contact Log (E07-A)',
      },
    },
    pinShortcut: {
      itemId: 'E07-B',
      versionId: 'v1',
      label: {
        'zh-CN': '固定律师初次说明（v1）',
        'en-US': 'Pin Initial Statement (v1)',
      },
    },
  },
  {
    id: 'LI-CONTACTS-OFFSITE',
    phase: 'initial',
    parentTopicId: 'LI-CONTACTS',
    statementVersionRef: 'v1',
    topicLabel: {
      'zh-CN': '追问：为何所有往来均未录入常规法务系统',
      'en-US': 'Follow-up: Why did none of those contacts enter legal logs?',
    },
    playerQuestion: {
      'zh-CN':
        '如果只是核对公司旧协议，为什么这 8 次联系既没有走 Veyl Systems 常规法务登记，又刻意选在私人线路和非工作地点见面？',
      'en-US':
        'If those were routine legacy-contract checks, why did all 8 contacts bypass Veyl Systems’ standard legal log in favor of private lines and off-site venues?',
    },
    lawyerReply: {
      'zh-CN':
        '“老熟人之间吃顿便饭、通个私人电话顺带问两句早年条文，没必要每件小事都开正式法务工单。接触次数多不代表我在替谁监视谁，请不要把私人交情直接当成合谋。”',
      'en-US':
        '“Old colleagues sharing a quiet meal or a private call while mentioning old clauses doesn’t require a formal billing ticket every time. Frequent contact does not mean surveillance or conspiracy.”',
    },
    demeanorNote: {
      'zh-CN': '在听到“非工作地点”时眉峰微微收紧，仍以“老熟人交情”回避具体会面议题。',
      'en-US':
        'Brow tightens slightly at “off-site venues,” yet continues deflecting concrete topics as personal familiarity.',
    },
    investigatorNote: {
      'zh-CN':
        '尚存明显疑点：Elliot 未能解释为何高频私人联络恰好集中在案发前一个月，也未说明具体核对了哪一份“旧协议”。同时须记住：频繁接触本身不等于参与谋杀。',
      'en-US':
        'Unresolved doubt: Elliot names no specific legacy contract and cannot explain the dense cluster of off-the-record contacts. Still, frequent contact alone never proves homicide.',
    },
    linkedEvidence: {
      itemId: 'E07-A',
      versionId: 'v1',
      label: {
        'zh-CN': '查看通话与会面时间线（E07-A）',
        'en-US': 'Review Contact Timeline (E07-A)',
      },
    },
  },
  {
    id: 'LI-PLANS',
    phase: 'initial',
    statementVersionRef: 'v1',
    topicLabel: {
      'zh-CN': '核实你对 Alex 离职及遗嘱修改计划的了解程度',
      'en-US': 'Check what you knew about Alex’s departure and will revision',
    },
    playerQuestion: {
      'zh-CN':
        '我们在私人文件中发现了 Alex 计划离职独立创业并修改遗嘱的草稿。作为经办律师，你对这项计划了解到什么程度？',
      'en-US':
        'Private records show Alex was preparing to resign, start an independent venture, and revise the will. As drafting counsel, how much did you know?',
    },
    lawyerReply: {
      'zh-CN':
        '“出于律师职业保密义务，我不能随意公开委托人尚未落定的私人咨询细节。我只能客观确认一点：在正式签署并完成见证公证前，任何修改草案都不具备法律效力，案发时仍然生效的是既有遗嘱。”',
      'en-US':
        '“Attorney-client privilege limits how freely I can discuss unfinished client consultations. I can confirm one objective fact: until formally signed and executed, a draft carries zero legal force—the existing will remained active.”',
    },
    demeanorNote: {
      'zh-CN':
        '迅速将话题引向“草案尚未生效”的法律界定，刻意避开“是否向第三方提起过该计划”。',
      'en-US':
        'Steers quickly toward the unenacted legal status of the draft while sidestepping whether he disclosed the plans to anyone.',
    },
    investigatorNote: {
      'zh-CN':
        '法律效力界定属实（草案确未生效），但 Elliot 始终未正面回答自己是否向 Daniel 提起过 Alex 的离职与改遗嘱动向。',
      'en-US':
        'The legal distinction is accurate (the draft was indeed unenacted), yet Elliot avoids answering whether he tipped off Daniel about Alex’s plans.',
    },
    linkedEvidence: {
      itemId: 'E08-B',
      versionId: 'v1',
      label: {
        'zh-CN': '查阅未生效遗嘱草案与创业计划（E08-B）',
        'en-US': 'Inspect Unenacted Draft Will & Plan (E08-B)',
      },
    },
  },
  {
    id: 'LI-UNRESOLVED-GAPS',
    phase: 'initial',
    parentTopicId: 'LI-PLANS',
    statementVersionRef: 'v1',
    topicLabel: {
      'zh-CN': '追问：私下往来时段为何与草案筹备期高度重合',
      'en-US': 'Follow-up: Why do private contacts align with the draft window?',
    },
    playerQuestion: {
      'zh-CN':
        '你一边替 Alex 起草涉及公司核心技术归属的新遗嘱草案，一边在同一时期频频私下联系 Daniel。这种时间重合该如何解释？',
      'en-US':
        'While drafting a new will redirecting core technical rights away from Veyl Systems, you repeatedly met and called Daniel in the same window. How do you explain that overlap?',
    },
    lawyerReply: {
      'zh-CN':
        '“时间相近就是巧合。如果你们要指控我违背职业操守向 Daniel 透露委托人计划，就请拿出能把往来记录与草案节点明确对照起来的依据，而不是在这里反复试探我。”',
      'en-US':
        '“Proximity on a calendar is coincidence. If you mean to accuse me of breaching confidentiality to tip off Daniel, put the overlapping records side by side and confront me formally instead of fishing.”',
    },
    demeanorNote: {
      'zh-CN':
        '双手合拢搁在桌面，停止进一步配合；此刻仍未承认泄密，也未解释与 Daniel 的私人渊源。',
      'en-US':
        'Clasps hands flat on the desk and shuts down further comment; neither the leak nor his personal bond with Daniel is admitted yet.',
    },
    investigatorNote: {
      'zh-CN':
        '核心疑点尚未解开：Elliot 坚持时间重合只是巧合。请结合时间与利益线索在推理比对栏中进一步核验，检验其说辞是否成立。',
      'en-US':
        'Key doubt remains unresolved: Elliot dismisses the overlap as coincidence. Cross-check the relevant timing and corporate-interest records in the comparison rail.',
    },
    linkedEvidence: {
      itemId: 'E07-A',
      versionId: 'v1',
      label: {
        'zh-CN': '回看私下接触时间明细（E07-A）',
        'en-US': 'Review Contact Timeline Details (E07-A)',
      },
    },
  },

  // --- Phase 2: Supplemental Disclosure (E07-B@v2, unlocked ONLY after T06 resolves) ---
  {
    id: 'LI-T06-PAST-CASE',
    phase: 't06_disclosure',
    unlockCondition: { triggersResolved: ['T06'] },
    statementVersionRef: 'v2',
    topicLabel: {
      'zh-CN': '补充供述：承认旧冤案过失与 Daniel 的报恩渊源',
      'en-US': 'Supplemental Disclosure: The past wrongful conviction & gratitude',
    },
    playerQuestion: {
      'zh-CN':
        '通讯与非工作地点会面的日期和 Alex 筹备离职及遗嘱草案的节点逐一吻合。你现在还坚持那只是“核对旧协议”吗？你和 Daniel 之间究竟有什么隐情？',
      'en-US':
        'Every private call and off-site meeting tracks the milestones of Alex’s departure and draft will. Still calling that routine follow-up? What really binds you to Daniel?',
    },
    lawyerReply: {
      'zh-CN':
        '“……好吧，我不再隐瞒。多年前我经手过一桩刑事辩护案，因为我的重大执业过失，导致一名无辜者被错误判处入狱。后来是 Daniel 动用资源陪我重新查证、推动冤案得到纠正，也替我压下丑闻保住了执业声誉和律师生涯。我欠他一份一辈子都还不清的人情。”',
      'en-US':
        '“…All right. I won’t hide it anymore. Years ago, a grave negligent error of mine in a case sent an innocent person to prison. Daniel stepped in with resources to help overturn the wrongful conviction and quietly shielded my professional reputation and career. I owed him a debt I could never repay.”',
    },
    demeanorNote: {
      'zh-CN':
        '长时间沉默后摘下眼镜，神色明显垮塌；本段补充供述已独立归档为 E07-B v2，初次说明 v1 完整保留。',
      'en-US':
        'Long silence before removing his glasses, composure broken; logged independently as E07-B v2 while keeping v1 intact.',
    },
    investigatorNote: {
      'zh-CN':
        '人物供述：揭示 Elliot 与 Daniel 之间并非单纯前同事关系，而是源于旧冤案纠错后的深重感激与私人信任。注意：私人报恩不代表双方合谋伤害。',
      'en-US':
        'Witness testimony: explains the private trust bond rooted in correcting a past wrongful conviction. Personal gratitude explains disclosure—not conspiracy to kill.',
    },
    pinShortcut: {
      itemId: 'E07-B',
      versionId: 'v2',
      label: {
        'zh-CN': '固定律师补充供述（v2）',
        'en-US': 'Pin Supplemental Statement (v2)',
      },
    },
  },
  {
    id: 'LI-T06-DISCLOSURE',
    phase: 't06_disclosure',
    unlockCondition: { triggersResolved: ['T06'] },
    statementVersionRef: 'v2',
    topicLabel: {
      'zh-CN': '补充供述：向 Daniel 泄露离职与改遗嘱计划的经过',
      'en-US': 'Supplemental Disclosure: Tipping Daniel off about Alex’s plans',
    },
    playerQuestion: {
      'zh-CN':
        '所以你在那些未登记的通话和会面里，究竟向 Daniel 透露了什么？你为什么要违背对 Alex 的保密义务？',
      'en-US':
        'So what exactly did you pass to Daniel during those off-the-record calls and meetings—and why breach confidentiality against your own client?',
    },
    lawyerReply: {
      'zh-CN':
        '“我私下告诉 Daniel，Alex 正在准备下一季度离职独立创业，并且委托我起草了新的遗嘱修改草案，打算把原本在身故后归属 Veyl Systems 的核心技术权益移出公司。一方面我出于对 Daniel 的感激不忍看他蒙在鼓里，另一方面我也真心担心 Alex 骤然抽离技术会拖垮整家公司、连累几十名员工和长期合作方——我原本只希望他们坐下来谈妥一个体面的商业方案。”',
      'en-US':
        '“I privately told Daniel that Alex was preparing to resign next quarter to launch a rival venture and had asked me to draft a revised will moving core technical rights away from Veyl Systems. Partly out of gratitude to Daniel, and partly out of real fear that a sudden exit would collapse the company and hurt its staff and partners—I genuinely hoped they would negotiate a business compromise.”',
    },
    demeanorNote: {
      'zh-CN': '语速加快，反复强调“促成商业协商”的初衷，承认违背职业保密义务的过错。',
      'en-US':
        'Speech quickens as he stresses wanting a commercial compromise, openly admitting the breach of client confidentiality.',
    },
    investigatorNote: {
      'zh-CN':
        '已核实关键链条：Elliot 确实违背保密义务，提前将 Alex 离职创业及尚未生效的遗嘱修改草案告知了 Daniel。',
      'en-US':
        'Key link established: Elliot breached confidentiality by warning Daniel in advance about Alex’s departure and the unenacted draft will.',
    },
    linkedEvidence: {
      itemId: 'E08-B',
      versionId: 'v1',
      label: {
        'zh-CN': '对照未生效草案内容（E08-B）',
        'en-US': 'Cross-Check Draft Terms (E08-B)',
      },
    },
  },
  {
    id: 'LI-T06-COMPANY-STAKE',
    phase: 't06_disclosure',
    parentTopicId: 'LI-T06-DISCLOSURE',
    unlockCondition: { triggersResolved: ['T06'] },
    statementVersionRef: 'v2',
    topicLabel: {
      'zh-CN': '追问：为何这份消息对 Daniel 如此致命关键',
      'en-US': 'Follow-up: Why was this tip so critical to Daniel?',
    },
    playerQuestion: {
      'zh-CN':
        '你比任何人都清楚公司的法律架构。从商业和权益角度看，你递过去的这条消息为什么对 Daniel 至关重要？',
      'en-US':
        'You know the legal structure better than anyone. From a corporate-rights standpoint, why was your tip so urgent for Daniel?',
    },
    lawyerReply: {
      'zh-CN':
        '“因为 Veyl Systems 的全部产品线和商业合作都绑在 Alex 个人掌握的核心技术权益上。按照现行有效遗嘱，如果 Alex 在修改完成前身故，核心权益会归属公司；可一旦新草案正式签署生效、Alex 带着核心技术离职另起炉灶，Daniel 辛苦经营的公司就失去了立足根基。听到这个消息时，他的脸色一下子就沉下来了。”',
      'en-US':
        '“Because Veyl Systems’ entire product line and partnerships rest on core IP held personally by Alex. Under the active will, if Alex dies before amending it, those rights transfer to the company; once the new draft is signed and Alex leaves to build a competitor, Daniel’s business loses its foundation. His expression went cold the moment I told him.”',
    },
    demeanorNote: {
      'zh-CN': '提到 Daniel 听闻消息时的反应时声音低沉，显露出事后的懊悔。',
      'en-US':
        'Voice drops when recalling Daniel’s reaction, revealing belated regret over what he set in motion.',
    },
    investigatorNote: {
      'zh-CN':
        '由此清晰勾勒出 CEO 的商业动机基础：现行有效条款（E08-A）与未生效草案（E08-B）之间存在决定公司存亡的利益冲突。但切记：拥有商业动机不等于实际造成死亡。',
      'en-US':
        'Clarifies the CEO’s commercial motive: a company-defining stake separates the active will (E08-A) from the unenacted draft (E08-B). Remember: commercial motive alone never proves causation of death.',
    },
    linkedEvidence: {
      itemId: 'E08-A',
      versionId: 'v1',
      label: {
        'zh-CN': '对照现行有效遗嘱与权益（E08-A）',
        'en-US': 'Compare Active Will & IP Rights (E08-A)',
      },
    },
  },
  {
    id: 'LI-T06-BOUNDARY',
    phase: 't06_disclosure',
    unlockCondition: { triggersResolved: ['T06'] },
    statementVersionRef: 'v2',
    topicLabel: {
      'zh-CN': '核查知情边界：你是否知晓 Daniel 有任何伤害意图',
      'en-US': 'Knowledge Boundary: Did you know of any intent to harm Alex?',
    },
    playerQuestion: {
      'zh-CN':
        '你提前告知了 Daniel 草案尚未签署的窗口期。你是否知道 Daniel 会采取极端手段，或者你本人是否参与了针对 Alex 的任何计划？',
      'en-US':
        'You warned Daniel while the draft was still unsigned. Did you know he might resort to extreme action, or participate in any plan against Alex?',
    },
    lawyerReply: {
      'zh-CN':
        '“绝对没有！我发誓我完全不知道 Daniel 会有伤害 Alex 的念头。我当时只当这是一场迟早要上谈判桌的商业危机，以为提醒他就能促使两位创始人把股权和技术授权重新谈拢。违背保密义务是我一生的污点，我愿意承担执业责任，但我绝没有合谋伤害 Alex。”',
      'en-US':
        '“Never! I swear I had zero idea Daniel intended any harm to Alex. I treated it strictly as a business crisis headed for the bargaining table and thought warning him would push both founders to renegotiate equity and licensing. Breaching privilege is a stain I will answer for professionally, but I never conspired to harm Alex.”',
    },
    demeanorNote: {
      'zh-CN': '情绪激动但口径前后一致；未表现出对案发当晚办公区具体经过的知情迹象。',
      'en-US':
        'Visibly shaken yet consistent; shows no sign of knowing specific incident-night office events.',
    },
    investigatorNote: {
      'zh-CN':
        '知情与责任边界：1) Elliot 存在不当泄密事实，应按其行为如实记录；2) 现有材料不支持其知晓任何犯罪意图或参与致死行为；3) 商业动机线仅证明利益冲突存在，绝不能仅凭泄密或动机直接认定造成死亡。',
      'en-US':
        'Boundary of conduct: (1) improper disclosure by Elliot is established; (2) no record supports awareness of criminal intent or participation in causing death; (3) commercial motive establishes conflict only—never causation of death.',
    },
  },
];
