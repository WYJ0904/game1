import type { EvidenceItemId } from '@/content';
import type { LocalizedText } from '@/modules/i18n/types';

export type SceneZoneId = 'desk' | 'glass' | 'position' | 'elevator';

export interface SceneZoneHotspotSpec {
  readonly id: SceneZoneId;
  readonly indexLabel: string;
  readonly itemId: EvidenceItemId;
  readonly title: LocalizedText;
  readonly observation: LocalizedText;
  readonly recordTag: LocalizedText;
  readonly kind: 'fact' | 'hypothesis' | 'pending';
  /** Coordinates matching public/assets/scene-office-floorplan.svg */
  readonly leftPct: number;
  readonly topPct: number;
}

export const SCENE_HOTSPOTS: readonly SceneZoneHotspotSpec[] = [
  {
    id: 'desk',
    indexLabel: '01',
    itemId: 'E01-A',
    title: {
      'zh-CN': '办公桌与接警记录',
      'en-US': 'Desk & Dispatch Intake',
    },
    observation: {
      'zh-CN':
        '接警中心于约 21:20 收到匿名报警。死者 Alex Morgan（公开身份：男性，38 岁，Veyl Systems CTO）被发现倒于办公室内。',
      'en-US':
        'Dispatch logged an anonymous call at ~21:20. Alex Morgan (publicly male, 38, Veyl Systems CTO) was found inside the office.',
    },
    recordTag: {
      'zh-CN': 'E01-A · 客观事实',
      'en-US': 'E01-A · Observed Fact',
    },
    kind: 'fact',
    leftPct: 20.67,
    topPct: 53.93,
  },
  {
    id: 'glass',
    indexLabel: '02',
    itemId: 'E01-B',
    title: {
      'zh-CN': '智能玻璃与现场陈设',
      'en-US': 'Smart Glass & Scene Layout',
    },
    observation: {
      'zh-CN':
        '智能玻璃隔断附近留有大面积碎裂痕迹、物品散落；死者外部穿着与公开印象不符。警方据此提出“争斗”“刻意羞辱”等假说，均标注为待检验。',
      'en-US':
        'Extensive shattered glass near the smart-glass partition, displaced items, and attire differing from public records. Police noted “struggle” and “humiliation” strictly as untested theories.',
    },
    recordTag: {
      'zh-CN': 'E01-B · 事实与待检验假说',
      'en-US': 'E01-B · Facts & Untested Theories',
    },
    kind: 'hypothesis',
    leftPct: 47.5,
    topPct: 29.04,
  },
  {
    id: 'position',
    indexLabel: '03',
    itemId: 'E02-A',
    title: {
      'zh-CN': '遗体位置与初检摘要',
      'en-US': 'Body Position & Preliminary Exam',
    },
    observation: {
      'zh-CN':
        '损伤与碎玻璃及突发外力相符，未见典型近距离搏斗防御伤。死亡时间初步估计为 20:52—21:00 区间；另附一条尚未解释的实验室征象（E02-B），需交叉印证。',
      'en-US':
        'Injuries match shattered glass and sudden impact without classic defensive wounds. Estimated death window: 20:52–21:00. An unexplained lab addendum (E02-B) remains open.',
    },
    recordTag: {
      'zh-CN': 'E02-A/B · 法医初检',
      'en-US': 'E02-A/B · Preliminary Forensics',
    },
    kind: 'fact',
    leftPct: 47.33,
    topPct: 45.33,
  },
  {
    id: 'elevator',
    indexLabel: '04',
    itemId: 'E03-A',
    title: {
      'zh-CN': '5 层电梯厅出口',
      'en-US': '5F Elevator Lobby Exit',
    },
    observation: {
      'zh-CN':
        '案发当晚电梯监控留存了一名未知来访者的入梯影像；同时系统保存有两周前的历史关键帧，可调取并排对照。',
      'en-US':
        'Building CCTV retained an incident-night elevator clip of an unknown visitor, plus historical reference keyframes from two weeks prior.',
    },
    recordTag: {
      'zh-CN': 'E03 · 监控入口',
      'en-US': 'E03 · Surveillance Lead',
    },
    kind: 'pending',
    leftPct: 82.33,
    topPct: 35.85,
  },
];

export type EpistemicClassification = 'fact' | 'hypothesis';

export interface SceneStatementItem {
  readonly id: string;
  readonly sourceRef: 'E01-A' | 'E01-B' | 'E02-A';
  readonly text: LocalizedText;
  readonly correctKind: EpistemicClassification;
  readonly correctionNote: LocalizedText;
}

/**
 * Strictly grounded in Case 001 E01-A, E01-B, and E02-A@v1.
 * Players actively distinguish observed facts from untested police hypotheses.
 */
export const SCENE_SORT_STATEMENTS: readonly SceneStatementItem[] = [
  {
    id: 'ST-GLASS',
    sourceRef: 'E01-B',
    text: {
      'zh-CN': '智能玻璃隔断旁有大面积碎玻璃，桌面物品散落',
      'en-US': 'Shattered glass lies near the smart-glass partition with displaced items',
    },
    correctKind: 'fact',
    correctionNote: {
      'zh-CN': '这是勘查人员直接观察并记录的物理现场状态，属于现场事实。',
      'en-US': 'This is directly observed physical evidence—an objective scene fact.',
    },
  },
  {
    id: 'ST-HUMILIATION',
    sourceRef: 'E01-B',
    text: {
      'zh-CN': '凶手在案发后刻意改变死者穿着以实施羞辱',
      'en-US': 'The perpetrator deliberately changed the attire to humiliate the victim',
    },
    correctKind: 'hypothesis',
    correctionNote: {
      'zh-CN':
        '穿着与公开印象不符是事实，但“凶手刻意羞辱”是警方初勘提出、尚未被证实的推测。',
      'en-US':
        'Differing attire is observed, but “deliberate humiliation” is an unproven police hypothesis.',
    },
  },
  {
    id: 'ST-DEFENSE-WOUNDS',
    sourceRef: 'E02-A',
    text: {
      'zh-CN': '初步尸检未见典型近距离搏斗防御伤',
      'en-US': 'Preliminary autopsy shows no classic close-quarters defensive wounds',
    },
    correctKind: 'fact',
    correctionNote: {
      'zh-CN':
        '这是法医初检记录的客观观察结果，须纳入后续评估（不能直接据此排除所有可能性）。',
      'en-US': 'This is an objective preliminary forensic observation.',
    },
  },
  {
    id: 'ST-STRUGGLE',
    sourceRef: 'E01-B',
    text: {
      'zh-CN': '现场凌乱可以确认办公室内发生过剧烈他杀争斗',
      'en-US': 'Scene disorder confirms a violent homicidal struggle occurred',
    },
    correctKind: 'hypothesis',
    correctionNote: {
      'zh-CN': '“碎玻璃和凌乱”是事实，但“必然是他杀争斗”尚未被法医与工程记录证实。',
      'en-US':
        'Glass and disorder are facts; “violent homicide struggle” remains an unverified theory.',
    },
  },
];
