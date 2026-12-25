import type {
  CaseContentPack,
  CaseProgressState,
  EpistemicStatus,
  EvidenceCitation,
  EvidenceItemId,
  EvidenceVersionId,
  RelationshipId,
  VisibleCharacterState,
} from '@/content';
import { versionKey } from '@/content';
import type { CharacterId } from '@/content/schema';
import type { LocalizedText } from '@/modules/i18n/types';
import type { DeductionNote } from './types';

export interface RelationshipSourceRef {
  readonly itemId: EvidenceItemId;
  readonly code: string;
  readonly title: LocalizedText;
  readonly versionId: EvidenceVersionId;
  readonly versionLabel: LocalizedText;
  readonly epistemicStatus: EpistemicStatus;
}

export interface RelationshipGraphNode {
  readonly id: CharacterId;
  readonly character: VisibleCharacterState;
  /** Neutral, symmetric coordinates (0..1000 x 0..540) — zero spoiler clustering. */
  readonly x: number;
  readonly y: number;
}

export type RelationshipEdgeKind = 'confirmed' | 'player_hypothesis';

export interface RelationshipGraphEdge {
  readonly id: string;
  readonly kind: RelationshipEdgeKind;
  readonly fromCharacterId: CharacterId;
  readonly toCharacterId: CharacterId;
  readonly label: LocalizedText;
  readonly description: LocalizedText;
  readonly epistemicStatus: EpistemicStatus | 'player_hypothesis';
  readonly sources: readonly RelationshipSourceRef[];
  readonly boundaryNote?: LocalizedText;
  /** Set when kind === 'player_hypothesis' to link back to the originating player note. */
  readonly sourceNoteId?: string;
  /** Additional linked characters retained as note references (not connected by this edge). */
  readonly referenceCharacterIds?: readonly CharacterId[];
}

export interface RelationshipGraphView {
  readonly nodes: readonly RelationshipGraphNode[];
  readonly edges: readonly RelationshipGraphEdge[];
  readonly confirmedEdges: readonly RelationshipGraphEdge[];
  readonly hypothesisEdges: readonly RelationshipGraphEdge[];
}

/**
 * Neutral, symmetric layout for the 5 formal case figures.
 * Specifically keeps Elliot (lower-left) and Daniel (right) neutral at Stage 1
 * so layout distance never hints at the undisclosed private link before T06.
 */
const GRAPH_COORDINATES: Readonly<
  Partial<Record<CharacterId, { readonly x: number; readonly y: number }>>
> = {
  'CHAR-ALEX': { x: 500, y: 108 },
  'CHAR-ROBIN': { x: 118, y: 248 },
  'CHAR-DANIEL': { x: 882, y: 248 },
  'CHAR-ELLIOT': { x: 185, y: 492 },
  'CHAR-CLAIRE': { x: 815, y: 492 },
};

/**
 * Canonical mapping from RelationshipId to candidate supporting (itemId, versionId)
 * citations. Strictly filtered against progress.unlockedVersionKeys at runtime so
 * locked items/versions are never leaked.
 */
const RELATIONSHIP_SOURCE_CANDIDATES: Readonly<
  Partial<Record<RelationshipId, readonly EvidenceCitation[]>>
> = {
  'REL-ALEX-DANIEL-COFOUNDER': [
    { itemId: 'E01-A', versionId: 'v1' },
    { itemId: 'E08-A', versionId: 'v1' },
  ],
  'REL-ALEX-DANIEL-CONFLICT': [
    { itemId: 'E08-A', versionId: 'v1' },
    { itemId: 'E08-B', versionId: 'v1' },
  ],
  'REL-ALEX-ROBIN-PARTNER': [
    { itemId: 'E04-A', versionId: 'v1' },
    { itemId: 'E04-B', versionId: 'v1' },
  ],
  'REL-ALEX-ROBIN-SHARED-SECRET': [
    { itemId: 'E04-B', versionId: 'v3' },
    { itemId: 'E06-B', versionId: 'v1' },
    { itemId: 'E06-C', versionId: 'v1' },
    { itemId: 'E02-A', versionId: 'v2' },
  ],
  'REL-ALEX-ELLIOT-COUNSEL': [
    { itemId: 'E07-B', versionId: 'v1' },
    { itemId: 'E08-B', versionId: 'v1' },
  ],
  'REL-ELLIOT-DANIEL-TRUST': [
    { itemId: 'E07-A', versionId: 'v1' },
    { itemId: 'E07-B', versionId: 'v2' },
    { itemId: 'E08-B', versionId: 'v1' },
  ],
  'REL-DANIEL-CLAIRE-MARRIAGE': [],
};

