import { useMemo, useState } from 'react';
import { getRecordMedia } from '@/app/recordMedia';
import { appConfig } from '@/config/env';
import { DEMO_CONTENT_PACK } from '@/content';
import { createAerisAuthStub } from '@/modules/auth';
import {
  createInitialDeductionState,
  evaluatePairSubmission,
  type DeductionEvaluationResult,
} from '@/modules/deduction';
import {
  createEvidenceRepository,
  createInitialEvidenceState,
  markRecordSelected,
  toggleRecordPinned,
} from '@/modules/evidence';
import { useI18n } from '@/modules/i18n';
import { createCloudSaveStub } from '@/modules/save';
import { createNoOpTelemetryAdapter } from '@/modules/telemetry';

type MobileTab = 'records' | 'reader' | 'deduction';

export function WorkbenchPage() {
  const { messages, pick } = useI18n();

  const repository = useMemo(
    () => createEvidenceRepository(DEMO_CONTENT_PACK.records),
    [],
  );
  const authAdapter = useMemo(() => createAerisAuthStub(), []);
  const cloudSaveAdapter = useMemo(() => createCloudSaveStub(), []);
  const telemetryAdapter = useMemo(() => createNoOpTelemetryAdapter(), []);

  const records = repository.listRecords();
  const initialId = records[0]?.id ?? null;

  const [evidenceState, setEvidenceState] = useState(() =>
    createInitialEvidenceState(initialId),
  );
  const [deductionState, setDeductionState] = useState(() =>
    createInitialDeductionState(),
  );
  const [lastResult, setLastResult] = useState<DeductionEvaluationResult | null>(null);
  const [pinNotice, setPinNotice] = useState(false);
  const [activeTab, setActiveTab] = useState<MobileTab>('reader');

  const selectedRecord = evidenceState.selectedRecordId
    ? repository.getRecordById(evidenceState.selectedRecordId)
    : undefined;

  const selectedVersionId = selectedRecord
    ? (evidenceState.selectedVersionByRecord[selectedRecord.id] ??
      selectedRecord.versions[0]?.versionId)
    : undefined;

  const selectedVersion = selectedRecord
    ? (selectedRecord.versions.find((v) => v.versionId === selectedVersionId) ??
      selectedRecord.versions[0])
    : undefined;

  const isSelectedPinned = selectedRecord
    ? evidenceState.pinnedRecordIds.includes(selectedRecord.id)
    : false;

  const handleSelectRecord = (recordId: string) => {
    setPinNotice(false);
    setEvidenceState((prev) => markRecordSelected(prev, recordId));
    setActiveTab('reader');
  };

  const handleSelectVersion = (recordId: string, versionId: string) => {
    setEvidenceState((prev) => ({
      ...prev,
      selectedVersionByRecord: {
        ...prev.selectedVersionByRecord,
        [recordId]: versionId,
      },
    }));
  };

  const handleTogglePin = (recordId: string) => {
    const outcome = toggleRecordPinned(evidenceState, recordId);
    setEvidenceState(outcome.state);
    setPinNotice(outcome.status === 'full');
  };

  const handleRemovePinned = (recordId: string) => {
    setPinNotice(false);
    setEvidenceState((prev) => ({
      ...prev,
      pinnedRecordIds: prev.pinnedRecordIds.filter((id) => id !== recordId),
    }));
  };

  const handleClearPins = () => {
    setPinNotice(false);
    setEvidenceState((prev) => ({ ...prev, pinnedRecordIds: [] }));
    setLastResult(null);
  };

  const handleSubmitCheck = () => {
    const { nextState, result } = evaluatePairSubmission(
      DEMO_CONTENT_PACK.rules,
      deductionState,
      evidenceState.pinnedRecordIds,
    );
    setDeductionState(nextState);
    setLastResult(result);
    telemetryAdapter.track({
      name: 'contradiction_result',
      timestamp: new Date().toISOString(),
      ruleCode: result.rule?.id,
      outcome:
        result.status === 'matched' || result.status === 'already_resolved'
          ? 'ok'
          : 'insufficient',
    });
  };

  const slotItems = [0, 1].map((index) => {
    const id = evidenceState.pinnedRecordIds[index];
    return id ? repository.getRecordById(id) : undefined;
  });

  const resolvedRules = DEMO_CONTENT_PACK.rules.filter((rule) =>
    deductionState.resolvedRuleIds.includes(rule.id),
  );

  const selectedMedia = selectedRecord ? getRecordMedia(selectedRecord.id) : undefined;

  const feedbackModifier =
    lastResult?.status === 'insufficient'
      ? ' is-insufficient'
      : lastResult?.status === 'need_two_distinct'
        ? ' is-need-two'
        : '';

  return (
    <section className="workbench-container" aria-labelledby="workbench-title">
      <div className="workbench-header">
        <div>
          <h1 id="workbench-title" className="workbench-title">
            {messages.workbenchTitle}
          </h1>
          <p className="workbench-subtitle">{messages.workbenchSubtitle}</p>
        </div>
        <span className="status-text">{messages.envBadgeDemo}</span>
      </div>

      <div className="mobile-tabs" role="tablist" aria-label={messages.workbenchTitle}>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'records'}
          className={`mobile-tab${activeTab === 'records' ? ' active' : ''}`}
          onClick={() => setActiveTab('records')}
        >
          {messages.tabRecords} ({records.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'reader'}
          className={`mobile-tab${activeTab === 'reader' ? ' active' : ''}`}
          onClick={() => setActiveTab('reader')}
        >
          {messages.tabReader}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'deduction'}
          className={`mobile-tab${activeTab === 'deduction' ? ' active' : ''}`}
          onClick={() => setActiveTab('deduction')}
        >
          {messages.tabDeduction} ({evidenceState.pinnedRecordIds.length}/2)
        </button>
      </div>

      <div className="workbench-layout" data-active-tab={activeTab}>
        {/* Zone 1: Photographic Filmstrip Selector */}
        <aside className="wb-zone wb-zone-records" aria-labelledby="records-heading">
          <h2 id="records-heading" className="zone-heading">
            {messages.recordListHeading}
          </h2>
          <div className="filmstrip-list">
            {records.map((record) => {
              const isSelected = record.id === evidenceState.selectedRecordId;
              const isRead = evidenceState.readRecordIds.includes(record.id);
              const isPinned = evidenceState.pinnedRecordIds.includes(record.id);
              const media = getRecordMedia(record.id);
              return (
                <button
                  key={record.id}
                  type="button"
                  className={`filmstrip-item${isSelected ? ' selected' : ''}${isPinned ? ' pinned' : ''}`}
                  onClick={() => handleSelectRecord(record.id)}
                  aria-pressed={isSelected}
                >
                  <div className="filmstrip-thumb-wrap">
                    <img src={media.src} alt="" className="filmstrip-thumb" />
                  </div>
                  <div className="filmstrip-meta">
                    <span className="filmstrip-code">{record.code}</span>
                    <span className={`filmstrip-state${isPinned ? ' is-pinned' : ''}`}>
                      {isPinned
                        ? messages.recordPinnedTag
                        : isRead
                          ? messages.recordReadTag
                          : messages.recordUnreadTag}
                    </span>
                  </div>
                  <span className="filmstrip-title">{pick(record.title)}</span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Zone 2: Dominant Imagery & Narrative Screening Stage */}
        <article
          className="wb-zone wb-zone-reader screening-stage"
          aria-labelledby="reader-heading"
        >
          <h2 id="reader-heading" className="sr-only">
            {messages.tabReader}
          </h2>
          {selectedRecord && selectedVersion && selectedMedia ? (
            <div
              key={`${selectedRecord.id}-${selectedVersion.versionId}`}
              className="stage-content"
            >
              <div className="stage-plate-wrap">
                <img
                  src={selectedMedia.src}
                  alt={pick(selectedMedia.alt)}
                  className="stage-plate-img"
                />
                <div className="stage-plate-scrim">
                  <span className="stage-plate-slate">
                    {selectedRecord.code} · {selectedVersion.recordedAt}
                  </span>
                  <span className="stage-plate-source">
                    {pick(selectedRecord.source)}
                  </span>
                </div>
              </div>

              <div className="stage-title-row">
                <p className="stage-tags">
                  {selectedRecord.tags.map((tag) => pick(tag)).join(' · ')}
                </p>
                <h3 className="stage-title">{pick(selectedRecord.title)}</h3>
              </div>

              {selectedRecord.versions.length > 1 ? (
                <div
                  className="stage-version-bar"
                  aria-label={messages.readerVersionLabel}
                >
                  <span className="stage-version-label">
                    {messages.readerVersionLabel}
                  </span>
                  <div className="version-tabs">
                    {selectedRecord.versions.map((version) => {
                      const active = version.versionId === selectedVersion.versionId;
                      return (
                        <button
                          key={version.versionId}
                          type="button"
                          className={`version-tab${active ? ' active' : ''}`}
                          onClick={() =>
                            handleSelectVersion(selectedRecord.id, version.versionId)
                          }
                          aria-pressed={active}
                        >
                          {pick(version.versionLabel)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              <p className="stage-summary">{pick(selectedVersion.summary)}</p>
              <p className="stage-body">{pick(selectedVersion.body)}</p>

              <table className="stage-fields">
                <tbody>
                  <tr>
                    <th scope="row">{messages.readerSourceLabel}</th>
                    <td>{pick(selectedRecord.source)}</td>
                  </tr>
                  <tr>
                    <th scope="row">{messages.readerTimeLabel}</th>
                    <td>{selectedVersion.recordedAt}</td>
                  </tr>
                  {selectedVersion.keyFields.map((field) => (
                    <tr key={field.label['en-US']}>
                      <th scope="row">{pick(field.label)}</th>
                      <td>{pick(field.value)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="stage-actions">
                <button
                  type="button"
                  className={isSelectedPinned ? 'btn-outline is-quiet' : 'btn-outline'}
                  onClick={() => handleTogglePin(selectedRecord.id)}
                >
                  {isSelectedPinned
                    ? messages.readerUnpinAction
                    : messages.readerPinAction}
                </button>
              </div>
              {pinNotice ? (
                <p className="inline-hint" role="status">
                  {messages.readerPinFullHint}
                </p>
              ) : null}
            </div>
          ) : (
            <p className="stage-body">{messages.readerEmpty}</p>
          )}
        </article>

        {/* Zone 3: Open Deduction Comparison Rail */}
        <aside
          className="wb-zone wb-zone-deduction deduction-rail"
          aria-labelledby="deduction-heading"
        >
          <h2 id="deduction-heading" className="zone-heading">
            {messages.deductionHeading}
          </h2>

          <div className="slot-stack">
            {slotItems.map((item, idx) => (
              <div key={idx} className="pin-slot" data-testid={`pin-slot-${idx}`}>
                {item ? (
                  <div className="pin-slot-filled">
                    <img
                      src={getRecordMedia(item.id).src}
                      alt=""
                      className="pin-slot-thumb"
                    />
                    <div className="pin-slot-info">
                      <span className="pin-slot-label">
                        <span className="pin-slot-code">{item.code}</span>
                        {pick(item.title)}
                      </span>
                      <button
                        type="button"
                        className="btn-text"
                        onClick={() => handleRemovePinned(item.id)}
                      >
                        {messages.deductionRemoveItem}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="pin-slot-empty">{messages.deductionSlotEmpty}</div>
                )}
              </div>
            ))}
          </div>

          <div className="deduction-actions">
            <button type="button" className="btn-cta" onClick={handleSubmitCheck}>
              {messages.deductionSubmit}
            </button>
            <div className="deduction-clear-wrap">
              <button
                type="button"
                className="btn-text"
                onClick={handleClearPins}
                disabled={
                  evidenceState.pinnedRecordIds.length === 0 && lastResult === null
                }
              >
                {messages.deductionClear}
              </button>
            </div>
          </div>

          {lastResult ? (
            <div className={`feedback-note${feedbackModifier}`} role="status">
              {lastResult.status === 'matched' && lastResult.rule ? (
                <>
                  <h4>{messages.deductionMatchedTitle}</h4>
                  <p>{pick(lastResult.rule.successFeedback)}</p>
                </>
              ) : null}
              {lastResult.status === 'already_resolved' && lastResult.rule ? (
                <>
                  <h4>{messages.deductionMatchedTitle}</h4>
                  <p>{messages.deductionAlreadyResolved}</p>
                </>
              ) : null}
              {lastResult.status === 'insufficient' ? (
                <>
                  <h4>{messages.deductionInsufficientTitle}</h4>
                  <p>{messages.deductionInsufficientBody}</p>
                </>
              ) : null}
              {lastResult.status === 'need_two_distinct' ? (
                <p>{messages.deductionNeedTwo}</p>
              ) : null}
            </div>
          ) : null}

          <p className="deduction-footnote">{messages.deductionBoundaryNote}</p>

          <div className="resolved-section">
            <span className="zone-heading">{messages.deductionResolvedList}</span>
            {resolvedRules.length > 0 ? (
              <ul className="resolved-list">
                {resolvedRules.map((rule) => (
                  <li key={rule.id}>{pick(rule.hypothesisLabel)}</li>
                ))}
              </ul>
            ) : (
              <p className="deduction-footnote">{messages.deductionNoneResolved}</p>
            )}
          </div>

          <div className="runtime-meta-line" aria-label={messages.moduleStatusHeading}>
            {messages.statusLabelEngine}: {messages.statusActiveLocal} ·{' '}
            {messages.statusLabelAuth}:{' '}
            {authAdapter.isConfigured && appConfig.features.aerisAuth
              ? messages.statusActiveLocal
              : messages.statusUnconfigured}{' '}
            · {messages.statusLabelSave}:{' '}
            {cloudSaveAdapter.isConfigured && appConfig.features.cloudSave
              ? messages.statusActiveLocal
              : messages.statusGuestMode}{' '}
            · {messages.statusLabelTelemetry}:{' '}
            {telemetryAdapter.isConfigured && appConfig.features.telemetry
              ? messages.statusActiveLocal
              : messages.statusNoOp}
          </div>
        </aside>
      </div>
    </section>
  );
}
