import { useEffect, useRef } from 'react';
import { getRecordMedia } from '@/app/recordMedia';
import {
  versionKey,
  type CeoInterviewNode,
  type CeoInterviewTopicId,
  type EvidenceCitation,
  type EvidenceItemId,
  type EvidenceVersion,
  type EvidenceVersionId,
  type LawyerInterviewNode,
  type LawyerInterviewTopicId,
  type PartnerInterviewNode,
  type PartnerInterviewTopicId,
} from '@/content';
import { useI18n } from '@/modules/i18n';
import type { CctvActiveFrameSnapshot } from '@/modules/investigation';
import {
  sanitizePlayerText,
  type PartnerPortraitVariant,
  type PinNoticeState,
  type PinnedEvidenceItem,
  type VisibleAttachmentView,
  type VisibleEvidenceItemView,
} from '@/modules/workbench';
import {
  getAttachmentKindLabel,
  getCategoryLabel,
  getEpistemicClass,
  getEpistemicLabel,
} from './labels';
import { AccidentForensicsPanel } from './AccidentForensicsPanel';
import { CeoInterviewPanel } from './CeoInterviewPanel';
import { CrimeSceneFloorPlan } from './CrimeSceneFloorPlan';
import { CctvPlayerPanel } from './CctvPlayerPanel';
import { DigitalForensicsAuditPanel } from './DigitalForensicsAuditPanel';
import { ForensicReviewPanel } from './ForensicReviewPanel';
import { LawyerContactArchivePanel } from './LawyerContactArchivePanel';
import { LawyerInterviewPanel } from './LawyerInterviewPanel';
import { LegalRightsDossierPanel } from './LegalRightsDossierPanel';
import { MaintenanceWorkOrderPanel } from './MaintenanceWorkOrderPanel';
import { PartnerInterviewPanel } from './PartnerInterviewPanel';
import { ResearchDossierPanel } from './ResearchDossierPanel';
import { TelemetryArchivePanel } from './TelemetryArchivePanel';
import { isCctvFeedItemId } from '@/app/cctvMedia';

export interface PartnerInterviewReaderContext {
  readonly visibleNodes: readonly PartnerInterviewNode[];
  readonly activeTopicId: PartnerInterviewTopicId;
  readonly askedTopicIds: readonly PartnerInterviewTopicId[];
  readonly hasT01Hypothesis: boolean;
  readonly hasT02Reversal: boolean;
  readonly hasT05FinalStatement: boolean;
  readonly canShowAlternatePortrait: boolean;
  readonly portraitVariant: PartnerPortraitVariant;
  readonly unlockedItemIds: readonly EvidenceItemId[];
  readonly onSelectTopic: (topicId: PartnerInterviewTopicId) => void;
  readonly onSelectPortraitVariant: (variant: PartnerPortraitVariant) => void;
  readonly onCompareV1AndV2: () => void;
  readonly onCompareV2AndV3: () => void;
  readonly onOpenDeathTimingReview: () => void;
  readonly onOpenRobinProfile: () => void;
}

export interface MedicalResearchReaderContext {
  readonly unlockedItemIds: readonly EvidenceItemId[];
  readonly hasE05Unlocked: boolean;
  readonly hasE06Unlocked: boolean;
  readonly hasE06CUnlocked: boolean;
  readonly hasE02BV2Unlocked: boolean;
  readonly hasT05DeathReviewOpen: boolean;
  readonly hasAlexAlternatePortrait: boolean;
  readonly deathTimingReviewRequested: boolean;
  readonly onRequestDeathTimingReview: () => void;
  readonly onCompareE02Versions: (
    itemId: 'E02-A' | 'E02-B',
    primaryVersionId: 'v2',
    referenceVersionId: 'v1',
  ) => void;
}

export interface LawyerMotiveReaderContext {
  readonly visibleNodes: readonly LawyerInterviewNode[];
  readonly activeTopicId: LawyerInterviewTopicId;
  readonly askedTopicIds: readonly LawyerInterviewTopicId[];
  readonly hasT06Disclosure: boolean;
  readonly unlockedItemIds: readonly EvidenceItemId[];
  readonly onSelectTopic: (topicId: LawyerInterviewTopicId) => void;
  readonly onCompareV1AndV2: () => void;
  readonly onOpenElliotProfile: () => void;
  readonly onOpenDanielProfile: () => void;
}

export interface CeoInvestigationReaderContext {
  readonly visibleNodes: readonly CeoInterviewNode[];
  readonly activeTopicId: CeoInterviewTopicId;
  readonly askedTopicIds: readonly CeoInterviewTopicId[];
  readonly hasT07Confession: boolean;
  readonly hasT09Resolved: boolean;
  readonly hasT10Resolved: boolean;
  readonly unlockedItemIds: readonly EvidenceItemId[];
  readonly onSelectTopic: (topicId: CeoInterviewTopicId) => void;
  readonly onCompareV1AndV2: () => void;
  readonly onOpenDanielProfile: () => void;
}

