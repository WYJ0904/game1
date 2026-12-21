import { useMemo, useState } from 'react';
import { StatusBadge } from '@/components/StatusBadge';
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
  const [activeTab, setActiveTab] = useState<MobileTab>('records');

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

  return (
    <section aria-labelledby="workbench-title">
      <div className="workbench-header">
        <div>
          <h1 id="workbench-title" className="workbench-title">
            {messages.workbenchTitle}
          </h1>
          <p className="workbench-subtitle">{messages.workbenchSubtitle}</p>
        </div>
        <StatusBadge tone="evidence">{messages.envBadgeDemo}</StatusBadge>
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

      <div className="workbench-grid" data-active-tab={activeTab}>
        {/* Column 1: Record List */}
        <section className="wb-card wb-card-records" aria-labelledby="records-heading">
          <h2 id="records-heading" className="panel-heading">
            {messages.recordListHeading}
          </h2>
          <div className="record-list">
            {records.map((record) => {
              const isSelected = record.id === evidenceState.selectedRecordId;
              const isRead = evidenceState.readRecordIds.includes(record.id);
              const isPinned = evidenceState.pinnedRecordIds.includes(record.id);
              return (
                <button
                  key={record.id}
                  type="button"
                  className={`record-item${isSelected ? ' selected' : ''}`}
                  onClick={() => handleSelectRecord(record.id)}
                  aria-pressed={isSelected}
                >
                  <div className="record-item-top">
                    <span className="record-code">{record.code}</span>
                    <span className="record-tags">
                      {isPinned ? (
                        <StatusBadge tone="evidence">
                          {messages.recordPinnedTag}
                        </StatusBadge>
                      ) : null}
                      <StatusBadge tone={isRead ? 'success' : 'neutral'}>
                        {isRead ? messages.recordReadTag : messages.recordUnreadTag}
                      </StatusBadge>
                    </span>
                  </div>
                  <span className="record-title">{pick(record.title)}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Column 2: Record Reader */}
        <section className="wb-card wb-card-reader" aria-labelledby="reader-heading">
          <h2 id="reader-heading" className="panel-heading">
            {messages.tabReader}
          </h2>
          {selectedRecord && selectedVersion ? (
            <>
              <div className="record-item-top">
                <span className="record-code">{selectedRecord.code}</span>
                <div className="record-tags">
                  {selectedRecord.tags.map((tag) => (
                    <StatusBadge key={tag['en-US']} tone="info">
                      {pick(tag)}
                    </StatusBadge>
                  ))}
                </div>
              </div>
              <h3 style={{ margin: '8px 0 4px', fontSize: 18 }}>
                {pick(selectedRecord.title)}
              </h3>

              <div className="reader-meta">
                <div>
                  <span className="meta-label">{messages.readerSourceLabel}</span>
                  <span>{pick(selectedRecord.source)}</span>
                </div>
                <div>
                  <span className="meta-label">{messages.readerTimeLabel}</span>
                  <span>{selectedVersion.recordedAt}</span>
                </div>
              </div>

              {selectedRecord.versions.length > 1 ? (
                <div aria-label={messages.readerVersionLabel}>
                  <span className="meta-label">{messages.readerVersionLabel}</span>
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

              <p className="reader-summary">{pick(selectedVersion.summary)}</p>
              <p className="reader-body">{pick(selectedVersion.body)}</p>

              <div className="field-table-wrap">
                <table className="field-table">
                  <tbody>
                    {selectedVersion.keyFields.map((field) => (
                      <tr key={field.label['en-US']}>
                        <th scope="row">{pick(field.label)}</th>
                        <td>{pick(field.value)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="reader-actions">
                <button
                  type="button"
                  className={isSelectedPinned ? 'btn' : 'btn btn-primary'}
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
            </>
          ) : (
            <p className="reader-body">{messages.readerEmpty}</p>
          )}
        </section>

        {/* Column 3: Pin Tray & Deduction Stub */}
        <section
          className="wb-card wb-card-deduction"
          aria-labelledby="deduction-heading"
        >
          <h2 id="deduction-heading" className="panel-heading">
            {messages.deductionHeading}
          </h2>

          <div className="slot-list">
            {slotItems.map((item, idx) => (
              <div
                key={idx}
                className={`pin-slot${item ? ' filled' : ''}`}
                data-testid={`pin-slot-${idx}`}
              >
                {item ? (
                  <>
                    <span>
                      <strong className="record-code" style={{ marginRight: 6 }}>
                        {item.code}
                      </strong>
                      {pick(item.title)}
                    </span>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ minHeight: 28, padding: '2px 8px', fontSize: 12 }}
                      onClick={() => handleRemovePinned(item.id)}
                    >
                      {messages.deductionRemoveItem}
                    </button>
                  </>
                ) : (
                  <span>{messages.deductionSlotEmpty}</span>
                )}
              </div>
            ))}
          </div>

          <div className="deduction-actions">
            <button type="button" className="btn btn-primary" onClick={handleSubmitCheck}>
              {messages.deductionSubmit}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={handleClearPins}
              disabled={evidenceState.pinnedRecordIds.length === 0 && lastResult === null}
            >
              {messages.deductionClear}
            </button>
          </div>

          {lastResult ? (
            <div className={`feedback-box ${lastResult.status}`} role="status">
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

          <p className="hero-guest-note" style={{ marginTop: 0 }}>
            {messages.deductionBoundaryNote}
          </p>

          <div className="resolved-box">
            <span className="meta-label">{messages.deductionResolvedList}</span>
            {resolvedRules.length > 0 ? (
              <ul className="resolved-list">
                {resolvedRules.map((rule) => (
                  <li key={rule.id}>{pick(rule.hypothesisLabel)}</li>
                ))}
              </ul>
            ) : (
              <p className="hero-guest-note" style={{ marginTop: 4 }}>
                {messages.deductionNoneResolved}
              </p>
            )}
          </div>

          <div className="boundary-status-grid" aria-label={messages.moduleStatusHeading}>
            <div className="status-mini">
              <span className="status-mini-label">{messages.statusLabelEngine}</span>
              <span className="status-mini-value">{messages.statusActiveLocal}</span>
            </div>
            <div className="status-mini">
              <span className="status-mini-label">{messages.statusLabelAuth}</span>
              <span className="status-mini-value">
                {authAdapter.isConfigured && appConfig.features.aerisAuth
                  ? messages.statusActiveLocal
                  : messages.statusUnconfigured}
              </span>
            </div>
            <div className="status-mini">
              <span className="status-mini-label">{messages.statusLabelSave}</span>
              <span className="status-mini-value">
                {cloudSaveAdapter.isConfigured && appConfig.features.cloudSave
                  ? messages.statusActiveLocal
                  : messages.statusGuestMode}
              </span>
            </div>
            <div className="status-mini">
              <span className="status-mini-label">{messages.statusLabelTelemetry}</span>
              <span className="status-mini-value">
                {telemetryAdapter.isConfigured && appConfig.features.telemetry
                  ? messages.statusActiveLocal
                  : messages.statusNoOp}
              </span>
            </div>
          </div>
        </section>
      </div>
    </section>
  );
}
