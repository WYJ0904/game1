import type { EvidenceItemId } from '@/content';
import type { LocalizedText } from '@/modules/i18n/types';
import { SCENE_HOTSPOTS, SCENE_SORT_STATEMENTS } from '@/modules/firstHalf/sceneData';

export { SCENE_HOTSPOTS, SCENE_SORT_STATEMENTS };

export const OPENING_BEATS: readonly {
  readonly index: string;
  readonly kicker: LocalizedText;
  readonly title: LocalizedText;
  readonly body: LocalizedText;
}[] = [
  {
    index: '01',
    kicker: { 'zh-CN': '深夜 · 接警摘要', 'en-US': 'LATE NIGHT · DISPATCH BRIEF' },
    title: {
      'zh-CN': '嫌疑人认罪了。证据似乎也全都吻合。',
      'en-US': 'A confession arrived. Every record seemed to fit.',
    },
    body: {
      'zh-CN':
        'Veyl Systems 联合创始人兼 CTO Alex Morgan（公开身份：男性，38 岁）被发现死于 5 层办公室碎玻璃旁。你会就此结案吗？',
      'en-US':
        'Alex Morgan (publicly male, 38, Veyl Systems CTO) was found dead beside shattered smart glass on floor 5. Would you close the file here?',
    },
  },
  {
    index: '02',
    kicker: {
      'zh-CN': '调查委托 · 独立复核',
      'en-US': 'COMMISSION · INDEPENDENT REVIEW',
    },
    title: {
      'zh-CN': '你接手的不是谜题，是一份等待核验的卷宗。',
      'en-US': 'This is not a puzzle box—it is a record awaiting verification.',
    },
    body: {
      'zh-CN':
        '先区分客观事实与警方推测，再核查监控关键帧、人物证词、生理监测与底层系统审计。所有结论都必须绑定具体版本证据。',
      'en-US':
        'Separate objective facts from police theories, then verify CCTV keyframes, testimony, telemetry, and system audits. Every conclusion requires exact record editions.',
    },
  },
];

export type TelemetryCpId = 'CP-2040' | 'CP-2043' | 'CP-2047' | 'CP-2052';

export interface TelemetryPointSpec {
  readonly id: TelemetryCpId;
  readonly time: string;
  readonly normX: number;
  readonly normY: number;
  readonly isAnomaly?: boolean;
  readonly isDropout?: boolean;
  readonly label: LocalizedText;
  readonly note: LocalizedText;
}

export const TELEMETRY_POINTS: readonly TelemetryPointSpec[] = [
  {
    id: 'CP-2040',
    time: '20:40',
    normX: 0.08,
    normY: 0.68,
    label: { 'zh-CN': '20:40 · 静息基线', 'en-US': '20:40 · Baseline' },
    note: {
      'zh-CN': '对象位于 CTO 办公区内，监测链路平稳正常。',
      'en-US': 'Subject inside CTO office; telemetry links stable.',
    },
  },
  {
    id: 'CP-2043',
    time: '20:43',
    normX: 0.34,
    normY: 0.62,
    label: { 'zh-CN': '20:43 · 轻度波动', 'en-US': '20:43 · Mild drift' },
    note: {
      'zh-CN': '指标刚出现小幅偏离，尚未越过异常阈值。',
      'en-US': 'Minor upward drift before threshold breach.',
    },
  },
  {
    id: 'CP-2047',
    time: '20:47',
    normX: 0.62,
    normY: 0.2,
    isAnomaly: true,
    label: { 'zh-CN': '20:47 · 骤升异常', 'en-US': '20:47 · Abrupt surge' },
    note: {
      'zh-CN':
        '心率与体表出汗急剧飙升，远超常态基线。传感器本身不证明搏斗，但与未解实验室征象共同指向隐藏研究档案。',
      'en-US':
        'Sharp heart-rate and perspiration spike far above baseline. Together with E02-B lab anomalies, points to an undisclosed research record.',
    },
  },
  {
    id: 'CP-2052',
    time: '20:52+',
    normX: 0.92,
    normY: 0.85,
    isDropout: true,
    label: { 'zh-CN': '20:52+ · 信号失联', 'en-US': '20:52+ · Signal loss' },
    note: {
      'zh-CN':
        '边界提示：信号中断仅证明链路断开，不能当作死亡瞬间。死亡时间须以法医独立区间（20:52—21:00）为准。',
      'en-US':
        'Boundary: signal loss proves disconnection only—never instant time of death.',
    },
  },
];

