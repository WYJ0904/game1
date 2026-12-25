import {
  CASE_001_CEO_INTERVIEW_NODES,
  CASE_001_LAWYER_INTERVIEW_NODES,
  CASE_001_PARTNER_INTERVIEW_NODES,
  getVisibleCharacterState,
  getVisibleVersions,
  isUnlockConditionSatisfied,
  versionKey,
} from '@/content';
import type {
  CaseContentPack,
  CaseProgressState,
  CaseStage,
  CeoInterviewNode,
  CeoInterviewTopicId,
  CharacterRelationship,
  EvidenceItem,
  EvidenceItemCategory,
  EvidenceItemId,
  EvidencePackage,
  EvidenceVersionId,
  LawyerInterviewNode,
  LawyerInterviewTopicId,
  PartnerInterviewNode,
  PartnerInterviewTopicId,
  VisibleCharacterState,
} from '@/content';
import type { CharacterId, EvidencePackageId } from '@/content/schema';
import type {
  PinnedEvidenceItem,
  ResolvedPinnedItemView,
  VisibleAttachmentView,
  VisibleEvidenceItemView,
  VisibleEvidencePackageView,
  WorkbenchCategoryFilter,
} from './types';

/**
 * Display-layer sanitizer stripping internal task-number markers from
 * content-pack metadata fields while keeping Task 02 source files intact.
 */
export function sanitizePlayerText(text: string): string {
  return text
    .replace(/非血腥示意（图件待\s*Task\s*\d+）/gi, '非血腥现场平面示意')
    .replace(/Non-graphic diagram\s*\(Task\s*\d+\)/gi, 'Non-graphic floor schematic')
    .replace(/（图件待\s*Task\s*\d+）/gi, '（图件待归档）')
    .replace(/；视频待\s*Task\s*\d+/gi, '；影像待归档')
    .replace(/\(Task\s*\d+\)/gi, '(pending archive)')
    .replace(/video in Task\s*\d+/gi, 'video pending archive')
    .replace(/\s*·?\s*Task\s*\d+/gi, '')
    .trim();
}

export function isItemUnlocked(
  pack: CaseContentPack,
  progress: CaseProgressState,
  itemId: EvidenceItemId,
): boolean {
  if (!progress.unlockedItemIds.includes(itemId)) return false;
  return pack.evidenceItems.some((item) => item.id === itemId);
}

export function isVersionUnlocked(
  pack: CaseContentPack,
  progress: CaseProgressState,
  itemId: EvidenceItemId,
  versionId: EvidenceVersionId,
): boolean {
  if (!isItemUnlocked(pack, progress, itemId)) return false;
  const item = pack.evidenceItems.find((entry) => entry.id === itemId);
  if (!item) return false;
  if (!item.versions.some((v) => v.versionId === versionId)) return false;
  return progress.unlockedVersionKeys.includes(versionKey(itemId, versionId));
}

export function getVisibleStages(
  pack: CaseContentPack,
  progress: CaseProgressState,
): readonly CaseStage[] {
  return pack.stages
    .filter((stage) => progress.unlockedStageIds.includes(stage.id))
    .slice()
    .sort((a, b) => a.order - b.order);
}

export function getCurrentStage(
  pack: CaseContentPack,
  progress: CaseProgressState,
): CaseStage | null {
  const stages = getVisibleStages(pack, progress);
  return stages.length > 0 ? (stages[stages.length - 1] ?? null) : null;
}

/**
 * Projects an unlocked EvidenceItem with ONLY its unlocked versions and
 * runtime-visible, unlocked, non-reference attachment IDs so locked payloads
 * never leak out of selector APIs.
 */
function projectVisibleItem(
  pack: CaseContentPack,
  progress: CaseProgressState,
  item: EvidenceItem,
): EvidenceItem {
  const assetById = new Map(pack.assets.map((asset) => [asset.id, asset]));
  const visibleRelatedAssetIds = item.relatedAssetIds?.filter((assetId) => {
    const asset = assetById.get(assetId);
    if (!asset || !asset.runtimeVisible || asset.referenceOnly) return false;
    return (
      asset.visibility === 'initial' ||
      isUnlockConditionSatisfied(asset.unlockCondition, progress)
    );
  });

  const { linkedEventId: _hiddenEventId, ...publicItem } = item;
  void _hiddenEventId;

  return {
    ...publicItem,
    relatedAssetIds: visibleRelatedAssetIds,
    versions: getVisibleVersions(pack, progress, item.id),
  };
}

/**
 * Projects an EvidencePackage so its itemIds array ONLY lists items that are
 * currently unlocked with at least one unlocked version.
 */
function projectVisiblePackage(
  pkg: EvidencePackage,
  visibleItemIds: ReadonlySet<EvidenceItemId>,
): EvidencePackage {
  return {
    ...pkg,
    itemIds: pkg.itemIds.filter((id) => visibleItemIds.has(id)),
  };
}

