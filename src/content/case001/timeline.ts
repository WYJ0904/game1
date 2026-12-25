import type { TimelineEvent } from '../caseSchema.ts';

const TZ = {
  'zh-CN': '案发当日当地时间（统一校对时钟）',
  'en-US': 'Incident-Day Local Time (Calibrated Clock)',
} as const;

/**
 * Unified incident timeline matching plan Section 5 verbatim.
 * Exact log timestamps are strictly separated from forensic estimate intervals.
 */
export const CASE_001_TIMELINE: readonly TimelineEvent[] = [
  {
    id: 'TL-01',
    order: 1,
    displayTime: '20:40',
    timeKind: 'exact',
    startMinute: 20 * 60 + 40,
    endMinute: 20 * 60 + 40,
    timezoneLabel: TZ,
    initialInterpretation: {
      'zh-CN': '普通加班或临时停留办公室。',
      'en-US': 'Routine late work or brief stay in the office.',
    },
    trueEvent: {
      'zh-CN': 'Alex 在办公室准备赴晚餐预约，使用秘密研发药物 CF-RX-07。',
      'en-US':
        'Alex prepares for the dinner appointment in the office and uses CF-RX-07.',
    },
    trueEventUnlockCondition: { triggersResolved: ['T04'] },
    source: {
      'zh-CN': '监测记录 / 研究档案 / 伴侣证词',
      'en-US': 'Telemetry / Research Dossier / Partner Testimony',
    },
    supportingItemIds: ['E05-A', 'E06-A', 'E04-B'],
    involvedCharacterIds: ['CHAR-ALEX'],
    isForensicEstimate: false,
  },
  {
    id: 'TL-02',
    order: 2,
    displayTime: '20:47',
    timeKind: 'exact',
    startMinute: 20 * 60 + 47,
    endMinute: 20 * 60 + 47,
    timezoneLabel: TZ,
    initialInterpretation: {
      'zh-CN': '可能与他人发生争斗或突发遇袭。',
      'en-US': 'Possibly a physical struggle or sudden assault.',
    },
    trueEvent: {
      'zh-CN': '出现与药物副作用一致的活体生理监测异常及出汗反应。',
      'en-US':
        'Living physiological anomaly and perspiration spike consistent with drug side effects.',
    },
    trueEventUnlockCondition: { triggersResolved: ['T03'] },
    source: {
      'zh-CN': '办公区生理监测记录',
      'en-US': 'Office Physiological Telemetry',
    },
    supportingItemIds: ['E05-A'],
    involvedCharacterIds: ['CHAR-ALEX'],
    isForensicEstimate: false,
  },
  {
    id: 'TL-03',
    order: 3,
    displayTime: '20:49',
    timeKind: 'exact',
    startMinute: 20 * 60 + 49,
    endMinute: 20 * 60 + 49,
    timezoneLabel: TZ,
    initialInterpretation: {
      'zh-CN': '普通设备后台运转记录。',
      'en-US': 'Routine background equipment activity.',
    },
    trueEvent: {
      'zh-CN': '自动环境任务启动并取得设备独占控制状态，早于 CEO 的操作请求。',
      'en-US':
        'Automated environmental task starts and acquires exclusive device control, prior to the CEO’s request.',
    },
    trueEventUnlockCondition: { triggersResolved: ['T08'] },
    source: {
      'zh-CN': '自动任务日志 / 本地设备审计',
      'en-US': 'Automated Task Log / Local Device Audit',
    },
    supportingItemIds: ['E05-B', 'E10-B'],
    involvedCharacterIds: ['CHAR-ALEX'],
    isForensicEstimate: false,
  },
  {
    id: 'TL-04',
    order: 4,
    displayTime: '20:50',
    timeKind: 'exact',
    startMinute: 20 * 60 + 50,
    endMinute: 20 * 60 + 50,
    timezoneLabel: TZ,
    initialInterpretation: {
      'zh-CN': '管理层日常查看办公区占用信息。',
      'en-US': 'Routine executive check of office occupancy.',
    },
    trueEvent: {
      'zh-CN': 'Daniel Reed 通过管理端核查 CTO 办公区占用状态。',
      'en-US': 'Daniel Reed inspects CTO office occupancy via the management console.',
    },
    trueEventUnlockCondition: { anyOfTriggersResolved: ['T07', 'T08', 'T09'] },
    source: {
      'zh-CN': '管理端审计日志',
      'en-US': 'Management Tier Audit',
    },
    supportingItemIds: ['E10-A'],
    involvedCharacterIds: ['CHAR-DANIEL'],
    isForensicEstimate: false,
  },
  {
    id: 'TL-05',
    order: 5,
    displayTime: '20:51',
    timeKind: 'exact',
    startMinute: 20 * 60 + 51,
    endMinute: 20 * 60 + 51,
    timezoneLabel: TZ,
    initialInterpretation: {
      'zh-CN': 'CEO 的操作请求已开始执行。',
      'en-US': 'The CEO’s request appears to have executed.',
    },
    trueEvent: {
      'zh-CN':
        '危险请求 R-8841 在管理端显示“已受理”，但设备端最终“未执行／已终止”，无延迟执行。',
      'en-US':
        'Hazardous request R-8841 is marked Accepted at the management tier but terminated/not executed on the device tier, with zero delayed execution.',
    },
    trueEventUnlockCondition: { triggersResolved: ['T09'] },
    source: {
      'zh-CN': 'R-8841 管理端与设备端双层审计',
      'en-US': 'Dual-Tier Audit for R-8841',
    },
    supportingItemIds: ['E10-A', 'E10-B'],
    involvedCharacterIds: ['CHAR-DANIEL'],
    isForensicEstimate: false,
  },
  {
    id: 'TL-06',
    order: 6,
    displayTime: '20:52',
    timeKind: 'exact',
    startMinute: 20 * 60 + 52,
    endMinute: 20 * 60 + 52,
    timezoneLabel: TZ,
    initialInterpretation: {
      'zh-CN': 'CEO 的请求触发了现场事故告警。',
      'en-US': 'The CEO’s request appears to have triggered the alarm.',
    },
    trueEvent: {
      'zh-CN': '智能玻璃组件在独立自动任务运行期间发生自身电气故障与面板破裂复合事故。',
      'en-US':
        'The smart-glass assembly suffers its own electrical fault and panel fracture compound accident during the independent automated task.',
    },
    trueEventUnlockCondition: { triggersResolved: ['T10'] },
    source: {
      'zh-CN': '事故告警 / 独立事故鉴定 / 设备运行记录',
      'en-US': 'Accident Alarm / Independent Forensics / Device Log',
    },
    supportingItemIds: ['E05-B', 'E09-B', 'E10-B'],
    involvedCharacterIds: ['CHAR-ALEX'],
    isForensicEstimate: false,
  },
  {
    id: 'TL-07',
    order: 7,
    displayTime: '20:52—21:00',
    timeKind: 'interval',
    startMinute: 20 * 60 + 52,
    endMinute: 21 * 60 + 0,
    timezoneLabel: TZ,
    initialInterpretation: {
      'zh-CN': '死亡确切时刻尚待补充鉴定，不以信号缺失替代死亡证明。',
      'en-US':
        'Exact time of death pending forensic review; signal loss is not proof of death.',
    },
    trueEvent: {
      'zh-CN': 'Alex 因本次复合事故相关损伤死亡（法医估计区间，早于伴侣 21:10 到访）。',
      'en-US':
        'Alex dies from injuries consistent with the compound accident (forensic interval prior to the ~21:10 visit).',
    },
    trueEventUnlockCondition: {
      versionsUnlocked: [{ itemId: 'E02-A', versionId: 'v2' }],
    },
    source: {
      'zh-CN': '补充尸检与现场鉴定',
      'en-US': 'Supplemental Autopsy & Scene Forensics',
    },
    supportingItemIds: ['E02-A', 'E09-B'],
    involvedCharacterIds: ['CHAR-ALEX'],
    isForensicEstimate: true,
  },
  {
    id: 'TL-08',
    order: 8,
    displayTime: '约 21:10',
    timeKind: 'approximate',
    startMinute: 21 * 60 + 10,
    endMinute: 21 * 60 + 10,
    timezoneLabel: TZ,
    initialInterpretation: {
      'zh-CN': '神秘男性于案发后进入公司大楼，身份待查。',
      'en-US': 'An unidentified male figure enters the building after the incident.',
    },
    trueEvent: {
      'zh-CN': '伴侣 Robin 联系不到 Alex 后改变原定在家等候计划，抵达公司电梯。',
      'en-US':
        'Partner Robin changes the plan to wait at home after failing to reach Alex and arrives at the elevator.',
    },
    trueEventUnlockCondition: { triggersResolved: ['T02'] },
    source: {
      'zh-CN': '电梯监控 / 伴侣补充证词',
      'en-US': 'Elevator CCTV / Supplemental Partner Testimony',
    },
    supportingItemIds: ['E03-A', 'E03-C', 'E04-B'],
    involvedCharacterIds: ['CHAR-ROBIN'],
    isForensicEstimate: false,
  },
  {
    id: 'TL-09',
    order: 9,
    displayTime: '21:12—21:17',
    timeKind: 'interval',
    startMinute: 21 * 60 + 12,
    endMinute: 21 * 60 + 17,
    timezoneLabel: TZ,
    initialInterpretation: {
      'zh-CN': '来访者在办公楼层停留约 5 分钟，目的不明。',
      'en-US':
        'Visitor spends roughly five minutes on the office floor for unknown reasons.',
    },
    trueEvent: {
      'zh-CN': 'Robin 发现 Alex 已经死亡；出于恐惧与隐私压力改变死者身体外观后离开。',
      'en-US':
        'Robin finds Alex already deceased, alters the body’s physical appearance out of fear and privacy pressure, and departs.',
    },
    trueEventUnlockCondition: { triggersResolved: ['T05'] },
    source: {
      'zh-CN': '电梯监控 / 研究档案 / 最终补充供述',
      'en-US': 'Elevator CCTV / Research Dossier / Final Partner Statement',
    },
    supportingItemIds: ['E03-C', 'E04-B', 'E06-C'],
    involvedCharacterIds: ['CHAR-ROBIN', 'CHAR-ALEX'],
    isForensicEstimate: false,
  },
  {
    id: 'TL-10',
    order: 10,
    displayTime: '约 21:20',
    timeKind: 'approximate',
    startMinute: 21 * 60 + 20,
    endMinute: 21 * 60 + 20,
    timezoneLabel: TZ,
    initialInterpretation: {
      'zh-CN': '匿名报警电话呼入，警方出警。',
      'en-US': 'An anonymous emergency call prompts police dispatch.',
    },
    trueEvent: {
      'zh-CN': 'Robin 离开公司后匿名报警，未向警方公开自己曾经到访。',
      'en-US':
        'Robin places the anonymous emergency call after leaving without disclosing the visit.',
    },
    trueEventUnlockCondition: { triggersResolved: ['T05'] },
    source: {
      'zh-CN': '接警记录 / 最终补充供述',
      'en-US': 'Dispatch Record / Final Partner Statement',
    },
    supportingItemIds: ['E01-A', 'E04-B'],
    involvedCharacterIds: ['CHAR-ROBIN'],
    isForensicEstimate: false,
  },
];