function getRelationshipBoundaryNote(
  relId: RelationshipId,
  progress: CaseProgressState,
): LocalizedText | undefined {
  const resolved = new Set(progress.resolvedTriggerIds);
  switch (relId) {
    case 'REL-DANIEL-CLAIRE-MARRIAGE':
      return {
        'zh-CN': '已确认正常真实婚姻关系，不参与公司经营或技术事务。',
        'en-US':
          'Confirmed genuine marriage; not involved in company operations or technical matters.',
      };
    case 'REL-ELLIOT-DANIEL-TRUST':
      return {
        'zh-CN': '边界提示：不当泄密不等同于知晓犯罪意图，更不代表参与造成死亡。',
        'en-US':
          'Boundary: improper disclosure does not equal knowledge of criminal intent or participation in causing death.',
      };
    case 'REL-ALEX-ROBIN-SHARED-SECRET':
      return resolved.has('T11')
        ? {
            'zh-CN':
              '边界提示：隐私与性别认同不构成罪责；独立死亡时间核验（T11）已确认死亡早于约 21:10 到访，隐瞒与改变现场属于独立不当行为。',
            'en-US':
              'Boundary: privacy and gender identity do not establish guilt; independent review (T11) confirmed death preceded the ~21:10 arrival, while concealing and altering the scene remain distinct improper acts.',
          }
        : {
            'zh-CN':
              '边界提示：此处“到场时死者已经死亡”仍属人物证词，完成独立死亡时间核验前不得视为已证实客观事实；身份与隐私不等于罪责。',
            'en-US':
              'Boundary: the claim that death preceded arrival remains witness testimony until independent timing review confirms it; identity and privacy never equate to guilt.',
          };
    case 'REL-ALEX-DANIEL-CONFLICT':
      return {
        'zh-CN': '边界提示：商业利益冲突仅界定动机来源，不能单独证明造成死亡。',
        'en-US':
          'Boundary: corporate IP conflict establishes motive context only, not causation of death.',
      };
    default:
      return undefined;
  }
}

function resolveRelationshipSources(
  pack: CaseContentPack,
  progress: CaseProgressState,
  relId: RelationshipId,
): readonly RelationshipSourceRef[] {
  const candidates = RELATIONSHIP_SOURCE_CANDIDATES[relId] ?? [];
  const versionSet = new Set(progress.unlockedVersionKeys);
  const itemById = new Map(pack.evidenceItems.map((entry) => [entry.id, entry]));

  const refs: RelationshipSourceRef[] = [];
  for (const cit of candidates) {
    if (!progress.unlockedItemIds.includes(cit.itemId)) continue;
    if (!versionSet.has(versionKey(cit.itemId, cit.versionId))) continue;
    const item = itemById.get(cit.itemId);
    const version = item?.versions.find((v) => v.versionId === cit.versionId);
    if (!item || !version) continue;
    refs.push({
      itemId: item.id,
      code: item.code,
      title: item.title,
      versionId: version.versionId,
      versionLabel: version.versionLabel,
      epistemicStatus: version.epistemicStatus,
    });
  }
  return refs;
}

/**
 * Single source of truth projecting strictly unlocked character relationships
 * plus explicitly marked player-authored relationship hypothesis notes.
 *
 * Guarantees:
 * - Never exposes locked relationships in nodes, edges, labels, descriptions, or aria text.
 * - Never merges or confuses player hypotheses with confirmed relationships.
 * - Never auto-confirms whether a player hypothesis matches a hidden truth.
 */