export function getVisibleEvidenceItems(
  pack: CaseContentPack,
  progress: CaseProgressState,
): readonly EvidenceItem[] {
  const unlockedSet = new Set(progress.unlockedItemIds);
  return pack.evidenceItems
    .filter((item) => unlockedSet.has(item.id))
    .map((item) => projectVisibleItem(pack, progress, item))
    .filter((item) => item.versions.length > 0);
}

/**
 * Returns ONLY packages containing at least one unlocked item, containing ONLY
 * unlocked items and unlocked versions. Package itemIds are strictly filtered
 * so partially unlocked packages never carry locked item references.
 */
export function getVisibleEvidencePackages(
  pack: CaseContentPack,
  progress: CaseProgressState,
): readonly VisibleEvidencePackageView[] {
  const unlockedSet = new Set(progress.unlockedItemIds);
  const itemsById = new Map(pack.evidenceItems.map((item) => [item.id, item]));

  return pack.evidencePackages
    .slice()
    .sort((a, b) => a.order - b.order)
    .map((pkg) => {
      const items = pkg.itemIds
        .filter((id) => unlockedSet.has(id))
        .map((id) => itemsById.get(id))
        .filter((item): item is EvidenceItem => item !== undefined)
        .map((item) => projectVisibleItem(pack, progress, item))
        .filter((item) => item.versions.length > 0);
      const visibleItemIds = new Set(items.map((item) => item.id));
      return { pkg: projectVisiblePackage(pkg, visibleItemIds), items };
    })
    .filter((entry) => entry.items.length > 0);
}

export function getVisibleCategories(
  pack: CaseContentPack,
  progress: CaseProgressState,
): readonly EvidenceItemCategory[] {
  const categories = new Set<EvidenceItemCategory>();
  for (const item of getVisibleEvidenceItems(pack, progress)) {
    categories.add(item.category);
  }
  return Array.from(categories);
}

export function filterVisibleEvidencePackages(
  packages: readonly VisibleEvidencePackageView[],
  activePackageId: EvidencePackageId | 'all',
  categoryFilter: WorkbenchCategoryFilter,
): readonly VisibleEvidencePackageView[] {
  return packages
    .filter((entry) => activePackageId === 'all' || entry.pkg.id === activePackageId)
    .map((entry) => ({
      pkg: entry.pkg,
      items:
        categoryFilter === 'all'
          ? entry.items
          : entry.items.filter((item) => item.category === categoryFilter),
    }))
    .filter((entry) => entry.items.length > 0);
}

export function getVisibleEvidenceItemDetail(
  pack: CaseContentPack,
  progress: CaseProgressState,
  itemId: EvidenceItemId | null,
): VisibleEvidenceItemView | null {
  if (!itemId || !progress.unlockedItemIds.includes(itemId)) return null;
  const rawItem = pack.evidenceItems.find((entry) => entry.id === itemId);
  if (!rawItem) return null;
  const item = projectVisibleItem(pack, progress, rawItem);
  if (item.versions.length === 0) return null;
  const rawPkg =
    pack.evidencePackages.find((entry) => entry.id === item.packageId) ?? null;
  let pkg: EvidencePackage | null = null;
  if (rawPkg) {
    const visibleIds = new Set(
      getVisibleEvidenceItems(pack, progress)
        .filter((entry) => entry.packageId === rawPkg.id)
        .map((entry) => entry.id),
    );
    pkg = projectVisiblePackage(rawPkg, visibleIds);
  }
  return { item, pkg, versions: item.versions };
}

/**
 * Projects only runtime-visible, unlocked non-reference attachments.
 * Never exposes filenames, Drive URLs, verification notes, or Task numbers.
 */
export function getVisibleItemAttachments(
  pack: CaseContentPack,
  progress: CaseProgressState,
  item: EvidenceItem,
): readonly VisibleAttachmentView[] {
  if (!item.relatedAssetIds || item.relatedAssetIds.length === 0) return [];
  const assetsById = new Map(pack.assets.map((asset) => [asset.id, asset]));
  const result: VisibleAttachmentView[] = [];
  for (const assetId of item.relatedAssetIds) {
    const asset = assetsById.get(assetId);
    if (!asset || !asset.runtimeVisible || asset.referenceOnly) continue;
    const unlocked =
      asset.visibility === 'initial' ||
      isUnlockConditionSatisfied(asset.unlockCondition, progress);
    if (!unlocked) continue;
    result.push({
      id: asset.id,
      kind: asset.kind,
      status: asset.status,
      alt: asset.alt,
      isPlaceholder: asset.status !== 'physically_verified_local',
    });
  }
  return result;
}

/**
 * Always projects characters through Task 02's getVisibleCharacterState filter.
 * Raw CharacterProfile objects never leave this module.
 */
