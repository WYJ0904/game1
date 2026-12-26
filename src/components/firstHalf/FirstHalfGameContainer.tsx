import {
  lazy,
  Suspense,
  useMemo,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CASE_001_CONTENT_PACK,
  type CaseContentPack,
  type EvidenceItemId,
} from '@/content';
import { deriveEpistemicBoard } from '@/modules/deduction';
import { getEligibleHintTargets } from '@/modules/guidance';
import {
  buildSecondHalfHandoffSnapshot,
  validateSecondHalfHandoffSnapshot,
  canEnterSecondHalfEarly,
  createInitialFirstHalfSceneFindings,
  requestForensicDeathReviewViaEngine,
  resolveT01ViaEngine,
  resolveT02ViaEngine,
  resolveT03ViaEngine,
  resolveT04ViaEngine,
  resolveT05ViaEngine,
  resolveT06ViaEngine,
  resolveT07ViaEngine,
  type FirstHalfActId,
  type FirstHalfSceneFindings,
} from '@/modules/firstHalf';
import { useI18n } from '@/modules/i18n';
import {
  addDeductionNote,
  clearTimelineCompareEvents,
  createComposerFromNote,
  createComposerFromPreset,
  createEmptyNoteComposerState,
  deleteDeductionNote,
  filterVisibleEvidencePackages,
  getCharacterInterviewItemId,
  getVisibleCategories,
  getVisibleCharacterRelationships,
  getVisibleCharacters,
  getVisibleEvidenceItemDetail,
  getVisibleEvidencePackages,
  requestNextWorkbenchHintTier,
  resetNotesFilters,
  resetTimelineFilters,
  restartWorkbenchCase,
  selectCharacter,
  selectEvidenceItem,
  selectNote,
  selectRelationship,
  selectTimelineEvent,
  selectWorkbenchHintTarget,
  setCategoryFilter,
  setCharacterSubView,
  setNotesFilters,
  setPackageFilter,
  setTimelineFilters,
  setWorkbenchHintsEnabled,
  skipWorkbenchTutorial,
  toggleTimelineCompareEvent,
  toggleTimelineHistoryEvent,
  updateDeductionNote,
  type InvestigationWorkbenchState,
  type NoteComposerState,
} from '@/modules/workbench';
import { ArchiveLibraryRail } from '@/components/workbench/ArchiveLibraryRail';
import { CharacterArchivePanel } from '@/components/workbench/CharacterArchivePanel';
import { NotesPanel } from '@/components/workbench/NotesPanel';
import { TimelinePanel } from '@/components/workbench/TimelinePanel';
import { OpeningBriefScene } from './OpeningBriefScene';
import { CrimeSceneAct } from './CrimeSceneAct';
import { ElevatorSurveillanceAct } from './ElevatorSurveillanceAct';
import { PartnerInterrogationAct } from './PartnerInterrogationAct';
import { MedicalResearchAct } from './MedicalResearchAct';
import { LawyerMotiveAct } from './LawyerMotiveAct';
import { SecondHalfHandoffAct } from './SecondHalfHandoffAct';

const ForensicChapter = lazy(async () => ({
  default: (await import('@/pages/forensics/ForensicChapter')).ForensicChapter,
}));

const ReportDesk = lazy(async () => ({
  default: (await import('@/pages/forensics/Report')).ReportDesk,
}));
type ToolTab = 'report' | 'archive' | 'characters' | 'timeline' | 'notes' | 'hints';

export interface FirstHalfGameContainerProps {
  readonly pack?: CaseContentPack;
  readonly state: InvestigationWorkbenchState;
  readonly onStateChange: Dispatch<SetStateAction<InvestigationWorkbenchState>>;
}

/**
 * Unified Official First-Half Game Container (/play).
 * - Orchestrates Opening -> Crime Scene -> CCTV -> Interrogation -> Medical/Forensics -> Lawyer/Motive -> Handoff
 * - Keeps Archive, Characters, Timeline, Notes & Progressive Hints strictly in an auxiliary slide-over drawer
 * - Uses 100% real Case 001 state machine & deduction engine (zero hardcoded progression)
 * - Supports non-linear navigation and early forensic review without losing progress
 */
