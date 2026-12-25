import type { CaseContentPack, EpistemicStatus, UnlockCondition } from './caseSchema.ts';
import {
  createInitialCaseProgress,
  evaluateCaseReport,
  evaluateCaseTrigger,
  versionKey,
} from './engine.ts';

export interface ContentValidationIssue {
  readonly code: string;
  readonly severity: 'error' | 'warning';
  readonly path: string;
  readonly message: string;
}

export interface ContentValidationReport {
  readonly caseId: string;
  readonly contentVersion: string;
  readonly valid: boolean;
  readonly errors: readonly ContentValidationIssue[];
  readonly warnings: readonly ContentValidationIssue[];
  readonly stats: {
    readonly characters: number;
    readonly relationships: number;
    readonly characterAssets: number;
    readonly characterPortraits: number;
    readonly characterSheets: number;
    readonly stages: number;
    readonly timelineEvents: number;
    readonly evidencePackages: number;
    readonly evidenceItems: number;
    readonly evidenceVersions: number;
    readonly triggers: number;
    readonly endings: number;
    readonly reachableStages: number;
    readonly reachableItems: number;
    readonly reachableVersions: number;
    readonly reachableTriggers: number;
    readonly preConfessionReachableTriggers: readonly string[];
  };
}

const EXPECTED_STAGES = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'] as const;
const EXPECTED_PACKAGES = [
  'E01',
  'E02',
  'E03',
  'E04',
  'E05',
  'E06',
  'E07',
  'E08',
  'E09',
  'E10',
] as const;
const EXPECTED_TRIGGERS = [
  'T01',
  'T02',
  'T03',
  'T04',
  'T05',
  'T06',
  'T07',
  'T08',
  'T09',
  'T10',
  'T11',
] as const;
const EXPECTED_ENDINGS = ['END-A', 'END-B', 'END-C', 'END-D'] as const;

const EXPECTED_CHARACTER_FILES = [
  'alex_public.jpg',
  'alex_public_sheet.jpg',
  'alex_private.jpg',
  'alex_private_sheet.jpg',
  'robin_public.jpg',
  'robin_public_sheet.jpg',
  'robin_private.jpg',
  'robin_private_sheet.jpg',
  'daniel_reed.jpg',
  'daniel_reed_sheet.jpg',
  'elliot_shaw.jpg',
  'elliot_shaw_sheet.jpg',
  'claire_reed.jpg',
  'claire_reed_sheet.jpg',
] as const;

const PLACEHOLDER_TEXT_PATTERNS = [/\bTODO\b/i, /\bTBD\b/i, /lorem ipsum/i, /占位数据/];

function isLocalizedText(value: unknown): value is Record<'zh-CN' | 'en-US', unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const keys = Object.keys(value);
  return keys.length === 2 && keys.includes('zh-CN') && keys.includes('en-US');
}

function checkLocalizedStrings(
  node: unknown,
  path: string,
  addError: (code: string, path: string, message: string) => void,
): void {
  if (isLocalizedText(node)) {
    for (const locale of ['zh-CN', 'en-US'] as const) {
      const text = node[locale];
      if (typeof text !== 'string' || text.trim().length === 0) {
        addError(
          'I18N_MISSING',
          `${path}.${locale}`,
          `Missing or empty ${locale} translation.`,
        );
      } else {
        for (const pattern of PLACEHOLDER_TEXT_PATTERNS) {
          if (pattern.test(text)) {
            addError(
              'PLACEHOLDER_TEXT',
              `${path}.${locale}`,
              `Disallowed placeholder text matching ${pattern}.`,
            );
          }
        }
      }
    }
    return;
  }

  if (Array.isArray(node)) {
    node.forEach((item, index) =>
      checkLocalizedStrings(item, `${path}[${index}]`, addError),
    );
    return;
  }

  if (typeof node === 'object' && node !== null) {
    for (const [key, val] of Object.entries(node)) {
      checkLocalizedStrings(val, `${path}.${key}`, addError);
    }
  }
}

function checkUniqueIds(
  values: readonly string[],
  label: string,
  addError: (code: string, path: string, message: string) => void,
): Set<string> {
  const seen = new Set<string>();
  for (const id of values) {
    if (!id || id.trim().length === 0) {
      addError('EMPTY_ID', label, `${label} contains an empty ID.`);
      continue;
    }
    if (seen.has(id)) {
      addError('DUPLICATE_ID', `${label}.${id}`, `Duplicate ${label} ID: ${id}`);
    }
    seen.add(id);
  }
  return seen;
}

function checkUnlockConditionRefs(
  condition: UnlockCondition | undefined,
  path: string,
  stageIds: Set<string>,
  itemIds: Set<string>,
  versionKeys: Set<string>,
  triggerIds: Set<string>,
  addError: (code: string, path: string, message: string) => void,
): void {
  if (!condition) return;
  for (const id of condition.stagesUnlocked ?? []) {
    if (!stageIds.has(id)) {
      addError('BROKEN_REF', `${path}.stagesUnlocked`, `Unknown stage ID: ${id}`);
    }
  }
  for (const id of condition.itemsUnlocked ?? []) {
    if (!itemIds.has(id)) {
      addError('BROKEN_REF', `${path}.itemsUnlocked`, `Unknown evidence item ID: ${id}`);
    }
  }
  for (const v of condition.versionsUnlocked ?? []) {
    if (!versionKeys.has(versionKey(v.itemId, v.versionId))) {
      addError(
        'BROKEN_REF',
        `${path}.versionsUnlocked`,
        `Unknown evidence version: ${v.itemId}@${v.versionId}`,
      );
    }
  }
  for (const id of condition.triggersResolved ?? []) {
    if (!triggerIds.has(id)) {
      addError('BROKEN_REF', `${path}.triggersResolved`, `Unknown trigger ID: ${id}`);
    }
  }
  for (const id of condition.anyOfTriggersResolved ?? []) {
    if (!triggerIds.has(id)) {
      addError(
        'BROKEN_REF',
        `${path}.anyOfTriggersResolved`,
        `Unknown trigger ID: ${id}`,
      );
    }
  }
}

function checkForbiddenTerms(
  text: string,
  terms: readonly string[],
  code: string,
  path: string,
  addError: (code: string, path: string, message: string) => void,
): void {
  const lower = text.toLowerCase();
  for (const term of terms) {
    if (lower.includes(term.toLowerCase())) {
      addError(
        code,
        path,
        `Potential spoiler leak: text contains forbidden term "${term}".`,
      );
    }
  }
}

