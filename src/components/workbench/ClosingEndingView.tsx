import { useCallback, useMemo, useState } from 'react';
import { ShareCardModal } from '@/components/share/ShareCardModal';
import type { CaseContentPack, DeathNatureChoice } from '@/content';
import { versionKey } from '@/content';
import { useI18n } from '@/modules/i18n';
import type { MessageDictionary } from '@/modules/i18n/types';
import { useTelemetry, type TelemetryActionKind } from '@/modules/telemetry';
import {
  projectTimelineEvents,
  type ActiveEndingViewState,
  type EndingFeedbackTrackStatus,
  type ReportHistoryEntry,
} from '@/modules/workbench';

export interface ClosingEndingViewProps {
  readonly pack: CaseContentPack;
  readonly activeEnding: ActiveEndingViewState;
  readonly history: readonly ReportHistoryEntry[];
  readonly onReturnToInvestigation: () => void;
  readonly onReturnToReport: () => void;
  readonly onRestartCase: () => void;
}

function formatDeathNature(
  messages: MessageDictionary,
  value: DeathNatureChoice,
): string {
  if (value === 'intentional_homicide') return messages.reportDeathNatureHomicide;
  if (value === 'accident') return messages.reportDeathNatureAccident;
  return messages.reportDeathNatureInsufficient;
}

function formatBool(messages: MessageDictionary, value: boolean): string {
  return value ? messages.reportChoiceYes : messages.reportChoiceNo;
}

function getTrackStatusLabel(
  messages: MessageDictionary,
  status: EndingFeedbackTrackStatus,
): string {
  switch (status) {
    case 'locked':
      return messages.endingTrackStatusLocked;
    case 'unread':
      return messages.endingTrackStatusUnread;
    case 'read_pending_deduction':
      return messages.endingTrackStatusPendingDeduction;
    case 'verified_contradiction':
      return messages.endingTrackStatusContradiction;
  }
}

/**
 * Full-bleed cinematic ending screen adhering strictly to DESIGN.md (Runway × Ferrari).
 * Never uses modal popups or dashboard chrome.
 * True ending (END-D) reuses projectTimelineEvents() as the single timeline source of truth
 * and adapts narrative & summary based on matchedPathId.
 * False endings (END-A/B/C) render progress-aware dynamic feedback without leaking secrets.
 */
