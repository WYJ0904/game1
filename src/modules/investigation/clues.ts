import {
  versionKey,
  type EvidenceItem,
  type EvidenceItemId,
  type EvidenceVersion,
  type EvidenceVersionId,
} from '@/content';
import type { ExtractedClue, NeutralClueOption } from './types';

/**
 * Neutral, spoiler-free observation categories for CCTV inspection (E03-A / E03-B).
 * Deliberately balanced across ordinary visual attributes — never highlights or names
 * the decisive gesture or implies which option is the answer.
 */
export const CCTV_NEUTRAL_CLUE_OPTIONS: readonly NeutralClueOption[] = [
  {
    id: 'cctv-obs-face-attire',
    sourceKind: 'cctv_text_mark',
    label: {
      'zh-CN': '面部与衣着外观',
      'en-US': 'Face & Attire',
    },
    detail: {
      'zh-CN': '记录人物轮廓、帽檐遮挡与外套特征',
      'en-US': 'Note silhouette, headwear concealment, and outerwear',
    },
  },
  {
    id: 'cctv-obs-hand-wrist',
    sourceKind: 'cctv_text_mark',
    label: {
      'zh-CN': '手部与腕部细节',
      'en-US': 'Hand & Wrist Detail',
    },
    detail: {
      'zh-CN': '记录手部姿态、抬腕动作或佩戴物观察',
      'en-US': 'Note hand posture, wrist movement, or worn accessories',
    },
  },
  {
    id: 'cctv-obs-belongings',
    sourceKind: 'cctv_text_mark',
    label: {
      'zh-CN': '随身物品与持物',
      'en-US': 'Carried Items',
    },
    detail: {
      'zh-CN': '记录是否携包、持物或存在其他外显物件',
      'en-US': 'Note bags, carried objects, or visible accessories',
    },
  },
  {
    id: 'cctv-obs-cabin-time',
    sourceKind: 'cctv_text_mark',
    label: {
      'zh-CN': '轿厢环境与记录标记',
      'en-US': 'Cabin & Timing Marker',
    },
    detail: {
      'zh-CN': '记录电梯机位角度、画面介质与时刻说明',
      'en-US': 'Note camera angle, media format, and time notes',
    },
  },
];

export function isCctvEvidenceItem(itemId: EvidenceItemId): boolean {
  return itemId === 'E03-A' || itemId === 'E03-B';
}

/**
 * Generates neutral, clickable extraction points for any evidence version.
 * For CCTV items, provides balanced observation categories (never spoiling the answer).
 * For dossiers/testimony/logs/audits, exposes the version's real keyFields, auditRows,
 * and a primary excerpt marker so players actively extract concrete facts before docking.
 */
export function getNeutralClueOptionsForVersion(
  item: EvidenceItem,
  version: EvidenceVersion,
): readonly NeutralClueOption[] {
  if (isCctvEvidenceItem(item.id)) {
    return CCTV_NEUTRAL_CLUE_OPTIONS;
  }

  const options: NeutralClueOption[] = [];

  if (version.keyFields && version.keyFields.length > 0) {
    version.keyFields.forEach((field, idx) => {
      options.push({
        id: `field:${item.id}:${version.versionId}:${idx}`,
        sourceKind: 'key_field',
        label: field.label,
        detail: field.value,
      });
    });
  }

  if (version.auditRows && version.auditRows.length > 0) {
    version.auditRows.forEach((row, idx) => {
      options.push({
        id: `audit:${item.id}:${version.versionId}:${idx}`,
        sourceKind: 'audit_row',
        label: {
          'zh-CN': `${row.time} · ${row.eventLabel['zh-CN']}`,
          'en-US': `${row.time} · ${row.eventLabel['en-US']}`,
        },
        detail: {
          'zh-CN': `${row.source['zh-CN']} → ${row.status['zh-CN']}`,
          'en-US': `${row.source['en-US']} → ${row.status['en-US']}`,
        },
      });
    });
  }

  options.push({
    id: `excerpt:${item.id}:${version.versionId}`,
    sourceKind: 'statement_excerpt',
    label: {
      'zh-CN': '摘录本版核心陈述 / 结论',
      'en-US': 'Extract Core Statement / Note',
    },
    detail: version.summary,
  });

  return options;
}

export function createExtractedClueFromOption(
  itemId: EvidenceItemId,
  versionId: EvidenceVersionId,
  option: NeutralClueOption,
): ExtractedClue {
  return {
    id: option.id,
    itemId,
    versionId,
    sourceKind: option.sourceKind,
    label: option.label,
    detail: option.detail,
  };
}

export function createCctvFrameMarkClue(
  itemId: EvidenceItemId,
  versionId: EvidenceVersionId,
  refLabel: string,
  normX: number,
  normY: number,
): ExtractedClue {
  const clampedX = Math.max(0, Math.min(1, Number(normX.toFixed(3))));
  const clampedY = Math.max(0, Math.min(1, Number(normY.toFixed(3))));
  return {
    id: `cctv-mark:${itemId}:${versionId}:${refLabel}:${Math.round(clampedX * 100)}-${Math.round(clampedY * 100)}`,
    itemId,
    versionId,
    sourceKind: 'cctv_frame_mark',
    label: {
      'zh-CN': `画面标记 · ${refLabel}`,
      'en-US': `Frame Mark · ${refLabel}`,
    },
    detail: {
      'zh-CN': `坐标 (${Math.round(clampedX * 100)}%, ${Math.round(clampedY * 100)}%)`,
      'en-US': `Coords (${Math.round(clampedX * 100)}%, ${Math.round(clampedY * 100)}%)`,
    },
    framePoint: { x: clampedX, y: clampedY, ref: refLabel },
  };
}

export function getExtractedCluesForVersion(
  extractedCluesByVersion: Readonly<Record<string, readonly ExtractedClue[]>>,
  itemId: EvidenceItemId,
  versionId: EvidenceVersionId,
): readonly ExtractedClue[] {
  return extractedCluesByVersion[versionKey(itemId, versionId)] ?? [];
}

export function addExtractedClue(
  extractedCluesByVersion: Readonly<Record<string, readonly ExtractedClue[]>>,
  clue: ExtractedClue,
): Record<string, readonly ExtractedClue[]> {
  const key = versionKey(clue.itemId, clue.versionId);
  const existing = extractedCluesByVersion[key] ?? [];
  if (existing.some((entry) => entry.id === clue.id)) {
    return { ...extractedCluesByVersion };
  }
  return {
    ...extractedCluesByVersion,
    [key]: [...existing, clue],
  };
}

export function removeExtractedClue(
  extractedCluesByVersion: Readonly<Record<string, readonly ExtractedClue[]>>,
  itemId: EvidenceItemId,
  versionId: EvidenceVersionId,
  clueId: string,
): Record<string, readonly ExtractedClue[]> {
  const key = versionKey(itemId, versionId);
  const existing = extractedCluesByVersion[key];
  if (!existing) return { ...extractedCluesByVersion };
  return {
    ...extractedCluesByVersion,
    [key]: existing.filter((entry) => entry.id !== clueId),
  };
}

export function hasExtractedClueForVersion(
  extractedCluesByVersion: Readonly<Record<string, readonly ExtractedClue[]>>,
  itemId: EvidenceItemId,
  versionId: EvidenceVersionId,
): boolean {
  return (
    getExtractedCluesForVersion(extractedCluesByVersion, itemId, versionId).length > 0
  );
}
