import { describe, expect, it } from 'vitest';
import {
  CASE_001_CONTENT_PACK,
  createInitialCaseProgress,
  evaluateCaseTrigger,
} from '@/content';
import type { CaseContentPack, CaseProgressState } from '@/content';
import {
  applyCaseProgressUpdate,
  buildTask05Bridge,
  clearPinnedEvidence,
  createInitialWorkbenchState,
  filterVisibleEvidencePackages,
  getPackPackageCount,
  getVisibleCharacters,
  getVisibleEvidenceItems,
  getVisibleEvidencePackages,
  getVisibleItemAttachments,
  locatePinnedEvidence,
  removePinnedEvidence,
  replacePinnedVersion,
  resetArchiveFilters,
  returnToArchiveList,
  saveReaderScrollPosition,
  selectEvidenceItem,
  selectEvidenceVersion,
  setCategoryFilter,
  setCompareVersion,
  setPackageFilter,
  togglePinEvidence,
} from '@/modules/workbench';

function resolveTriggers(
  pack: CaseContentPack,
  pairs: ReadonlyArray<readonly [string, string]>,
): CaseProgressState {
  let state = createInitialCaseProgress(pack);
  for (const pair of pairs) {
    const out = evaluateCaseTrigger(pack, state, pair);
    expect(out.result.status).toBe('matched');
    state = out.nextState;
  }
  return state;
}