export const MEDICAL_RULES: readonly {
  readonly id: 'rule-01' | 'rule-02' | 'rule-03' | 'rule-05';
  readonly index: string;
  readonly title: LocalizedText;
  readonly body: LocalizedText;
}[] = [
  {
    id: 'rule-01',
    index: '01',
    title: {
      'zh-CN': '性征持续转换直至再次使用',
      'en-US': 'Persistent shift until reuse',
    },
    body: {
      'zh-CN': '说明外部身体性征为何保持变化，不能独自解释既往生育能力受损的医学征象。',
      'en-US': 'Explains persistent somatic state, not fertility lab indicators.',
    },
  },
  {
    id: 'rule-02',
    index: '02',
    title: {
      'zh-CN': '反复使用导致不可逆生育能力损失',
      'en-US': 'Irreversible fertility loss from repeated use',
    },
    body: {
      'zh-CN': '即使转回原性征也无法恢复；与 E02-B 未解释的生殖系统征象直接吻合。',
      'en-US':
        'Irreversible even after shifting back; directly matches E02-B lab findings.',
    },
  },
  {
    id: 'rule-03',
    index: '03',
    title: {
      'zh-CN': '活体使用引发生理监测异常与出汗',
      'en-US': 'Live monitoring spike & heavy perspiration',
    },
    body: {
      'zh-CN': '解释的是 20:47 的传感器飙升，而非 E02-B 中标注的生殖系统征象。',
      'en-US': 'Explains the 20:47 sensor spike, not the reproductive lab addendum.',
    },
  },
  {
    id: 'rule-05',
    index: '05',
    title: {
      'zh-CN': '药物自身不是本案直接死因',
      'en-US': 'Not the direct cause of death',
    },
    body: {
      'zh-CN': '界定死因排除边界，并非 E02-B 检验异常的直接对应条项。',
      'en-US': 'States the causal boundary, not the matching lab mechanism.',
    },
  },
];

export const ROBIN_PRESENT_CARDS: readonly {
  readonly itemId: EvidenceItemId;
  readonly code: string;
  readonly title: LocalizedText;
  readonly keyFact: LocalizedText;
  readonly requiresLogSync?: boolean;
  readonly requiresItem?: EvidenceItemId;
}[] = [
  {
    itemId: 'E01-A',
    code: 'E01-A',
    title: { 'zh-CN': '接警记录摘要', 'en-US': 'Dispatch Intake' },
    keyFact: { 'zh-CN': '匿名报警约 21:20', 'en-US': 'Anonymous call ~21:20' },
  },
  {
    itemId: 'E04-A',
    code: 'E04-A',
    title: { 'zh-CN': '晚餐预约回执', 'en-US': 'Dinner Reservation' },
    keyFact: { 'zh-CN': '仅证明有约，不证明位置', 'en-US': 'Booking only, no location' },
  },
  {
    itemId: 'E03-A',
    code: 'E03-A',
    title: { 'zh-CN': '电梯监控关键帧', 'en-US': 'Elevator CCTV Keyframes' },
    keyFact: { 'zh-CN': '相似腕部动作（待核假说）', 'en-US': 'Similar wrist habit' },
  },
  {
    itemId: 'E03-C',
    code: 'E03-C',
    title: { 'zh-CN': '电梯校对时间日志', 'en-US': 'Calibrated Elevator Log' },
    keyFact: {
      'zh-CN': '21:10 上行 · 21:12—21:17 停留 5F',
      'en-US': '21:10 up · 5F stay',
    },
    requiresLogSync: true,
  },
  {
    itemId: 'E06-C',
    code: 'E06-C',
    title: { 'zh-CN': 'CF-RX-07 死后效应条项', 'en-US': 'CF-RX-07 Post-Mortem' },
    keyFact: { 'zh-CN': '死后仍可改变部分性征', 'en-US': 'Limited post-mortem shift' },
    requiresItem: 'E06-C',
  },
];

export const LAWYER_CONTACTS: readonly {
  readonly id: string;
  readonly day: string;
  readonly time: string;
  readonly overlapsDraft: boolean;
  readonly summary: LocalizedText;
  readonly milestone: LocalizedText;
}[] = [
  {
    id: 'LC-01',
    day: '-26 天',
    time: '19:42',
    overlapsDraft: false,
    summary: { 'zh-CN': '私人通话 · 09m18s', 'en-US': 'Call · 09m18s' },
    milestone: { 'zh-CN': 'Alex 初询个人权益独立', 'en-US': 'Initial IP consultation' },
  },
  {
    id: 'LC-03',
    day: '-18 天',
    time: '13:15',
    overlapsDraft: true,
    summary: { 'zh-CN': '非工作会面 · 55m', 'en-US': 'Off-site · 55m' },
    milestone: {
      'zh-CN': '重合：明确下季度离职意向',
      'en-US': 'Confirmed departure plan',
    },
  },
  {
    id: 'LC-04',
    day: '-14 天',
    time: '20:16',
    overlapsDraft: true,
    summary: { 'zh-CN': '私人通话 · 16m02s（最长）', 'en-US': 'Call · 16m02s (longest)' },
    milestone: { 'zh-CN': '草案初稿生成后 3 小时内', 'en-US': '<3h after draft created' },
  },
  {
    id: 'LC-06',
    day: '-7 天',
    time: '20:30',
    overlapsDraft: true,
    summary: { 'zh-CN': '港湾书社私密会面', 'en-US': 'Lounge meeting' },
    milestone: { 'zh-CN': '草案仍未签署生效', 'en-US': 'Draft still unsigned' },
  },
];