/**
 * Pure static + dynamic simulator validator for a CaseContentPack.
 * Verifies uniqueness, referential integrity, bilingual completeness, evidence versioning,
 * timeline consistency, DAG acyclicity, zero soft-locks, pre-confession truth path,
 * all 4 ending reachability, true-ending anti-bypass, and spoiler leak prevention.
 */
export function validateCaseContentPack(pack: CaseContentPack): ContentValidationReport {
  const errors: ContentValidationIssue[] = [];
  const warnings: ContentValidationIssue[] = [];

  const addError = (code: string, path: string, message: string) => {
    errors.push({ code, severity: 'error', path, message });
  };
  const addWarning = (code: string, path: string, message: string) => {
    warnings.push({ code, severity: 'warning', path, message });
  };

  // 1. Unique IDs across all entity collections
  const assetIds = checkUniqueIds(
    pack.assets.map((a) => a.id),
    'assets',
    addError,
  );
  const characterIds = checkUniqueIds(
    pack.characters.map((c) => c.id),
    'characters',
    addError,
  );
  const hiddenFactIds = checkUniqueIds(
    pack.characters.flatMap((c) => c.hiddenFacts.map((f) => f.id)),
    'hiddenFacts',
    addError,
  );
  const relationshipIds = checkUniqueIds(
    pack.relationships.map((r) => r.id),
    'relationships',
    addError,
  );
  const stageIds = checkUniqueIds(
    pack.stages.map((s) => s.id),
    'stages',
    addError,
  );
  const objectiveIds = checkUniqueIds(
    pack.stages.flatMap((s) => s.objectives.map((o) => o.id)),
    'stageObjectives',
    addError,
  );
  void objectiveIds;
  const timelineIds = checkUniqueIds(
    pack.timeline.map((t) => t.id),
    'timeline',
    addError,
  );
  void timelineIds;
  const packageIds = checkUniqueIds(
    pack.evidencePackages.map((p) => p.id),
    'evidencePackages',
    addError,
  );
  const itemIds = checkUniqueIds(
    pack.evidenceItems.map((i) => i.id),
    'evidenceItems',
    addError,
  );
  const triggerIds = checkUniqueIds(
    pack.triggers.map((t) => t.id),
    'triggers',
    addError,
  );
  const endingIds = checkUniqueIds(
    pack.endings.map((e) => e.id),
    'endings',
    addError,
  );

  // Global cross-entity ID uniqueness check
  const allTopLevelIds = [
    ...pack.assets.map((x) => x.id),
    ...pack.characters.map((x) => x.id),
    ...pack.characters.flatMap((c) => c.hiddenFacts.map((f) => f.id)),
    ...pack.relationships.map((x) => x.id),
    ...pack.stages.map((x) => x.id),
    ...pack.timeline.map((x) => x.id),
    ...pack.evidencePackages.map((x) => x.id),
    ...pack.evidenceItems.map((x) => x.id),
    ...pack.triggers.map((x) => x.id),
    ...pack.endings.map((x) => x.id),
  ];
  checkUniqueIds(allTopLevelIds, 'globalIds', addError);

  // Verify exact expected formal sets for Case 001
  if (pack.metadata.caseId === 'case-001-final-command') {
    for (const id of EXPECTED_STAGES) {
      if (!stageIds.has(id))
        addError('MISSING_STAGE', id, `Missing required stage ${id}.`);
    }
    for (const id of EXPECTED_PACKAGES) {
      if (!packageIds.has(id))
        addError('MISSING_PACKAGE', id, `Missing required package ${id}.`);
    }
    for (const id of EXPECTED_TRIGGERS) {
      if (!triggerIds.has(id))
        addError('MISSING_TRIGGER', id, `Missing required trigger ${id}.`);
    }
    for (const id of EXPECTED_ENDINGS) {
      if (!endingIds.has(id))
        addError('MISSING_ENDING', id, `Missing required ending ${id}.`);
    }
  }

  // Build version lookup & check version validity + epistemic status coverage
  const versionKeys = new Set<string>();
  const epistemicCoverage = new Set<EpistemicStatus>();

  for (const item of pack.evidenceItems) {
    if (!packageIds.has(item.packageId)) {
      addError(
        'BROKEN_REF',
        `evidenceItems.${item.id}.packageId`,
        `Unknown package ID: ${item.packageId}`,
      );
    }
    if (item.versions.length === 0) {
      addError(
        'EMPTY_VERSIONS',
        `evidenceItems.${item.id}`,
        `Evidence item ${item.id} has no versions.`,
      );
    }
    const localVersions = new Set<string>();
    const localVersionOrder = new Map<string, number>();
    let prevOrder = 0;

    for (const v of item.versions) {
      if (localVersions.has(v.versionId)) {
        addError(
          'DUPLICATE_VERSION',
          `evidenceItems.${item.id}.versions.${v.versionId}`,
          `Duplicate versionId ${v.versionId} in ${item.id}.`,
        );
      }
      if (v.versionOrder <= prevOrder) {
        addError(
          'VERSION_ORDER',
          `evidenceItems.${item.id}.versions.${v.versionId}`,
          `Version order must strictly increase (got ${v.versionOrder} after ${prevOrder}).`,
        );
      }
      if (v.supersedesVersionId) {
        const supersededOrder = localVersionOrder.get(v.supersedesVersionId);
        if (supersededOrder === undefined || supersededOrder >= v.versionOrder) {
          addError(
            'INVALID_SUPERSEDES',
            `evidenceItems.${item.id}.versions.${v.versionId}`,
            `supersedesVersionId "${v.supersedesVersionId}" must reference an earlier version in ${item.id}.`,
          );
        }
      }
      prevOrder = v.versionOrder;
      localVersions.add(v.versionId);
      localVersionOrder.set(v.versionId, v.versionOrder);
      versionKeys.add(versionKey(item.id, v.versionId));
      epistemicCoverage.add(v.epistemicStatus);
    }
  }

  for (const requiredStatus of [
    'objective_fact',
    'witness_testimony',
    'investigation_hypothesis',
    'final_conclusion',
  ] as const) {
    if (!epistemicCoverage.has(requiredStatus)) {
      addError(
        'MISSING_EPISTEMIC_STATUS',
        'evidenceItems',
        `Evidence dataset must represent epistemic status "${requiredStatus}".`,
      );
    }
  }

  // 2. Bilingual completeness & placeholder scan across entire content pack
  checkLocalizedStrings(pack, 'pack', addError);

  // 3. Asset manifest verification (14 official character files)
  const characterAssets = pack.assets.filter(
    (a) => a.kind === 'character_portrait' || a.kind === 'character_reference_sheet',
  );
  const characterPortraits = characterAssets.filter(
    (a) => a.kind === 'character_portrait',
  );
  const characterSheets = characterAssets.filter(
    (a) => a.kind === 'character_reference_sheet',
  );

  if (pack.metadata.caseId === 'case-001-final-command') {
    if (characterAssets.length !== 14) {
      addError(
        'ASSET_COUNT',
        'assets',
        `Expected 14 character assets (7 portraits + 7 sheets), got ${characterAssets.length}.`,
      );
    }
    const fileSet = new Set(characterAssets.map((a) => a.filename));
    for (const filename of EXPECTED_CHARACTER_FILES) {
      if (!fileSet.has(filename)) {
        addError(
          'MISSING_CHARACTER_ASSET',
          `assets.${filename}`,
          `Missing asset ${filename}.`,
        );
      }
    }
  }

  for (const sheet of characterSheets) {
    if (!sheet.referenceOnly || sheet.runtimeVisible) {
      addError(
        'SHEET_RUNTIME_FLAG',
        `assets.${sheet.id}`,
        `Reference sheet ${sheet.id} must be referenceOnly=true and runtimeVisible=false.`,
      );
    }
  }
  for (const portrait of characterPortraits) {
    if (portrait.variant === 'private' && portrait.visibility === 'initial') {
      addError(
        'SPOILER_PORTRAIT_INITIAL',
        `assets.${portrait.id}`,
        `Private portrait ${portrait.id} must NOT be visible initially.`,
      );
    }
    if (portrait.dimensions?.width !== 895 || portrait.dimensions?.height !== 1120) {
      addWarning(
        'PORTRAIT_DIMENSIONS',
        `assets.${portrait.id}`,
        `Expected portrait dimensions 895x1120 for ${portrait.id}.`,
      );
    }
  }

  for (const asset of characterAssets) {
    if (
      asset.status === 'plan_recorded_drive_original' &&
      asset.verificationMeta.physicallyInspectedThisSession
    ) {
      addError(
        'ASSET_VERIFICATION_MISMATCH',
        `assets.${asset.id}`,
        `Asset ${asset.id} marked plan_recorded_drive_original cannot claim physicallyInspectedThisSession=true.`,
      );
    }
  }

  // 4. Referential integrity across entities
  for (const asset of pack.assets) {
    if (asset.characterId && !characterIds.has(asset.characterId)) {
      addError(
        'BROKEN_REF',
        `assets.${asset.id}.characterId`,
        `Unknown characterId: ${asset.characterId}`,
      );
    }
    checkUnlockConditionRefs(
      asset.unlockCondition,
      `assets.${asset.id}.unlockCondition`,
      stageIds,
      itemIds,
      versionKeys,
      triggerIds,
      addError,
    );
  }

  for (const ch of pack.characters) {
    const { publicPortraitId, privatePortraitId, referenceSheetIds } =
      ch.portraitAssetIds;
    if (publicPortraitId && !assetIds.has(publicPortraitId)) {
      addError(
        'BROKEN_REF',
        `characters.${ch.id}.publicPortraitId`,
        `Unknown asset ID: ${publicPortraitId}`,
      );
    }
    if (privatePortraitId && !assetIds.has(privatePortraitId)) {
      addError(
        'BROKEN_REF',
        `characters.${ch.id}.privatePortraitId`,
        `Unknown asset ID: ${privatePortraitId}`,
      );
    }
    for (const refId of referenceSheetIds) {
      if (!assetIds.has(refId)) {
        addError(
          'BROKEN_REF',
          `characters.${ch.id}.referenceSheetIds`,
          `Unknown sheet asset ID: ${refId}`,
        );
      }
    }
    for (const fact of ch.hiddenFacts) {
      checkUnlockConditionRefs(
        fact.unlockCondition,
        `characters.${ch.id}.hiddenFacts.${fact.id}.unlockCondition`,
        stageIds,
        itemIds,
        versionKeys,
        triggerIds,
        addError,
      );
    }
  }

  for (const rel of pack.relationships) {
    if (!characterIds.has(rel.fromCharacterId)) {
      addError(
        'BROKEN_REF',
        `relationships.${rel.id}.fromCharacterId`,
        `Unknown character ID: ${rel.fromCharacterId}`,
      );
    }
    if (!characterIds.has(rel.toCharacterId)) {
      addError(
        'BROKEN_REF',
        `relationships.${rel.id}.toCharacterId`,
        `Unknown character ID: ${rel.toCharacterId}`,
      );
    }
    checkUnlockConditionRefs(
      rel.unlockCondition,
      `relationships.${rel.id}.unlockCondition`,
      stageIds,
      itemIds,
      versionKeys,
      triggerIds,
      addError,
    );
  }

  for (const stage of pack.stages) {
    checkUnlockConditionRefs(
      stage.unlockCondition,
      `stages.${stage.id}.unlockCondition`,
      stageIds,
      itemIds,
      versionKeys,
      triggerIds,
      addError,
    );
    for (const pkgId of stage.accessiblePackageIds) {
      if (!packageIds.has(pkgId)) {
        addError(
          'BROKEN_REF',
          `stages.${stage.id}.accessiblePackageIds`,
          `Unknown package ID: ${pkgId}`,
        );
      }
    }
    for (const obj of stage.objectives) {
      for (const trigId of obj.completionTriggers ?? []) {
        if (!triggerIds.has(trigId)) {
          addError(
            'BROKEN_REF',
            `stages.${stage.id}.objectives.${obj.id}`,
            `Unknown trigger ID: ${trigId}`,
          );
        }
      }
    }
  }

  for (const pkg of pack.evidencePackages) {
    if (!stageIds.has(pkg.stageId)) {
      addError(
        'BROKEN_REF',
        `evidencePackages.${pkg.id}.stageId`,
        `Unknown stage ID: ${pkg.stageId}`,
      );
    }
    for (const id of pkg.itemIds) {
      if (!itemIds.has(id)) {
        addError(
          'BROKEN_REF',
          `evidencePackages.${pkg.id}.itemIds`,
          `Unknown item ID: ${id}`,
        );
      }
    }
  }

  // Ensure every evidence item belongs to its package's itemIds
  for (const item of pack.evidenceItems) {
    const pkg = pack.evidencePackages.find((p) => p.id === item.packageId);
    if (pkg && !pkg.itemIds.includes(item.id)) {
      addError(
        'PACKAGE_ITEM_MISMATCH',
        `evidenceItems.${item.id}`,
        `Item ${item.id} references package ${pkg.id}, but is missing from package.itemIds.`,
      );
    }
    checkUnlockConditionRefs(
      item.unlockCondition,
      `evidenceItems.${item.id}.unlockCondition`,
      stageIds,
      itemIds,
      versionKeys,
      triggerIds,
      addError,
    );
    for (const chId of item.relatedCharacterIds) {
      if (!characterIds.has(chId)) {
        addError(
          'BROKEN_REF',
          `evidenceItems.${item.id}.relatedCharacterIds`,
          `Unknown character ID: ${chId}`,
        );
      }
    }
    for (const aId of item.relatedAssetIds ?? []) {
      if (!assetIds.has(aId)) {
        addError(
          'BROKEN_REF',
          `evidenceItems.${item.id}.relatedAssetIds`,
          `Unknown asset ID: ${aId}`,
        );
      }
    }
    for (const v of item.versions) {
      checkUnlockConditionRefs(
        v.unlockCondition,
        `evidenceItems.${item.id}.versions.${v.versionId}.unlockCondition`,
        stageIds,
        itemIds,
        versionKeys,
        triggerIds,
        addError,
      );
    }
  }

  // Shared event ID check for E10 dual-tier audit
  if (pack.metadata.caseId === 'case-001-final-command') {
    const e10a = pack.evidenceItems.find((i) => i.id === 'E10-A');
    const e10b = pack.evidenceItems.find((i) => i.id === 'E10-B');
    const mgmtRows = e10a?.versions.flatMap((v) => v.auditRows ?? []) ?? [];
    const devRows = e10b?.versions.flatMap((v) => v.auditRows ?? []) ?? [];
    const mgmtHasR8841 = mgmtRows.some(
      (r) => r.sharedEventId === 'R-8841' && r.tier === 'management',
    );
    const devHasR8841 = devRows.some(
      (r) => r.sharedEventId === 'R-8841' && r.tier === 'device',
    );
    if (!mgmtHasR8841 || !devHasR8841) {
      addError(
        'MISSING_SHARED_EVENT_ID',
        'evidenceItems.E10',
        'E10-A (management) and E10-B (device) must both contain sharedEventId "R-8841".',
      );
    }
  }

  // 5. Timeline consistency (chronological order + exact vs interval separation)
  let prevStart = -1;
  for (const event of pack.timeline) {
    if (event.startMinute > event.endMinute) {
      addError(
        'TIMELINE_RANGE',
        `timeline.${event.id}`,
        `startMinute (${event.startMinute}) exceeds endMinute (${event.endMinute}).`,
      );
    }
    if (event.timeKind === 'exact' && event.startMinute !== event.endMinute) {
      addError(
        'TIMELINE_EXACT_MISMATCH',
        `timeline.${event.id}`,
        `Exact timestamp event ${event.id} must have startMinute === endMinute.`,
      );
    }
    if (event.isForensicEstimate && event.timeKind !== 'interval') {
      addError(
        'TIMELINE_FORENSIC_INTERVAL',
        `timeline.${event.id}`,
        `Forensic estimate event ${event.id} must use timeKind="interval".`,
      );
    }
    if (event.startMinute < prevStart) {
      addError(
        'TIMELINE_ORDER',
        `timeline.${event.id}`,
        `Timeline event ${event.id} (${event.displayTime}) appears before previous startMinute (${prevStart}).`,
      );
    }
    prevStart = event.startMinute;

    for (const id of event.supportingItemIds) {
      if (!itemIds.has(id)) {
        addError(
          'BROKEN_REF',
          `timeline.${event.id}.supportingItemIds`,
          `Unknown item ID: ${id}`,
        );
      }
    }
    for (const id of event.involvedCharacterIds) {
      if (!characterIds.has(id)) {
        addError(
          'BROKEN_REF',
          `timeline.${event.id}.involvedCharacterIds`,
          `Unknown character ID: ${id}`,
        );
      }
    }
    checkUnlockConditionRefs(
      event.trueEventUnlockCondition,
      `timeline.${event.id}.trueEventUnlockCondition`,
      stageIds,
      itemIds,
      versionKeys,
      triggerIds,
      addError,
    );
  }

  // Case 001 key causal ordering assertions
  if (pack.metadata.caseId === 'case-001-final-command') {
    const byId = new Map(pack.timeline.map((e) => [e.id, e]));
    const drug = byId.get('TL-01');
    const anomaly = byId.get('TL-02');
    const autoTask = byId.get('TL-03');
    const ceoReq = byId.get('TL-05');
    const accident = byId.get('TL-06');
    const death = byId.get('TL-07');
    const partnerArrival = byId.get('TL-08');
    const anonCall = byId.get('TL-10');

    if (
      drug &&
      anomaly &&
      autoTask &&
      ceoReq &&
      accident &&
      death &&
      partnerArrival &&
      anonCall
    ) {
      if (!(
        drug.startMinute < anomaly.startMinute &&
        anomaly.startMinute < autoTask.startMinute &&
        autoTask.startMinute < ceoReq.startMinute &&
        ceoReq.startMinute < accident.startMinute &&
        accident.startMinute <= death.startMinute &&
        death.endMinute < partnerArrival.startMinute &&
        partnerArrival.startMinute < anonCall.startMinute
      )) {
        addError(
          'CAUSAL_TIMELINE_MISMATCH',
          'timeline',
          'Core causal timeline order violated (drug < anomaly < autoTask < ceoReq < accident <= deathInterval < partnerArrival < call).',
        );
      }
    }
  }

  // 6. Trigger integrity & cycle detection (DFS)
  for (const trig of pack.triggers) {
    if (!stageIds.has(trig.stageId)) {
      addError(
        'BROKEN_REF',
        `triggers.${trig.id}.stageId`,
        `Unknown stage ID: ${trig.stageId}`,
      );
    }
    if (trig.acceptedPairs.length === 0) {
      addError(
        'EMPTY_ACCEPTED_PAIRS',
        `triggers.${trig.id}`,
        `Trigger ${trig.id} must define at least one accepted pair.`,
      );
    }
    for (const [a, b] of trig.acceptedPairs) {
      if (a === b) {
        addError(
          'SELF_PAIR',
          `triggers.${trig.id}`,
          `Trigger ${trig.id} cannot pair an item with itself (${a}).`,
        );
      }
      if (!itemIds.has(a)) {
        addError(
          'BROKEN_REF',
          `triggers.${trig.id}.acceptedPairs`,
          `Unknown item ID: ${a}`,
        );
      }
      if (!itemIds.has(b)) {
        addError(
          'BROKEN_REF',
          `triggers.${trig.id}.acceptedPairs`,
          `Unknown item ID: ${b}`,
        );
      }
    }
    for (const [itemId, ver] of Object.entries(trig.requiredVersions ?? {})) {
      if (!versionKeys.has(versionKey(itemId, ver))) {
        addError(
          'BROKEN_REF',
          `triggers.${trig.id}.requiredVersions`,
          `Unknown required version: ${itemId}@${ver}`,
        );
      }
    }
    for (const preId of trig.prerequisiteTriggerIds) {
      if (!triggerIds.has(preId)) {
        addError(
          'BROKEN_REF',
          `triggers.${trig.id}.prerequisiteTriggerIds`,
          `Unknown prerequisite trigger: ${preId}`,
        );
      }
    }
    for (const sId of trig.unlocks.stageIds) {
      if (!stageIds.has(sId)) {
        addError(
          'BROKEN_REF',
          `triggers.${trig.id}.unlocks.stageIds`,
          `Unknown stage: ${sId}`,
        );
      }
    }
    for (const iId of trig.unlocks.evidenceItemIds) {
      if (!itemIds.has(iId)) {
        addError(
          'BROKEN_REF',
          `triggers.${trig.id}.unlocks.evidenceItemIds`,
          `Unknown item: ${iId}`,
        );
      }
    }
    for (const v of trig.unlocks.evidenceVersions) {
      if (!versionKeys.has(versionKey(v.itemId, v.versionId))) {
        addError(
          'BROKEN_REF',
          `triggers.${trig.id}.unlocks.evidenceVersions`,
          `Unknown version: ${v.itemId}@${v.versionId}`,
        );
      }
    }
    for (const hfId of trig.unlocks.hiddenFactIds) {
      if (!hiddenFactIds.has(hfId)) {
        addError(
          'BROKEN_REF',
          `triggers.${trig.id}.unlocks.hiddenFactIds`,
          `Unknown hidden fact: ${hfId}`,
        );
      }
    }
    for (const relId of trig.unlocks.relationshipIds) {
      if (!relationshipIds.has(relId)) {
        addError(
          'BROKEN_REF',
          `triggers.${trig.id}.unlocks.relationshipIds`,
          `Unknown relationship: ${relId}`,
        );
      }
    }
    for (const aId of trig.unlocks.portraitAssetIds) {
      if (!assetIds.has(aId)) {
        addError(
          'BROKEN_REF',
          `triggers.${trig.id}.unlocks.portraitAssetIds`,
          `Unknown portrait asset: ${aId}`,
        );
      }
    }

    // Hints must contain tiers 1, 2, 3 without leaking ending spoilers
    const tiers = trig.hints.map((h) => h.tier);
    if (tiers[0] !== 1 || tiers[1] !== 2 || tiers[2] !== 3) {
      addError(
        'HINT_TIERS',
        `triggers.${trig.id}.hints`,
        'Hints must be ordered tiers 1, 2, 3.',
      );
    }
    for (const hint of trig.hints) {
      checkForbiddenTerms(
        hint.text['zh-CN'],
        pack.metadata.spoilerGuard.hintForbiddenTerms,
        'HINT_SPOILER_LEAK',
        `triggers.${trig.id}.hints.tier${hint.tier}.zh-CN`,
        addError,
      );
      checkForbiddenTerms(
        hint.text['en-US'],
        pack.metadata.spoilerGuard.hintForbiddenTerms,
        'HINT_SPOILER_LEAK',
        `triggers.${trig.id}.hints.tier${hint.tier}.en-US`,
        addError,
      );
    }
  }

  // Trigger dependency cycle detection
  const triggerById = new Map<string, (typeof pack.triggers)[number]>(
    pack.triggers.map((t) => [t.id, t]),
  );
  const visitState = new Map<string, 'visiting' | 'visited'>();
  const dfsCycle = (id: string, stack: string[]) => {
    const state = visitState.get(id);
    if (state === 'visiting') {
      addError(
        'CIRCULAR_DEPENDENCY',
        `triggers.${id}`,
        `Circular trigger prerequisite chain detected: ${[...stack, id].join(' -> ')}`,
      );
      return;
    }
    if (state === 'visited') return;
    visitState.set(id, 'visiting');
    const trig = triggerById.get(id);
    if (trig) {
      for (const preId of trig.prerequisiteTriggerIds) {
        if (triggerById.has(preId)) {
          dfsCycle(preId, [...stack, id]);
        }
      }
    }
    visitState.set(id, 'visited');
  };
  for (const trig of pack.triggers) {
    dfsCycle(trig.id, []);
  }

  // Check duplicate pair collisions across triggers
  const pairOwner = new Map<string, string>();
  for (const trig of pack.triggers) {
    for (const [a, b] of trig.acceptedPairs) {
      const key = a < b ? `${a}::${b}` : `${b}::${a}`;
      const existing = pairOwner.get(key);
      if (existing && existing !== trig.id) {
        addError(
          'AMBIGUOUS_PAIR',
          `triggers.${trig.id}`,
          `Pair [${a}, ${b}] is mapped to both ${existing} and ${trig.id}.`,
        );
      }
      pairOwner.set(key, trig.id);
    }
  }

  // 7. Forward reachability simulation (normal path + pre-confession truth check)
  let simState = createInitialCaseProgress(pack);
  let progressed = true;
  while (progressed) {
    progressed = false;
    for (const trig of pack.triggers) {
      if (simState.resolvedTriggerIds.includes(trig.id)) continue;
      const pair = trig.acceptedPairs[0];
      if (!pair) continue;
      const outcome = evaluateCaseTrigger(pack, simState, pair);
      if (outcome.result.status === 'matched') {
        simState = outcome.nextState;
        progressed = true;
      }
    }
  }

  // Check all stages, items, versions, and triggers are reachable
  for (const stage of pack.stages) {
    if (!simState.unlockedStageIds.includes(stage.id)) {
      addError(
        'UNREACHABLE_STAGE',
        `stages.${stage.id}`,
        `Stage ${stage.id} is unreachable.`,
      );
    }
  }
  for (const item of pack.evidenceItems) {
    if (!simState.unlockedItemIds.includes(item.id)) {
      addError(
        'UNREACHABLE_ITEM',
        `evidenceItems.${item.id}`,
        `Evidence item ${item.id} is unreachable.`,
      );
    }
    for (const v of item.versions) {
      if (!simState.unlockedVersionKeys.includes(versionKey(item.id, v.versionId))) {
        addError(
          'UNREACHABLE_VERSION',
          `evidenceItems.${item.id}.versions.${v.versionId}`,
          `Evidence version ${item.id}@${v.versionId} is unreachable.`,
        );
      }
    }
  }
  for (const trig of pack.triggers) {
    if (!simState.resolvedTriggerIds.includes(trig.id)) {
      addError(
        'UNREACHABLE_TRIGGER',
        `triggers.${trig.id}`,
        `Trigger ${trig.id} is unreachable from initial state (possible soft-lock).`,
      );
    }
  }

  // Simulate pre-confession path (forbidding T07 / confession)
  let preConfState = createInitialCaseProgress(pack);
  let preProgressed = true;
  while (preProgressed) {
    preProgressed = false;
    for (const trig of pack.triggers) {
      if (trig.id === 'T07') continue;
      if (preConfState.resolvedTriggerIds.includes(trig.id)) continue;
      const pair = trig.acceptedPairs[0];
      if (!pair) continue;
      const outcome = evaluateCaseTrigger(pack, preConfState, pair);
      if (outcome.result.status === 'matched') {
        preConfState = outcome.nextState;
        preProgressed = true;
      }
    }
  }

  if (pack.metadata.caseId === 'case-001-final-command') {
    for (const requiredPreItem of ['E05-B', 'E09-A', 'E09-B', 'E10-A', 'E10-B']) {
      if (!preConfState.unlockedItemIds.includes(requiredPreItem)) {
        addError(
          'CONFESSION_GATES_TRUTH',
          `evidenceItems.${requiredPreItem}`,
          `Core truth item ${requiredPreItem} must be accessible before CEO confession.`,
        );
      }
    }
    for (const requiredPreTrigger of ['T08', 'T09', 'T10'] as const) {
      if (!preConfState.resolvedTriggerIds.includes(requiredPreTrigger)) {
        addError(
          'CONFESSION_GATES_TRUTH',
          `triggers.${requiredPreTrigger}`,
          `Reversal trigger ${requiredPreTrigger} must be resolvable before CEO confession.`,
        );
      }
    }
  }

  // 8. Ending reachability + reference validation + true-ending anti-bypass check
  for (const ending of pack.endings) {
    for (const tId of ending.requiredTriggerIds) {
      if (!triggerIds.has(tId)) {
        addError(
          'BROKEN_REF',
          `endings.${ending.id}.requiredTriggerIds`,
          `Unknown trigger ID: ${tId}`,
        );
      }
    }
    for (const iId of ending.requiredItemIds) {
      if (!itemIds.has(iId)) {
        addError(
          'BROKEN_REF',
          `endings.${ending.id}.requiredItemIds`,
          `Unknown item ID: ${iId}`,
        );
      }
    }
    for (const [iId, ver] of Object.entries(ending.requiredVersions ?? {})) {
      if (!versionKeys.has(versionKey(iId, ver))) {
        addError(
          'BROKEN_REF',
          `endings.${ending.id}.requiredVersions`,
          `Unknown version: ${iId}@${ver}`,
        );
      }
      if (!ending.requiredItemIds.includes(iId)) {
        addError(
          'ENDING_CITATION_MISMATCH',
          `endings.${ending.id}.requiredVersions`,
          `Required version item ${iId} must also be listed in requiredItemIds.`,
        );
      }
    }

    const validCitations = ending.requiredItemIds.map((itemId) => ({
      itemId,
      versionId: ending.requiredVersions?.[itemId] ?? 'v1',
    }));

    const evalOutcome = evaluateCaseReport(pack, simState, {
      ...ending.expectedVerdict,
      citations: validCitations,
    });
    if (evalOutcome.status !== 'ending_reached' || evalOutcome.ending.id !== ending.id) {
      addError(
        'UNREACHABLE_ENDING',
        `endings.${ending.id}`,
        `Ending ${ending.id} is not reachable even with all evidence unlocked and cited.`,
      );
    }

    // Validate alternate verification paths (e.g., END-D post-confession vs objective pre-confession)
    for (const path of ending.verificationPaths ?? []) {
      for (const tId of [
        ...(path.requiresTriggerIds ?? []),
        ...path.requiredTriggerIds,
      ]) {
        if (!triggerIds.has(tId)) {
          addError(
            'BROKEN_REF',
            `endings.${ending.id}.verificationPaths.${path.id}.requiredTriggerIds`,
            `Unknown trigger ID: ${tId}`,
          );
        }
      }
      for (const iId of path.requiredItemIds) {
        if (!itemIds.has(iId)) {
          addError(
            'BROKEN_REF',
            `endings.${ending.id}.verificationPaths.${path.id}.requiredItemIds`,
            `Unknown item ID: ${iId}`,
          );
        }
      }
      for (const [iId, ver] of Object.entries(path.requiredVersions ?? {})) {
        if (!versionKeys.has(versionKey(iId, ver))) {
          addError(
            'BROKEN_REF',
            `endings.${ending.id}.verificationPaths.${path.id}.requiredVersions`,
            `Unknown version: ${iId}@${ver}`,
          );
        }
        if (!path.requiredItemIds.includes(iId)) {
          addError(
            'ENDING_CITATION_MISMATCH',
            `endings.${ending.id}.verificationPaths.${path.id}.requiredVersions`,
            `Required version item ${iId} must also be listed in requiredItemIds.`,
          );
        }
      }

      const pathState = path.id === 'objective_pre_confession' ? preConfState : simState;
      const pathCitations = path.requiredItemIds.map((itemId) => ({
        itemId,
        versionId: path.requiredVersions?.[itemId] ?? 'v1',
      }));
      const pathEval = evaluateCaseReport(pack, pathState, {
        ...ending.expectedVerdict,
        citations: pathCitations,
      });
      if (
        pathEval.status !== 'ending_reached' ||
        pathEval.ending.id !== ending.id ||
        pathEval.matchedPathId !== path.id
      ) {
        addError(
          'UNREACHABLE_ENDING_PATH',
          `endings.${ending.id}.verificationPaths.${path.id}`,
          `Ending ${ending.id} path "${path.id}" is not reachable from its expected progress state.`,
        );
      }

      if (path.id === 'objective_pre_confession') {
        const preZh = `${path.summary['zh-CN']} ${path.narrative['zh-CN']}`;
        const preEn = `${path.summary['en-US']} ${path.narrative['en-US']}`.toLowerCase();
        if (
          preZh.includes('真诚认罪') ||
          preZh.includes('E10-C v2') ||
          preEn.includes('sincerely confessed') ||
          preEn.includes('e10-c v2')
        ) {
          addError(
            'PATH_NARRATIVE_MISMATCH',
            `endings.${ending.id}.verificationPaths.${path.id}`,
            'Pre-confession END-D narrative must not describe a CEO confession interview the player has not experienced.',
          );
        }
      }

      if (ending.kind === 'true') {
        for (const skippedId of path.requiredTriggerIds) {
          const reducedState = {
            ...pathState,
            resolvedTriggerIds: pathState.resolvedTriggerIds.filter(
              (id) => id !== skippedId,
            ),
          };
          const bypassAttempt = evaluateCaseReport(pack, reducedState, {
            ...ending.expectedVerdict,
            citations: pathCitations,
          });
          if (bypassAttempt.status === 'ending_reached') {
            addError(
              'TRUE_ENDING_BYPASS',
              `endings.${ending.id}.verificationPaths.${path.id}`,
              `True ending ${ending.id} path "${path.id}" can be bypassed without resolving ${skippedId}.`,
            );
          }
        }
      }
    }

    // Ensure false & true endings NEVER force players to deny facts already proven by
    // their required triggers (including transitive prerequisite triggers).
    if (pack.metadata.caseId === 'case-001-final-command') {
      const effectiveTriggers = new Set<string>();
      const queue = [...ending.requiredTriggerIds];
      while (queue.length > 0) {
        const current = queue.pop()!;
        if (effectiveTriggers.has(current)) continue;
        effectiveTriggers.add(current);
        const trigDef = triggerById.get(current);
        if (trigDef) {
          for (const preId of trigDef.prerequisiteTriggerIds) {
            if (!effectiveTriggers.has(preId)) queue.push(preId);
          }
        }
      }

      if (effectiveTriggers.has('T02')) {
        if (!ending.expectedVerdict.partner.isFirstResponder) {
          addError(
            'ENDING_CONTRADICTS_VERIFIED_FACT',
            `endings.${ending.id}.expectedVerdict.partner.isFirstResponder`,
            `Ending ${ending.id} requires T02 (directly or transitively), so partner.isFirstResponder cannot be false.`,
          );
        }
        if (!ending.expectedVerdict.partner.concealedOrAlteredScene) {
          addError(
            'ENDING_CONTRADICTS_VERIFIED_FACT',
            `endings.${ending.id}.expectedVerdict.partner.concealedOrAlteredScene`,
            `Ending ${ending.id} requires T02 (directly or transitively), so partner.concealedOrAlteredScene cannot be false.`,
          );
        }
      }
      if (effectiveTriggers.has('T06') && !ending.expectedVerdict.lawyer.leakedInfo) {
        addError(
          'ENDING_CONTRADICTS_VERIFIED_FACT',
          `endings.${ending.id}.expectedVerdict.lawyer.leakedInfo`,
          `Ending ${ending.id} requires T06 (directly or transitively), so lawyer.leakedInfo cannot be false.`,
        );
      }
      if (effectiveTriggers.has('T07')) {
        if (!ending.expectedVerdict.ceo.hasIntent) {
          addError(
            'ENDING_CONTRADICTS_VERIFIED_FACT',
            `endings.${ending.id}.expectedVerdict.ceo.hasIntent`,
            `Ending ${ending.id} requires T07 (directly or transitively), so ceo.hasIntent cannot be false.`,
          );
        }
        if (!ending.expectedVerdict.ceo.committedAttempt) {
          addError(
            'ENDING_CONTRADICTS_VERIFIED_FACT',
            `endings.${ending.id}.expectedVerdict.ceo.committedAttempt`,
            `Ending ${ending.id} requires T07 (directly or transitively), so ceo.committedAttempt cannot be false.`,
          );
        }
      }
    }

    // True ending MUST reject verdict guessing, unrelated citations, wrong versions, or skipped triggers
    if (ending.kind === 'true') {
      const freshAttempt = evaluateCaseReport(pack, createInitialCaseProgress(pack), {
        ...ending.expectedVerdict,
        citations: [{ itemId: 'E01-A', versionId: 'v1' }],
      });
      if (freshAttempt.status === 'ending_reached') {
        addError(
          'TRUE_ENDING_BYPASS',
          `endings.${ending.id}`,
          `True ending ${ending.id} was unlocked from initial state without completing required deductions.`,
        );
      }

      const unrelatedCitationAttempt = evaluateCaseReport(pack, simState, {
        ...ending.expectedVerdict,
        citations: [{ itemId: 'E01-A', versionId: 'v1' }],
      });
      if (unrelatedCitationAttempt.status === 'ending_reached') {
        addError(
          'TRUE_ENDING_CITATION_BYPASS',
          `endings.${ending.id}`,
          `True ending ${ending.id} accepted an unrelated-only citation.`,
        );
      }

      for (const skippedId of ending.requiredTriggerIds) {
        const reducedState = {
          ...simState,
          resolvedTriggerIds: simState.resolvedTriggerIds.filter(
            (id) => id !== skippedId,
          ),
        };
        const bypassAttempt = evaluateCaseReport(pack, reducedState, {
          ...ending.expectedVerdict,
          citations: validCitations,
        });
        if (bypassAttempt.status === 'ending_reached') {
          addError(
            'TRUE_ENDING_BYPASS',
            `endings.${ending.id}`,
            `True ending ${ending.id} can be bypassed without resolving ${skippedId}.`,
          );
        }
      }
    }
  }

  // 9. Spoiler leak checks across public metadata, initial profiles, Stage 1 items, and initial timeline interpretations
  const publicSurfaces: Array<{ path: string; text: string }> = [
    { path: 'metadata.publicTitle.zh-CN', text: pack.metadata.publicTitle['zh-CN'] },
    { path: 'metadata.publicTitle.en-US', text: pack.metadata.publicTitle['en-US'] },
    { path: 'metadata.publicHook.zh-CN', text: pack.metadata.publicHook['zh-CN'] },
    { path: 'metadata.publicHook.en-US', text: pack.metadata.publicHook['en-US'] },
    {
      path: 'metadata.shareCardCopy.title.zh-CN',
      text: pack.metadata.shareCardCopy.title['zh-CN'],
    },
    {
      path: 'metadata.shareCardCopy.title.en-US',
      text: pack.metadata.shareCardCopy.title['en-US'],
    },
    {
      path: 'metadata.shareCardCopy.subtitle.zh-CN',
      text: pack.metadata.shareCardCopy.subtitle['zh-CN'],
    },
    {
      path: 'metadata.shareCardCopy.subtitle.en-US',
      text: pack.metadata.shareCardCopy.subtitle['en-US'],
    },
  ];
  for (const s of publicSurfaces) {
    checkForbiddenTerms(
      s.text,
      pack.metadata.spoilerGuard.publicForbiddenTerms,
      'PUBLIC_SPOILER_LEAK',
      s.path,
      addError,
    );
  }

  for (const ch of pack.characters) {
    for (const [field, val] of Object.entries(ch.publicProfile)) {
      if (field === 'visibility') continue;
      if (isLocalizedText(val)) {
        checkForbiddenTerms(
          String(val['zh-CN']),
          pack.metadata.spoilerGuard.initialContentForbiddenTerms,
          'INITIAL_SPOILER_LEAK',
          `characters.${ch.id}.publicProfile.${field}.zh-CN`,
          addError,
        );
        checkForbiddenTerms(
          String(val['en-US']),
          pack.metadata.spoilerGuard.initialContentForbiddenTerms,
          'INITIAL_SPOILER_LEAK',
          `characters.${ch.id}.publicProfile.${field}.en-US`,
          addError,
        );
      }
    }
  }

  for (const rel of pack.relationships) {
    if (rel.visibility !== 'initial') continue;
    checkForbiddenTerms(
      rel.label['zh-CN'],
      pack.metadata.spoilerGuard.initialContentForbiddenTerms,
      'INITIAL_SPOILER_LEAK',
      `relationships.${rel.id}.label.zh-CN`,
      addError,
    );
    checkForbiddenTerms(
      rel.description['zh-CN'],
      pack.metadata.spoilerGuard.initialContentForbiddenTerms,
      'INITIAL_SPOILER_LEAK',
      `relationships.${rel.id}.description.zh-CN`,
      addError,
    );
    checkForbiddenTerms(
      rel.label['en-US'],
      pack.metadata.spoilerGuard.initialContentForbiddenTerms,
      'INITIAL_SPOILER_LEAK',
      `relationships.${rel.id}.label.en-US`,
      addError,
    );
    checkForbiddenTerms(
      rel.description['en-US'],
      pack.metadata.spoilerGuard.initialContentForbiddenTerms,
      'INITIAL_SPOILER_LEAK',
      `relationships.${rel.id}.description.en-US`,
      addError,
    );
  }

  for (const event of pack.timeline) {
    checkForbiddenTerms(
      event.initialInterpretation['zh-CN'],
      pack.metadata.spoilerGuard.initialContentForbiddenTerms,
      'INITIAL_SPOILER_LEAK',
      `timeline.${event.id}.initialInterpretation.zh-CN`,
      addError,
    );
    checkForbiddenTerms(
      event.initialInterpretation['en-US'],
      pack.metadata.spoilerGuard.initialContentForbiddenTerms,
      'INITIAL_SPOILER_LEAK',
      `timeline.${event.id}.initialInterpretation.en-US`,
      addError,
    );
  }

  // Stage 1 initial items must not leak later secrets; E05–E10 must start locked
  const stage1InitialIds = new Set([
    'E01-A',
    'E01-B',
    'E02-A',
    'E02-B',
    'E03-A',
    'E03-B',
    'E03-C',
    'E04-A',
    'E04-B',
  ]);
  const initialProgress = createInitialCaseProgress(pack);
  if (pack.metadata.caseId === 'case-001-final-command') {
    for (const itemId of initialProgress.unlockedItemIds) {
      if (!stage1InitialIds.has(itemId)) {
        addError(
          'PREMATURE_UNLOCK',
          `evidenceItems.${itemId}`,
          `Evidence item ${itemId} should not be unlocked at Stage 1 initial state.`,
        );
      }
    }
  }
  for (const item of pack.evidenceItems) {
    if (!stage1InitialIds.has(item.id)) continue;
    const v1 = item.versions.find((v) => v.visibility === 'initial');
    if (!v1) continue;
    for (const locale of ['zh-CN', 'en-US'] as const) {
      checkForbiddenTerms(
        `${v1.summary[locale]} ${v1.body[locale]}`,
        pack.metadata.spoilerGuard.initialContentForbiddenTerms,
        'INITIAL_SPOILER_LEAK',
        `evidenceItems.${item.id}.versions.${v1.versionId}.${locale}`,
        addError,
      );
    }
  }

  return {
    caseId: pack.metadata.caseId,
    contentVersion: pack.metadata.contentVersion,
    valid: errors.length === 0,
    errors,
    warnings,
    stats: {
      characters: pack.characters.length,
      relationships: pack.relationships.length,
      characterAssets: characterAssets.length,
      characterPortraits: characterPortraits.length,
      characterSheets: characterSheets.length,
      stages: pack.stages.length,
      timelineEvents: pack.timeline.length,
      evidencePackages: pack.evidencePackages.length,
      evidenceItems: pack.evidenceItems.length,
      evidenceVersions: versionKeys.size,
      triggers: pack.triggers.length,
      endings: pack.endings.length,
      reachableStages: simState.unlockedStageIds.length,
      reachableItems: simState.unlockedItemIds.length,
      reachableVersions: simState.unlockedVersionKeys.length,
      reachableTriggers: simState.resolvedTriggerIds.length,
      preConfessionReachableTriggers: preConfState.resolvedTriggerIds,
    },
  };
}
