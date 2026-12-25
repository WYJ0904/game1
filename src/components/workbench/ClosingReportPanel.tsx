import { useMemo, useState } from 'react';
import type {
  CaseContentPack,
  CaseProgressState,
  DeathNatureChoice,
  EvidenceCitation,
  EvidenceItemId,
  EvidenceVersionId,
  ReportFailureReasonCode,
} from '@/content';
import { versionKey } from '@/content';
import type { EndgameFactChainReadiness } from '@/modules/deduction';
import { useI18n } from '@/modules/i18n';
import type { MessageDictionary } from '@/modules/i18n/types';
import {
  checkReportDraftStructure,
  getVisibleEvidenceItems,
  type ClosingReportUiState,
  type InvestigationWorkbenchState,
  type ReportFieldPath,
  type ReportPersonKey,
  type ReportWorkflowStep,
} from '@/modules/workbench';

export interface ClosingReportPanelProps {
  readonly pack: CaseContentPack;
  readonly state: InvestigationWorkbenchState;
  readonly progress: CaseProgressState;
  readonly closingReport: ClosingReportUiState;
  readonly endgameReadiness: EndgameFactChainReadiness;
  readonly onSetStep: (step: ReportWorkflowStep) => void;
  readonly onSetDeathNature: (value: DeathNatureChoice | null) => void;
  readonly onSetPersonField: <P extends ReportPersonKey>(
    person: P,
    field: keyof InvestigationWorkbenchState['closingReport']['draft'][P],
    value: boolean | null,
  ) => void;
  readonly onAddCitation: (citation: EvidenceCitation) => void;
  readonly onRemoveCitation: (citation: EvidenceCitation) => void;
  readonly onClearCitations: () => void;
  readonly onLocateCitation: (citation: EvidenceCitation) => void;
  readonly onSubmitReport: () => void;
  readonly onReturnToInvestigation: () => void;
  readonly onRestartCase: () => void;
}

function getFieldLabel(messages: MessageDictionary, path: ReportFieldPath): string {
  switch (path) {
    case 'deathNature':
      return messages.reportDeathNatureHeading;
    case 'ceo.hasIntent':
      return `${messages.reportCeoHeading} · ${messages.reportCeoHasIntentLabel}`;
    case 'ceo.committedAttempt':
      return `${messages.reportCeoHeading} · ${messages.reportCeoCommittedAttemptLabel}`;
    case 'ceo.causedDeath':
      return `${messages.reportCeoHeading} · ${messages.reportCeoCausedDeathLabel}`;
    case 'partner.isFirstResponder':
      return `${messages.reportPartnerHeading} · ${messages.reportPartnerIsFirstResponderLabel}`;
    case 'partner.concealedOrAlteredScene':
      return `${messages.reportPartnerHeading} · ${messages.reportPartnerConcealedLabel}`;
    case 'partner.causedDeath':
      return `${messages.reportPartnerHeading} · ${messages.reportPartnerCausedDeathLabel}`;
    case 'lawyer.leakedInfo':
      return `${messages.reportLawyerHeading} · ${messages.reportLawyerLeakedLabel}`;
    case 'lawyer.knewCriminalIntent':
      return `${messages.reportLawyerHeading} · ${messages.reportLawyerKnewIntentLabel}`;
    case 'lawyer.causedDeath':
      return `${messages.reportLawyerHeading} · ${messages.reportLawyerCausedDeathLabel}`;
  }
}

function getReasonLabel(
  messages: MessageDictionary,
  code: ReportFailureReasonCode,
): string {
  switch (code) {
    case 'death_nature_marked_insufficient':
      return messages.reportInsufficientReasonDeathMarked;
    case 'no_evidence_cited':
      return messages.reportInsufficientReasonNoCitations;
    case 'invalid_or_locked_citation':
      return messages.reportInsufficientReasonInvalidCitation;
    case 'verdict_combination_unmatched':
      return messages.reportInsufficientReasonVerdictUnmatched;
    case 'missing_required_deductions':
      return messages.reportInsufficientReasonMissingDeductions;
    case 'missing_required_evidence':
      return messages.reportInsufficientReasonMissingEvidence;
    case 'missing_required_citations':
      return messages.reportInsufficientReasonMissingCitations;
    case 'citation_version_mismatch':
      return messages.reportInsufficientReasonVersionMismatch;
  }
}