export const MAINTENANCE_ORDERS: readonly {
  readonly id: 'WO-01' | 'WO-02' | 'WO-03';
  readonly code: string;
  readonly when: LocalizedText;
  readonly title: LocalizedText;
  readonly status: LocalizedText;
  readonly detail: LocalizedText;
  readonly isReceipt?: boolean;
}[] = [
  {
    id: 'WO-01',
    code: 'MNT-2045-0412',
    when: { 'zh-CN': '案发前 6 周', 'en-US': '6 weeks prior' },
    title: { 'zh-CN': '季度巡检 · 建议复检', 'en-US': 'Quarterly watch' },
    status: { 'zh-CN': '内部归档（未抄送管理层）', 'en-US': 'Internal only' },
    detail: {
      'zh-CN': '智能玻璃边缘承压老化与响应波动，建议专项复检。',
      'en-US': 'Notes edge fatigue and response drift on smart glass.',
    },
  },
  {
    id: 'WO-02',
    code: 'MNT-2045-0503',
    when: { 'zh-CN': '案发前 3 周', 'en-US': '3 weeks prior' },
    title: { 'zh-CN': '高风险预警 · 待更换', 'en-US': 'High Risk · Pending' },
    status: { 'zh-CN': '已升级抄送 CEO', 'en-US': 'Escalated to CEO' },
    detail: {
      'zh-CN': '电气与面板脆弱隐患明确，更换排期尚未执行。',
      'en-US': 'Electrical and panel fragility flagged; repair pending.',
    },
  },
  {
    id: 'WO-03',
    code: 'MNT-2045-0508',
    when: { 'zh-CN': '案发前 2 周', 'en-US': '2 weeks prior' },
    title: { 'zh-CN': 'CEO 签收确认单', 'en-US': 'CEO Acknowledgment' },
    status: {
      'zh-CN': 'Daniel Reed 已签收 · 暂缓停用',
      'en-US': 'Signed · Deferred',
    },
    detail: {
      'zh-CN': '签收知悉高风险报告，备注“暂缓临时停用，纳入下季度更换预算”。',
      'en-US': 'Signed acknowledgment; deferred shutdown to next quarter.',
    },
    isReceipt: true,
  },
];

export const PRESET_THEORY_NOTES: readonly {
  readonly id: string;
  readonly label: LocalizedText;
}[] = [
  {
    id: 'TH-OBJ',
    label: {
      'zh-CN': '动机和认罪都不足以替代实际执行记录',
      'en-US': 'Motive and confession cannot substitute for execution logs',
    },
  },
  {
    id: 'TH-TIME',
    label: {
      'zh-CN': '需独立核对电梯到达时刻与死亡时间区间上限',
      'en-US': 'Compare independent elevator arrival against death window',
    },
  },
  {
    id: 'TH-DEV',
    label: {
      'zh-CN': '管理端受理不等于设备端实际完成执行',
      'en-US': 'Console receipt does not prove device execution',
    },
  },
  {
    id: 'TH-OPEN',
    label: {
      'zh-CN': '暂不指认个人，先完成时间线与底层审计核验',
      'en-US': 'Suspend blame until chronology and audits are verified',
    },
  },
];

export const AUDIT_FILTER_CHIPS: readonly {
  readonly query: string;
  readonly label: LocalizedText;
}[] = [
  { query: '', label: { 'zh-CN': '全部 (11)', 'en-US': 'All (11)' } },
  { query: 'E10-A', label: { 'zh-CN': 'E10-A 管理', 'en-US': 'E10-A Console' } },
  { query: 'E10-B', label: { 'zh-CN': 'E10-B 设备', 'en-US': 'E10-B Device' } },
  { query: 'E05', label: { 'zh-CN': 'E05 监测/环境', 'en-US': 'E05 Telemetry' } },
  { query: 'E09', label: { 'zh-CN': 'E09 维修/残骸', 'en-US': 'E09 Forensics' } },
  { query: '20:51', label: { 'zh-CN': '20:51 窗口', 'en-US': '20:51 Window' } },
  { query: '20:52', label: { 'zh-CN': '20:52 告警', 'en-US': '20:52 Alarm' } },
];

export const SLOT_LABELS: Readonly<Record<string, LocalizedText>> = {
  first: { 'zh-CN': '01 最早', 'en-US': '01 First' },
  second: { 'zh-CN': '02 其次', 'en-US': '02 Second' },
  third: { 'zh-CN': '03 第三', 'en-US': '03 Third' },
  fourth: { 'zh-CN': '04 第四', 'en-US': '04 Fourth' },
  after: { 'zh-CN': '05 窗后', 'en-US': '05 After' },
  pending: { 'zh-CN': '待核区', 'en-US': 'Hold' },
};