export function projectRelationshipGraph(
  pack: CaseContentPack,
  progress: CaseProgressState,
  visibleCharacters: readonly VisibleCharacterState[],
  playerNotes: readonly DeductionNote[],
): RelationshipGraphView {
  const nodes: RelationshipGraphNode[] = [];
  for (const character of visibleCharacters) {
    if (character.isPlayer) continue;
    const coords = GRAPH_COORDINATES[character.id];
    if (!coords) continue;
    nodes.push({
      id: character.id,
      character,
      x: coords.x,
      y: coords.y,
    });
  }

  const nodeIdSet = new Set(nodes.map((n) => n.id));
  const unlockedRelSet = new Set(progress.unlockedRelationshipIds);

  const confirmedEdges: RelationshipGraphEdge[] = [];
  for (const rel of pack.relationships) {
    if (!unlockedRelSet.has(rel.id)) continue;
    if (!nodeIdSet.has(rel.fromCharacterId) || !nodeIdSet.has(rel.toCharacterId)) {
      continue;
    }
    confirmedEdges.push({
      id: rel.id,
      kind: 'confirmed',
      fromCharacterId: rel.fromCharacterId,
      toCharacterId: rel.toCharacterId,
      label: rel.label,
      description: rel.description,
      epistemicStatus: rel.epistemicStatus,
      sources: resolveRelationshipSources(pack, progress, rel.id),
      boundaryNote: getRelationshipBoundaryNote(rel.id, progress),
    });
  }

  const hypothesisEdges: RelationshipGraphEdge[] = [];
  for (const note of playerNotes) {
    if (note.kind !== 'relationship_hypothesis') continue;
    const linked = note.characterIds.filter((id) => nodeIdSet.has(id));

    let fromId: CharacterId | null = null;
    let toId: CharacterId | null = null;

    if (
      note.relationshipEndpoints &&
      nodeIdSet.has(note.relationshipEndpoints.fromCharacterId) &&
      nodeIdSet.has(note.relationshipEndpoints.toCharacterId) &&
      note.relationshipEndpoints.fromCharacterId !==
        note.relationshipEndpoints.toCharacterId
    ) {
      fromId = note.relationshipEndpoints.fromCharacterId;
      toId = note.relationshipEndpoints.toCharacterId;
    } else if (
      !note.relationshipEndpoints &&
      linked.length === 2 &&
      linked[0] !== linked[1]
    ) {
      // Backward compatibility strictly when exactly two distinct characters are linked.
      // When 3+ characters are linked without explicit endpoints, never guess or silently drop!
      fromId = linked[0]!;
      toId = linked[1]!;
    }

    if (!fromId || !toId) continue;

    const referenceCharacterIds = linked.filter((id) => id !== fromId && id !== toId);

    const noteCitations: RelationshipSourceRef[] = [];
    const versionSet = new Set(progress.unlockedVersionKeys);
    const itemById = new Map(pack.evidenceItems.map((entry) => [entry.id, entry]));
    for (const cit of note.citations) {
      if (!versionSet.has(versionKey(cit.itemId, cit.versionId))) continue;
      const item = itemById.get(cit.itemId);
      const version = item?.versions.find((v) => v.versionId === cit.versionId);
      if (!item || !version) continue;
      noteCitations.push({
        itemId: item.id,
        code: item.code,
        title: item.title,
        versionId: version.versionId,
        versionLabel: version.versionLabel,
        epistemicStatus: version.epistemicStatus,
      });
    }

    hypothesisEdges.push({
      id: `HYP-NOTE-${note.id}`,
      kind: 'player_hypothesis',
      fromCharacterId: fromId,
      toCharacterId: toId,
      label: {
        'zh-CN': note.title || '玩家关系假说（未验证）',
        'en-US': note.title || 'Player Hypothesis (Unverified)',
      },
      description: {
        'zh-CN': note.body,
        'en-US': note.body,
      },
      epistemicStatus: 'player_hypothesis',
      sources: noteCitations,
      boundaryNote: {
        'zh-CN': '这是你主动记录的待验证关系假说，不等同于系统已核实事实。',
        'en-US':
          'This is a player-authored hypothesis awaiting verification, not a confirmed system fact.',
      },
      sourceNoteId: note.id,
      referenceCharacterIds,
    });
  }

  return {
    nodes,
    edges: [...confirmedEdges, ...hypothesisEdges],
    confirmedEdges,
    hypothesisEdges,
  };
}

/**
 * Returns the unlocked interview evidence item ID for a character, or null if locked/none.
 */
export function getCharacterInterviewItemId(
  progress: CaseProgressState,
  characterId: CharacterId,
): EvidenceItemId | null {
  if (characterId === 'CHAR-ROBIN' && progress.unlockedItemIds.includes('E04-B')) {
    return 'E04-B';
  }
  if (characterId === 'CHAR-ELLIOT' && progress.unlockedItemIds.includes('E07-B')) {
    return 'E07-B';
  }
  if (characterId === 'CHAR-DANIEL' && progress.unlockedItemIds.includes('E10-C')) {
    return 'E10-C';
  }
  return null;
}

/**
 * Returns the SVG midpoint coordinates for placing accessible HTML edge hit-targets
 * cleanly between two nodes (supporting offset when parallel edges exist between the
 * same pair of characters).
 */
export function getEdgeAnchorPosition(
  nodesById: ReadonlyMap<CharacterId, RelationshipGraphNode>,
  fromId: CharacterId,
  toId: CharacterId,
  parallelIndex: number,
  parallelCount: number,
): {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly mx: number;
  readonly my: number;
  readonly cx: number;
  readonly cy: number;
} | null {
  const from = nodesById.get(fromId);
  const to = nodesById.get(toId);
  if (!from || !to) return null;

  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  const offsetStep = 44;
  const curveOffset =
    parallelCount <= 1 ? 0 : (parallelIndex - (parallelCount - 1) / 2) * offsetStep;

  const cx = (from.x + to.x) / 2 + nx * curveOffset;
  const cy = (from.y + to.y) / 2 + ny * curveOffset;

  // Quadratic Bezier midpoint at t = 0.5
  const mx = 0.25 * from.x + 0.5 * cx + 0.25 * to.x;
  const my = 0.25 * from.y + 0.5 * cy + 0.25 * to.y;

  return {
    x1: from.x,
    y1: from.y,
    x2: to.x,
    y2: to.y,
    cx,
    cy,
    mx,
    my,
  };
}
