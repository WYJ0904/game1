import { getRecordMedia } from '@/app/recordMedia';
import type { DeductionPropositionId, EvidenceCitation } from '@/content';
import {
  DEDUCTION_PROPOSITIONS,
  type DeductionFeedbackRecord,
  type EndgameFactChainReadiness,
  type EpistemicBoardEntry,
  type EpistemicBoardView,
} from '@/modules/deduction';
import { useI18n } from '@/modules/i18n';
import { MAX_PINNED_EVIDENCE, type ResolvedPinnedItemView } from '@/modules/workbench';
import { getEpistemicLabel } from './labels';

export interface UnlockedDeltaDisplay {
  readonly stageTitles: readonly string[];
  readonly items: readonly {
    readonly itemId: string;
    readonly code: string;
    readonly title: string;
    readonly versionId: string;
  }[];
  readonly versions: readonly {
    readonly itemId: string;
    readonly code: string;
    readonly versionId: string;
    readonly versionLabel: string;
  }[];
  readonly hiddenFactCount: number;
  readonly relationshipCount: number;
  readonly portraitCount: number;
}

interface ComparisonRailProps {
  readonly resolvedPins: readonly (ResolvedPinnedItemView | undefined)[];
  readonly selectedPropositionId: DeductionPropositionId | null;
  readonly canSubmitPair: boolean;
  readonly canSubmitDeduction: boolean;
  readonly feedback: DeductionFeedbackRecord | null;
  readonly unlockedDeltaDisplay: UnlockedDeltaDisplay | null;
  readonly epistemicBoard: EpistemicBoardView;
  readonly endgameReadiness?: EndgameFactChainReadiness;
  readonly showEndgameReadiness?: boolean;
  readonly onSelectProposition: (propositionId: DeductionPropositionId) => void;
  readonly onLocate: (citation: EvidenceCitation) => void;
  readonly onRemove: (citation: EvidenceCitation) => void;
  readonly onClear: () => void;
  readonly onSubmit: () => void;
  readonly onOpenAlexProfile?: () => void;
  readonly onOpenElliotProfile?: () => void;
  readonly onOpenDanielProfile?: () => void;
  readonly onOpenClosingReport?: () => void;
}

