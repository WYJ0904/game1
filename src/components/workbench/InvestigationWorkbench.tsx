import { useEffect, useMemo, useState } from 'react';
import { CASE_001_CONTENT_PACK } from '@/content';
import type { CaseContentPack, CaseProgressState, EvidenceItemId } from '@/content';
import { useI18n } from '@/modules/i18n';
import {
  buildTask05Bridge,
  clearPinnedEvidence,
  createInitialWorkbenchState,
  filterVisibleEvidencePackages,
  getCurrentStage,
  getVisibleCategories,
  getVisibleCharacterRelationships,
  getVisibleCharacters,
  getVisibleEvidenceItemDetail,
  getVisibleEvidencePackages,
  getVisibleItemAttachments,
  locatePinnedEvidence,
  removePinnedEvidence,
  replacePinnedVersion,
  resetArchiveFilters,
  resolvePinnedItemView,
  returnToArchiveList,
  saveReaderScrollPosition,
  selectCharacter,
  selectEvidenceItem,
  selectEvidenceVersion,
  setCategoryFilter,
  setCompareVersion,
  setMobileTab,
  setPackageFilter,
  setViewMode,
  togglePinEvidence,
  type InvestigationWorkbenchState,
  type Task05DeductionBridge,
} from '@/modules/workbench';
import { ArchiveLibraryRail } from './ArchiveLibraryRail';
import { CharacterArchivePanel } from './CharacterArchivePanel';
import { ComparisonRail } from './ComparisonRail';
import { EvidenceReader } from './EvidenceReader';
import { InvestigationHeader } from './InvestigationHeader';

export interface InvestigationWorkbenchProps {
  readonly pack?: CaseContentPack;
  readonly initialProgress?: CaseProgressState;
  readonly initialSelectedItemId?: EvidenceItemId;
  /** Controlled state override (used by WorkbenchProvider in live app). */
  readonly state?: InvestigationWorkbenchState;
  readonly onStateChange?: React.Dispatch<
    React.SetStateAction<InvestigationWorkbenchState>
  >;
  /** Reserved Task 05 hook — never populated with mock logic in Task 04. */
  readonly onSubmitDeduction?: (bridge: Task05DeductionBridge) => void;
}

