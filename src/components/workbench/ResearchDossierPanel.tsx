import type { EvidenceItemId, EvidenceVersionId } from '@/content';
import { useI18n } from '@/modules/i18n';

interface ResearchDossierPanelProps {
  readonly itemId: 'E06-A' | 'E06-B' | 'E06-C';
  readonly unlockedItemIds: readonly EvidenceItemId[];
  readonly hasAlexAlternatePortrait: boolean;
  readonly onOpenEvidence: (
    itemId: EvidenceItemId,
    versionId?: EvidenceVersionId,
  ) => void;
  readonly onOpenAlexProfile: () => void;
}

export function ResearchDossierPanel({
  itemId,
  unlockedItemIds,
  hasAlexAlternatePortrait,
  onOpenEvidence,
  onOpenAlexProfile,
}: ResearchDossierPanelProps) {
  const { messages } = useI18n();

  const hasE06A = unlockedItemIds.includes('E06-A');
  const hasE06B = unlockedItemIds.includes('E06-B');
  const hasE06C = unlockedItemIds.includes('E06-C');

  return (
    <section
      className="archival-module research-dossier-panel"
      aria-labelledby="e06-dossier-heading"
      data-testid="e06-research-panel"
      data-active-section={itemId}
      data-e06c={hasE06C ? 'unlocked' : 'locked'}
    >
      <div className="archival-module-head">
        <div>
          <h4 id="e06-dossier-heading" className="archival-module-title">
            {messages.e06DossierHeading}
          </h4>
          <p className="archival-module-subtitle">{messages.e06DossierClassification}</p>
        </div>
        <span className="archival-clock-tag">CF-RX-07</span>
      </div>

      <p className="research-fiction-banner" role="note">
        {messages.e06DossierFictionBanner}
      </p>

      <div
        className="archival-filter-tabs"
        role="navigation"
        aria-label={messages.e06IndexLabel}
        data-testid="e06-section-index"
      >
        {hasE06A ? (
          <button
            type="button"
            className={`archival-filter-tab${itemId === 'E06-A' ? ' active' : ''}`}
            aria-current={itemId === 'E06-A' ? 'page' : undefined}
            onClick={() => onOpenEvidence('E06-A', 'v1')}
            data-testid="e06-tab-E06-A"
          >
            {messages.e06IndexRulesTab}
          </button>
        ) : null}
        {hasE06B ? (
          <button
            type="button"
            className={`archival-filter-tab${itemId === 'E06-B' ? ' active' : ''}`}
            aria-current={itemId === 'E06-B' ? 'page' : undefined}
            onClick={() => onOpenEvidence('E06-B', 'v1')}
            data-testid="e06-tab-E06-B"
          >
            {messages.e06IndexFertilityTab}
          </button>
        ) : null}
        {hasE06C ? (
          <button
            type="button"
            className={`archival-filter-tab${itemId === 'E06-C' ? ' active' : ''}`}
            aria-current={itemId === 'E06-C' ? 'page' : undefined}
            onClick={() => onOpenEvidence('E06-C', 'v1')}
            data-testid="e06-tab-E06-C"
          >
            {messages.e06IndexPostMortemTab}
          </button>
        ) : null}
      </div>

      {!hasE06C ? (
        <p className="research-sealed-note" data-testid="e06-sealed-clause-note">
          {messages.e06IndexSealedClauseNote}
        </p>
      ) : null}

      {itemId === 'E06-A' ? (
        <div className="research-rules-ledger" data-testid="e06-rules-ledger">
          <h5 className="reader-sub-heading">{messages.e06RulesHeading}</h5>
          <ol className="research-rule-list">
            <li className="research-rule-item">
              <span className="research-rule-index">01</span>
              <div className="research-rule-copy">
                <p className="research-rule-title">{messages.e06Rule1Title}</p>
                <p className="research-rule-body">{messages.e06Rule1Body}</p>
              </div>
            </li>
            <li className="research-rule-item">
              <span className="research-rule-index">02</span>
              <div className="research-rule-copy">
                <p className="research-rule-title">{messages.e06Rule2Title}</p>
                <p className="research-rule-body">{messages.e06Rule2Body}</p>
              </div>
            </li>
            <li className="research-rule-item">
              <span className="research-rule-index">03</span>
              <div className="research-rule-copy">
                <p className="research-rule-title">{messages.e06Rule3Title}</p>
                <p className="research-rule-body">{messages.e06Rule3Body}</p>
              </div>
            </li>
            <li
              className={`research-rule-item${hasE06C ? ' is-unlocked' : ' is-sealed'}`}
              data-testid="e06-rule-4-row"
            >
              <span className="research-rule-index">04</span>
              <div className="research-rule-copy">
                <p className="research-rule-title">
                  {hasE06C
                    ? messages.e06Rule4UnlockedTitle
                    : messages.e06Rule4SealedTitle}
                </p>
                <p className="research-rule-body">
                  {hasE06C ? messages.e06Rule4UnlockedBody : messages.e06Rule4SealedBody}
                </p>
                {hasE06C ? (
                  <button
                    type="button"
                    className="btn-text is-bright research-inline-link"
                    onClick={() => onOpenEvidence('E06-C', 'v1')}
                  >
                    {messages.e06IndexPostMortemTab} →
                  </button>
                ) : null}
              </div>
            </li>
            <li className="research-rule-item">
              <span className="research-rule-index">05</span>
              <div className="research-rule-copy">
                <p className="research-rule-title">{messages.e06Rule5Title}</p>
                <p className="research-rule-body">{messages.e06Rule5Body}</p>
              </div>
            </li>
          </ol>
        </div>
      ) : null}

      {itemId === 'E06-B' ? (
        <div className="research-split-section" data-testid="e06-fertility-panel">
          <h5 className="reader-sub-heading">{messages.e06FertilityHeading}</h5>
          <div className="e01-split-grid">
            <div className="e01-split-col is-facts">
              <p className="e01-split-col-head">{messages.e06FertilityCycleLabel}</p>
              <p className="e04-scope-copy">{messages.e06FertilityCycleBody}</p>
            </div>
            <div className="e01-split-col is-hypotheses">
              <p className="e01-split-col-head">
                {messages.e06FertilityIrreversibleLabel}
              </p>
              <p className="e04-scope-copy">{messages.e06FertilityIrreversibleBody}</p>
            </div>
          </div>
          <p className="archival-boundary-note">{messages.e06FertilityBoundaryNote}</p>
        </div>
      ) : null}

      {itemId === 'E06-C' ? (
        <div className="research-split-section" data-testid="e06-postmortem-panel">
          <h5 className="reader-sub-heading">{messages.e06PostMortemHeading}</h5>
          <div className="e01-split-grid">
            <div className="e01-split-col is-facts">
              <p className="e01-split-col-head">{messages.e06PostMortemChangesLabel}</p>
              <p className="e04-scope-copy">{messages.e06PostMortemChangesBody}</p>
            </div>
            <div className="e01-split-col is-hypotheses">
              <p className="e01-split-col-head">{messages.e06PostMortemNoLiveLabel}</p>
              <p className="e04-scope-copy">{messages.e06PostMortemNoLiveBody}</p>
            </div>
          </div>
          <p className="archival-boundary-note">{messages.e06PostMortemBoundaryNote}</p>
        </div>
      ) : null}

      <div className="chapter-inline-nav">
        <button
          type="button"
          className="btn-text is-bright"
          onClick={() => onOpenEvidence('E02-B')}
          data-testid="e06-open-e02b-btn"
        >
          {messages.e06OpenLabRecordAction} →
        </button>
        {hasE06C ? (
          <button
            type="button"
            className="btn-text is-bright"
            onClick={() => onOpenEvidence('E04-B')}
            data-testid="e06-open-e04b-btn"
          >
            {messages.e06OpenPartnerInterviewAction} →
          </button>
        ) : null}
        {hasAlexAlternatePortrait ? (
          <button
            type="button"
            className="btn-text"
            onClick={onOpenAlexProfile}
            data-testid="e06-open-alex-profile-btn"
          >
            {messages.e06OpenAlexProfileAction} →
          </button>
        ) : null}
      </div>
    </section>
  );
}