export function ComparisonRail({
  resolvedPins,
  selectedPropositionId,
  canSubmitPair,
  canSubmitDeduction,
  feedback,
  unlockedDeltaDisplay,
  epistemicBoard,
  endgameReadiness,
  showEndgameReadiness = false,
  onSelectProposition,
  onLocate,
  onRemove,
  onClear,
  onSubmit,
  onOpenAlexProfile,
  onOpenElliotProfile,
  onOpenDanielProfile,
  onOpenClosingReport,
}: ComparisonRailProps) {
  const { messages, pick } = useI18n();
  const pinnedCount = resolvedPins.filter(Boolean).length;

  const renderFeedback = () => {
    if (!feedback) return null;

    if (feedback.status === 'matched') {
      const isHypothesis = feedback.epistemicStatus === 'investigation_hypothesis';
      const hasDelta =
        unlockedDeltaDisplay !== null &&
        (unlockedDeltaDisplay.stageTitles.length > 0 ||
          unlockedDeltaDisplay.items.length > 0 ||
          unlockedDeltaDisplay.versions.length > 0 ||
          unlockedDeltaDisplay.hiddenFactCount > 0 ||
          unlockedDeltaDisplay.relationshipCount > 0 ||
          unlockedDeltaDisplay.portraitCount > 0);

      return (
        <div
          className={`feedback-note${isHypothesis ? ' is-hypothesis' : ' is-matched'}`}
          role="status"
          aria-live="polite"
          data-testid="deduction-feedback"
          data-status="matched"
        >
          <p className="feedback-epistemic">
            {getEpistemicLabel(messages, feedback.epistemicStatus)}
          </p>
          <h4>
            {isHypothesis
              ? messages.deductionFeedbackHypothesisTitle
              : messages.deductionFeedbackMatchedTitle}
          </h4>
          <p className="feedback-conclusion">{pick(feedback.resultConclusion)}</p>
          <p className="feedback-detail">{pick(feedback.successFeedback)}</p>

          {hasDelta && unlockedDeltaDisplay ? (
            <div className="feedback-unlocks">
              {unlockedDeltaDisplay.stageTitles.length > 0 ? (
                <p className="feedback-unlock-row">
                  <span className="feedback-unlock-label">
                    {messages.deductionUnlockedStagesLabel}:
                  </span>{' '}
                  {unlockedDeltaDisplay.stageTitles.join(' · ')}
                </p>
              ) : null}

              {unlockedDeltaDisplay.items.length > 0 ? (
                <div className="feedback-unlock-row">
                  <span className="feedback-unlock-label">
                    {messages.deductionUnlockedItemsLabel}:
                  </span>{' '}
                  <span className="feedback-unlock-links">
                    {unlockedDeltaDisplay.items.map((item) => (
                      <button
                        key={item.itemId}
                        type="button"
                        className="btn-text is-bright feedback-jump-link"
                        onClick={() =>
                          onLocate({ itemId: item.itemId, versionId: item.versionId })
                        }
                      >
                        {item.code}
                      </button>
                    ))}
                  </span>
                </div>
              ) : null}

              {unlockedDeltaDisplay.versions.length > 0 ? (
                <div className="feedback-unlock-row">
                  <span className="feedback-unlock-label">
                    {messages.deductionUnlockedVersionsLabel}:
                  </span>{' '}
                  <span className="feedback-unlock-links">
                    {unlockedDeltaDisplay.versions.map((ver) => (
                      <button
                        key={`${ver.itemId}@${ver.versionId}`}
                        type="button"
                        className="btn-text is-bright feedback-jump-link"
                        onClick={() =>
                          onLocate({ itemId: ver.itemId, versionId: ver.versionId })
                        }
                      >
                        {ver.code} ({ver.versionId})
                      </button>
                    ))}
                  </span>
                </div>
              ) : null}

              {unlockedDeltaDisplay.hiddenFactCount > 0 ? (
                <p className="feedback-unlock-row">
                  <span className="feedback-unlock-label">
                    {messages.deductionUnlockedFactsLabel}:
                  </span>{' '}
                  {unlockedDeltaDisplay.hiddenFactCount}
                </p>
              ) : null}

              {unlockedDeltaDisplay.relationshipCount > 0 ? (
                <p className="feedback-unlock-row">
                  <span className="feedback-unlock-label">
                    {messages.deductionUnlockedRelationshipsLabel}:
                  </span>{' '}
                  {unlockedDeltaDisplay.relationshipCount}
                </p>
              ) : null}

              {unlockedDeltaDisplay.portraitCount > 0 ? (
                <p className="feedback-unlock-row">
                  <span className="feedback-unlock-label">
                    {messages.deductionUnlockedPortraitsLabel}:
                  </span>{' '}
                  {unlockedDeltaDisplay.portraitCount}
                </p>
              ) : null}
            </div>
          ) : null}

          {feedback.triggerId === 'T01' ? (
            <div className="feedback-follow-action">
              <button
                type="button"
                className="btn-text is-bright feedback-jump-link"
                onClick={() => onLocate({ itemId: 'E04-B', versionId: 'v1' })}
                data-testid="t01-open-partner-interview-btn"
              >
                {messages.deductionOpenPartnerSupplementalAction} →
              </button>
            </div>
          ) : null}

          {feedback.triggerId === 'T04' && onOpenAlexProfile ? (
            <div className="feedback-follow-action">
              <button
                type="button"
                className="btn-text is-bright feedback-jump-link"
                onClick={onOpenAlexProfile}
                data-testid="t04-open-alex-profile-btn"
              >
                {messages.deductionOpenAlexProfileAction} →
              </button>
            </div>
          ) : null}

          {feedback.triggerId === 'T05' ? (
            <div className="feedback-follow-action">
              <button
                type="button"
                className="btn-text is-bright feedback-jump-link"
                onClick={() => onLocate({ itemId: 'E04-B', versionId: 'v3' })}
                data-testid="t05-open-partner-final-btn"
              >
                {messages.deductionOpenPartnerFinalAction} →
              </button>
              <button
                type="button"
                className="btn-text is-bright feedback-jump-link"
                onClick={() => onLocate({ itemId: 'E02-A', versionId: 'v2' })}
                data-testid="t05-open-death-review-btn"
              >
                {messages.deductionOpenDeathReviewAction} →
              </button>
            </div>
          ) : null}

          {feedback.triggerId === 'T06' ? (
            <div className="feedback-follow-action">
              <button
                type="button"
                className="btn-text is-bright feedback-jump-link"
                onClick={() => onLocate({ itemId: 'E07-B', versionId: 'v2' })}
                data-testid="t06-open-lawyer-disclosure-btn"
              >
                {messages.deductionOpenLawyerDisclosureAction} →
              </button>
              {onOpenElliotProfile ? (
                <button
                  type="button"
                  className="btn-text is-bright feedback-jump-link"
                  onClick={onOpenElliotProfile}
                  data-testid="t06-open-elliot-profile-btn"
                >
                  {messages.deductionOpenElliotProfileAction} →
                </button>
              ) : null}
            </div>
          ) : null}

          {feedback.triggerId === 'T07' ? (
            <div className="feedback-follow-action">
              <button
                type="button"
                className="btn-text is-bright feedback-jump-link"
                onClick={() => onLocate({ itemId: 'E10-C', versionId: 'v2' })}
                data-testid="t07-open-ceo-confession-btn"
              >
                {messages.deductionOpenCeoConfessionAction} →
              </button>
              {onOpenDanielProfile ? (
                <button
                  type="button"
                  className="btn-text is-bright feedback-jump-link"
                  onClick={onOpenDanielProfile}
                  data-testid="t07-open-daniel-profile-btn"
                >
                  {messages.deductionOpenDanielProfileAction} →
                </button>
              ) : null}
              <button
                type="button"
                className="btn-text is-bright feedback-jump-link"
                onClick={() => onLocate({ itemId: 'E10-A', versionId: 'v1' })}
                data-testid="t07-open-e10a-btn"
              >
                {messages.deductionOpenE10AAction} →
              </button>
              <button
                type="button"
                className="btn-text is-bright feedback-jump-link"
                onClick={() => onLocate({ itemId: 'E10-B', versionId: 'v1' })}
                data-testid="t07-open-e10b-btn"
              >
                {messages.deductionOpenE10BAction} →
              </button>
            </div>
          ) : null}
          {feedback.triggerId === 'T08' ? (
            <div className="feedback-follow-action">
              <button
                type="button"
                className="btn-text is-bright feedback-jump-link"
                onClick={() => onLocate({ itemId: 'E10-B', versionId: 'v1' })}
                data-testid="t08-open-e10b-btn"
              >
                {messages.deductionOpenE10BAction} →
              </button>
              <button
                type="button"
                className="btn-text is-bright feedback-jump-link"
                onClick={() => onLocate({ itemId: 'E05-B', versionId: 'v1' })}
                data-testid="t08-open-e05b-btn"
              >
                {messages.deductionOpenE05BAction} →
              </button>
            </div>
          ) : null}

          {feedback.triggerId === 'T09' ? (
            <div className="feedback-follow-action">
              <button
                type="button"
                className="btn-text is-bright feedback-jump-link"
                onClick={() => onLocate({ itemId: 'E09-B', versionId: 'v1' })}
                data-testid="t09-open-e09b-btn"
              >
                {messages.deductionOpenE09BAction} →
              </button>
              <button
                type="button"
                className="btn-text is-bright feedback-jump-link"
                onClick={() => onLocate({ itemId: 'E05-B', versionId: 'v1' })}
                data-testid="t09-open-e05b-btn"
              >
                {messages.deductionOpenE05BAction} →
              </button>
            </div>
          ) : null}
        </div>
      );
    }

    if (feedback.status === 'already_resolved') {
      return (
        <div
          className="feedback-note is-neutral"
          role="status"
          aria-live="polite"
          data-testid="deduction-feedback"
          data-status="already_resolved"
        >
          <p className="feedback-epistemic">
            {getEpistemicLabel(messages, feedback.epistemicStatus)}
          </p>
          <h4>{messages.deductionFeedbackAlreadyResolvedTitle}</h4>
          <p>{messages.deductionFeedbackAlreadyResolvedBody}</p>
          {feedback.triggerId === 'T08' ? (
            <div className="feedback-follow-action">
              <button
                type="button"
                className="btn-text is-bright feedback-jump-link"
                onClick={() => onLocate({ itemId: 'E10-B', versionId: 'v1' })}
                data-testid="t08-open-e10b-btn"
              >
                {messages.deductionOpenE10BAction} →
              </button>
              <button
                type="button"
                className="btn-text is-bright feedback-jump-link"
                onClick={() => onLocate({ itemId: 'E05-B', versionId: 'v1' })}
                data-testid="t08-open-e05b-btn"
              >
                {messages.deductionOpenE05BAction} →
              </button>
            </div>
          ) : null}

          {feedback.triggerId === 'T09' ? (
            <div className="feedback-follow-action">
              <button
                type="button"
                className="btn-text is-bright feedback-jump-link"
                onClick={() => onLocate({ itemId: 'E09-B', versionId: 'v1' })}
                data-testid="t09-open-e09b-btn"
              >
                {messages.deductionOpenE09BAction} →
              </button>
              <button
                type="button"
                className="btn-text is-bright feedback-jump-link"
                onClick={() => onLocate({ itemId: 'E05-B', versionId: 'v1' })}
                data-testid="t09-open-e05b-btn"
              >
                {messages.deductionOpenE05BAction} →
              </button>
            </div>
          ) : null}
        </div>
      );
    }

    const copyByStatus: Record<
      Exclude<DeductionFeedbackRecord['status'], 'matched' | 'already_resolved'>,
      { readonly title: string; readonly body: string }
    > = {
      insufficient: {
        title: messages.deductionFeedbackInsufficientTitle,
        body: messages.deductionFeedbackInsufficientBody,
      },
      proposition_mismatch: {
        title: messages.deductionFeedbackPropositionMismatchTitle,
        body: messages.deductionFeedbackPropositionMismatchBody,
      },
      version_mismatch: {
        title: messages.deductionFeedbackVersionMismatchTitle,
        body: messages.deductionFeedbackVersionMismatchBody,
      },
      prerequisite_missing: {
        title: messages.deductionFeedbackPrerequisiteTitle,
        body: messages.deductionFeedbackPrerequisiteBody,
      },
      required_version_locked: {
        title: messages.deductionFeedbackPrerequisiteTitle,
        body: messages.deductionFeedbackPrerequisiteBody,
      },
      locked_item: {
        title: messages.deductionFeedbackLockedTitle,
        body: messages.deductionFeedbackLockedBody,
      },
      locked_version: {
        title: messages.deductionFeedbackLockedTitle,
        body: messages.deductionFeedbackLockedBody,
      },
      need_two_distinct: {
        title: messages.deductionFeedbackNeedTwoTitle,
        body: messages.deductionFeedbackNeedTwoBody,
      },
      need_proposition: {
        title: messages.deductionFeedbackNeedPropositionTitle,
        body: messages.deductionFeedbackNeedPropositionBody,
      },
      invalid_citation: {
        title: messages.deductionFeedbackInvalidTitle,
        body: messages.deductionFeedbackInvalidBody,
      },
    };

    const copy = copyByStatus[feedback.status];
    return (
      <div
        className="feedback-note is-insufficient"
        role="status"
        aria-live="polite"
        data-testid="deduction-feedback"
        data-status={feedback.status}
      >
        <h4>{copy.title}</h4>
        <p>{copy.body}</p>
        <p className="feedback-retry-note">{messages.deductionRetryNote}</p>
      </div>
    );
  };

  const renderBoardGroup = (
    heading: string,
    entries: readonly EpistemicBoardEntry[],
    groupTestId: string,
  ) => {
    if (entries.length === 0) return null;
    return (
      <div className="board-group" data-testid={groupTestId}>
        <h4 className="board-group-heading">{heading}</h4>
        <ul className="resolved-list">
          {entries.map((entry) => (
            <li
              key={entry.triggerId}
              className={`board-entry${entry.epistemicStatus === 'investigation_hypothesis' ? ' is-hypothesis' : ''}`}
            >
              <span className="board-entry-label">{pick(entry.hypothesisLabel)}</span>
              {entry.epistemicStatus === 'investigation_hypothesis' ? (
                <span className="board-entry-state">
                  {entry.corroborationState === 'corroborated'
                    ? messages.deductionHypothesisCorroboratedTag
                    : messages.deductionHypothesisPendingTag}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    );
  };

  const hasBoardEntries = epistemicBoard.allEntries.length > 0;

  return (
    <aside
      className="wb-zone wb-zone-deduction deduction-rail"
      aria-labelledby="comparison-heading"
    >
      <div className="comparison-head-row">
        <h2 id="comparison-heading" className="zone-heading">
          {messages.comparisonHeading}
        </h2>
        <span className="status-text">
          {pinnedCount}/{MAX_PINNED_EVIDENCE}
        </span>
      </div>

      <div className="slot-stack">
        {[0, 1].map((idx) => {
          const entry = resolvedPins[idx];
          return (
            <div key={idx} className="pin-slot" data-testid={`pin-slot-${idx}`}>
              {entry ? (
                <div className="pin-slot-filled">
                  <div className="pin-slot-thumb-wrap">
                    <img
                      src={getRecordMedia(entry.item.id).src}
                      alt=""
                      className="pin-slot-thumb"
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                  <div className="pin-slot-meta-row">
                    <span className="pin-slot-code">{entry.item.code}</span>
                    <span className="pin-slot-version">
                      {entry.pin.versionId} · {entry.version.recordedAt}
                    </span>
                  </div>
                  <p className="pin-slot-title">{pick(entry.item.title)}</p>
                  <p className="pin-slot-version-label">
                    {pick(entry.version.versionLabel)}
                  </p>
                  <div className="pin-slot-actions">
                    <button
                      type="button"
                      className="btn-text is-bright"
                      onClick={() =>
                        onLocate({
                          itemId: entry.pin.itemId,
                          versionId: entry.pin.versionId,
                        })
                      }
                    >
                      {messages.comparisonLocateAction}
                    </button>
                    <button
                      type="button"
                      className="btn-text"
                      onClick={() =>
                        onRemove({
                          itemId: entry.pin.itemId,
                          versionId: entry.pin.versionId,
                        })
                      }
                    >
                      {messages.comparisonRemoveAction}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="pin-slot-empty">
                  <span className="pin-slot-empty-index">
                    {messages.comparisonSlotLabel} 0{idx + 1}
                  </span>
                  <span>{messages.comparisonSlotEmpty}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <fieldset className="proposition-fieldset">
        <legend className="proposition-legend">
          {messages.deductionPropositionHeading}
        </legend>
        <p className="proposition-hint">{messages.deductionPropositionHint}</p>
        <div
          className="proposition-list"
          role="radiogroup"
          aria-label={messages.deductionPropositionHeading}
        >
          {DEDUCTION_PROPOSITIONS.map((option) => {
            const active = selectedPropositionId === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={active}
                className={`proposition-option${active ? ' active' : ''}`}
                data-testid={`proposition-${option.id}`}
                onClick={() => onSelectProposition(option.id)}
              >
                <span className="proposition-option-label">{pick(option.label)}</span>
                <span className="proposition-option-desc">{pick(option.shortDesc)}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="deduction-actions">
        <button
          type="button"
          className="btn-cta"
          disabled={!canSubmitDeduction}
          onClick={canSubmitDeduction ? onSubmit : undefined}
        >
          {messages.comparisonSubmitAction}
        </button>
        <div className="deduction-clear-wrap">
          <button
            type="button"
            className="btn-text"
            onClick={onClear}
            disabled={pinnedCount === 0}
          >
            {messages.comparisonClearAction}
          </button>
        </div>
      </div>

      {renderFeedback()}

      {!feedback ? (
        <div className="comparison-note-block" role="note">
          <p className="comparison-note-title">
            {messages.comparisonReadyCountPrefix}: {pinnedCount}/{MAX_PINNED_EVIDENCE}
          </p>
          <p className="deduction-footnote">
            {canSubmitDeduction
              ? messages.deductionReadyHint
              : canSubmitPair
                ? messages.comparisonPendingNotice
                : messages.comparisonEmptyHint}
          </p>
        </div>
      ) : null}

      {hasBoardEntries ? (
        <section
          className="resolved-section"
          aria-labelledby="deduction-board-heading"
          data-testid="epistemic-board"
        >
          <h3 id="deduction-board-heading" className="zone-heading">
            {messages.deductionBoardHeading}
          </h3>
          {renderBoardGroup(
            messages.deductionBoardConclusionsHeading,
            epistemicBoard.finalConclusions,
            'board-conclusions',
          )}
          {renderBoardGroup(
            messages.deductionBoardFactsHeading,
            epistemicBoard.establishedFacts,
            'board-facts',
          )}
          {renderBoardGroup(
            messages.deductionBoardTestimonyHeading,
            epistemicBoard.witnessTestimonies,
            'board-testimony',
          )}
          {renderBoardGroup(
            messages.deductionBoardHypothesesHeading,
            epistemicBoard.pendingHypotheses,
            'board-hypotheses',
          )}
        </section>
      ) : null}

      {showEndgameReadiness && endgameReadiness ? (
        <section
          className={`endgame-readiness-section${endgameReadiness.readyForTrueEndingReport ? ' is-ready' : ''}`}
          aria-labelledby="endgame-readiness-heading"
          data-testid="endgame-readiness-panel"
          data-ready={endgameReadiness.readyForTrueEndingReport ? 'true' : 'false'}
        >
          <div className="endgame-readiness-head">
            <h3 id="endgame-readiness-heading" className="zone-heading">
              {messages.endgameHeading}
            </h3>
            <span className="status-text" data-testid="endgame-readiness-count">
              {messages.endgameProgressLabel}: {endgameReadiness.completedCount}/
              {endgameReadiness.totalCount}
            </span>
          </div>
          <p className="endgame-readiness-status">
            {endgameReadiness.readyForTrueEndingReport
              ? messages.endgameReadyTitle
              : messages.endgameIncompleteTitle}
          </p>
          <p className="endgame-readiness-note">
            {endgameReadiness.readyForTrueEndingReport
              ? messages.endgameReadyBody
              : messages.endgameIncompleteBody}
          </p>
          {endgameReadiness.citationsReadyForTrueEndingReport !== null ? (
            <p
              className="endgame-readiness-citation-note"
              data-testid="endgame-citations-status"
            >
              {messages.endgameCitationStatusLabel}:{' '}
              {endgameReadiness.citationsReadyForTrueEndingReport
                ? messages.endgameCitationsReadyTag
                : messages.endgameCitationsPendingTag}
            </p>
          ) : null}
          <ul className="endgame-pillar-list">
            {endgameReadiness.pillars.map((pillar) => (
              <li
                key={pillar.id}
                className={`endgame-pillar-row${pillar.completed ? ' is-done' : ''}`}
                data-testid={`endgame-pillar-${pillar.id}`}
                data-completed={pillar.completed ? 'true' : 'false'}
              >
                <div className="endgame-pillar-title-row">
                  <span className="endgame-pillar-label">{pick(pillar.label)}</span>
                  <span className="endgame-pillar-state">
                    {pillar.completed
                      ? messages.endgamePillarDoneTag
                      : messages.endgamePillarPendingTag}
                  </span>
                </div>
                <p className="endgame-pillar-summary">{pick(pillar.summary)}</p>
              </li>
            ))}
          </ul>
          {onOpenClosingReport ? (
            <div className="endgame-readiness-action">
              <button
                type="button"
                className="btn-text is-bright feedback-jump-link"
                data-testid="endgame-open-report-btn"
                onClick={onOpenClosingReport}
              >
                {messages.endgameOpenReportAction} →
              </button>
            </div>
          ) : null}
        </section>
      ) : null}

      <p className="comparison-boundary-note">{messages.comparisonGuestBoundaryNote}</p>
    </aside>
  );
}