export function InvestigationWorkbench({
  pack = CASE_001_CONTENT_PACK,
  initialProgress,
  initialSelectedItemId,
  state: controlledState,
  onStateChange,
  onSubmitDeduction,
}: InvestigationWorkbenchProps) {
  const { messages, pick } = useI18n();

  const [internalState, setInternalState] = useState<InvestigationWorkbenchState>(() =>
    createInitialWorkbenchState(pack, initialProgress),
  );

  const state = controlledState ?? internalState;
  const updateState = onStateChange ?? setInternalState;

  useEffect(() => {
    if (!initialSelectedItemId) return;
    updateState((prev) => selectEvidenceItem(pack, prev, initialSelectedItemId));
  }, [initialSelectedItemId, pack, updateState]);

  const currentStage = useMemo(
    () => getCurrentStage(pack, state.progress),
    [pack, state.progress],
  );

  const allVisiblePackages = useMemo(
    () => getVisibleEvidencePackages(pack, state.progress),
    [pack, state.progress],
  );

  const availableCategories = useMemo(
    () => getVisibleCategories(pack, state.progress),
    [pack, state.progress],
  );

  const filteredPackages = useMemo(
    () =>
      filterVisibleEvidencePackages(
        allVisiblePackages,
        state.activePackageId,
        state.categoryFilter,
      ),
    [allVisiblePackages, state.activePackageId, state.categoryFilter],
  );

  const visibleItemCount = useMemo(
    () => allVisiblePackages.reduce((sum, entry) => sum + entry.items.length, 0),
    [allVisiblePackages],
  );

  const visibleVersionCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const entry of allVisiblePackages) {
      for (const item of entry.items) {
        const detail = getVisibleEvidenceItemDetail(pack, state.progress, item.id);
        map[item.id] = detail?.versions.length ?? 0;
      }
    }
    return map;
  }, [allVisiblePackages, pack, state.progress]);

  const activeDetail = useMemo(
    () => getVisibleEvidenceItemDetail(pack, state.progress, state.selectedItemId),
    [pack, state.progress, state.selectedItemId],
  );

  const activeVersion = useMemo(() => {
    if (!activeDetail) return null;
    const chosenId = state.selectedVersionByItem[activeDetail.item.id];
    return (
      activeDetail.versions.find((v) => v.versionId === chosenId) ??
      activeDetail.versions[0] ??
      null
    );
  }, [activeDetail, state.selectedVersionByItem]);

  const compareVersion = useMemo(() => {
    if (!activeDetail || !activeVersion) return null;
    const compareId = state.compareVersionByItem[activeDetail.item.id];
    if (!compareId || compareId === activeVersion.versionId) return null;
    return activeDetail.versions.find((v) => v.versionId === compareId) ?? null;
  }, [activeDetail, activeVersion, state.compareVersionByItem]);

  const activeAttachments = useMemo(
    () =>
      activeDetail
        ? getVisibleItemAttachments(pack, state.progress, activeDetail.item)
        : [],
    [activeDetail, pack, state.progress],
  );

  const visibleCharacters = useMemo(
    () => getVisibleCharacters(pack, state.progress),
    [pack, state.progress],
  );

  const activeCharacterRelationships = useMemo(() => {
    const activeCharId = state.selectedCharacterId ?? visibleCharacters[0]?.id;
    if (!activeCharId) return [];
    return getVisibleCharacterRelationships(pack, state.progress, activeCharId);
  }, [pack, state.progress, state.selectedCharacterId, visibleCharacters]);

  const resolvedPins = useMemo(
    () =>
      [0, 1].map((idx) => {
        const pin = state.pinnedItems[idx];
        return pin
          ? (resolvePinnedItemView(pack, state.progress, pin) ?? undefined)
          : undefined;
      }),
    [pack, state.pinnedItems, state.progress],
  );

  const task05Bridge = useMemo(
    () =>
      buildTask05Bridge(pack, state, (nextProgress) => {
        updateState((prev) => ({ ...prev, progress: nextProgress }));
      }),
    [pack, state, updateState],
  );

  const caseTitle = pick(pack.metadata.publicTitle) || messages.workbenchTitleFallback;

  const isCharactersMode = state.viewMode === 'characters';

  return (
    <section className="workbench-container" aria-labelledby="workbench-title">
      <InvestigationHeader
        caseTitle={caseTitle}
        currentStage={currentStage}
        resolvedTriggerIds={state.progress.resolvedTriggerIds}
        viewMode={state.viewMode}
        onChangeViewMode={(mode) => updateState((prev) => setViewMode(prev, mode))}
      />

      <div className="mobile-tabs" role="tablist" aria-label={caseTitle}>
        <button
          type="button"
          role="tab"
          aria-selected={state.mobileTab === 'records'}
          className={`mobile-tab${state.mobileTab === 'records' ? ' active' : ''}`}
          onClick={() => updateState((prev) => setMobileTab(prev, 'records'))}
        >
          {messages.tabRecords} ({visibleItemCount})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={state.mobileTab === 'reader'}
          className={`mobile-tab${state.mobileTab === 'reader' ? ' active' : ''}`}
          onClick={() => updateState((prev) => setMobileTab(prev, 'reader'))}
        >
          {messages.tabReader}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={state.mobileTab === 'characters'}
          className={`mobile-tab${state.mobileTab === 'characters' ? ' active' : ''}`}
          onClick={() => updateState((prev) => setMobileTab(prev, 'characters'))}
        >
          {messages.tabCharacters}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={state.mobileTab === 'comparison'}
          className={`mobile-tab${state.mobileTab === 'comparison' ? ' active' : ''}`}
          onClick={() => updateState((prev) => setMobileTab(prev, 'comparison'))}
        >
          {messages.tabComparison} ({state.pinnedItems.length}/2)
        </button>
      </div>

      <div
        className={`workbench-layout${isCharactersMode ? ' is-characters-mode' : ''}`}
        data-active-tab={state.mobileTab}
      >
        <ArchiveLibraryRail
          allVisiblePackages={allVisiblePackages}
          filteredPackages={filteredPackages}
          availableCategories={availableCategories}
          activePackageId={state.activePackageId}
          categoryFilter={state.categoryFilter}
          selectedItemId={state.selectedItemId}
          readItemIds={state.readItemIds}
          pinnedItems={state.pinnedItems}
          visibleVersionCounts={visibleVersionCounts}
          onSelectPackage={(pkgId) =>
            updateState((prev) => setPackageFilter(prev, pkgId))
          }
          onSelectCategory={(cat) => updateState((prev) => setCategoryFilter(prev, cat))}
          onResetFilters={() => updateState((prev) => resetArchiveFilters(prev))}
          onSelectItem={(itemId) =>
            updateState((prev) => selectEvidenceItem(pack, prev, itemId))
          }
        />

        {isCharactersMode ? (
          <CharacterArchivePanel
            characters={visibleCharacters}
            selectedCharacterId={state.selectedCharacterId}
            relationships={activeCharacterRelationships}
            onSelectCharacter={(charId) =>
              updateState((prev) => selectCharacter(prev, charId))
            }
            onBackToReader={() => updateState((prev) => setViewMode(prev, 'evidence'))}
          />
        ) : (
          <EvidenceReader
            detail={activeDetail}
            activeVersion={activeVersion}
            compareVersion={compareVersion}
            attachments={activeAttachments}
            pinnedItems={state.pinnedItems}
            pinNotice={state.pinNotice}
            savedScrollTop={
              activeDetail ? (state.readerScrollByItem[activeDetail.item.id] ?? 0) : 0
            }
            onBackToList={() => updateState((prev) => returnToArchiveList(prev))}
            onSelectVersion={(itemId, versionId) =>
              updateState((prev) => selectEvidenceVersion(pack, prev, itemId, versionId))
            }
            onSetCompareVersion={(itemId, compareId) =>
              updateState((prev) => setCompareVersion(pack, prev, itemId, compareId))
            }
            onTogglePin={(itemId, versionId) =>
              updateState(
                (prev) => togglePinEvidence(pack, prev, itemId, versionId).state,
              )
            }
            onReplacePin={(itemId, versionId) =>
              updateState(
                (prev) => replacePinnedVersion(pack, prev, itemId, versionId).state,
              )
            }
            onLocatePinned={(citation) =>
              updateState((prev) => locatePinnedEvidence(pack, prev, citation))
            }
            onSaveScroll={(itemId, scrollTop) =>
              updateState((prev) => saveReaderScrollPosition(prev, itemId, scrollTop))
            }
          />
        )}

        <ComparisonRail
          resolvedPins={resolvedPins}
          canSubmitPair={task05Bridge.canSubmitPair}
          onLocate={(citation) =>
            updateState((prev) => locatePinnedEvidence(pack, prev, citation))
          }
          onRemove={(citation) =>
            updateState((prev) =>
              removePinnedEvidence(prev, citation.itemId, citation.versionId),
            )
          }
          onClear={() => updateState((prev) => clearPinnedEvidence(prev))}
          onSubmitReserved={
            onSubmitDeduction ? () => onSubmitDeduction(task05Bridge) : undefined
          }
        />
      </div>
    </section>
  );
}
