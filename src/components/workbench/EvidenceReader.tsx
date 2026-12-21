import { useEffect, useRef } from 'react';
import { getRecordMedia } from '@/app/recordMedia';
import type {
  EvidenceCitation,
  EvidenceItemId,
  EvidenceVersion,
  EvidenceVersionId,
} from '@/content';
import { useI18n } from '@/modules/i18n';
import {
  sanitizePlayerText,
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

interface EvidenceReaderProps {
  readonly detail: VisibleEvidenceItemView | null;
  readonly activeVersion: EvidenceVersion | null;
  readonly compareVersion: EvidenceVersion | null;
  readonly attachments: readonly VisibleAttachmentView[];
  readonly pinnedItems: readonly PinnedEvidenceItem[];
  readonly pinNotice: PinNoticeState | null;
  readonly savedScrollTop: number;
  readonly onBackToList: () => void;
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
}

export function EvidenceReader({
  detail,
  activeVersion,
  compareVersion,
  attachments,
  pinnedItems,
  pinNotice,
  savedScrollTop,
  onBackToList,
  onSelectVersion,
  onSetCompareVersion,
  onTogglePin,
  onReplacePin,
  onLocatePinned,
  onSaveScroll,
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
        <p className="stage-body">{pick(version.body)}</p>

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
          <div className="stage-plate-wrap">
            <img src={media.src} alt={pick(media.alt)} className="stage-plate-img" />
            <div className="stage-plate-scrim">
              <span className="stage-plate-slate">
                {item.code} · {activeVersion.recordedAt}
              </span>
              <span className="stage-plate-source">{pick(item.source)}</span>
            </div>
          </div>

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

          {versions.length > 1 ? (
            <div className="stage-version-bar" aria-label={messages.readerVersionLabel}>
              <div className="stage-version-left">
                <span className="stage-version-label">{messages.readerVersionLabel}</span>
                <div className="version-tabs">
                  {versions.map((version) => {
                    const active = version.versionId === activeVersion.versionId;
                    const pinnedHere = pinnedForItem?.versionId === version.versionId;
                    return (
                      <button
                        key={version.versionId}
                        type="button"
                        className={`version-tab${active ? ' active' : ''}${pinnedHere ? ' is-pinned' : ''}`}
                        onClick={() => onSelectVersion(item.id, version.versionId)}
                        aria-pressed={active}
                      >
                        {pick(version.versionLabel)}
                        {pinnedHere ? ` · ${messages.recordPinnedTag}` : ''}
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

          {compareVersion ? (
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

          {attachments.length > 0 ? (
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

          <div className="stage-actions">
            <button
              type="button"
              className={isCurrentVersionPinned ? 'btn-outline is-quiet' : 'btn-outline'}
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