interface EvidenceReaderProps {
  readonly detail: VisibleEvidenceItemView | null;
  readonly activeVersion: EvidenceVersion | null;
  readonly compareVersion: EvidenceVersion | null;
  readonly cctvPair?: {
    readonly detailA: VisibleEvidenceItemView | null;
    readonly versionA: EvidenceVersion | null;
    readonly detailB: VisibleEvidenceItemView | null;
    readonly versionB: EvidenceVersion | null;
  };
  readonly partnerInterview?: PartnerInterviewReaderContext;
  readonly medicalResearch?: MedicalResearchReaderContext;
  readonly lawyerMotive?: LawyerMotiveReaderContext;
  readonly ceoInvestigation?: CeoInvestigationReaderContext;
  readonly attachments: readonly VisibleAttachmentView[];
  readonly pinnedItems: readonly PinnedEvidenceItem[];
  readonly readVersionKeys: readonly string[];
  readonly pinNotice: PinNoticeState | null;
  readonly savedScrollTop: number;
  readonly deferMedia?: boolean;
  readonly compactReading?: boolean;
  readonly onBackToList: () => void;
  readonly onSelectItem: (itemId: EvidenceItemId, versionId?: EvidenceVersionId) => void;
  readonly onOpenVictimProfile: () => void;
  readonly onSelectVersion: (
    itemId: EvidenceItemId,
    versionId: EvidenceVersionId,
  ) => void;
  readonly onSetCompareVersion: (
    itemId: EvidenceItemId,
    compareVersionId: EvidenceVersionId | null,
  ) => void;
  readonly onTogglePin: (itemId: EvidenceItemId, versionId: EvidenceVersionId) => void;
  readonly onReplacePin: (itemId: EvidenceItemId, versionId: EvidenceVersionId) => void;
  readonly onLocatePinned: (citation: EvidenceCitation) => void;
  readonly onSaveScroll: (itemId: EvidenceItemId, scrollTop: number) => void;
  readonly onActiveCctvFrameChange?: (snapshot: CctvActiveFrameSnapshot) => void;
}

