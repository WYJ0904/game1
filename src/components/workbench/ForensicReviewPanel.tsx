import type { EvidenceItemId, EvidenceVersionId } from '@/content';
import { useI18n } from '@/modules/i18n';

interface ForensicReviewPanelProps {
  readonly itemId: 'E02-A' | 'E02-B';
  readonly activeVersionId: EvidenceVersionId;
  readonly hasE05Unlocked: boolean;
  readonly hasE06Unlocked: boolean;
  readonly hasE06CUnlocked: boolean;
  readonly hasE02BV2Unlocked: boolean;
  readonly hasT05DeathReviewOpen: boolean;
  readonly deathTimingReviewRequested: boolean;
  readonly onRequestDeathTimingReview: () => void;
  readonly onCompareE02Versions: (
    itemId: 'E02-A' | 'E02-B',
    primaryVersionId: 'v2',
    referenceVersionId: 'v1',
  ) => void;
  readonly onOpenEvidence: (
    itemId: EvidenceItemId,
    versionId?: EvidenceVersionId,
  ) => void;
  readonly onOpenVictimProfile: () => void;
}

export function ForensicReviewPanel({
  itemId,
  activeVersionId,
  hasE05Unlocked,
  hasE06Unlocked,
  hasE06CUnlocked,
  hasE02BV2Unlocked,
  hasT05DeathReviewOpen,
  deathTimingReviewRequested,
  onRequestDeathTimingReview,
  onCompareE02Versions,
  onOpenEvidence,
  onOpenVictimProfile,
}: ForensicReviewPanelProps) {
  const { messages } = useI18n();

  const isDeathReviewArchived =
    hasT05DeathReviewOpen && (deathTimingReviewRequested || activeVersionId === 'v2');

  return (
    <section
      className="forensic-scope-note"
      aria-labelledby="e02-scope-heading"
      data-testid="e02-scope-note"
    >
      <h4 id="e02-scope-heading" className="reader-sub-heading">
        {messages.e02NoticeHeading}
      </h4>
      <p className="forensic-scope-line">
        {itemId === 'E02-A' ? messages.e02TimeWindowNote : messages.e02AnomalyNote}
      </p>
      <p className="forensic-scope-disclaimer">{messages.e02FictionNote}</p>

      {itemId === 'E02-A' ? (
        <div
          className={`forensic-review-entry${hasT05DeathReviewOpen ? ' is-open' : ' is-pending'}`}
          data-testid="e02-death-timing-review"
          data-review-state={
            !hasT05DeathReviewOpen
              ? 'pending'
              : isDeathReviewArchived
                ? 'archived'
                : 'ready'
          }
        >
          <div className="forensic-review-head">
            <h5 className="forensic-review-title">{messages.e02DeathReviewHeading}</h5>
            <span className="forensic-review-status">
              {!hasT05DeathReviewOpen
                ? messages.e02DeathReviewPendingStatus
                : isDeathReviewArchived
                  ? messages.e02DeathReviewArchivedStatus
                  : messages.e02DeathReviewReadyStatus}
            </span>
          </div>

          {!hasT05DeathReviewOpen ? (
            <p className="forensic-review-body">{messages.e02DeathReviewPendingBody}</p>
          ) : isDeathReviewArchived ? (
            <>
              <p className="forensic-review-body">
                {messages.e02DeathReviewArchivedSummary}
              </p>
              <p className="forensic-scope-disclaimer">
                {messages.e02DeathReviewBoundaryNote}
              </p>
              <div className="forensic-review-actions">
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => onCompareE02Versions('E02-A', 'v2', 'v1')}
                  data-testid="e02a-compare-v1-v2-btn"
                >
                  {messages.e02DeathReviewCompareAction}
                </button>
                <button
                  type="button"
                  className="btn-text is-bright"
                  onClick={() => onOpenEvidence('E04-B', 'v3')}
                  data-testid="e02a-open-partner-v3-btn"
                >
                  {messages.e02DeathReviewOpenPartnerAction} →
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="forensic-review-body">{messages.e02DeathReviewReadyBody}</p>
              <p className="forensic-scope-disclaimer">
                {messages.e02DeathReviewBoundaryNote}
              </p>
              <div className="forensic-review-actions">
                <button
                  type="button"
                  className="btn-cta forensic-review-cta"
                  onClick={onRequestDeathTimingReview}
                  data-testid="e02a-request-death-review-btn"
                >
                  {messages.e02DeathReviewRequestAction}
                </button>
              </div>
            </>
          )}
        </div>
      ) : null}

      {itemId === 'E02-B' && hasE06Unlocked ? (
        <div
          className={`forensic-review-entry${hasE02BV2Unlocked ? ' is-open' : ''}`}
          data-testid="e02b-research-link-panel"
          data-corroborated={hasE02BV2Unlocked ? 'true' : 'false'}
        >
          <div className="forensic-review-head">
            <h5 className="forensic-review-title">
              {hasE02BV2Unlocked
                ? messages.e02ResearchLinkConfirmedHeading
                : messages.e02ResearchLinkHeading}
            </h5>
          </div>
          <p className="forensic-review-body">
            {hasE02BV2Unlocked
              ? messages.e02ResearchLinkConfirmedBody
              : messages.e02ResearchLinkPendingBody}
          </p>
          <div className="forensic-review-actions">
            {hasE02BV2Unlocked ? (
              <button
                type="button"
                className="btn-outline"
                onClick={() => onCompareE02Versions('E02-B', 'v2', 'v1')}
                data-testid="e02b-compare-v1-v2-btn"
              >
                {messages.e02ResearchCompareV1V2Action}
              </button>
            ) : null}
            <button
              type="button"
              className="btn-text is-bright"
              onClick={() => onOpenEvidence(hasE02BV2Unlocked ? 'E06-B' : 'E06-A', 'v1')}
              data-testid="e02b-open-e06-btn"
            >
              {messages.e02OpenResearchArchiveAction} →
            </button>
            {hasE06CUnlocked ? (
              <button
                type="button"
                className="btn-text is-bright"
                onClick={() => onOpenEvidence('E06-C', 'v1')}
                data-testid="e02b-open-e06c-btn"
              >
                {messages.e02OpenPostMortemClauseAction} →
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="chapter-inline-nav" aria-label={messages.e02CrossCheckLinksLabel}>
        <button
          type="button"
          className="btn-text is-bright"
          onClick={() => onOpenEvidence(itemId === 'E02-A' ? 'E02-B' : 'E02-A')}
        >
          {itemId === 'E02-A' ? messages.e02OpenOtherItemB : messages.e02OpenOtherItemA} →
        </button>
        {hasE05Unlocked ? (
          <button
            type="button"
            className="btn-text is-bright"
            onClick={() => onOpenEvidence('E05-A', 'v1')}
            data-testid="e02-open-e05a-btn"
          >
            {messages.e02DeathReviewOpenTelemetryAction} →
          </button>
        ) : null}
        <button
          type="button"
          className="btn-text is-bright"
          onClick={onOpenVictimProfile}
        >
          {messages.e01OpenVictimAction} →
        </button>
        <button
          type="button"
          className="btn-text"
          onClick={() => onOpenEvidence('E01-B')}
        >
          {messages.e01OpenFloorPlanAction} →
        </button>
        <button
          type="button"
          className="btn-text"
          onClick={() => onOpenEvidence('E03-A')}
        >
          {messages.e01OpenCctvAction} →
        </button>
      </div>
    </section>
  );
}