export function ClosingEndingView({
  pack,
  activeEnding,
  history,
  preSubmissionProgress,
  onReturnToInvestigation,
  onReturnToReport,
  onRestartCase,
}: ClosingEndingViewProps & {
  readonly preSubmissionProgress?: Parameters<typeof projectTimelineEvents>[1];
}) {
  const { locale, messages, pick } = useI18n();
  const isZh = locale === 'zh-CN';
  const { track, elapsedSinceCaseStartMs } = useTelemetry();
  const [confirmRestartOpen, setConfirmRestartOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const handleShareAction = useCallback(
    (actionKind: TelemetryActionKind) => {
      track({
        name: 'share_action',
        actionKind,
        endingCode: activeEnding.endingId,
      });
    },
    [track, activeEnding.endingId],
  );

  const endingDef = useMemo(
    () => pack.endings.find((e) => e.id === activeEnding.endingId),
    [pack.endings, activeEnding.endingId],
  );

  const itemById = useMemo(
    () => new Map(pack.evidenceItems.map((item) => [item.id, item])),
    [pack.evidenceItems],
  );

  const isTrueEnding = activeEnding.endingKind === 'true';

  const unifiedTrueTimeline = useMemo(
    () =>
      isTrueEnding && preSubmissionProgress
        ? projectTimelineEvents(pack, preSubmissionProgress)
        : [],
    [isTrueEnding, pack, preSubmissionProgress],
  );

  return (
    <section
      className={`closing-ending-stage${isTrueEnding ? ' is-true' : ' is-false'}`}
      aria-labelledby="closing-ending-title"
      data-testid="closing-ending-view"
      data-ending-id={activeEnding.endingId}
      data-ending-kind={activeEnding.endingKind}
      data-matched-path={activeEnding.matchedPathId ?? 'default'}
    >
      <div className="closing-ending-inner">
        <p className="closing-ending-kicker">
          <span>
            {isTrueEnding ? messages.endingTrueKicker : messages.endingFalseKicker}
          </span>
          <span className="closing-ending-sep" aria-hidden="true">
            /
          </span>
          <span>
            {activeEnding.endingId} · {messages.reportVersionPrefix} R
            {activeEnding.reportVersionNumber}
          </span>
        </p>

        <h1 id="closing-ending-title" className="closing-ending-title">
          {endingDef ? pick(endingDef.title) : activeEnding.endingId}
        </h1>

        {endingDef ? (
          <p className="closing-ending-codename">{endingDef.internalName}</p>
        ) : null}

        {isTrueEnding && activeEnding.matchedPathId ? (
          <p className="closing-ending-path-note" data-testid="closing-ending-path-note">
            {activeEnding.matchedPathId === 'post_confession'
              ? messages.endingTruePathConfessionLabel
              : messages.endingTruePathObjectiveLabel}
          </p>
        ) : null}

        <p className="closing-ending-summary" data-testid="closing-ending-summary">
          {pick(activeEnding.resolvedSummary)}
        </p>

        <div className="closing-ending-narrative-block">
          <p className="closing-ending-narrative" data-testid="closing-ending-narrative">
            {pick(activeEnding.resolvedNarrative)}
          </p>
        </div>

        {!isTrueEnding && activeEnding.dynamicFeedback ? (
          <div
            className="closing-ending-section"
            data-testid="closing-ending-dynamic-tracks"
          >
            <h2 className="closing-ending-subheading">
              {messages.endingDynamicTracksHeading}
            </h2>
            <ul className="closing-dynamic-track-list">
              {activeEnding.dynamicFeedback.tracks.map((track) => (
                <li
                  key={track.id}
                  className={`closing-dynamic-track-row is-${track.status}`}
                  data-testid={`ending-track-${track.id}`}
                  data-track-status={track.status}
                >
                  <div className="closing-dynamic-track-meta">
                    <span className="closing-dynamic-track-label">
                      {pick(track.label)}
                    </span>
                    <span className="closing-dynamic-track-status">
                      {getTrackStatusLabel(messages, track.status)}
                    </span>
                  </div>
                  <p className="closing-dynamic-track-msg">{pick(track.message)}</p>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {endingDef ? (
          <div className="closing-ending-section">
            <h2 className="closing-ending-subheading">
              {messages.endingGuidanceHeading}
            </h2>
            <p className="closing-ending-guidance" data-testid="closing-ending-guidance">
              {activeEnding.dynamicFeedback
                ? pick(activeEnding.dynamicFeedback.guidance)
                : pick(endingDef.postEndingGuidance)}
            </p>
          </div>
        ) : null}

        {isTrueEnding && unifiedTrueTimeline.length > 0 ? (
          <div className="closing-ending-section" data-testid="closing-ending-timeline">
            <h2 className="closing-ending-subheading">
              {messages.endingTimelineHeading}
            </h2>
            <ol className="closing-timeline-list">
              {unifiedTrueTimeline.map((event) => (
                <li key={event.id} className="closing-timeline-row">
                  <span className="closing-timeline-time">
                    {pick(event.displayTime)}
                    {event.isForensicEstimate
                      ? ` · ${messages.timelineTimeForensicEstimateLabel}`
                      : ''}
                  </span>
                  <div className="closing-timeline-copy">
                    <p className="closing-timeline-event">
                      {pick(event.currentInterpretation)}
                    </p>
                    <p className="closing-timeline-source">
                      {pick(event.sourceLabel)}
                      {event.supportingItemRefs.length > 0
                        ? ` · ${event.supportingItemRefs
                            .map((r) => `${r.code} ${r.versionId}`)
                            .join(', ')}`
                        : ''}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        ) : null}

        <div className="closing-ending-grid">
          <div className="closing-ending-section">
            <h2 className="closing-ending-subheading">
              {messages.endingSubmittedVerdictHeading}
            </h2>
            <dl className="report-summary-dl">
              <div className="report-summary-row">
                <dt>{messages.reportDeathNatureHeading}</dt>
                <dd>
                  {formatDeathNature(messages, activeEnding.submission.deathNature)}
                </dd>
              </div>
              <div className="report-summary-row">
                <dt>{messages.reportCeoHeading}</dt>
                <dd>
                  {messages.reportCeoHasIntentLabel}:{' '}
                  {formatBool(messages, activeEnding.submission.ceo.hasIntent)} ·{' '}
                  {messages.reportCeoCommittedAttemptLabel}:{' '}
                  {formatBool(messages, activeEnding.submission.ceo.committedAttempt)} ·{' '}
                  {messages.reportCeoCausedDeathLabel}:{' '}
                  {formatBool(messages, activeEnding.submission.ceo.causedDeath)}
                </dd>
              </div>
              <div className="report-summary-row">
                <dt>{messages.reportPartnerHeading}</dt>
                <dd>
                  {messages.reportPartnerIsFirstResponderLabel}:{' '}
                  {formatBool(messages, activeEnding.submission.partner.isFirstResponder)}{' '}
                  · {messages.reportPartnerConcealedLabel}:{' '}
                  {formatBool(
                    messages,
                    activeEnding.submission.partner.concealedOrAlteredScene,
                  )}{' '}
                  · {messages.reportPartnerCausedDeathLabel}:{' '}
                  {formatBool(messages, activeEnding.submission.partner.causedDeath)}
                </dd>
              </div>
              <div className="report-summary-row">
                <dt>{messages.reportLawyerHeading}</dt>
                <dd>
                  {messages.reportLawyerLeakedLabel}:{' '}
                  {formatBool(messages, activeEnding.submission.lawyer.leakedInfo)} ·{' '}
                  {messages.reportLawyerKnewIntentLabel}:{' '}
                  {formatBool(
                    messages,
                    activeEnding.submission.lawyer.knewCriminalIntent,
                  )}{' '}
                  · {messages.reportLawyerCausedDeathLabel}:{' '}
                  {formatBool(messages, activeEnding.submission.lawyer.causedDeath)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="closing-ending-section">
            <h2 className="closing-ending-subheading">
              {messages.endingSubmittedCitationsHeading} (
              {activeEnding.submission.citations.length})
            </h2>
            <ul className="report-preview-citations">
              {activeEnding.submission.citations.map((cit) => {
                const item = itemById.get(cit.itemId);
                return (
                  <li key={versionKey(cit.itemId, cit.versionId)}>
                    <span className="report-citation-code">
                      {item?.code ?? cit.itemId} · {cit.versionId}
                    </span>{' '}
                    <span className="report-citation-title">
                      {item ? pick(item.title) : cit.itemId}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="closing-ending-section closing-ending-share">
          <h2 className="closing-ending-subheading">{messages.endingShareCardHeading}</h2>
          <p className="closing-ending-share-label">
            {pick(pack.metadata.publicTitle)} —{' '}
            {endingDef ? pick(endingDef.shareCardStatusLabel) : ''}
          </p>
          <p className="report-boundary-note">{messages.endingShareCardNote}</p>
          <div className="report-banner-actions">
            <button
              type="button"
              className="btn-outline"
              data-testid="closing-ending-share-btn"
              onClick={() => setShareOpen(true)}
            >
              {isZh ? '生成无剧透分享卡' : 'Open share card'}
            </button>
          </div>
          <ShareCardModal
            open={shareOpen}
            onClose={() => setShareOpen(false)}
            statusLabel={endingDef ? pick(endingDef.shareCardStatusLabel) : ''}
            elapsedMs={elapsedSinceCaseStartMs()}
            completedTriggersCount={preSubmissionProgress?.resolvedTriggerIds.length ?? 0}
            totalTriggersCount={pack.triggers.length}
            onShareAction={handleShareAction}
          />
        </div>

        <div className="closing-ending-actions">
          <button
            type="button"
            className="btn-cta"
            data-testid="ending-return-snapshot-btn"
            onClick={onReturnToInvestigation}
          >
            {messages.endingReturnToSnapshotAction}
          </button>
          <button
            type="button"
            className="btn-text is-bright"
            data-testid="ending-return-report-btn"
            onClick={onReturnToReport}
          >
            {messages.endingReturnToReportAction} ({history.length})
          </button>
          {!confirmRestartOpen ? (
            <button
              type="button"
              className="btn-text"
              data-testid="ending-restart-btn"
              onClick={() => setConfirmRestartOpen(true)}
            >
              {messages.reportRestartAction}
            </button>
          ) : null}
        </div>

        {confirmRestartOpen ? (
          <div
            className="report-restart-confirm"
            role="alertdialog"
            aria-labelledby="ending-restart-confirm-title"
            data-testid="ending-restart-confirm-panel"
          >
            <h3 id="ending-restart-confirm-title" className="report-restart-title">
              {messages.reportRestartConfirmTitle}
            </h3>
            <p className="report-section-hint">{messages.reportRestartConfirmBody}</p>
            <div className="report-banner-actions">
              <button
                type="button"
                className="btn-cta"
                data-testid="ending-restart-confirm-btn"
                onClick={() => {
                  setConfirmRestartOpen(false);
                  track({ name: 'replay_start', actionKind: 'replay_new_run' });
                  onRestartCase();
                }}
              >
                {messages.reportRestartConfirmAction}
              </button>
              <button
                type="button"
                className="btn-text is-bright"
                data-testid="ending-restart-cancel-btn"
                onClick={() => setConfirmRestartOpen(false)}
              >
                {messages.reportRestartCancelAction}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
