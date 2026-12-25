import type { TriggerId } from '@/content/schema';
import type { EligibleHintTarget, ProgressiveHintsState } from '@/modules/guidance';
import { useI18n } from '@/modules/i18n';

export interface ProgressiveHintsDrawerProps {
  readonly hintsState: ProgressiveHintsState;
  readonly targets: readonly EligibleHintTarget[];
  readonly onToggleOpen: (open: boolean) => void;
  readonly onSelectTarget: (triggerId: TriggerId) => void;
  readonly onRevealNextTier: (triggerId: TriggerId) => void;
  readonly onSetEnabled: (enabled: boolean) => void;
}

/**
 * Player-initiated, collapsed-by-default three-tier progressive hints drawer.
 * Styled strictly in Runway × Ferrari tokens (0px radius, zero shadow, hairline rules).
 * Never auto-expands, never enforces timers/limits/penalties, never submits deductions.
 */
export function ProgressiveHintsDrawer({
  hintsState,
  targets,
  onToggleOpen,
  onSelectTarget,
  onRevealNextTier,
  onSetEnabled,
}: ProgressiveHintsDrawerProps) {
  const { messages, pick } = useI18n();

  if (!hintsState.enabled) {
    return (
      <section
        className="hints-bar is-disabled"
        aria-label={messages.hintsAriaLabel}
        data-testid="hints-disabled-bar"
      >
        <p className="hints-disabled-text">{messages.hintsDisabledNotice}</p>
        <button
          type="button"
          className="btn-text is-bright"
          data-testid="hints-reenable-btn"
          onClick={() => onSetEnabled(true)}
        >
          {messages.hintsReenableAction}
        </button>
      </section>
    );
  }

  const activeTarget =
    targets.find((t) => t.triggerId === hintsState.activeTriggerId) ?? targets[0] ?? null;

  const getNextTierLabel = (tier: 1 | 2 | 3): string => {
    if (tier === 1) return messages.hintsRevealTier1Action;
    if (tier === 2) return messages.hintsRevealTier2Action;
    return messages.hintsRevealTier3Action;
  };

  return (
    <section
      className={`hints-bar${hintsState.panelOpen ? ' is-open' : ''}`}
      aria-label={messages.hintsAriaLabel}
      data-testid="hints-bar"
    >
      <div className="hints-bar-top">
        <button
          type="button"
          className="btn-text is-bright hints-toggle-btn"
          aria-expanded={hintsState.panelOpen}
          data-testid="hints-toggle-btn"
          onClick={() => onToggleOpen(!hintsState.panelOpen)}
        >
          {hintsState.panelOpen
            ? messages.hintsToggleCloseAction
            : messages.hintsToggleOpenAction}
          {targets.length > 0 ? ` (${targets.length})` : ''}
        </button>
        <span className="hints-bar-meta">{messages.hintsNoLimitNote}</span>
        <button
          type="button"
          className="btn-text hints-disable-btn"
          data-testid="hints-disable-btn"
          onClick={() => onSetEnabled(false)}
        >
          {messages.hintsDisableAction}
        </button>
      </div>

      {hintsState.panelOpen ? (
        <div className="hints-panel" data-testid="hints-panel">
          <div className="hints-panel-head">
            <h3 className="hints-panel-heading">{messages.hintsHeading}</h3>
            <p className="hints-panel-subtitle">{messages.hintsSubtitle}</p>
          </div>

          {targets.length === 0 ? (
            <div className="hints-empty" data-testid="hints-empty">
              <p className="hints-empty-title">{messages.hintsEmptyTitle}</p>
              <p className="hints-empty-body">{messages.hintsEmptyBody}</p>
            </div>
          ) : (
            <div className="hints-content">
              <div className="hints-direction-block">
                <span className="hints-label">{messages.hintsDirectionsLabel}</span>
                <div
                  className="hints-direction-list"
                  role="tablist"
                  aria-label={messages.hintsDirectionsLabel}
                >
                  {targets.map((target) => {
                    const selected = activeTarget?.triggerId === target.triggerId;
                    return (
                      <button
                        key={target.triggerId}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        className={`archival-filter-tab hints-direction-tab${selected ? ' active' : ''}`}
                        data-testid={`hint-target-${target.triggerId}`}
                        data-revealed-tier={target.revealedTier}
                        onClick={() => onSelectTarget(target.triggerId)}
                      >
                        <span>{pick(target.directionLabel)}</span>
                        {target.revealedTier > 0 ? (
                          <span className="hints-tier-count">
                            {' '}
                            {target.revealedTier}/3
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              {activeTarget ? (
                <div
                  className="hints-detail"
                  data-testid={`hint-detail-${activeTarget.triggerId}`}
                >
                  <div className="hints-detail-head">
                    <span className="hints-detail-title">
                      {pick(activeTarget.directionLabel)}
                    </span>
                    {activeTarget.independentOfConfession ? (
                      <span className="hints-independent-note">
                        {messages.hintsIndependentTag}
                      </span>
                    ) : null}
                  </div>

                  {activeTarget.unlockedTiers.length > 0 ? (
                    <ol className="hints-tier-list">
                      {activeTarget.unlockedTiers.map((tierEntry) => (
                        <li
                          key={`${activeTarget.triggerId}-t${tierEntry.tier}`}
                          className="hints-tier-item"
                          data-testid={`hint-tier-${activeTarget.triggerId}-${tierEntry.tier}`}
                        >
                          <span className="hints-tier-label">
                            {pick(tierEntry.label)}
                          </span>
                          <p className="hints-tier-text">{pick(tierEntry.text)}</p>
                        </li>
                      ))}
                    </ol>
                  ) : null}

                  <div className="hints-detail-actions">
                    {activeTarget.nextTier !== null ? (
                      <button
                        type="button"
                        className="btn-outline"
                        data-testid={`hint-reveal-btn-${activeTarget.triggerId}`}
                        data-next-tier={activeTarget.nextTier}
                        onClick={() => onRevealNextTier(activeTarget.triggerId)}
                      >
                        {getNextTierLabel(activeTarget.nextTier)}
                      </button>
                    ) : (
                      <p className="hints-all-shown">{messages.hintsAllTiersShownNote}</p>
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          )}

          <p className="hints-boundary-note">{messages.hintsBoundaryNote}</p>
        </div>
      ) : null}
    </section>
  );
}