export function getVisibleCharacters(
  pack: CaseContentPack,
  progress: CaseProgressState,
): readonly VisibleCharacterState[] {
  return pack.characters
    .map((character) => getVisibleCharacterState(pack, progress, character.id))
    .filter((entry): entry is VisibleCharacterState => entry !== null);
}

export function getVisibleCharacterRelationships(
  pack: CaseContentPack,
  progress: CaseProgressState,
  characterId: CharacterId,
): readonly CharacterRelationship[] {
  return pack.relationships.filter(
    (rel) =>
      progress.unlockedRelationshipIds.includes(rel.id) &&
      (rel.fromCharacterId === characterId || rel.toCharacterId === characterId),
  );
}

/**
 * Resolves a pinned citation against exact (itemId, versionId).
 * Never substitutes another version or resolves locked content.
 */
export function resolvePinnedItemView(
  pack: CaseContentPack,
  progress: CaseProgressState,
  pin: PinnedEvidenceItem,
): ResolvedPinnedItemView | null {
  if (!isVersionUnlocked(pack, progress, pin.itemId, pin.versionId)) return null;
  const rawItem = pack.evidenceItems.find((entry) => entry.id === pin.itemId);
  if (!rawItem) return null;
  const item = projectVisibleItem(pack, progress, rawItem);
  const version = item.versions.find((entry) => entry.versionId === pin.versionId);
  if (!version) return null;
  return { pin, item, version };
}

/**
 * Returns the full package count strictly for internal diagnostics / tests.
 * Must not be rendered in spoiler-free initial player views.
 */
export function getPackPackageCount(pack: CaseContentPack): number {
  return pack.evidencePackages.length;
}

export function isRobinAlternatePortraitUnlocked(progress: CaseProgressState): boolean {
  return progress.unlockedPortraitAssetIds.includes('ASSET-CHAR-ROBIN-PRIVATE');
}

export function isAlexAlternatePortraitUnlocked(progress: CaseProgressState): boolean {
  return progress.unlockedPortraitAssetIds.includes('ASSET-CHAR-ALEX-PRIVATE');
}

export function isPartnerInterviewNodeUnlocked(
  progress: CaseProgressState,
  node: PartnerInterviewNode,
): boolean {
  return isUnlockConditionSatisfied(node.unlockCondition, progress);
}

/**
 * Returns only unlocked partner interview nodes whose prerequisite branch topic
 * (if any) has been explored. Strictly prevents T01 or T02 branches from leaking
 * before their corresponding formal triggers resolve.
 */
export function getVisiblePartnerInterviewNodes(
  progress: CaseProgressState,
  askedTopicIds: readonly PartnerInterviewTopicId[],
): readonly PartnerInterviewNode[] {
  const askedSet = new Set(askedTopicIds);
  return CASE_001_PARTNER_INTERVIEW_NODES.filter((node) => {
    if (!isPartnerInterviewNodeUnlocked(progress, node)) return false;
    if (node.parentTopicId && !askedSet.has(node.parentTopicId)) return false;
    return true;
  });
}

export function isLawyerInterviewNodeUnlocked(
  progress: CaseProgressState,
  node: LawyerInterviewNode,
): boolean {
  return isUnlockConditionSatisfied(node.unlockCondition, progress);
}

/**
 * Returns only unlocked lawyer interview nodes whose prerequisite branch topic
 * (if any) has been explored. Strictly prevents post-T06 past-case & leak
 * disclosure nodes from leaking before formal T06 resolves.
 */
export function getVisibleLawyerInterviewNodes(
  progress: CaseProgressState,
  askedTopicIds: readonly LawyerInterviewTopicId[],
): readonly LawyerInterviewNode[] {
  const askedSet = new Set(askedTopicIds);
  return CASE_001_LAWYER_INTERVIEW_NODES.filter((node) => {
    if (!isLawyerInterviewNodeUnlocked(progress, node)) return false;
    if (node.parentTopicId && !askedSet.has(node.parentTopicId)) return false;
    return true;
  });
}

export function isCeoInterviewNodeUnlocked(
  progress: CaseProgressState,
  node: CeoInterviewNode,
): boolean {
  return isUnlockConditionSatisfied(node.unlockCondition, progress);
}

/**
 * Returns only unlocked CEO interview nodes whose prerequisite branch topic
 * (if any) has been explored. Strictly prevents post-T07 confession nodes
 * from leaking before formal T07 resolves.
 */
export function getVisibleCeoInterviewNodes(
  progress: CaseProgressState,
  askedTopicIds: readonly CeoInterviewTopicId[],
): readonly CeoInterviewNode[] {
  const askedSet = new Set(askedTopicIds);
  return CASE_001_CEO_INTERVIEW_NODES.filter((node) => {
    if (!isCeoInterviewNodeUnlocked(progress, node)) return false;
    if (node.parentTopicId && !askedSet.has(node.parentTopicId)) return false;
    return true;
  });
}
