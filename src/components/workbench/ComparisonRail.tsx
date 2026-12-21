import { getRecordMedia } from '@/app/recordMedia';
import type { EvidenceCitation } from '@/content';
import { useI18n } from '@/modules/i18n';
import { MAX_PINNED_EVIDENCE, type ResolvedPinnedItemView } from '@/modules/workbench';

interface ComparisonRailProps {
  readonly resolvedPins: readonly (ResolvedPinnedItemView | undefined)[];
  readonly canSubmitPair: boolean;
  readonly onLocate: (citation: EvidenceCitation) => void;
  readonly onRemove: (citation: EvidenceCitation) => void;
  readonly onClear: () => void;
  readonly onSubmitReserved?: () => void;
}

export function ComparisonRail({
  resolvedPins,
  canSubmitPair,
  onLocate,
  onRemove,
  onClear,
  onSubmitReserved,
}: ComparisonRailProps) {
  const { messages, pick } = useI18n();
  const pinnedCount = resolvedPins.filter(Boolean).length;
  const submitEnabled = Boolean(onSubmitReserved && canSubmitPair);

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

      <div className="deduction-actions">
        <button
          type="button"
          className="btn-cta"
          disabled={!submitEnabled}
          onClick={submitEnabled ? onSubmitReserved : undefined}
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

      <div className="comparison-note-block" role="note">
        <p className="comparison-note-title">
          {messages.comparisonReadyCountPrefix}: {pinnedCount}/{MAX_PINNED_EVIDENCE}
        </p>
        <p className="deduction-footnote">
          {pinnedCount > 0
            ? messages.comparisonPendingNotice
            : messages.comparisonEmptyHint}
        </p>
      </div>

      <p className="comparison-boundary-note">{messages.comparisonGuestBoundaryNote}</p>
    </aside>
  );
}
