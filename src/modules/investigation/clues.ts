import {
  versionKey,
  type EvidenceCitation,
  type EvidenceItem,
  type EvidenceItemId,
  type EvidenceVersion,
  type EvidenceVersionId,
  type TriggerId,
} from '@/content';
import type {
  CctvActiveFrameSnapshot,
  ClueRelevanceResult,
  ExtractedClue,
  NeutralClueOption,
} from './types';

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

function formatFrameSeconds(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function createCctvFrameMarkClue(
  itemId: EvidenceItemId,
  versionId: EvidenceVersionId,
  refLabel: string,
  normX: number,
  normY: number,
  frame?: Pick<
    CctvActiveFrameSnapshot,
    'frameIndex' | 'frameId' | 'indexLabel' | 'timeSeconds'
  >,
): ExtractedClue {
  const clampedX = Math.max(0, Math.min(1, Number(normX.toFixed(3))));
  const clampedY = Math.max(0, Math.min(1, Number(normY.toFixed(3))));
  const idxLabel = frame?.indexLabel ?? '01';
  const timeTag =
    frame && frame.timeSeconds !== null
      ? ` · ${formatFrameSeconds(frame.timeSeconds)}`
      : '';
  const frameId = frame?.frameId ?? `${itemId.toLowerCase()}-f${idxLabel}`;
  const frameIndex = frame?.frameIndex ?? Math.max(0, Number(idxLabel) - 1);
  return {
    id: `cctv-mark:${itemId}:${versionId}:${frameId}:${Math.round(clampedX * 100)}-${Math.round(clampedY * 100)}`,
    itemId,
    versionId,
    sourceKind: 'cctv_frame_mark',
    label: {
      'zh-CN': `画面标记 · ${refLabel} 帧 ${idxLabel}${timeTag}`,
      'en-US': `Frame Mark · ${refLabel} #${idxLabel}${timeTag}`,
    },
    detail: {
      'zh-CN': `坐标 (${Math.round(clampedX * 100)}%, ${Math.round(clampedY * 100)}%)`,
      'en-US': `Coords (${Math.round(clampedX * 100)}%, ${Math.round(clampedY * 100)}%)`,
    },
    framePoint: {
      x: clampedX,
      y: clampedY,
      ref: refLabel,
      frameIndex,
      frameId,
      indexLabel: idxLabel,
      timeSeconds: frame ? frame.timeSeconds : null,
    },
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

/**
 * Generous spatial + temporal match for the repeated wrist gesture visible in
 * E03-A (frames 02/03, ~1.8s–6.2s) and E03-B (frames 02/03, unrecorded timestamps).
 * Covers the full raised arm/hand/wrist zone so players never fight pixel hunting.
 */
function isRelevantCctvGestureClue(clue: ExtractedClue): boolean {
  if (clue.id === 'cctv-obs-hand-wrist') {
    return true;
  }
  if (clue.sourceKind === 'cctv_frame_mark' && clue.framePoint) {
    const fp = clue.framePoint;
    const onGestureFrame =
      fp.frameIndex === 1 ||
      fp.frameIndex === 2 ||
      (clue.itemId === 'E03-A' &&
        typeof fp.timeSeconds === 'number' &&
        fp.timeSeconds >= 1.8 &&
        fp.timeSeconds <= 6.2);
    const inGestureRegion = fp.x >= 0.34 && fp.x <= 0.66 && fp.y >= 0.36 && fp.y <= 0.72;
    return onGestureFrame && inGestureRegion;
  }
  return false;
}

/**
 * Maps each trigger's accepted evidence versions to the set of concrete clue IDs
 * that legitimately support that deduction. Multiple fair paths remain valid
 * (relevant key fields, audit rows, core statement excerpt, or accessible neutral
 * observation categories / frame marks for CCTV).
 */
const TRIGGER_RELEVANT_CLUE_IDS: Readonly<
  Partial<Record<TriggerId, Readonly<Record<string, readonly string[]>>>>
> = {
  T02: {
    'E03-C@v1': ['field:E03-C:v1:0', 'field:E03-C:v1:1', 'excerpt:E03-C:v1'],
    'E04-B@v1': ['field:E04-B:v1:0', 'field:E04-B:v1:1', 'excerpt:E04-B:v1'],
  },
  T03: {
    'E05-A@v1': ['field:E05-A:v1:1', 'excerpt:E05-A:v1'],
    'E02-B@v1': ['field:E02-B:v1:0', 'field:E02-B:v1:1', 'excerpt:E02-B:v1'],
  },
  T04: {
    'E06-B@v1': ['field:E06-B:v1:0', 'field:E06-B:v1:1', 'excerpt:E06-B:v1'],
    'E02-B@v1': ['field:E02-B:v1:0', 'field:E02-B:v1:1', 'excerpt:E02-B:v1'],
  },
  T05: {
    'E06-C@v1': ['field:E06-C:v1:0', 'excerpt:E06-C:v1'],
    'E04-B@v2': ['field:E04-B:v2:1', 'excerpt:E04-B:v2'],
  },
  T06: {
    'E07-A@v1': ['field:E07-A:v1:0', 'field:E07-A:v1:1', 'excerpt:E07-A:v1'],
    'E08-B@v1': ['field:E08-B:v1:0', 'field:E08-B:v1:1', 'excerpt:E08-B:v1'],
  },
  T07: {
    'E08-A@v1': ['field:E08-A:v1:0', 'field:E08-A:v1:1', 'excerpt:E08-A:v1'],
    'E09-A@v1': ['field:E09-A:v1:0', 'field:E09-A:v1:1', 'excerpt:E09-A:v1'],
  },
  T08: {
    'E05-B@v1': ['field:E05-B:v1:0', 'excerpt:E05-B:v1'],
    'E10-A@v1': [
      'field:E10-A:v1:0',
      'field:E10-A:v1:1',
      'audit:E10-A:v1:1',
      'excerpt:E10-A:v1',
    ],
  },
  T09: {
    'E10-A@v1': [
      'field:E10-A:v1:0',
      'field:E10-A:v1:1',
      'audit:E10-A:v1:1',
      'excerpt:E10-A:v1',
    ],
    'E10-B@v1': [
      'field:E10-B:v1:0',
      'field:E10-B:v1:1',
      'audit:E10-B:v1:1',
      'audit:E10-B:v1:2',
      'excerpt:E10-B:v1',
    ],
  },
  T10: {
    'E09-B@v1': ['field:E09-B:v1:0', 'field:E09-B:v1:1', 'excerpt:E09-B:v1'],
    'E05-B@v1': ['field:E05-B:v1:0', 'field:E05-B:v1:1', 'excerpt:E05-B:v1'],
    'E10-B@v1': [
      'field:E10-B:v1:1',
      'audit:E10-B:v1:0',
      'audit:E10-B:v1:3',
      'excerpt:E10-B:v1',
    ],
  },
  T11: {
    'E02-A@v2': ['field:E02-A:v2:0', 'excerpt:E02-A:v2'],
    'E03-C@v1': ['field:E03-C:v1:0', 'field:E03-C:v1:1', 'excerpt:E03-C:v1'],
    'E04-B@v2': ['field:E04-B:v2:0', 'excerpt:E04-B:v2'],
    'E04-B@v3': ['field:E04-B:v3:0', 'field:E04-B:v3:1', 'excerpt:E04-B:v3'],
  },
};

function hasRelevantClueForTriggerCitation(
  triggerId: TriggerId,
  citation: EvidenceCitation,
  extractedCluesByVersion: Readonly<Record<string, readonly ExtractedClue[]>>,
): boolean {
  const clues = getExtractedCluesForVersion(
    extractedCluesByVersion,
    citation.itemId,
    citation.versionId,
  );
  if (clues.length === 0) return false;

  if (triggerId === 'T01' && isCctvEvidenceItem(citation.itemId)) {
    return clues.some(isRelevantCctvGestureClue);
  }

  const ruleMap = TRIGGER_RELEVANT_CLUE_IDS[triggerId];
  const acceptedIds = ruleMap?.[versionKey(citation.itemId, citation.versionId)];
  if (!acceptedIds) {
    return true;
  }
  return clues.some((c) => acceptedIds.includes(c.id));
}

/**
 * Verifies that the player's actually extracted clues substantiate the matched
 * trigger deduction. Prevents irrelevant clues from passing a deduction check
 * while preserving multiple fair extraction paths and accessible equivalents.
 * Feedback stays deliberately calm and non-spoiling.
 */
export function validateExtractedCluesForTrigger(
  triggerId: TriggerId,
  citations: readonly [EvidenceCitation, EvidenceCitation],
  extractedCluesByVersion: Readonly<Record<string, readonly ExtractedClue[]>>,
): ClueRelevanceResult {
  const missingItemIds: EvidenceItemId[] = [];
  for (const cit of citations) {
    if (!hasRelevantClueForTriggerCitation(triggerId, cit, extractedCluesByVersion)) {
      missingItemIds.push(cit.itemId);
    }
  }
  if (missingItemIds.length === 0) {
    return { ok: true };
  }
  return {
    ok: false,
    missingItemIds,
    reason: {
      'zh-CN':
        '当前提取的线索与所提交判断缺乏直接关联，不足以支撑这一结论。请回到对应档案补充与本判断相关的观察细节或字段后重试。',
      'en-US':
        'The clues you extracted do not directly support this claim yet. Return to the cited record(s), extract the relevant detail(s), and try again.',
    },
  };
}