describe('formal investigation workbench state store', () => {
  it('registers all 10 evidence packages while exposing only Stage 1 unlocked items initially', () => {
    expect(getPackPackageCount(CASE_001_CONTENT_PACK)).toBe(10);

    const state = createInitialWorkbenchState(CASE_001_CONTENT_PACK);
    const visiblePackages = getVisibleEvidencePackages(
      CASE_001_CONTENT_PACK,
      state.progress,
    );
    const visibleItems = getVisibleEvidenceItems(CASE_001_CONTENT_PACK, state.progress);

    expect(visiblePackages.map((p) => p.pkg.id)).toEqual(['E01', 'E02', 'E03', 'E04']);
    expect(visibleItems).toHaveLength(9);
    expect(state.selectedItemId).toBe('E01-A');
    expect(state.selectedVersionByItem['E01-A']).toBe('v1');
    expect(state.readItemIds).toEqual(['E01-A']);

    // Ensure no locked package titles or items leak through selectors
    const serialized = JSON.stringify(visiblePackages);
    expect(serialized).not.toContain('秘密研究档案');
    expect(serialized).not.toContain('CF-RX-07');
    expect(serialized).not.toContain('R-8841');
    expect(serialized).not.toContain('未执行／已终止');
  });

  it('prevents selecting or pinning locked items and versions', () => {
    const initial = createInitialWorkbenchState(CASE_001_CONTENT_PACK);

    // Locked item E10-B
    const afterSelectLocked = selectEvidenceItem(CASE_001_CONTENT_PACK, initial, 'E10-B');
    expect(afterSelectLocked).toBe(initial);

    const pinLockedItem = togglePinEvidence(
      CASE_001_CONTENT_PACK,
      initial,
      'E10-B',
      'v1',
    );
    expect(pinLockedItem.status).toBe('locked');
    expect(pinLockedItem.state.pinnedItems).toEqual([]);

    // Unlocked item E04-B, locked version v2
    const pinLockedVersion = togglePinEvidence(
      CASE_001_CONTENT_PACK,
      initial,
      'E04-B',
      'v2',
    );
    expect(pinLockedVersion.status).toBe('locked');
    expect(pinLockedVersion.state.pinnedItems).toEqual([]);

    // Trying to locate a locked citation refuses safely
    const locateLocked = locatePinnedEvidence(CASE_001_CONTENT_PACK, initial, {
      itemId: 'E04-B',
      versionId: 'v3',
    });
    expect(locateLocked.selectedItemId).toBe('E01-A');
    expect(locateLocked.pinNotice?.kind).toBe('locked');
  });

  it('locks exact (itemId, versionId) on pin so switching reader versions never mutates references', () => {
    const progressed = resolveTriggers(CASE_001_CONTENT_PACK, [
      ['E03-C', 'E04-B'], // T02 unlocks E04-B@v2 + E05..E10
    ]);
    let state = createInitialWorkbenchState(CASE_001_CONTENT_PACK, progressed);

    // Pin E04-B@v1
    const pinV1 = togglePinEvidence(CASE_001_CONTENT_PACK, state, 'E04-B', 'v1');
    expect(pinV1.status).toBe('pinned');
    state = pinV1.state;

    // Switch reader to E04-B@v2 — pinned entry MUST remain v1!
    state = selectEvidenceVersion(CASE_001_CONTENT_PACK, state, 'E04-B', 'v2');
    expect(state.selectedVersionByItem['E04-B']).toBe('v2');
    expect(state.pinnedItems).toEqual([
      { itemId: 'E04-B', versionId: 'v1', pinnedAtOrder: 1 },
    ]);

    // Attempting to pin v2 of same item warns without silently mutating v1
    const pinV2 = togglePinEvidence(CASE_001_CONTENT_PACK, state, 'E04-B', 'v2');
    expect(pinV2.status).toBe('same_item_other_version');
    expect(pinV2.state.pinnedItems[0]?.versionId).toBe('v1');
    state = pinV2.state;

    // Explicit replace updates citation cleanly
    const replaced = replacePinnedVersion(CASE_001_CONTENT_PACK, state, 'E04-B', 'v2');
    expect(replaced.status).toBe('replaced');
    expect(replaced.state.pinnedItems[0]?.versionId).toBe('v2');
    state = replaced.state;

    // Pin second distinct item (E10-B@v1)
    const pinSecond = togglePinEvidence(CASE_001_CONTENT_PACK, state, 'E10-B', 'v1');
    expect(pinSecond.status).toBe('pinned');
    state = pinSecond.state;

    // 3rd distinct item rejected with full notice
    const pinThird = togglePinEvidence(CASE_001_CONTENT_PACK, state, 'E01-A', 'v1');
    expect(pinThird.status).toBe('full');
    expect(pinThird.state.pinnedItems).toHaveLength(2);

    // Bridge exposes exact versioned citations for Task 05
    const bridge = buildTask05Bridge(CASE_001_CONTENT_PACK, state, () => {});
    expect(bridge.canSubmitPair).toBe(true);
    expect(bridge.selectedCitations).toEqual([
      { itemId: 'E04-B', versionId: 'v2' },
      { itemId: 'E10-B', versionId: 'v1' },
    ]);

    // Remove and clear
    state = removePinnedEvidence(state, 'E04-B', 'v2');
    expect(state.pinnedItems).toHaveLength(1);
    state = clearPinnedEvidence(state);
    expect(state.pinnedItems).toEqual([]);
  });

  it('supports version comparison, filtering, scroll memory, and safe attachment projection', () => {
    const progressed = resolveTriggers(CASE_001_CONTENT_PACK, [
      ['E03-C', 'E04-B'], // T02
      ['E05-A', 'E02-B'], // T03
      ['E06-B', 'E02-B'], // T04
      ['E06-C', 'E04-B'], // T05 unlocks E04-B@v3 & E02-A@v2
    ]);
    let state = createInitialWorkbenchState(CASE_001_CONTENT_PACK, progressed);
    state = selectEvidenceItem(CASE_001_CONTENT_PACK, state, 'E04-B', 'v3');
    state = setCompareVersion(CASE_001_CONTENT_PACK, state, 'E04-B', 'v1');
    expect(state.compareVersionByItem['E04-B']).toBe('v1');

    // Comparing a version to itself is ignored
    const selfCompare = setCompareVersion(CASE_001_CONTENT_PACK, state, 'E04-B', 'v3');
    expect(selfCompare.compareVersionByItem['E04-B']).toBe('v1');

    // Switching active version to match compare target clears compare slot
    state = selectEvidenceVersion(CASE_001_CONTENT_PACK, state, 'E04-B', 'v1');
    expect(state.compareVersionByItem['E04-B']).toBeNull();

    // Scroll memory & return to archive list preserve selection and pins
    state = saveReaderScrollPosition(state, 'E04-B', 320);
    state = returnToArchiveList(state);
    expect(state.mobileTab).toBe('records');
    expect(state.readerScrollByItem['E04-B']).toBe(320);

    // Filter empty state + reset
    state = setPackageFilter(state, 'E01');
    state = setCategoryFilter(state, 'audit');
    const allPkgs = getVisibleEvidencePackages(CASE_001_CONTENT_PACK, state.progress);
    expect(
      filterVisibleEvidencePackages(allPkgs, state.activePackageId, state.categoryFilter),
    ).toEqual([]);
    state = resetArchiveFilters(state);
    expect(
      filterVisibleEvidencePackages(allPkgs, state.activePackageId, state.categoryFilter)
        .length,
    ).toBeGreaterThanOrEqual(6);

    // Safe attachment projection omits filename, verificationNote, sourceTask
    const e03a = CASE_001_CONTENT_PACK.evidenceItems.find((i) => i.id === 'E03-A')!;
    const attachments = getVisibleItemAttachments(
      CASE_001_CONTENT_PACK,
      state.progress,
      e03a,
    );
    expect(attachments).toHaveLength(1);
    const attSerialized = JSON.stringify(attachments);
    expect(attSerialized).not.toContain('placeholder.mp4');
    expect(attSerialized).not.toContain('Task 07');
    expect(attSerialized).not.toContain('Task 18');
    expect(attSerialized).not.toContain('Robin');
  });

  it('filters characters strictly through getVisibleCharacterState and prunes invalid pins on progress downgrade', () => {
    const initial = createInitialWorkbenchState(CASE_001_CONTENT_PACK);
    const chars = getVisibleCharacters(CASE_001_CONTENT_PACK, initial.progress);
    expect(chars.length).toBeGreaterThanOrEqual(5);
    const serialized = JSON.stringify(chars);
    expect(serialized).not.toContain('hiddenFacts');
    expect(serialized).not.toContain('knowledgeLimits');
    expect(serialized).not.toContain('CF-RX-07');
    expect(serialized).not.toContain('R-8841');
    expect(serialized).not.toContain('跨性别');

    // Prune pins safely if a Task 05 update changes unlock state
    const progressed = resolveTriggers(CASE_001_CONTENT_PACK, [['E03-C', 'E04-B']]);
    let state = createInitialWorkbenchState(CASE_001_CONTENT_PACK, progressed);
    state = togglePinEvidence(CASE_001_CONTENT_PACK, state, 'E10-B', 'v1').state;
    expect(state.pinnedItems).toHaveLength(1);
    const reset = applyCaseProgressUpdate(
      CASE_001_CONTENT_PACK,
      state,
      createInitialCaseProgress(CASE_001_CONTENT_PACK),
    );
    expect(reset.pinnedItems).toEqual([]);
  });
});