export function FirstHalfGameContainer({
  pack = CASE_001_CONTENT_PACK,
  state,
  onStateChange: setState,
}: FirstHalfGameContainerProps) {
  const { locale, pick } = useI18n();
  const isZh = locale === 'zh-CN';
  const navigate = useNavigate();

  const [act, setAct] = useState<FirstHalfActId>(
    state.progress.resolvedTriggerIds.length > 0 ? 'scene' : 'opening',
  );
  const [findings, setFindings] = useState<FirstHalfSceneFindings>(() =>
    createInitialFirstHalfSceneFindings(),
  );
  const [chapter, setChapter] = useState<'not-started' | 'active' | 'paused'>(
    'not-started',
  );
  const [toolsOpen, setToolsOpen] = useState(false);
  const [toolTab, setToolTab] = useState<ToolTab>('archive');
  const [noteComposer, setNoteComposer] = useState<NoteComposerState>(() =>
    createEmptyNoteComposerState(),
  );

  const resolved = state.progress.resolvedTriggerIds;
  const resolvedT01 = resolved.includes('T01');
  const resolvedT02 = resolved.includes('T02');
  const resolvedT03 = resolved.includes('T03');
  const resolvedT04 = resolved.includes('T04');
  const resolvedT05 = resolved.includes('T05');
  const resolvedT06 = resolved.includes('T06');
  const resolvedT07 = resolved.includes('T07');
  const canOpenLateLeads = canEnterSecondHalfEarly(state.progress);

  const handoffSnapshot = useMemo(
    () => buildSecondHalfHandoffSnapshot(pack, state, findings),
    [pack, state, findings],
  );

  const canContinue =
    resolvedT02 &&
    handoffSnapshot.nonLinearAuditEligible &&
    validateSecondHalfHandoffSnapshot(handoffSnapshot, pack).valid;
  const inChapter = canContinue && chapter === 'active';
  function changeChapter(open: boolean) {
    setToolsOpen(false);
    setChapter(open ? 'active' : 'paused');
    window.scrollTo?.({ top: 0 });
  }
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
  const visibleVersionCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const entry of allVisiblePackages) {
      for (const item of entry.items) {
        const d = getVisibleEvidenceItemDetail(pack, state.progress, item.id);
        map[item.id] = d?.versions.length ?? 0;
      }
    }
    return map;
  }, [allVisiblePackages, pack, state.progress]);

  const activeDetail = useMemo(
    () => getVisibleEvidenceItemDetail(pack, state.progress, state.selectedItemId),
    [pack, state.progress, state.selectedItemId],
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

  const epistemicBoard = useMemo(
    () => deriveEpistemicBoard(pack, state.progress),
    [pack, state.progress],
  );
  const eligibleHints = useMemo(
    () => getEligibleHintTargets(pack, state.progress, state.guidance),
    [pack, state.progress, state.guidance],
  );

  const currentObjective = useMemo(() => {
    if (act === 'opening') {
      return isZh ? '阅读案件简报，进入 CTO 办公室' : 'Review briefing and enter office';
    }
    if (act === 'scene') {
      return isZh
        ? '勘查现场平面图并区分事实与警方推测'
        : 'Inspect floorplan; sort facts from guesses';
    }
    if (act === 'cctv') {
      return resolvedT01
        ? isZh
          ? '同步时间日志，前往询问伴侣'
          : 'Sync clock log and interview partner'
        : isZh
          ? '并排观察两路影像，建立身份联系假说'
          : 'Compare both feeds and form hypothesis';
    }
    if (act === 'interrogation') {
      if (resolvedT05) {
        return isZh
          ? '返回法医复核室完成独立死亡时间复核'
          : 'Return for independent death review';
      }
      if (resolvedT02) {
        return isZh
          ? '选择药物秘密线或律师动机线继续调查'
          : 'Pursue drug secret or lawyer motive line';
      }
      return isZh
        ? '追问 Robin Hale 的行踪，以客观记录反驳矛盾陈述'
        : 'Question Robin Hale and expose the alibi gap';
    }
    if (act === 'medical') {
      if (!resolvedT03) {
        return isZh
          ? '在生理曲线上定位异常峰值并关联 E02-B'
          : 'Link 20:47 surge with E02-B';
      }
      if (!resolvedT04) {
        return isZh
          ? '在 CF-RX-07 档案中匹配医学征象规则'
          : 'Match CF-RX-07 clause to E02-B';
      }
      if (!resolvedT05) {
        return isZh ? '带规则 04 (E06-C) 返场质证 Robin' : 'Confront Robin with E06-C';
      }
      return isZh
        ? '申请独立死亡时间复核，再转查律师与权益线'
        : 'Request death review, then check lawyer line';
    }
    if (act === 'lawyer') {
      if (!resolvedT06) {
        return isZh
          ? '叠加草案窗口，质证律师 Elliot Shaw'
          : 'Overlay draft window & confront Elliot';
      }
      if (!resolvedT07) {
        return isZh
          ? '核验现行遗嘱与高风险工单签收单'
          : 'Verify active will & signed risk receipt';
      }
      return isZh
        ? '核对笔录，继续调查当晚的设备记录'
        : 'Check the statement against the device logs';
    }
    return isZh
      ? resolvedT07
        ? '认罪之后，继续复核底层系统与真相'
        : '技术与系统记录已开放，可提前复核或返回前序线索'
      : resolvedT07
        ? 'Continue into system records and truth review'
        : 'Technical logs open — review early or return to earlier leads';
  }, [
    act,
    isZh,
    resolvedT01,
    resolvedT02,
    resolvedT03,
    resolvedT04,
    resolvedT05,
    resolvedT06,
    resolvedT07,
  ]);

  const isActUnlocked = (target: FirstHalfActId): boolean => {
    if (target === 'opening' || target === 'scene' || target === 'cctv') return true;
    if (target === 'interrogation') return true;
    if (target === 'medical' || target === 'lawyer') return resolvedT02;
    if (target === 'handoff') return canOpenLateLeads || resolvedT07;
    return false;
  };

  const goAct = (target: FirstHalfActId) => {
    if (!isActUnlocked(target)) return;
    setAct(target);
    window.scrollTo?.({ top: 0 });
  };

  const handleReset = () => {
    setState((prev) => skipWorkbenchTutorial(restartWorkbenchCase(pack, prev)));
    setFindings(createInitialFirstHalfSceneFindings());
    setChapter('not-started');
    setToolTab('archive');
    setNoteComposer(createEmptyNoteComposerState());
    setToolsOpen(false);
    setAct('opening');
    window.scrollTo?.({ top: 0 });
  };

  const handleOpenFallbackWorkbench = () => {
    setState((prev) => ({ ...prev, openingDismissed: true }));
    navigate('/workbench', { state: { skipOpening: true } });
  };

  const navActs: ReadonlyArray<{
    id: Exclude<FirstHalfActId, 'opening'>;
    label: string;
    done: boolean;
    locked?: boolean;
  }> = [
    {
      id: 'scene',
      label: isZh ? '01 现场' : '01 Scene',
      done: findings.sceneReviewComplete,
    },
    { id: 'cctv', label: isZh ? '02 监控' : '02 CCTV', done: resolvedT01 },
    {
      id: 'interrogation',
      label: isZh ? '03 询问' : '03 Interview',
      done: resolvedT02,
    },
    {
      id: 'medical',
      label: isZh ? '04 药物' : '04 Drug',
      done: resolvedT04 && resolvedT05,
      locked: !resolvedT02,
    },
    {
      id: 'lawyer',
      label: isZh ? '05 律师' : '05 Counsel',
      done: resolvedT07,
      locked: !resolvedT02,
    },
    {
      id: 'handoff',
      label: isZh
        ? resolvedT07
          ? '06 续查'
          : '06 审计'
        : resolvedT07
          ? '06 Continue'
          : '06 Audit',
      done: resolved.includes('T10') && resolved.includes('T11'),
      locked: !canOpenLateLeads && !resolvedT07,
    },
  ];

  const markEvidenceRead = (itemId: EvidenceItemId) => {
    setState((prev) => selectEvidenceItem(pack, prev, itemId));
  };

  if (act === 'opening') {
    return (
      <OpeningBriefScene
        onEnterScene={() => {
          setState((prev) => skipWorkbenchTutorial({ ...prev, openingDismissed: true }));
          goAct('scene');
        }}
      />
    );
  }

  return (
    <div
      className={inChapter ? 'fh-integrated' : 'fh-shell'}
      data-testid="fh-game-container"
    >
      {canContinue && chapter !== 'not-started' && (
        <div hidden={!inChapter} inert={toolsOpen}>
          <Suspense fallback={<div className="route-loading" />}>
            <ForensicChapter
              state={state}
              onChange={setState}
              onExit={() => changeChapter(false)}
              onTools={() => setToolsOpen((o) => !o)}
            />
          </Suspense>
        </div>
      )}
      {!inChapter && (
        <>
          {/* Minimal Unified Top Chrome */}
          <header className="fh-topbar">
            <div className="fh-topbar-main">
              <nav
                className="fh-act-strip"
                aria-label={isZh ? '调查章节' : 'Investigation chapters'}
              >
                {navActs.map((item) => {
                  const isActive = act === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`fh-act-btn${isActive ? ' is-active' : ''}${item.done ? ' is-done' : ''}`}
                      disabled={item.locked}
                      aria-current={isActive ? 'step' : undefined}
                      data-testid={`fh-nav-${item.id}`}
                      onClick={() => goAct(item.id)}
                    >
                      {item.label}
                      {item.done ? ' · ✓' : ''}
                    </button>
                  );
                })}
              </nav>

              <div className="fh-topbar-actions">
                <button
                  type="button"
                  className={`btn-text${toolsOpen ? ' is-bright' : ''}`}
                  data-testid="fh-tools-toggle"
                  onClick={() => setToolsOpen((o) => !o)}
                >
                  {toolsOpen
                    ? isZh
                      ? '收起工具'
                      : 'Close Tools'
                    : isZh
                      ? '调查工具'
                      : 'Tools'}
                </button>
                <button
                  type="button"
                  className="btn-text"
                  data-testid="fh-open-workbench-link"
                  onClick={handleOpenFallbackWorkbench}
                >
                  {isZh ? '调查工作台' : 'Workbench'}
                </button>
              </div>
            </div>

            <div
              className="fh-objective-bar"
              role="status"
              data-testid="fh-objective-bar"
            >
              <span className="fh-objective-tag">{isZh ? '当前目标' : 'OBJECTIVE'}</span>
              <span className="fh-objective-text">{currentObjective}</span>
            </div>
          </header>

          {/* Main Active Scene Stage */}
          <div className="fh-stage">
            {act === 'scene' ? (
              <CrimeSceneAct
                inspectedZoneIds={findings.inspectedZoneIds}
                classifiedStatementIds={findings.classifiedStatementIds}
                sceneReviewComplete={findings.sceneReviewComplete}
                onInspectZone={(zoneId, itemId) => {
                  markEvidenceRead(itemId);
                  setFindings((prev) => ({
                    ...prev,
                    inspectedZoneIds: prev.inspectedZoneIds.includes(zoneId)
                      ? prev.inspectedZoneIds
                      : [...prev.inspectedZoneIds, zoneId],
                  }));
                }}
                onClassifyCorrect={(stmtId) => {
                  setFindings((prev) => ({
                    ...prev,
                    classifiedStatementIds: prev.classifiedStatementIds.includes(stmtId)
                      ? prev.classifiedStatementIds
                      : [...prev.classifiedStatementIds, stmtId],
                  }));
                }}
                onCompleteScene={() => {
                  setFindings((prev) => ({ ...prev, sceneReviewComplete: true }));
                }}
                onProceedToCctv={() => goAct('cctv')}
              />
            ) : null}

            {act === 'cctv' ? (
              <ElevatorSurveillanceAct
                resolvedT01={resolvedT01}
                cctvLogSynced={findings.cctvLogSynced}
                onResolveT01={() => setState((prev) => resolveT01ViaEngine(pack, prev))}
                onSyncLog={() => {
                  markEvidenceRead('E03-C');
                  setFindings((prev) => ({ ...prev, cctvLogSynced: true }));
                }}
                onProceedToInterrogation={() => goAct('interrogation')}
              />
            ) : null}

            {act === 'interrogation' ? (
              <PartnerInterrogationAct
                progress={state.progress}
                cctvLogSynced={findings.cctvLogSynced}
                resolvedT02={resolvedT02}
                resolvedT05={resolvedT05}
                onSyncCctvLog={() => {
                  markEvidenceRead('E03-C');
                  setFindings((prev) => ({ ...prev, cctvLogSynced: true }));
                }}
                onResolveT02={() => setState((prev) => resolveT02ViaEngine(pack, prev))}
                onResolveT05={() => setState((prev) => resolveT05ViaEngine(pack, prev))}
                onGoCctv={() => goAct('cctv')}
                onGoMedical={() => goAct('medical')}
                onGoLawyer={() => goAct('lawyer')}
              />
            ) : null}

            {act === 'medical' ? (
              <MedicalResearchAct
                progress={state.progress}
                deathTimingReviewRequested={state.deathTimingReviewRequested}
                selectedTelemetryCheckpointId={findings.selectedTelemetryCheckpointId}
                matchedResearchRuleId={findings.matchedResearchRuleId}
                onSelectTelemetryCheckpoint={(id) =>
                  setFindings((prev) => ({ ...prev, selectedTelemetryCheckpointId: id }))
                }
                onResolveT03={() => setState((prev) => resolveT03ViaEngine(pack, prev))}
                onResolveT04={(ruleId) => {
                  setFindings((prev) => ({ ...prev, matchedResearchRuleId: ruleId }));
                  setState((prev) => resolveT04ViaEngine(pack, prev));
                }}
                onRequestDeathReview={() =>
                  setState((prev) => requestForensicDeathReviewViaEngine(pack, prev))
                }
                onReturnToRobinForT05={() => goAct('interrogation')}
                onGoLawyer={() => goAct('lawyer')}
                onGoHandoff={() => goAct('handoff')}
              />
            ) : null}

            {act === 'lawyer' ? (
              <LawyerMotiveAct
                progress={state.progress}
                inspectedLegalOverlap={findings.inspectedLegalOverlap}
                inspectedMaintenanceReceipt={findings.inspectedMaintenanceReceipt}
                onMarkOverlapInspected={() =>
                  setFindings((prev) => ({ ...prev, inspectedLegalOverlap: true }))
                }
                onMarkReceiptInspected={() =>
                  setFindings((prev) => ({ ...prev, inspectedMaintenanceReceipt: true }))
                }
                onResolveT06={() => setState((prev) => resolveT06ViaEngine(pack, prev))}
                onResolveT07={() => setState((prev) => resolveT07ViaEngine(pack, prev))}
                onGoMedical={() => goAct('medical')}
                onGoHandoff={() => goAct('handoff')}
              />
            ) : null}

            {act === 'handoff' ? (
              <SecondHalfHandoffAct
                snapshot={handoffSnapshot}
                onOpenAct={goAct}
                onContinue={canContinue ? () => changeChapter(true) : undefined}
                onResetFirstHalf={handleReset}
              />
            ) : null}
          </div>
        </>
      )}

      {/* Auxiliary Slide-Over Tools Drawer (Archive, Characters, Timeline, Notes, Hints) */}
      {toolsOpen ? (
        <aside
          className="fh-tools-drawer"
          role="dialog"
          aria-modal="false"
          aria-label={isZh ? '辅助调查工具' : 'Auxiliary Investigation Tools'}
          data-testid="fh-tools-drawer"
        >
          <div className="fh-tools-head">
            <div className="fh-zone-tabs" role="tablist">
              {(
                [
                  ['archive', isZh ? '档案库' : 'Archive'],
                  ['characters', isZh ? '人物' : 'People'],
                  ['timeline', isZh ? '时间线' : 'Timeline'],
                  ['notes', isZh ? '笔记' : 'Notes'],
                  ['hints', isZh ? '提示' : 'Hints'],
                  ['report', isZh ? '报告' : 'Report'],
                ] as const
              ).map(([tab, label]) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={toolTab === tab}
                  className={`fh-tab-btn${toolTab === tab ? ' is-active' : ''}`}
                  data-testid={`fh-tool-tab-${tab}`}
                  onClick={() => setToolTab(tab)}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="btn-text is-bright"
              onClick={() => setToolsOpen(false)}
            >
              {isZh ? '关闭 ×' : 'Close ×'}
            </button>
          </div>

          <div className="fh-tools-body">
            {toolTab === 'report' && (
              <Suspense fallback={<div className="route-loading" />}>
                <ReportDesk
                  state={state}
                  onChange={setState}
                  onExit={() => setToolsOpen(false)}
                />
              </Suspense>
            )}
            {toolTab === 'archive' ? (
              <div className="fh-archive-tool">
                <p className="fh-caption">
                  {isZh
                    ? '辅助档案库：包含目前已获权限的全部调查记录，可随时自由查阅。'
                    : 'Auxiliary archive of all records you have unlocked so far.'}
                </p>
                <ArchiveLibraryRail
                  allVisiblePackages={allVisiblePackages}
                  filteredPackages={filteredPackages}
                  availableCategories={availableCategories}
                  activePackageId={state.activePackageId}
                  categoryFilter={state.categoryFilter}
                  selectedItemId={state.selectedItemId}
                  readItemIds={state.readItemIds}
                  readVersionKeys={state.readVersionKeys}
                  pinnedItems={state.pinnedItems}
                  visibleVersionCounts={visibleVersionCounts}
                  onSelectPackage={(pkgId) =>
                    setState((prev) => setPackageFilter(prev, pkgId))
                  }
                  onSelectCategory={(cat) =>
                    setState((prev) => setCategoryFilter(prev, cat))
                  }
                  onResetFilters={() =>
                    setState((prev) => ({
                      ...prev,
                      activePackageId: 'all',
                      categoryFilter: 'all',
                    }))
                  }
                  onSelectItem={(itemId) => markEvidenceRead(itemId)}
                />
                {activeDetail ? (
                  <div className="fh-archive-preview">
                    <span className="fh-meta-label">
                      {activeDetail.item.code} · {pick(activeDetail.item.source)}
                    </span>
                    <h4 className="fh-plate-title">{pick(activeDetail.item.title)}</h4>
                    {activeDetail.versions[0] ? (
                      <p className="fh-body">{pick(activeDetail.versions[0].summary)}</p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}

            {toolTab === 'characters' ? (
              <CharacterArchivePanel
                pack={pack}
                progress={state.progress}
                characters={visibleCharacters}
                selectedCharacterId={state.selectedCharacterId}
                relationships={activeCharacterRelationships}
                relationshipUi={state.relationshipUi}
                playerNotes={state.notes.items}
                onSelectCharacter={(id) => setState((prev) => selectCharacter(prev, id))}
                onChangeSubView={(view) =>
                  setState((prev) => setCharacterSubView(prev, view))
                }
                onSelectRelationship={(id) =>
                  setState((prev) => selectRelationship(prev, id))
                }
                onOpenEvidenceVersion={(citation) => {
                  setState((prev) =>
                    selectEvidenceItem(pack, prev, citation.itemId, citation.versionId),
                  );
                  setToolTab('archive');
                }}
                onOpenInterviewByChar={(characterId) => {
                  const itemId = getCharacterInterviewItemId(state.progress, characterId);
                  if (itemId === 'E04-B') {
                    setToolsOpen(false);
                    goAct('interrogation');
                  } else if (itemId === 'E07-B' && resolvedT02) {
                    setToolsOpen(false);
                    goAct('lawyer');
                  }
                }}
                onOpenNoteById={(noteId) => {
                  setState((prev) => selectNote(prev, noteId));
                  setToolTab('notes');
                }}
                onCreateNoteForCharacter={(characterId) => {
                  setNoteComposer(
                    createComposerFromPreset({
                      kind: 'observation',
                      characterIds: [characterId],
                    }),
                  );
                  setToolTab('notes');
                }}
                onOpenPartnerInterview={() => {
                  setToolsOpen(false);
                  goAct('interrogation');
                }}
                onOpenLawyerInterview={
                  resolvedT02
                    ? () => {
                        setToolsOpen(false);
                        goAct('lawyer');
                      }
                    : undefined
                }
                onBackToReader={() => setToolTab('archive')}
              />
            ) : null}

            {toolTab === 'timeline' ? (
              <TimelinePanel
                pack={pack}
                progress={state.progress}
                timelineUi={state.timelineUi}
                onUpdateFilters={(patch) =>
                  setState((prev) => setTimelineFilters(prev, patch))
                }
                onResetFilters={() => setState((prev) => resetTimelineFilters(prev))}
                onSelectEvent={(eventId) =>
                  setState((prev) => selectTimelineEvent(prev, eventId))
                }
                onToggleHistory={(eventId) =>
                  setState((prev) => toggleTimelineHistoryEvent(prev, eventId))
                }
                onToggleCompare={(eventId) =>
                  setState((prev) => toggleTimelineCompareEvent(prev, eventId))
                }
                onClearCompare={() =>
                  setState((prev) => clearTimelineCompareEvents(prev))
                }
                onOpenEvidenceVersion={(citation) => {
                  setState((prev) =>
                    selectEvidenceItem(pack, prev, citation.itemId, citation.versionId),
                  );
                  setToolTab('archive');
                }}
                onRecordNoteForEvent={(eventId) => {
                  setNoteComposer(
                    createComposerFromPreset({
                      kind: 'observation',
                      timelineEventIds: [eventId],
                    }),
                  );
                  setToolTab('notes');
                }}
                onBackToEvidence={() => setToolTab('archive')}
                onOpenReport={() => setToolTab('report')}
              />
            ) : null}

            {toolTab === 'notes' ? (
              <NotesPanel
                pack={pack}
                progress={state.progress}
                notesState={state.notes}
                epistemicBoard={epistemicBoard}
                composer={noteComposer}
                onUpdateComposer={(updater) => setNoteComposer(updater)}
                onRequestNewComposer={() =>
                  setNoteComposer(createComposerFromPreset({ kind: 'observation' }))
                }
                onRequestEditComposer={(note) =>
                  setNoteComposer(createComposerFromNote(note))
                }
                onRequestCloseComposer={() =>
                  setNoteComposer(createEmptyNoteComposerState())
                }
                onConfirmDiscard={() => setNoteComposer(createEmptyNoteComposerState())}
                onKeepEditing={() => {
                  setNoteComposer((prev) => ({ ...prev, pendingDiscardAction: null }));
                }}
                onSaveNote={(editingNoteId, input) => {
                  if (editingNoteId) {
                    setState((prev) =>
                      updateDeductionNote(pack, prev, editingNoteId, input),
                    );
                  } else {
                    setState((prev) => addDeductionNote(pack, prev, input));
                  }
                  setNoteComposer(createEmptyNoteComposerState());
                }}
                onDeleteNote={(noteId) => {
                  setState((prev) => deleteDeductionNote(prev, noteId));
                  setNoteComposer(createEmptyNoteComposerState());
                }}
                onUpdateFilters={(patch) =>
                  setState((prev) => setNotesFilters(prev, patch))
                }
                onResetFilters={() => setState((prev) => resetNotesFilters(prev))}
                onOpenEvidenceVersion={(citation) => {
                  setState((prev) =>
                    selectEvidenceItem(pack, prev, citation.itemId, citation.versionId),
                  );
                  setToolTab('archive');
                }}
                onOpenTimelineEvent={(eventId) => {
                  setState((prev) => selectTimelineEvent(prev, eventId));
                  setToolTab('timeline');
                }}
                onOpenRelationshipGraph={(charIds) => {
                  const first = charIds[0];
                  setState((prev) =>
                    setCharacterSubView(
                      first ? selectCharacter(prev, first) : prev,
                      'graph',
                    ),
                  );
                  setToolTab('characters');
                }}
                onBackToEvidence={() => setToolTab('archive')}
                onOpenCharacters={() => setToolTab('characters')}
                onOpenReport={() => setToolTab('report')}
              />
            ) : null}

            {toolTab === 'hints' ? (
              <div className="vs-dialogue-col" data-testid="fh-hints-panel">
                <p className="fh-caption">
                  {isZh
                    ? '提示默认收起，按需逐级揭示，不影响自由推理。'
                    : 'Progressive hints are strictly on demand.'}
                </p>
                {eligibleHints.length === 0 ? (
                  <p className="fh-muted">
                    {isZh ? '当前暂无待解锁提示。' : 'No pending hints right now.'}
                  </p>
                ) : (
                  eligibleHints.map((target) => (
                    <div key={target.triggerId} className="fh-hint-card">
                      <div className="vs-ctrl-row">
                        <span className="fh-meta-label">
                          {pick(target.directionLabel)}
                        </span>
                        {target.nextTier !== null ? (
                          <button
                            type="button"
                            className="btn-text is-bright"
                            onClick={() =>
                              setState((prev) =>
                                requestNextWorkbenchHintTier(
                                  pack,
                                  selectWorkbenchHintTarget(
                                    pack,
                                    setWorkbenchHintsEnabled(prev, true),
                                    target.triggerId,
                                  ),
                                  target.triggerId,
                                ),
                              )
                            }
                          >
                            {isZh
                              ? `揭示第 ${target.nextTier} 级 →`
                              : `Reveal Tier ${target.nextTier} →`}
                          </button>
                        ) : null}
                      </div>
                      {target.unlockedTiers.map((t) => (
                        <p key={t.tier} className="fh-muted">
                          L{t.tier} · {pick(t.text)}
                        </p>
                      ))}
                    </div>
                  ))
                )}
              </div>
            ) : null}
          </div>
        </aside>
      ) : null}
    </div>
  );
}