function formatDeathNature(
  messages: MessageDictionary,
  value: DeathNatureChoice | null,
): string {
  if (value === 'intentional_homicide') return messages.reportDeathNatureHomicide;
  if (value === 'accident') return messages.reportDeathNatureAccident;
  if (value === 'insufficient_evidence') return messages.reportDeathNatureInsufficient;
  return messages.reportUnselectedTag;
}

function formatBoolChoice(messages: MessageDictionary, value: boolean | null): string {
  if (value === true) return messages.reportChoiceYes;
  if (value === false) return messages.reportChoiceNo;
  return messages.reportUnselectedTag;
}

export function ClosingReportPanel({
  pack,
  state,
  progress,
  closingReport,
  endgameReadiness,
  onSetStep,
  onSetDeathNature,
  onSetPersonField,
  onAddCitation,
  onRemoveCitation,
  onClearCitations,
  onLocateCitation,
  onSubmitReport,
  onReturnToInvestigation,
  onRestartCase,
}: ClosingReportPanelProps) {
  const { messages, pick } = useI18n();
  const [confirmRestartOpen, setConfirmRestartOpen] = useState(false);

  const visibleItems = useMemo(
    () => getVisibleEvidenceItems(pack, progress),
    [pack, progress],
  );

  const itemById = useMemo(
    () => new Map(visibleItems.map((item) => [item.id, item])),
    [visibleItems],
  );

  const [selectedItemId, setSelectedItemId] = useState<EvidenceItemId>(
    () => visibleItems[0]?.id ?? '',
  );

  const resolvedItemId = itemById.has(selectedItemId)
    ? selectedItemId
    : (visibleItems[0]?.id ?? '');
  const selectedItem = resolvedItemId ? itemById.get(resolvedItemId) : undefined;
  const availableVersions = selectedItem?.versions ?? [];

  const [selectedVersionId, setSelectedVersionId] = useState<EvidenceVersionId>(
    () => availableVersions[availableVersions.length - 1]?.versionId ?? '',
  );

  const resolvedVersionId = availableVersions.some(
    (v) => v.versionId === selectedVersionId,
  )
    ? selectedVersionId
    : (availableVersions[availableVersions.length - 1]?.versionId ?? '');

  const structuralCheck = useMemo(
    () => checkReportDraftStructure(pack, state),
    [pack, state],
  );

  const citedKeys = useMemo(
    () =>
      new Set(
        closingReport.draft.citations.map((c) => versionKey(c.itemId, c.versionId)),
      ),
    [closingReport.draft.citations],
  );

  const handleSelectItemChange = (nextId: EvidenceItemId) => {
    setSelectedItemId(nextId);
    const nextItem = itemById.get(nextId);
    const latestVer = nextItem?.versions[nextItem.versions.length - 1]?.versionId ?? '';
    setSelectedVersionId(latestVer);
  };

  const renderBinaryRow = <P extends ReportPersonKey>(
    person: P,
    field: keyof InvestigationWorkbenchState['closingReport']['draft'][P],
    label: string,
    value: boolean | null,
    testIdPrefix: string,
  ) => (
    <div className="report-question-row" data-testid={`${testIdPrefix}-row`}>
      <span className="report-question-label">{label}</span>
      <div className="report-choice-group" role="radiogroup" aria-label={label}>
        <button
          type="button"
          role="radio"
          aria-checked={value === true}
          className={`report-choice-link${value === true ? ' active' : ''}`}
          data-testid={`${testIdPrefix}-yes`}
          onClick={() => onSetPersonField(person, field, true)}
        >
          {messages.reportChoiceYes}
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={value === false}
          className={`report-choice-link${value === false ? ' active' : ''}`}
          data-testid={`${testIdPrefix}-no`}
          onClick={() => onSetPersonField(person, field, false)}
        >
          {messages.reportChoiceNo}
        </button>
      </div>
    </div>
  );

  const renderCitationNotice = () => {
    const notice = closingReport.citationNotice;
    if (!notice) return null;
    const text =
      notice.kind === 'added'
        ? messages.reportCitationAddedNotice
        : notice.kind === 'removed'
          ? messages.reportCitationRemovedNotice
          : notice.kind === 'duplicate'
            ? messages.reportCitationDuplicateNotice
            : messages.reportCitationInvalidNotice;
    return (
      <p
        className="report-inline-notice"
        role="status"
        aria-live="polite"
        data-testid="report-citation-notice"
        data-kind={notice.kind}
      >
        {text}
      </p>
    );
  };

  const renderInsufficientBanner = () => {
    const info = closingReport.lastInsufficient;
    if (!info) return null;
    return (
      <section
        className="report-insufficient-banner"
        role="status"
        aria-live="polite"
        data-testid="report-insufficient-feedback"
      >
        <p className="report-kicker">
          {messages.reportVersionPrefix} R{info.reportVersionNumber}
        </p>
        <h3 className="report-insufficient-title">
          {messages.reportInsufficientHeading}
        </h3>
        <p className="report-insufficient-body">{pick(info.feedback.body)}</p>
        <ul className="report-reason-list">
          {info.reasons.map((code) => (
            <li key={code} data-reason={code}>
              {getReasonLabel(messages, code)}
            </li>
          ))}
        </ul>
        <p className="report-insufficient-guidance">{pick(info.feedback.guidance)}</p>
        <div className="report-banner-actions">
          <button
            type="button"
            className="btn-text is-bright"
            onClick={() => onSetStep('fill')}
          >
            {messages.reportBackToEditAction}
          </button>
          <button type="button" className="btn-text" onClick={onReturnToInvestigation}>
            {messages.reportBackToInvestigationAction}
          </button>
        </div>
      </section>
    );
  };

  const stepTabs: readonly { readonly id: ReportWorkflowStep; readonly label: string }[] =
    [
      { id: 'fill', label: messages.reportStepFill },
      { id: 'check', label: messages.reportStepCheck },
      { id: 'preview', label: messages.reportStepPreview },
    ];

  return (
    <main
      className="wb-zone wb-zone-report closing-report-panel"
      aria-labelledby="closing-report-heading"
      data-testid="closing-report-panel"
      data-step={closingReport.step}
    >
      <div className="report-head">
        <div>
          <h2 id="closing-report-heading" className="report-heading">
            {messages.reportHeading}
          </h2>
          <p className="report-subtitle">{messages.reportSubtitle}</p>
        </div>
        <button
          type="button"
          className="btn-text is-bright"
          data-testid="report-back-to-investigation-btn"
          onClick={onReturnToInvestigation}
        >
          {messages.reportBackToInvestigationAction}
        </button>
      </div>

      <p className="report-boundary-note">{messages.reportBoundaryNote}</p>

      <div
        className="report-status-strip"
        data-testid="report-status-strip"
        data-facts-ready={endgameReadiness.readyForTrueEndingReport ? 'true' : 'false'}
        data-citations-ready={
          endgameReadiness.citationsReadyForTrueEndingReport ? 'true' : 'false'
        }
      >
        <div className="report-status-cell">
          <span className="report-status-label">{messages.reportUnlockedCountLabel}</span>
          <span className="report-status-value" data-testid="report-unlocked-count">
            {visibleItems.length}
          </span>
        </div>
        <div className="report-status-cell">
          <span className="report-status-label">{messages.reportCitedCountLabel}</span>
          <span className="report-status-value" data-testid="report-cited-count">
            {closingReport.draft.citations.length}
          </span>
        </div>
        <div className="report-status-cell">
          <span className="report-status-label">{messages.endgameFactReadyLabel}</span>
          <span className="report-status-value">
            {endgameReadiness.completedCount}/{endgameReadiness.totalCount}
          </span>
        </div>
        <div className="report-status-cell">
          <span className="report-status-label">
            {messages.endgameCitationStatusLabel}
          </span>
          <span className="report-status-value">
            {closingReport.draft.citations.length === 0
              ? messages.reportUnselectedTag
              : endgameReadiness.citationsReadyForTrueEndingReport
                ? messages.endgameCitationsReadyTag
                : messages.endgameCitationsPendingTag}
          </span>
        </div>
      </div>

      <nav className="report-step-tabs" aria-label={messages.reportHeading}>
        {stepTabs.map((tab, idx) => (
          <button
            key={tab.id}
            type="button"
            className={`report-step-tab${closingReport.step === tab.id ? ' active' : ''}`}
            aria-current={closingReport.step === tab.id ? 'step' : undefined}
            data-testid={`report-step-${tab.id}`}
            onClick={() => onSetStep(tab.id)}
          >
            0{idx + 1} · {tab.label}
          </button>
        ))}
      </nav>

      {renderInsufficientBanner()}

      {closingReport.step === 'fill' ? (
        <div className="report-fill-layout" data-testid="report-fill-view">
          <section className="report-section" aria-labelledby="report-death-heading">
            <h3 id="report-death-heading" className="report-section-title">
              {messages.reportDeathNatureHeading}
            </h3>
            <p className="report-section-hint">{messages.reportDeathNatureHint}</p>
            <div
              className="report-death-options"
              role="radiogroup"
              aria-label={messages.reportDeathNatureHeading}
            >
              {(
                [
                  {
                    value: 'intentional_homicide',
                    label: messages.reportDeathNatureHomicide,
                  },
                  {
                    value: 'accident',
                    label: messages.reportDeathNatureAccident,
                  },
                  {
                    value: 'insufficient_evidence',
                    label: messages.reportDeathNatureInsufficient,
                  },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={closingReport.draft.deathNature === opt.value}
                  className={`report-choice-option${
                    closingReport.draft.deathNature === opt.value ? ' active' : ''
                  }`}
                  data-testid={`report-death-${opt.value}`}
                  onClick={() => onSetDeathNature(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </section>

          <section className="report-section" aria-labelledby="report-ceo-heading">
            <h3 id="report-ceo-heading" className="report-section-title">
              {messages.reportCeoHeading}
            </h3>
            <div className="report-question-list">
              {renderBinaryRow(
                'ceo',
                'hasIntent',
                messages.reportCeoHasIntentLabel,
                closingReport.draft.ceo.hasIntent,
                'report-ceo-hasIntent',
              )}
              {renderBinaryRow(
                'ceo',
                'committedAttempt',
                messages.reportCeoCommittedAttemptLabel,
                closingReport.draft.ceo.committedAttempt,
                'report-ceo-committedAttempt',
              )}
              {renderBinaryRow(
                'ceo',
                'causedDeath',
                messages.reportCeoCausedDeathLabel,
                closingReport.draft.ceo.causedDeath,
                'report-ceo-causedDeath',
              )}
            </div>
          </section>

          <section className="report-section" aria-labelledby="report-partner-heading">
            <h3 id="report-partner-heading" className="report-section-title">
              {messages.reportPartnerHeading}
            </h3>
            <div className="report-question-list">
              {renderBinaryRow(
                'partner',
                'isFirstResponder',
                messages.reportPartnerIsFirstResponderLabel,
                closingReport.draft.partner.isFirstResponder,
                'report-partner-isFirstResponder',
              )}
              {renderBinaryRow(
                'partner',
                'concealedOrAlteredScene',
                messages.reportPartnerConcealedLabel,
                closingReport.draft.partner.concealedOrAlteredScene,
                'report-partner-concealedOrAlteredScene',
              )}
              {renderBinaryRow(
                'partner',
                'causedDeath',
                messages.reportPartnerCausedDeathLabel,
                closingReport.draft.partner.causedDeath,
                'report-partner-causedDeath',
              )}
            </div>
          </section>

          <section className="report-section" aria-labelledby="report-lawyer-heading">
            <h3 id="report-lawyer-heading" className="report-section-title">
              {messages.reportLawyerHeading}
            </h3>
            <div className="report-question-list">
              {renderBinaryRow(
                'lawyer',
                'leakedInfo',
                messages.reportLawyerLeakedLabel,
                closingReport.draft.lawyer.leakedInfo,
                'report-lawyer-leakedInfo',
              )}
              {renderBinaryRow(
                'lawyer',
                'knewCriminalIntent',
                messages.reportLawyerKnewIntentLabel,
                closingReport.draft.lawyer.knewCriminalIntent,
                'report-lawyer-knewCriminalIntent',
              )}
              {renderBinaryRow(
                'lawyer',
                'causedDeath',
                messages.reportLawyerCausedDeathLabel,
                closingReport.draft.lawyer.causedDeath,
                'report-lawyer-causedDeath',
              )}
            </div>
          </section>

          <section className="report-section" aria-labelledby="report-citations-heading">
            <div className="report-section-head">
              <div>
                <h3 id="report-citations-heading" className="report-section-title">
                  {messages.reportCitationsHeading}
                </h3>
                <p className="report-section-hint">{messages.reportCitationsSubtitle}</p>
              </div>
              {closingReport.draft.citations.length > 0 ? (
                <button
                  type="button"
                  className="btn-text"
                  data-testid="report-clear-citations-btn"
                  onClick={onClearCitations}
                >
                  {messages.reportClearCitationsAction}
                </button>
              ) : null}
            </div>

            <div className="report-citation-picker">
              <label className="report-select-field">
                <span className="report-select-label">
                  {messages.reportSelectItemLabel}
                </span>
                <select
                  className="report-select"
                  data-testid="report-citation-item-select"
                  value={resolvedItemId}
                  onChange={(e) => handleSelectItemChange(e.target.value)}
                >
                  {visibleItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.code} · {pick(item.title)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="report-select-field">
                <span className="report-select-label">
                  {messages.reportSelectVersionLabel}
                </span>
                <select
                  className="report-select"
                  data-testid="report-citation-version-select"
                  value={resolvedVersionId}
                  onChange={(e) => setSelectedVersionId(e.target.value)}
                >
                  {availableVersions.map((ver) => (
                    <option key={ver.versionId} value={ver.versionId}>
                      {ver.versionId} · {pick(ver.versionLabel)}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                className="btn-text is-bright report-add-citation-btn"
                data-testid="report-add-citation-btn"
                disabled={
                  !resolvedItemId ||
                  !resolvedVersionId ||
                  citedKeys.has(versionKey(resolvedItemId, resolvedVersionId))
                }
                onClick={() =>
                  onAddCitation({
                    itemId: resolvedItemId,
                    versionId: resolvedVersionId,
                  })
                }
              >
                + {messages.reportAddCitationAction}
              </button>
            </div>

            {renderCitationNotice()}

            {closingReport.draft.citations.length === 0 ? (
              <p className="report-empty-note" data-testid="report-citations-empty">
                {messages.reportCitationsEmpty}
              </p>
            ) : (
              <ul className="report-citation-list" data-testid="report-citation-list">
                {closingReport.draft.citations.map((cit) => {
                  const item = itemById.get(cit.itemId);
                  const version = item?.versions.find(
                    (v) => v.versionId === cit.versionId,
                  );
                  const key = versionKey(cit.itemId, cit.versionId);
                  return (
                    <li
                      key={key}
                      className="report-citation-row"
                      data-testid={`report-cited-${cit.itemId}-${cit.versionId}`}
                    >
                      <div className="report-citation-meta">
                        <span className="report-citation-code">
                          {item?.code ?? cit.itemId} · {cit.versionId}
                        </span>
                        <span className="report-citation-title">
                          {item ? pick(item.title) : cit.itemId}
                          {version ? ` — ${pick(version.versionLabel)}` : ''}
                        </span>
                      </div>
                      <div className="report-citation-actions">
                        <button
                          type="button"
                          className="btn-text is-bright"
                          onClick={() => onLocateCitation(cit)}
                        >
                          {messages.reportLocateCitationAction}
                        </button>
                        <button
                          type="button"
                          className="btn-text"
                          data-testid={`report-remove-${cit.itemId}-${cit.versionId}`}
                          onClick={() => onRemoveCitation(cit)}
                        >
                          {messages.reportRemoveCitationAction}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <div className="report-footer-actions">
            <button
              type="button"
              className="btn-text is-bright"
              data-testid="report-go-check-btn"
              onClick={() => onSetStep('check')}
            >
              {messages.reportGoToCheckAction} →
            </button>
            <button
              type="button"
              className="btn-text"
              data-testid="report-go-preview-btn"
              onClick={() => onSetStep('preview')}
            >
              {messages.reportGoToPreviewAction} →
            </button>
          </div>
        </div>
      ) : null}

      {closingReport.step === 'check' ? (
        <section
          className="report-section report-check-view"
          aria-labelledby="report-check-heading"
          data-testid="report-check-view"
        >
          <h3 id="report-check-heading" className="report-section-title">
            {messages.reportCheckHeading}
          </h3>
          <p className="report-check-status-title">
            {structuralCheck.isStructurallyComplete
              ? messages.reportCheckCompleteTitle
              : messages.reportCheckIncompleteTitle}
          </p>
          <p className="report-section-hint">
            {structuralCheck.isStructurallyComplete
              ? messages.reportCheckCompleteBody
              : messages.reportCheckIncompleteBody}
          </p>

          {structuralCheck.missingFields.length > 0 ? (
            <div className="report-missing-block">
              <p className="report-missing-label">
                {messages.reportCheckMissingFieldsLabel} (
                {structuralCheck.missingFields.length})
              </p>
              <ul className="report-missing-list">
                {structuralCheck.missingFields.map((path) => (
                  <li key={path}>{getFieldLabel(messages, path)}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {structuralCheck.citationCount === 0 ? (
            <p className="report-check-warning">
              {messages.reportCheckNoCitationsWarning}
            </p>
          ) : null}

          {structuralCheck.hasInvalidOrLockedCitation ? (
            <p className="report-check-warning">
              {messages.reportCheckInvalidCitationWarning}
            </p>
          ) : null}

          <p className="report-boundary-note">{messages.reportCheckDisclaimerNote}</p>

          <div className="report-footer-actions">
            <button
              type="button"
              className="btn-text is-bright"
              data-testid="report-check-back-edit-btn"
              onClick={() => onSetStep('fill')}
            >
              ← {messages.reportBackToEditAction}
            </button>
            <button
              type="button"
              className="btn-text is-bright"
              data-testid="report-check-to-preview-btn"
              onClick={() => onSetStep('preview')}
            >
              {messages.reportGoToPreviewAction} →
            </button>
          </div>
        </section>
      ) : null}

      {closingReport.step === 'preview' ? (
        <section
          className="report-section report-preview-view"
          aria-labelledby="report-preview-heading"
          data-testid="report-preview-view"
        >
          <h3 id="report-preview-heading" className="report-section-title">
            {messages.reportPreviewHeading}
          </h3>
          <p className="report-section-hint">{messages.reportPreviewSubtitle}</p>

          <div className="report-preview-block">
            <h4 className="report-preview-subheading">
              {messages.reportPreviewConclusionsHeading}
            </h4>
            <dl className="report-summary-dl">
              <div className="report-summary-row">
                <dt>{messages.reportDeathNatureHeading}</dt>
                <dd>{formatDeathNature(messages, closingReport.draft.deathNature)}</dd>
              </div>
              <div className="report-summary-row">
                <dt>{getFieldLabel(messages, 'ceo.hasIntent')}</dt>
                <dd>{formatBoolChoice(messages, closingReport.draft.ceo.hasIntent)}</dd>
              </div>
              <div className="report-summary-row">
                <dt>{getFieldLabel(messages, 'ceo.committedAttempt')}</dt>
                <dd>
                  {formatBoolChoice(messages, closingReport.draft.ceo.committedAttempt)}
                </dd>
              </div>
              <div className="report-summary-row">
                <dt>{getFieldLabel(messages, 'ceo.causedDeath')}</dt>
                <dd>{formatBoolChoice(messages, closingReport.draft.ceo.causedDeath)}</dd>
              </div>
              <div className="report-summary-row">
                <dt>{getFieldLabel(messages, 'partner.isFirstResponder')}</dt>
                <dd>
                  {formatBoolChoice(
                    messages,
                    closingReport.draft.partner.isFirstResponder,
                  )}
                </dd>
              </div>
              <div className="report-summary-row">
                <dt>{getFieldLabel(messages, 'partner.concealedOrAlteredScene')}</dt>
                <dd>
                  {formatBoolChoice(
                    messages,
                    closingReport.draft.partner.concealedOrAlteredScene,
                  )}
                </dd>
              </div>
              <div className="report-summary-row">
                <dt>{getFieldLabel(messages, 'partner.causedDeath')}</dt>
                <dd>
                  {formatBoolChoice(messages, closingReport.draft.partner.causedDeath)}
                </dd>
              </div>
              <div className="report-summary-row">
                <dt>{getFieldLabel(messages, 'lawyer.leakedInfo')}</dt>
                <dd>
                  {formatBoolChoice(messages, closingReport.draft.lawyer.leakedInfo)}
                </dd>
              </div>
              <div className="report-summary-row">
                <dt>{getFieldLabel(messages, 'lawyer.knewCriminalIntent')}</dt>
                <dd>
                  {formatBoolChoice(
                    messages,
                    closingReport.draft.lawyer.knewCriminalIntent,
                  )}
                </dd>
              </div>
              <div className="report-summary-row">
                <dt>{getFieldLabel(messages, 'lawyer.causedDeath')}</dt>
                <dd>
                  {formatBoolChoice(messages, closingReport.draft.lawyer.causedDeath)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="report-preview-block">
            <h4 className="report-preview-subheading">
              {messages.reportPreviewCitationsHeading} (
              {closingReport.draft.citations.length})
            </h4>
            {closingReport.draft.citations.length === 0 ? (
              <p className="report-empty-note">{messages.reportCitationsEmpty}</p>
            ) : (
              <ul className="report-preview-citations">
                {closingReport.draft.citations.map((cit) => {
                  const item = itemById.get(cit.itemId);
                  const version = item?.versions.find(
                    (v) => v.versionId === cit.versionId,
                  );
                  return (
                    <li key={versionKey(cit.itemId, cit.versionId)}>
                      <span className="report-citation-code">
                        {item?.code ?? cit.itemId} · {cit.versionId}
                      </span>{' '}
                      <span className="report-citation-title">
                        {item ? pick(item.title) : cit.itemId}
                        {version ? ` · ${version.recordedAt}` : ''}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <p className="report-boundary-note">{messages.reportPreviewSubmitCaution}</p>

          <div className="report-submit-actions">
            <button
              type="button"
              className="btn-cta"
              data-testid="report-submit-btn"
              onClick={onSubmitReport}
            >
              {messages.reportSubmitAction}
            </button>
            <button
              type="button"
              className="btn-text is-bright"
              data-testid="report-preview-back-edit-btn"
              onClick={() => onSetStep('fill')}
            >
              ← {messages.reportBackToEditAction}
            </button>
          </div>
        </section>
      ) : null}

      <section
        className="report-section report-history-section"
        aria-labelledby="report-history-heading"
        data-testid="report-history-section"
      >
        <h3 id="report-history-heading" className="report-section-title">
          {messages.reportHistoryHeading} ({closingReport.history.length})
        </h3>
        {closingReport.history.length === 0 ? (
          <p className="report-empty-note">{messages.reportHistoryEmpty}</p>
        ) : (
          <ul className="report-history-list">
            {closingReport.history
              .slice()
              .reverse()
              .map((entry) => (
                <li
                  key={entry.versionNumber}
                  className="report-history-row"
                  data-testid={`report-history-R${entry.versionNumber}`}
                >
                  <div className="report-history-main">
                    <span className="report-history-version">
                      {messages.reportVersionPrefix} R{entry.versionNumber}
                    </span>
                    <span className="report-history-outcome">
                      {entry.outcome.status === 'insufficient'
                        ? messages.reportHistoryStatusInsufficient
                        : `${entry.outcome.endingId} · ${
                            entry.outcome.endingKind === 'true'
                              ? messages.reportHistoryStatusTrueEnding
                              : messages.reportHistoryStatusFalseEnding
                          }`}
                    </span>
                  </div>
                  <div className="report-history-meta">
                    <span>
                      {formatDeathNature(messages, entry.submission.deathNature)}
                    </span>
                    <span>
                      {entry.submission.citations.length}{' '}
                      {messages.reportHistoryCitationsSuffix}
                    </span>
                  </div>
                </li>
              ))}
          </ul>
        )}
        <p className="report-boundary-note">{messages.reportHistoryViewSnapshotNote}</p>
      </section>

      <section className="report-section report-restart-section">
        {!confirmRestartOpen ? (
          <button
            type="button"
            className="btn-text"
            data-testid="report-restart-btn"
            onClick={() => setConfirmRestartOpen(true)}
          >
            {messages.reportRestartAction}
          </button>
        ) : (
          <div
            className="report-restart-confirm"
            role="alertdialog"
            aria-labelledby="report-restart-confirm-title"
            data-testid="report-restart-confirm-panel"
          >
            <h4 id="report-restart-confirm-title" className="report-restart-title">
              {messages.reportRestartConfirmTitle}
            </h4>
            <p className="report-section-hint">{messages.reportRestartConfirmBody}</p>
            <div className="report-banner-actions">
              <button
                type="button"
                className="btn-cta"
                data-testid="report-restart-confirm-btn"
                onClick={() => {
                  setConfirmRestartOpen(false);
                  onRestartCase();
                }}
              >
                {messages.reportRestartConfirmAction}
              </button>
              <button
                type="button"
                className="btn-text is-bright"
                data-testid="report-restart-cancel-btn"
                onClick={() => setConfirmRestartOpen(false)}
              >
                {messages.reportRestartCancelAction}
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