export function EvidenceReader({
  detail,
  activeVersion,
  compareVersion,
  cctvPair,
  partnerInterview,
  medicalResearch,
  lawyerMotive,
  ceoInvestigation,
  attachments,
  pinnedItems,
  readVersionKeys,
  pinNotice,
  savedScrollTop,
  deferMedia = false,
  compactReading = false,
  onBackToList,
  onSelectItem,
  onOpenVictimProfile,
  onSelectVersion,
  onSetCompareVersion,
  onTogglePin,
  onReplacePin,
  onLocatePinned,
  onSaveScroll,
  onActiveCctvFrameChange,
}: EvidenceReaderProps) {
  const { messages, pick } = useI18n();
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const lastRestoredItemRef = useRef<string | null>(null);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || !detail) return;
    if (lastRestoredItemRef.current !== detail.item.id) {
      el.scrollTop = savedScrollTop;
      lastRestoredItemRef.current = detail.item.id;
    }
  }, [detail, savedScrollTop]);

  if (!detail || !activeVersion) {
    return (
      <article
        className="wb-zone wb-zone-reader screening-stage"
        aria-labelledby="reader-heading"
      >
        <h2 id="reader-heading" className="sr-only">
          {messages.tabReader}
        </h2>
        <div className="reader-empty-state">
          <p className="stage-body">{messages.readerEmpty}</p>
          <button type="button" className="btn-text" onClick={onBackToList}>
            ← {messages.readerBackToList}
          </button>
        </div>
      </article>
    );
  }

  const { item, pkg, versions } = detail;
  const isCctvFeed = isCctvFeedItemId(item.id);
  const isPartnerInterview = item.id === 'E04-B' && partnerInterview !== undefined;
  const isLawyerInterview = item.id === 'E07-B' && lawyerMotive !== undefined;
  const isCeoInterview = item.id === 'E10-C' && ceoInvestigation !== undefined;
  const isE10Item = item.id === 'E10-A' || item.id === 'E10-B' || item.id === 'E10-C';
  const media = getRecordMedia(item.id);
  const pinnedForItem = pinnedItems.find((p) => p.itemId === item.id);
  const isCurrentVersionPinned = pinnedForItem?.versionId === activeVersion.versionId;
  const isOtherVersionPinned =
    pinnedForItem !== undefined && pinnedForItem.versionId !== activeVersion.versionId;
  const otherVersions = versions.filter((v) => v.versionId !== activeVersion.versionId);

  const renderVersionDocument = (
    version: EvidenceVersion,
    roleLabel?: string,
    isReferenceColumn = false,
  ) => {
    const superseded = version.supersedesVersionId
      ? versions.find((v) => v.versionId === version.supersedesVersionId)
      : undefined;

    return (
      <div
        className={`version-doc-column${isReferenceColumn ? ' is-reference' : ''}`}
        data-testid={
          isReferenceColumn
            ? `compare-version-${version.versionId}`
            : `active-version-${version.versionId}`
        }
      >
        {roleLabel ? (
          <div className="compare-column-head">
            <span className="status-text status-text--bright">{roleLabel}</span>
            <span className="status-text">{pick(version.versionLabel)}</span>
          </div>
        ) : null}

        <div className={`epistemic-line ${getEpistemicClass(version.epistemicStatus)}`}>
          <span className="epistemic-label">
            {messages.readerEpistemicLabel}:{' '}
            <strong>{getEpistemicLabel(messages, version.epistemicStatus)}</strong>
          </span>
          <span className="epistemic-time">
            {messages.readerTimeLabel}: {version.recordedAt}
          </span>
        </div>

        {version.changeReason ? (
          <p className="version-change-note">
            <span className="status-text">{messages.readerCompareChangeReasonLabel}</span>{' '}
            {pick(version.changeReason)}
            {superseded ? (
              <span className="version-supersedes-meta">
                {' '}
                · {messages.readerCompareSupersedesLabel}: {superseded.versionId}
              </span>
            ) : null}
          </p>
        ) : null}

        <p className="stage-summary">{pick(version.summary)}</p>
        {compactReading ? (
          <details
            className="reader-body-details"
            data-testid={`reader-body-details-${item.id}`}
          >
            <summary className="reader-body-summary">
              {messages.readerFieldsHeading === 'Key Fields'
                ? 'Read Full Record'
                : '展开完整卷宗原文'}
            </summary>
            <p className="stage-body">{pick(version.body)}</p>
          </details>
        ) : (
          <p className="stage-body">{pick(version.body)}</p>
        )}

        <h4 className="reader-sub-heading">{messages.readerFieldsHeading}</h4>
        <table className="stage-fields">
          <tbody>
            <tr>
              <th scope="row">{messages.readerCodeLabel}</th>
              <td>{item.code}</td>
            </tr>
            {pkg ? (
              <tr>
                <th scope="row">{messages.readerPackageLabel}</th>
                <td>{pick(pkg.title)}</td>
              </tr>
            ) : null}
            <tr>
              <th scope="row">{messages.readerSourceLabel}</th>
              <td>{pick(item.source)}</td>
            </tr>
            <tr>
              <th scope="row">{messages.readerTimeLabel}</th>
              <td>{version.recordedAt}</td>
            </tr>
            {version.keyFields.map((field) => (
              <tr key={field.label['en-US']}>
                <th scope="row">{pick(field.label)}</th>
                <td>{sanitizePlayerText(pick(field.value))}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {version.auditRows && version.auditRows.length > 0 ? (
          <section
            className="reader-audit-section"
            aria-label={messages.readerAuditHeading}
          >
            <div className="reader-audit-head">
              <h4 className="reader-sub-heading">{messages.readerAuditHeading}</h4>
              <span className="audit-scroll-hint">{messages.readerAuditScrollHint}</span>
            </div>
            <div className="audit-table-scroll">
              <table className="audit-table">
                <thead>
                  <tr>
                    <th scope="col">{messages.readerAuditColTime}</th>
                    <th scope="col">{messages.readerAuditColSource}</th>
                    <th scope="col">{messages.readerAuditColEvent}</th>
                    <th scope="col">{messages.readerAuditColStatus}</th>
                  </tr>
                </thead>
                <tbody>
                  {version.auditRows.map((row, idx) => (
                    <tr key={`${row.time}-${row.tier}-${idx}`}>
                      <td className="audit-cell-time">{row.time}</td>
                      <td>{pick(row.source)}</td>
                      <td>{pick(row.eventLabel)}</td>
                      <td className={row.tier === 'device' ? 'audit-cell-device' : ''}>
                        {pick(row.status)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}
      </div>
    );
  };

  const handleToggleCompare = () => {
    if (compareVersion) {
      onSetCompareVersion(item.id, null);
    } else if (otherVersions[0]) {
      onSetCompareVersion(item.id, otherVersions[0].versionId);
    }
  };

  return (
    <article
      className="wb-zone wb-zone-reader screening-stage"
      aria-labelledby="reader-heading"
    >
      <h2 id="reader-heading" className="sr-only">
        {messages.tabReader}
      </h2>

      <div
        ref={scrollContainerRef}
        className="reader-scroll-body"
        onScroll={(event) => onSaveScroll(item.id, event.currentTarget.scrollTop)}
      >
        <div className="reader-topbar">
          <button type="button" className="btn-text" onClick={onBackToList}>
            ← {messages.readerBackToList}
          </button>
          <span className="reader-topbar-meta">
            {item.code} · {activeVersion.versionId} ·{' '}
            {getCategoryLabel(messages, item.category)}
          </span>
        </div>

        <div key={`${item.id}-${activeVersion.versionId}`} className="stage-content">
          {item.id === 'E01-B' ? (
            <CrimeSceneFloorPlan
              activeItemId={item.id}
              onOpenItem={onSelectItem}
              onOpenVictimProfile={onOpenVictimProfile}
            />
          ) : isCctvFeed ||
            isPartnerInterview ||
            isLawyerInterview ||
            isCeoInterview ? null : (
            <div className="stage-plate-wrap">
              {deferMedia ? null : (
                <img
                  src={media.src}
                  alt={pick(media.alt)}
                  className={`stage-plate-img${media.isAtmospheric ? '' : ' is-schematic'}`}
                />
              )}
              <div className="stage-plate-scrim">
                <span className="stage-plate-slate">
                  {item.code} · {activeVersion.recordedAt}
                </span>
                <span className="stage-plate-source">
                  {media.isAtmospheric
                    ? messages.sceneAtmosphericTag
                    : messages.sceneDiagramTag}
                </span>
              </div>
            </div>
          )}

          <div className="stage-title-row">
            <p className="stage-tags">{item.tags.map((tag) => pick(tag)).join(' · ')}</p>
            <h3 className="stage-title">{pick(item.title)}</h3>
            {item.requestGuide ? (
              <p className="stage-request-guide">
                <span className="status-text">{messages.readerRequestGuideLabel}:</span>{' '}
                {sanitizePlayerText(pick(item.requestGuide))}
              </p>
            ) : null}
          </div>

          {isPartnerInterview && partnerInterview ? (
            <PartnerInterviewPanel
              visibleNodes={partnerInterview.visibleNodes}
              activeTopicId={partnerInterview.activeTopicId}
              askedTopicIds={partnerInterview.askedTopicIds}
              hasT01Hypothesis={partnerInterview.hasT01Hypothesis}
              hasT02Reversal={partnerInterview.hasT02Reversal}
              hasT05FinalStatement={partnerInterview.hasT05FinalStatement}
              canShowAlternatePortrait={partnerInterview.canShowAlternatePortrait}
              portraitVariant={partnerInterview.portraitVariant}
              pinnedItems={pinnedItems}
              unlockedItemIds={partnerInterview.unlockedItemIds}
              onSelectTopic={partnerInterview.onSelectTopic}
              onSelectPortraitVariant={partnerInterview.onSelectPortraitVariant}
              onOpenEvidence={(targetItemId, targetVersionId) =>
                onSelectItem(targetItemId, targetVersionId)
              }
              onPinStatementVersion={(versionId) => {
                if (pinnedForItem && pinnedForItem.versionId !== versionId) {
                  onReplacePin('E04-B', versionId);
                } else {
                  onTogglePin('E04-B', versionId);
                }
              }}
              onCompareV1AndV2={partnerInterview.onCompareV1AndV2}
              onCompareV2AndV3={partnerInterview.onCompareV2AndV3}
              onOpenDeathTimingReview={partnerInterview.onOpenDeathTimingReview}
              onOpenRobinProfile={partnerInterview.onOpenRobinProfile}
            />
          ) : null}

          {isLawyerInterview && lawyerMotive ? (
            <LawyerInterviewPanel
              visibleNodes={lawyerMotive.visibleNodes}
              activeTopicId={lawyerMotive.activeTopicId}
              askedTopicIds={lawyerMotive.askedTopicIds}
              hasT06Disclosure={lawyerMotive.hasT06Disclosure}
              pinnedItems={pinnedItems}
              unlockedItemIds={lawyerMotive.unlockedItemIds}
              onSelectTopic={lawyerMotive.onSelectTopic}
              onOpenEvidence={(targetItemId, targetVersionId) =>
                onSelectItem(targetItemId, targetVersionId)
              }
              onPinStatementVersion={(versionId) => {
                if (pinnedForItem && pinnedForItem.versionId !== versionId) {
                  onReplacePin('E07-B', versionId);
                } else {
                  onTogglePin('E07-B', versionId);
                }
              }}
              onCompareV1AndV2={lawyerMotive.onCompareV1AndV2}
              onOpenElliotProfile={lawyerMotive.onOpenElliotProfile}
              onOpenDanielProfile={lawyerMotive.onOpenDanielProfile}
            />
          ) : null}

          {item.id === 'E07-A' ? (
            <LawyerContactArchivePanel
              unlockedItemIds={lawyerMotive?.unlockedItemIds ?? []}
              pinnedItems={pinnedItems}
              onTogglePinE07A={() => onTogglePin('E07-A', 'v1')}
              onOpenEvidence={(targetItemId, targetVersionId) =>
                onSelectItem(targetItemId, targetVersionId)
              }
            />
          ) : null}

          {isE10Item && ceoInvestigation ? (
            <nav
              className="e10-companion-bar"
              aria-label={messages.e10CompanionBarLabel}
              data-testid="e10-companion-bar"
            >
              <div className="e10-companion-tabs">
                {ceoInvestigation.unlockedItemIds.includes('E10-A') ? (
                  <button
                    type="button"
                    className={`archival-filter-tab${item.id === 'E10-A' ? ' active' : ''}`}
                    aria-pressed={item.id === 'E10-A'}
                    data-testid="e10-companion-tab-E10-A"
                    onClick={() => onSelectItem('E10-A', 'v1')}
                  >
                    {messages.e10CompanionMgmtTab}
                  </button>
                ) : null}
                {ceoInvestigation.unlockedItemIds.includes('E10-B') ? (
                  <button
                    type="button"
                    className={`archival-filter-tab${item.id === 'E10-B' ? ' active' : ''}`}
                    aria-pressed={item.id === 'E10-B'}
                    data-testid="e10-companion-tab-E10-B"
                    onClick={() => onSelectItem('E10-B', 'v1')}
                  >
                    {messages.e10CompanionDeviceTab}
                  </button>
                ) : null}
                {ceoInvestigation.unlockedItemIds.includes('E10-C') ? (
                  <button
                    type="button"
                    className={`archival-filter-tab${item.id === 'E10-C' ? ' active' : ''}`}
                    aria-pressed={item.id === 'E10-C'}
                    data-testid="e10-companion-tab-E10-C"
                    onClick={() => onSelectItem('E10-C')}
                  >
                    {messages.e10CompanionInterviewTab}
                  </button>
                ) : null}
              </div>
              <p className="e10-companion-hint">{messages.e10CompanionScopeHint}</p>
            </nav>
          ) : null}

          {isCeoInterview && ceoInvestigation ? (
            <CeoInterviewPanel
              visibleNodes={ceoInvestigation.visibleNodes}
              activeTopicId={ceoInvestigation.activeTopicId}
              askedTopicIds={ceoInvestigation.askedTopicIds}
              hasT07Confession={ceoInvestigation.hasT07Confession}
              pinnedItems={pinnedItems}
              unlockedItemIds={ceoInvestigation.unlockedItemIds}
              onSelectTopic={ceoInvestigation.onSelectTopic}
              onOpenEvidence={(targetItemId, targetVersionId) =>
                onSelectItem(targetItemId, targetVersionId)
              }
              onPinStatementVersion={(versionId) => {
                if (pinnedForItem && pinnedForItem.versionId !== versionId) {
                  onReplacePin('E10-C', versionId);
                } else {
                  onTogglePin('E10-C', versionId);
                }
              }}
              onCompareV1AndV2={ceoInvestigation.onCompareV1AndV2}
              onOpenDanielProfile={ceoInvestigation.onOpenDanielProfile}
            />
          ) : null}

          {item.id === 'E09-A' ? (
            <MaintenanceWorkOrderPanel
              unlockedItemIds={ceoInvestigation?.unlockedItemIds ?? []}
              pinnedItems={pinnedItems}
              onTogglePinE09A={() => onTogglePin('E09-A', 'v1')}
              onOpenEvidence={(targetItemId, targetVersionId) =>
                onSelectItem(targetItemId, targetVersionId)
              }
              onOpenDanielProfile={ceoInvestigation?.onOpenDanielProfile ?? (() => {})}
            />
          ) : null}

          {(item.id === 'E10-A' || item.id === 'E10-B') && ceoInvestigation ? (
            <DigitalForensicsAuditPanel
              activeItemId={item.id}
              unlockedItemIds={ceoInvestigation.unlockedItemIds}
              pinnedItems={pinnedItems}
              hasT09Resolved={ceoInvestigation.hasT09Resolved}
              onTogglePinItem={(targetItemId, targetVersionId) =>
                onTogglePin(targetItemId, targetVersionId)
              }
              onOpenEvidence={(targetItemId, targetVersionId) =>
                onSelectItem(targetItemId, targetVersionId)
              }
            />
          ) : null}

          {item.id === 'E09-B' ? (
            <AccidentForensicsPanel
              unlockedItemIds={ceoInvestigation?.unlockedItemIds ?? []}
              hasT10Resolved={ceoInvestigation?.hasT10Resolved ?? false}
              pinnedItems={pinnedItems}
              onTogglePinE09B={() => onTogglePin('E09-B', 'v1')}
              onOpenEvidence={(targetItemId, targetVersionId) =>
                onSelectItem(targetItemId, targetVersionId)
              }
            />
          ) : null}

          {item.id === 'E08-A' || item.id === 'E08-B' ? (
            <LegalRightsDossierPanel
              itemId={item.id}
              unlockedItemIds={lawyerMotive?.unlockedItemIds ?? []}
              hasT06Disclosure={lawyerMotive?.hasT06Disclosure ?? false}
              onOpenEvidence={(targetItemId, targetVersionId) =>
                onSelectItem(targetItemId, targetVersionId)
              }
              onOpenDanielProfile={lawyerMotive?.onOpenDanielProfile ?? (() => {})}
            />
          ) : null}

          {item.id === 'E04-A' ? (
            <section
              className="e04-reservation-scope"
              aria-labelledby="e04-scope-heading"
              data-testid="e04-reservation-scope"
            >
              <h4 id="e04-scope-heading" className="reader-sub-heading">
                {messages.e04ReservationScopeHeading}
              </h4>
              <div className="e01-split-grid">
                <div className="e01-split-col is-facts">
                  <p className="e01-split-col-head">
                    {messages.e04ReservationProvesLabel}
                  </p>
                  <p className="e04-scope-copy">{messages.e04ReservationProvesBody}</p>
                </div>
                <div className="e01-split-col is-hypotheses">
                  <p className="e01-split-col-head">
                    {messages.e04ReservationCannotProveLabel}
                  </p>
                  <p className="e04-scope-copy">
                    {messages.e04ReservationCannotProveBody}
                  </p>
                </div>
              </div>
              <div className="chapter-inline-nav">
                <button
                  type="button"
                  className="btn-text is-bright"
                  onClick={() => onSelectItem('E04-B')}
                  data-testid="e04a-open-interview-btn"
                >
                  {messages.e04OpenInterviewAction} →
                </button>
                <button
                  type="button"
                  className="btn-text"
                  onClick={() => onSelectItem('E03-C')}
                  data-testid="e04a-open-e03c-btn"
                >
                  {messages.e04OpenElevatorLogAction} →
                </button>
              </div>
            </section>
          ) : null}

          {isCctvFeed && isCctvFeedItemId(item.id) ? (
            <CctvPlayerPanel
              activeFeedId={item.id}
              detailA={cctvPair?.detailA ?? (item.id === 'E03-A' ? detail : null)}
              versionA={
                cctvPair?.versionA ?? (item.id === 'E03-A' ? activeVersion : null)
              }
              detailB={cctvPair?.detailB ?? (item.id === 'E03-B' ? detail : null)}
              versionB={
                cctvPair?.versionB ?? (item.id === 'E03-B' ? activeVersion : null)
              }
              pinnedItems={pinnedItems}
              onTogglePin={onTogglePin}
              onOpenClockLog={() => onSelectItem('E03-C')}
              onActiveFrameChange={onActiveCctvFrameChange}
            />
          ) : null}

          {item.id === 'E01-A' ? (
            <CrimeSceneFloorPlan
              activeItemId={item.id}
              onOpenItem={onSelectItem}
              onOpenVictimProfile={onOpenVictimProfile}
            />
          ) : null}

          {item.id === 'E01-B' ? (
            <section
              className="e01-split-panel"
              aria-labelledby="e01-split-heading"
              data-testid="e01-facts-vs-hypotheses"
            >
              <h4 id="e01-split-heading" className="reader-sub-heading">
                {messages.e01SplitHeading}
              </h4>
              <div className="e01-split-grid">
                <div className="e01-split-col is-facts">
                  <p className="e01-split-col-head">{messages.e01FactsHeading}</p>
                  <ul className="e01-split-list">
                    <li>{messages.e01Fact1}</li>
                    <li>{messages.e01Fact2}</li>
                    <li>{messages.e01Fact3}</li>
                  </ul>
                </div>
                <div className="e01-split-col is-hypotheses">
                  <p className="e01-split-col-head">{messages.e01HypothesesHeading}</p>
                  <ul className="e01-split-list">
                    <li>{messages.e01Hypothesis1}</li>
                    <li>{messages.e01Hypothesis2}</li>
                    <li>{messages.e01Hypothesis3}</li>
                  </ul>
                </div>
              </div>
              <div className="chapter-lead-bar">
                <p className="chapter-lead-copy">{messages.e01CctvLeadText}</p>
                <div className="chapter-lead-links">
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={() => onSelectItem('E03-A')}
                    data-testid="e01-open-e03-btn"
                  >
                    {messages.e01OpenCctvAction} →
                  </button>
                  <button
                    type="button"
                    className="btn-text is-bright"
                    onClick={onOpenVictimProfile}
                  >
                    {messages.e01OpenVictimAction} →
                  </button>
                </div>
              </div>
            </section>
          ) : null}

          {item.id === 'E01-A' ? (
            <div className="chapter-inline-nav">
              <button
                type="button"
                className="btn-text is-bright"
                onClick={() => onSelectItem('E01-B')}
              >
                {messages.sceneZoneGlassTitle} →
              </button>
              <button
                type="button"
                className="btn-text is-bright"
                onClick={() => onSelectItem('E02-A')}
              >
                {messages.e02OpenOtherItemA} →
              </button>
              <button
                type="button"
                className="btn-text is-bright"
                onClick={() => onSelectItem('E03-A')}
              >
                {messages.e01OpenCctvAction} →
              </button>
              <button type="button" className="btn-text" onClick={onOpenVictimProfile}>
                {messages.e01OpenVictimAction} →
              </button>
            </div>
          ) : null}

          {item.id === 'E02-A' || item.id === 'E02-B' ? (
            <ForensicReviewPanel
              itemId={item.id}
              activeVersionId={activeVersion.versionId}
              hasE05Unlocked={medicalResearch?.hasE05Unlocked ?? false}
              hasE06Unlocked={medicalResearch?.hasE06Unlocked ?? false}
              hasE06CUnlocked={medicalResearch?.hasE06CUnlocked ?? false}
              hasE02BV2Unlocked={medicalResearch?.hasE02BV2Unlocked ?? false}
              hasT05DeathReviewOpen={medicalResearch?.hasT05DeathReviewOpen ?? false}
              deathTimingReviewRequested={
                medicalResearch?.deathTimingReviewRequested ?? false
              }
              onRequestDeathTimingReview={
                medicalResearch?.onRequestDeathTimingReview ?? (() => {})
              }
              onCompareE02Versions={medicalResearch?.onCompareE02Versions ?? (() => {})}
              onOpenEvidence={(targetItemId, targetVersionId) =>
                onSelectItem(targetItemId, targetVersionId)
              }
              onOpenVictimProfile={onOpenVictimProfile}
            />
          ) : null}

          {item.id === 'E05-A' || item.id === 'E05-B' ? (
            <TelemetryArchivePanel
              itemId={item.id}
              unlockedItemIds={medicalResearch?.unlockedItemIds ?? []}
              onOpenEvidence={(targetItemId, targetVersionId) =>
                onSelectItem(targetItemId, targetVersionId)
              }
            />
          ) : null}

          {item.id === 'E06-A' || item.id === 'E06-B' || item.id === 'E06-C' ? (
            <ResearchDossierPanel
              itemId={item.id}
              unlockedItemIds={medicalResearch?.unlockedItemIds ?? []}
              hasAlexAlternatePortrait={
                medicalResearch?.hasAlexAlternatePortrait ?? false
              }
              onOpenEvidence={(targetItemId, targetVersionId) =>
                onSelectItem(targetItemId, targetVersionId)
              }
              onOpenAlexProfile={onOpenVictimProfile}
            />
          ) : null}

          {item.id === 'E03-A' || item.id === 'E03-B' || item.id === 'E03-C' ? (
            <section
              className="forensic-scope-note is-cctv"
              aria-labelledby="e03-archive-heading"
              data-testid="e03-archive-notice"
            >
              <h4 id="e03-archive-heading" className="reader-sub-heading">
                {messages.e03ArchiveNoticeHeading}
              </h4>
              <p className="forensic-scope-line">{messages.e03ArchiveNoticeBody}</p>
              <div className="chapter-inline-nav">
                {item.id === 'E03-C' ? (
                  <>
                    <button
                      type="button"
                      className="btn-text is-bright"
                      onClick={() => onSelectItem('E04-B')}
                      data-testid="e03c-open-interview-btn"
                    >
                      {messages.e04OpenInterviewAction} →
                    </button>
                    <button
                      type="button"
                      className="btn-text"
                      onClick={() => onSelectItem('E03-A')}
                    >
                      ← {messages.cctvReturnToPlayerAction}
                    </button>
                  </>
                ) : null}
                <button
                  type="button"
                  className="btn-text"
                  onClick={() => onSelectItem('E01-B')}
                >
                  ← {messages.e03OpenSceneAction}
                </button>
              </div>
            </section>
          ) : null}

          {versions.length > 1 ? (
            <div className="stage-version-bar" aria-label={messages.readerVersionLabel}>
              <div className="stage-version-left">
                <span className="stage-version-label">{messages.readerVersionLabel}</span>
                <div className="version-tabs">
                  {versions.map((version) => {
                    const active = version.versionId === activeVersion.versionId;
                    const pinnedHere = pinnedForItem?.versionId === version.versionId;
                    const isVersionRead = readVersionKeys.includes(
                      versionKey(item.id, version.versionId),
                    );
                    return (
                      <button
                        key={version.versionId}
                        type="button"
                        className={`version-tab${active ? ' active' : ''}${pinnedHere ? ' is-pinned' : ''}${!isVersionRead ? ' is-unread' : ''}`}
                        data-testid={`version-tab-${item.id}-${version.versionId}`}
                        data-version-read={isVersionRead ? 'true' : 'false'}
                        onClick={() => onSelectVersion(item.id, version.versionId)}
                        aria-pressed={active}
                      >
                        {pick(version.versionLabel)}
                        {pinnedHere ? ` · ${messages.recordPinnedTag}` : ''}
                        {!active
                          ? ` · ${isVersionRead ? messages.versionReadTag : messages.versionUnreadTag}`
                          : ''}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                className={`btn-text compare-toggle-btn${compareVersion ? ' is-bright' : ''}`}
                onClick={handleToggleCompare}
              >
                {compareVersion
                  ? messages.readerCompareExit
                  : messages.readerCompareToggle}
              </button>
            </div>
          ) : null}

          {compareVersion ? (
            <div className="compare-selector-bar">
              <span className="status-text">{messages.readerCompareWithLabel}</span>
              <div className="version-tabs">
                {otherVersions.map((version) => {
                  const selected = compareVersion.versionId === version.versionId;
                  return (
                    <button
                      key={version.versionId}
                      type="button"
                      className={`version-tab${selected ? ' active' : ''}`}
                      onClick={() => onSetCompareVersion(item.id, version.versionId)}
                      aria-pressed={selected}
                    >
                      {pick(version.versionLabel)}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {isCctvFeed ? null : compareVersion ? (
            <div className="version-compare-grid">
              {renderVersionDocument(
                activeVersion,
                messages.readerCompareCurrentLabel,
                false,
              )}
              {renderVersionDocument(
                compareVersion,
                messages.readerCompareWithLabel,
                true,
              )}
            </div>
          ) : (
            renderVersionDocument(activeVersion)
          )}

          {!isCctvFeed && attachments.length > 0 ? (
            <section
              className="reader-attachments-section"
              aria-labelledby="attachments-heading"
            >
              <h4 id="attachments-heading" className="reader-sub-heading">
                {messages.readerAttachmentsHeading}
              </h4>
              <ul className="attachment-list">
                {attachments.map((attachment) => (
                  <li key={attachment.id} className="attachment-row">
                    <div className="attachment-meta">
                      <span className="status-text status-text--bright">
                        {getAttachmentKindLabel(messages, attachment.kind)}
                      </span>
                      {attachment.isPlaceholder ? (
                        <span className="status-text">
                          {messages.readerAttachmentPendingNote}
                        </span>
                      ) : null}
                    </div>
                    <p className="attachment-desc">{pick(attachment.alt)}</p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {isCctvFeed ? null : (
            <div className="stage-actions">
              <button
                type="button"
                className={
                  isCurrentVersionPinned ? 'btn-outline is-quiet' : 'btn-outline'
                }
                onClick={() => onTogglePin(item.id, activeVersion.versionId)}
              >
                {isCurrentVersionPinned
                  ? messages.readerUnpinAction
                  : messages.readerPinAction}
              </button>

              {isOtherVersionPinned && pinnedForItem ? (
                <>
                  <button
                    type="button"
                    className="btn-text is-bright"
                    onClick={() => onReplacePin(item.id, activeVersion.versionId)}
                  >
                    {messages.readerReplacePinAction}
                  </button>
                  <button
                    type="button"
                    className="btn-text"
                    onClick={() =>
                      onLocatePinned({
                        itemId: pinnedForItem.itemId,
                        versionId: pinnedForItem.versionId,
                      })
                    }
                  >
                    {messages.readerLocatePinnedVersionAction} ({pinnedForItem.versionId})
                  </button>
                </>
              ) : null}
            </div>
          )}

          {pinNotice?.kind === 'full' ? (
            <p className="inline-hint" role="status">
              {messages.readerPinFullHint}
            </p>
          ) : null}
          {pinNotice?.kind === 'locked' ? (
            <p className="inline-hint" role="status">
              {messages.readerPinLockedHint}
            </p>
          ) : null}
          {pinNotice?.kind === 'same_item_other_version' && pinNotice.pinnedVersionId ? (
            <p className="inline-hint is-neutral" role="status">
              {messages.readerPinSameItemHint} ({pinNotice.pinnedVersionId})
            </p>
          ) : null}
        </div>
      </div>
    </article>
  );
}
