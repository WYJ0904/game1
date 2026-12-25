import { useMemo } from 'react';
import type {
  CaseContentPack,
  CaseProgressState,
  EvidenceCitation,
  EvidenceItemCategory,
  TimelineEventId,
} from '@/content';
import type { CharacterId } from '@/content/schema';
import { useI18n } from '@/modules/i18n';
import type { MessageDictionary } from '@/modules/i18n/types';
import {
  compareTimelineEvents,
  filterTimelineEvents,
  getTimelineAxisBounds,
  getTimelineFilterCharacters,
  getTimelineFilterSourceCategories,
  getTimelineMetrics,
  getTimelineTimeRangeOptions,
  projectTimelineEvents,
  type TimelineEventFilterType,
  type TimelineFilterState,
  type TimelineTimeRangeFilter,
  type TimelineUiState,
  type VisibleTimeKind,
  type VisibleTimelineEvent,
} from '@/modules/workbench';
import { getCategoryLabel, getEpistemicClass, getEpistemicLabel } from './labels';

export interface TimelinePanelProps {
  readonly pack: CaseContentPack;
  readonly progress: CaseProgressState;
  readonly timelineUi: TimelineUiState;
  readonly onUpdateFilters: (patch: Partial<TimelineFilterState>) => void;
  readonly onResetFilters: () => void;
  readonly onSelectEvent: (eventId: string | null) => void;
  readonly onToggleHistory: (eventId: string) => void;
  readonly onToggleCompare: (eventId: string) => void;
  readonly onClearCompare: () => void;
  readonly onOpenEvidenceVersion: (citation: EvidenceCitation) => void;
  readonly onRecordNoteForEvent?: (eventId: TimelineEventId) => void;
  readonly onBackToEvidence: () => void;
  readonly onOpenReport: () => void;
}

function getTimeKindLabel(messages: MessageDictionary, kind: VisibleTimeKind): string {
  switch (kind) {
    case 'exact':
      return messages.timelineTimeExactLabel;
    case 'approximate':
      return messages.timelineTimeApproxLabel;
    case 'interval':
      return messages.timelineTimeIntervalLabel;
    case 'pending':
      return messages.timelineTimePendingLabel;
  }
}

export function TimelinePanel({
  pack,
  progress,
  timelineUi,
  onUpdateFilters,
  onResetFilters,
  onSelectEvent,
  onToggleHistory,
  onToggleCompare,
  onClearCompare,
  onOpenEvidenceVersion,
  onRecordNoteForEvent,
  onBackToEvidence,
  onOpenReport,
}: TimelinePanelProps) {
  const { locale, messages, pick } = useI18n();
  const { filters, activeEventId, selectedCompareEventIds, expandedHistoryEventIds } =
    timelineUi;

  const allVisibleEvents = useMemo(
    () => projectTimelineEvents(pack, progress),
    [pack, progress],
  );

  const characterNameById = useMemo(
    () => new Map(pack.characters.map((c) => [c.id, pick(c.name)])),
    [pack.characters, pick],
  );

  const availableCharacters = useMemo(
    () => getTimelineFilterCharacters(allVisibleEvents),
    [allVisibleEvents],
  );

  const availableSourceCategories = useMemo(
    () => getTimelineFilterSourceCategories(allVisibleEvents),
    [allVisibleEvents],
  );

  const timeRangeOptions = useMemo(
    () => getTimelineTimeRangeOptions(allVisibleEvents),
    [allVisibleEvents],
  );

  const availableTimeRanges = useMemo(
    () => timeRangeOptions.map((opt) => opt.bucket),
    [timeRangeOptions],
  );

  const hasForensicEstimateVisible = useMemo(
    () => allVisibleEvents.some((event) => event.isForensicEstimate),
    [allVisibleEvents],
  );

  // Sanitize active filters if progress reset/changed (never match hidden values)
  const effectiveFilters = useMemo<TimelineFilterState>(
    () => ({
      characterId:
        filters.characterId === 'all' || availableCharacters.includes(filters.characterId)
          ? filters.characterId
          : 'all',
      eventType:
        filters.eventType === 'forensic_estimate' && !hasForensicEstimateVisible
          ? 'all'
          : filters.eventType,
      sourceCategory:
        filters.sourceCategory === 'all' ||
        availableSourceCategories.includes(filters.sourceCategory)
          ? filters.sourceCategory
          : 'all',
      timeRange:
        filters.timeRange === 'all' || availableTimeRanges.includes(filters.timeRange)
          ? filters.timeRange
          : 'all',
      searchQuery: filters.searchQuery,
    }),
    [
      availableCharacters,
      availableSourceCategories,
      availableTimeRanges,
      filters,
      hasForensicEstimateVisible,
    ],
  );

  const filteredEvents = useMemo(
    () => filterTimelineEvents(allVisibleEvents, effectiveFilters, locale),
    [allVisibleEvents, effectiveFilters, locale],
  );

  const hasActiveFilter =
    effectiveFilters.characterId !== 'all' ||
    effectiveFilters.eventType !== 'all' ||
    effectiveFilters.sourceCategory !== 'all' ||
    effectiveFilters.timeRange !== 'all' ||
    effectiveFilters.searchQuery.trim().length > 0;

  const eventById = useMemo(
    () => new Map(allVisibleEvents.map((event) => [event.id, event])),
    [allVisibleEvents],
  );

  const comparePairEvents = useMemo(
    () =>
      selectedCompareEventIds
        .map((id) => eventById.get(id))
        .filter((e): e is VisibleTimelineEvent => e !== undefined),
    [eventById, selectedCompareEventIds],
  );

  const comparison = useMemo(() => {
    if (comparePairEvents.length !== 2) return null;
    const [a, b] = comparePairEvents;
    if (!a || !b) return null;
    return compareTimelineEvents(a, b);
  }, [comparePairEvents]);

  const metrics = useMemo(() => getTimelineMetrics(allVisibleEvents), [allVisibleEvents]);

  const revealedFilteredEvents = useMemo(
    () =>
      filteredEvents.filter(
        (e) => e.isTimeRevealed && e.startMinute !== null && e.endMinute !== null,
      ),
    [filteredEvents],
  );

  const pendingFilteredEvents = useMemo(
    () => filteredEvents.filter((e) => !e.isTimeRevealed || e.startMinute === null),
    [filteredEvents],
  );

  const axisBounds = useMemo(
    () => getTimelineAxisBounds(filteredEvents),
    [filteredEvents],
  );

  const handleAxisNodeClick = (eventId: string) => {
    onSelectEvent(eventId);
    const el = document.getElementById(`timeline-node-${eventId}`);
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const formatRelationLabel = (
    rel: NonNullable<typeof comparison>['relation'],
  ): string => {
    switch (rel) {
      case 'a_before_b':
        return messages.timelineCompareRelationBefore;
      case 'b_before_a':
        return messages.timelineCompareRelationAfter;
      case 'simultaneous':
        return messages.timelineCompareRelationSame;
      case 'overlapping':
        return messages.timelineCompareRelationOverlap;
      case 'pending_order':
        return messages.timelineCompareRelationPending;
    }
  };

  const getPrecisionBadgeText = (event: VisibleTimelineEvent): string =>
    event.isForensicEstimate
      ? messages.timelineTimeForensicEstimateLabel
      : getTimeKindLabel(messages, event.timeKind);

  const getMarkerClass = (event: VisibleTimelineEvent): string => {
    if (event.isForensicEstimate) return 'is-estimate';
    if (event.timeKind === 'pending') return 'is-pending';
    if (event.epistemicStatus === 'witness_testimony') return 'is-testimony';
    if (event.isTrueEventVerified) return 'is-verified';
    if (event.epistemicStatus === 'investigation_hypothesis') return 'is-hypothesis';
    if (event.timeKind === 'approximate') return 'is-approx';
    return 'is-exact';
  };

  return (
    <main
      className="wb-zone wb-zone-timeline timeline-panel"
      aria-labelledby="timeline-heading"
      data-testid="timeline-panel"
    >
      <div className="timeline-head">
        <div>
          <h2 id="timeline-heading" className="timeline-heading">
            {messages.timelineHeading}
          </h2>
          <p className="timeline-subtitle">{messages.timelineSubtitle}</p>
        </div>
        <div className="timeline-head-actions">
          <button
            type="button"
            className="btn-text is-bright"
            data-testid="timeline-back-evidence-btn"
            onClick={onBackToEvidence}
          >
            {messages.timelineBackToEvidenceAction}
          </button>
          <button
            type="button"
            className="btn-text"
            data-testid="timeline-open-report-btn"
            onClick={onOpenReport}
          >
            {messages.timelineOpenReportAction}
          </button>
        </div>
      </div>

      <p className="timeline-clock-note">{messages.timelineClockNote}</p>

      <div className="timeline-metrics" aria-label={messages.timelineHeading}>
        <div className="timeline-metric-cell">
          <span className="timeline-metric-label">
            {messages.timelineVisibleCountLabel}
          </span>
          <span className="timeline-metric-value" data-testid="timeline-visible-count">
            {metrics.visibleCount}
          </span>
        </div>
        <div className="timeline-metric-cell">
          <span className="timeline-metric-label">
            {messages.timelineVerifiedCountLabel}
          </span>
          <span className="timeline-metric-value" data-testid="timeline-verified-count">
            {metrics.verifiedFactCount}
          </span>
        </div>
        <div className="timeline-metric-cell">
          <span className="timeline-metric-label">
            {messages.timelineTestimonyCountLabel}
          </span>
          <span className="timeline-metric-value" data-testid="timeline-testimony-count">
            {metrics.testimonyCount}
          </span>
        </div>
        <div className="timeline-metric-cell">
          <span className="timeline-metric-label">
            {messages.timelinePendingCountLabel}
          </span>
          <span className="timeline-metric-value" data-testid="timeline-pending-count">
            {metrics.pendingCount}
          </span>
        </div>
      </div>

      {/* Filters (flat hairline controls — no pills, no shadows, 0px radius) */}
      <section
        className="timeline-filters"
        aria-label={messages.timelineFilterHeading}
        data-testid="timeline-filters"
      >
        <div className="timeline-filter-grid">
          <label className="timeline-filter-field">
            <span className="timeline-filter-label">
              {messages.timelineFilterCharacterLabel}
            </span>
            <select
              className="timeline-select"
              data-testid="timeline-filter-character"
              value={effectiveFilters.characterId}
              onChange={(e) =>
                onUpdateFilters({
                  characterId: e.target.value as 'all' | CharacterId,
                })
              }
            >
              <option value="all">{messages.timelineFilterAllLabel}</option>
              {availableCharacters.map((charId) => (
                <option key={charId} value={charId}>
                  {characterNameById.get(charId) ?? charId}
                </option>
              ))}
            </select>
          </label>

          <label className="timeline-filter-field">
            <span className="timeline-filter-label">
              {messages.timelineFilterTypeLabel}
            </span>
            <select
              className="timeline-select"
              data-testid="timeline-filter-type"
              value={effectiveFilters.eventType}
              onChange={(e) =>
                onUpdateFilters({
                  eventType: e.target.value as TimelineEventFilterType,
                })
              }
            >
              <option value="all">{messages.timelineFilterAllLabel}</option>
              <option value="objective_fact">{messages.epistemicObjectiveFact}</option>
              <option value="witness_testimony">
                {messages.epistemicWitnessTestimony}
              </option>
              <option value="investigation_hypothesis">
                {messages.epistemicHypothesis}
              </option>
              <option value="final_conclusion">
                {messages.epistemicFinalConclusion}
              </option>
              {hasForensicEstimateVisible ? (
                <option value="forensic_estimate">
                  {messages.timelineTypeForensicEstimate}
                </option>
              ) : null}
            </select>
          </label>

          <label className="timeline-filter-field">
            <span className="timeline-filter-label">
              {messages.timelineFilterSourceLabel}
            </span>
            <select
              className="timeline-select"
              data-testid="timeline-filter-source"
              value={effectiveFilters.sourceCategory}
              onChange={(e) =>
                onUpdateFilters({
                  sourceCategory: e.target.value as 'all' | EvidenceItemCategory,
                })
              }
            >
              <option value="all">{messages.timelineFilterAllLabel}</option>
              {availableSourceCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {getCategoryLabel(messages, cat)}
                </option>
              ))}
            </select>
          </label>

          <label className="timeline-filter-field">
            <span className="timeline-filter-label">
              {messages.timelineFilterTimeLabel}
            </span>
            <select
              className="timeline-select"
              data-testid="timeline-filter-time"
              value={effectiveFilters.timeRange}
              onChange={(e) =>
                onUpdateFilters({
                  timeRange: e.target.value as TimelineTimeRangeFilter,
                })
              }
            >
              <option value="all">{messages.timelineFilterAllLabel}</option>
              {timeRangeOptions.map((opt) => (
                <option key={opt.bucket} value={opt.bucket}>
                  {pick(opt.label)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="timeline-filter-bottom">
          <label className="timeline-search-field">
            <span className="timeline-filter-label">
              {messages.timelineFilterSearchLabel}
            </span>
            <input
              type="search"
              className="timeline-search-input"
              data-testid="timeline-filter-search"
              value={effectiveFilters.searchQuery}
              placeholder={messages.timelineFilterSearchPlaceholder}
              onChange={(e) => onUpdateFilters({ searchQuery: e.target.value })}
            />
          </label>
          {hasActiveFilter ? (
            <button
              type="button"
              className="btn-text is-bright timeline-reset-btn"
              data-testid="timeline-filter-reset"
              onClick={onResetFilters}
            >
              {messages.timelineFilterResetAction}
            </button>
          ) : null}
        </div>
      </section>

      {/* Desktop horizontal calibrated axis overview (ticks strictly from revealed events) */}
      {filteredEvents.length > 0 ? (
        <div
          className="timeline-axis-strip"
          role="region"
          aria-label={messages.timelineAxisLabel}
          data-testid="timeline-horizontal-axis"
        >
          {axisBounds && revealedFilteredEvents.length > 0 ? (
            <div className="timeline-axis-calibrated">
              <div className="timeline-axis-rail">
                {revealedFilteredEvents.map((event) => {
                  const isSelected = activeEventId === event.id;
                  const isCompared = selectedCompareEventIds.includes(event.id);
                  const markerClass = getMarkerClass(event);
                  return (
                    <button
                      key={event.id}
                      type="button"
                      className={`timeline-axis-node ${markerClass}${isSelected ? ' active' : ''}${isCompared ? ' compared' : ''}`}
                      data-testid={`timeline-axis-${event.id}`}
                      aria-pressed={isSelected}
                      onClick={() => handleAxisNodeClick(event.id)}
                    >
                      <span className="timeline-axis-dot" aria-hidden="true" />
                      <span className="timeline-axis-time">
                        {pick(event.displayTime)}
                      </span>
                      <span className="timeline-axis-id">{event.id}</span>
                    </button>
                  );
                })}
              </div>
              <div className="timeline-axis-scale" aria-hidden="true">
                {axisBounds.ticks.map((tick) => (
                  <span
                    key={tick.minute}
                    className="timeline-axis-tick"
                    style={{ left: `${Math.min(96, Math.max(2, tick.positionPct))}%` }}
                  >
                    {tick.label}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {pendingFilteredEvents.length > 0 ? (
            <div className="timeline-axis-pending-group">
              <span className="timeline-axis-pending-label">
                {messages.timelineAxisPendingLabel}
              </span>
              <div className="timeline-axis-pending-list">
                {pendingFilteredEvents.map((event) => {
                  const isSelected = activeEventId === event.id;
                  const isCompared = selectedCompareEventIds.includes(event.id);
                  return (
                    <button
                      key={event.id}
                      type="button"
                      className={`timeline-axis-node is-pending${isSelected ? ' active' : ''}${isCompared ? ' compared' : ''}`}
                      data-testid={`timeline-axis-${event.id}`}
                      aria-pressed={isSelected}
                      onClick={() => handleAxisNodeClick(event.id)}
                    >
                      <span className="timeline-axis-dot" aria-hidden="true" />
                      <span className="timeline-axis-time">
                        {messages.timelineTimePendingShortLabel}
                      </span>
                      <span className="timeline-axis-id">{event.id}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Two-event comparison tray (purely factual, zero auto-deduction) */}
      <section
        className="timeline-compare-tray"
        aria-labelledby="timeline-compare-heading"
        data-testid="timeline-compare-tray"
      >
        <div className="timeline-compare-head">
          <h3 id="timeline-compare-heading" className="timeline-compare-heading">
            {messages.timelineCompareHeading} ({comparePairEvents.length}/2)
          </h3>
          {comparePairEvents.length > 0 ? (
            <button
              type="button"
              className="btn-text"
              data-testid="timeline-compare-clear-btn"
              onClick={onClearCompare}
            >
              {messages.timelineCompareClearAction}
            </button>
          ) : null}
        </div>

        {comparePairEvents.length === 0 ? (
          <p className="timeline-compare-prompt">{messages.timelineComparePromptEmpty}</p>
        ) : comparePairEvents.length === 1 && comparePairEvents[0] ? (
          <p className="timeline-compare-prompt">
            {messages.timelineComparePromptOne} (
            <strong>{pick(comparePairEvents[0].displayTime)}</strong> ·{' '}
            {comparePairEvents[0].id})
          </p>
        ) : comparison ? (
          <div className="timeline-compare-body" data-testid="timeline-compare-result">
            <div className="timeline-compare-summary-row">
              <span className="timeline-compare-relation">
                {formatRelationLabel(comparison.relation)}
              </span>
              {comparison.minuteDelta !== null ? (
                <span className="timeline-compare-delta">
                  {messages.timelineCompareMinuteDeltaLabel}: {comparison.minuteDelta}{' '}
                  {messages.timelineCompareMinutesUnit}
                </span>
              ) : null}
            </div>

            <div className="timeline-compare-cols">
              {[comparison.eventA, comparison.eventB].map((evt) => (
                <div key={evt.id} className="timeline-compare-col">
                  <div className="timeline-compare-col-meta">
                    <span className="timeline-node-time">{pick(evt.displayTime)}</span>
                    <span className="timeline-node-precision">
                      {getPrecisionBadgeText(evt)}
                    </span>
                    <span
                      className={`timeline-epistemic ${getEpistemicClass(evt.epistemicStatus)}`}
                    >
                      {getEpistemicLabel(messages, evt.epistemicStatus)}
                    </span>
                  </div>
                  <p className="timeline-compare-col-text">
                    {pick(evt.currentInterpretation)}
                  </p>
                  <p className="timeline-compare-col-source">{pick(evt.sourceLabel)}</p>
                  <div className="timeline-ref-links">
                    {evt.supportingItemRefs.map((ref) => (
                      <button
                        key={`${evt.id}-${ref.itemId}-${ref.versionId}`}
                        type="button"
                        className="timeline-ref-link"
                        onClick={() =>
                          onOpenEvidenceVersion({
                            itemId: ref.itemId,
                            versionId: ref.versionId,
                          })
                        }
                      >
                        {messages.timelineOpenEvidenceAction} {ref.code} {ref.versionId}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {comparison.hasEstimatedOrApproximate ? (
              <p className="timeline-caution-note">
                {messages.timelineComparePrecisionWarning}
              </p>
            ) : null}

            {comparison.hasTestimonyVsObjective ? (
              <p className="timeline-caution-note">
                {messages.timelineCompareEpistemicContrastWarning}
              </p>
            ) : null}

            <div className="timeline-compare-shared-row">
              <span>
                {messages.timelineCompareSharedEvidenceLabel}:{' '}
                {comparison.sharedEvidenceIds.length > 0
                  ? comparison.sharedEvidenceIds.join(', ')
                  : messages.timelineCompareNoneTag}
              </span>
              <span>
                {messages.timelineCompareSharedCharactersLabel}:{' '}
                {comparison.sharedCharacterIds.length > 0
                  ? comparison.sharedCharacterIds
                      .map((id) => characterNameById.get(id) ?? id)
                      .join(', ')
                  : messages.timelineCompareNoneTag}
              </span>
            </div>

            <p className="timeline-boundary-note">
              {messages.timelineCompareBoundaryNote}
            </p>
          </div>
        ) : null}
      </section>

      {/* Main vertical editorial timeline (responsive 360px–1440px) */}
      {filteredEvents.length === 0 ? (
        <div className="timeline-empty" data-testid="timeline-empty">
          <h3>{messages.timelineEmptyTitle}</h3>
          <p>{messages.timelineEmptyBody}</p>
          {hasActiveFilter ? (
            <button type="button" className="btn-text is-bright" onClick={onResetFilters}>
              {messages.timelineFilterResetAction}
            </button>
          ) : null}
        </div>
      ) : (
        <ol className="timeline-spine" data-testid="timeline-list">
          {filteredEvents.map((event) => {
            const isSelected = activeEventId === event.id;
            const isCompared = selectedCompareEventIds.includes(event.id);
            const isHistoryOpen =
              expandedHistoryEventIds.includes(event.id) ||
              (event.hasUpdatedInterpretation && isSelected);
            const markerClass = getMarkerClass(event);

            return (
              <li
                key={event.id}
                id={`timeline-node-${event.id}`}
                className={`timeline-node${isSelected ? ' is-selected' : ''}${isCompared ? ' is-compared' : ''} ${markerClass}`}
                data-testid={`timeline-event-${event.id}`}
                data-time-kind={event.timeKind}
                data-forensic-estimate={event.isForensicEstimate ? 'true' : 'false'}
                data-epistemic={event.epistemicStatus}
                data-verification-state={event.verificationState}
                data-verified={event.isTrueEventVerified ? 'true' : 'false'}
              >
                <div className="timeline-node-rail" aria-hidden="true">
                  <span className="timeline-node-marker" />
                </div>

                <div className="timeline-node-content">
                  <div className="timeline-node-meta">
                    <button
                      type="button"
                      className="timeline-node-time-btn"
                      onClick={() => onSelectEvent(isSelected ? null : event.id)}
                    >
                      <span className="timeline-node-time">
                        {pick(event.displayTime)}
                      </span>
                      <span className="timeline-node-id">{event.id}</span>
                    </button>

                    <span
                      className={`timeline-node-precision ${markerClass}`}
                      data-testid={`timeline-precision-${event.id}`}
                    >
                      {getPrecisionBadgeText(event)}
                    </span>

                    <span
                      className={`timeline-epistemic ${getEpistemicClass(event.epistemicStatus)}`}
                    >
                      {getEpistemicLabel(messages, event.epistemicStatus)}
                    </span>

                    {event.id === 'TL-09' &&
                    event.epistemicStatus === 'witness_testimony' &&
                    event.hasUpdatedInterpretation &&
                    progress.resolvedTriggerIds.includes('T05') ? (
                      <span
                        className={`timeline-updated-tag${event.isDeathPrecedenceVerified ? ' is-corroborated' : ''}`}
                        data-testid="timeline-death-precedence-badge"
                      >
                        {event.isDeathPrecedenceVerified
                          ? messages.timelineDeathPrecedenceVerifiedTag
                          : messages.timelineDeathPrecedencePendingTag}
                      </span>
                    ) : null}

                    {event.hasUpdatedInterpretation ? (
                      <span className="timeline-updated-tag">
                        {messages.timelineUpdatedTag}
                      </span>
                    ) : null}
                  </div>

                  <p className="timeline-node-interpretation">
                    {pick(event.currentInterpretation)}
                  </p>

                  {event.epistemicStatus === 'witness_testimony' ? (
                    <p className="timeline-caution-note">
                      {messages.timelineTestimonyCaution}
                    </p>
                  ) : null}

                  {event.isForensicEstimate ? (
                    <p className="timeline-caution-note">
                      {messages.timelineForensicCaution}
                    </p>
                  ) : null}

                  {event.timeKind === 'pending' ? (
                    <p className="timeline-caution-note">
                      {messages.timelinePendingCaution}
                    </p>
                  ) : null}

                  <div className="timeline-node-submeta">
                    <span className="timeline-node-source">
                      {pick(event.sourceLabel)}
                    </span>
                    {event.involvedCharacterIds.length > 0 ? (
                      <span className="timeline-node-characters">
                        {event.involvedCharacterIds
                          .map((id) => characterNameById.get(id) ?? id)
                          .join(' · ')}
                      </span>
                    ) : null}
                  </div>

                  <div className="timeline-node-actions">
                    <button
                      type="button"
                      className={`btn-text${isCompared ? ' is-bright is-accent-rule' : ' is-bright'}`}
                      data-testid={`timeline-compare-btn-${event.id}`}
                      aria-pressed={isCompared}
                      onClick={() => onToggleCompare(event.id)}
                    >
                      {isCompared
                        ? messages.timelineCompareSelectedAction
                        : messages.timelineCompareAddAction}
                    </button>

                    {event.hasUpdatedInterpretation ? (
                      <button
                        type="button"
                        className="btn-text"
                        data-testid={`timeline-history-btn-${event.id}`}
                        aria-expanded={isHistoryOpen}
                        onClick={() => onToggleHistory(event.id)}
                      >
                        {isHistoryOpen
                          ? messages.timelineHistoryHideAction
                          : messages.timelineHistoryShowAction}
                      </button>
                    ) : null}

                    {onRecordNoteForEvent ? (
                      <button
                        type="button"
                        className="btn-text"
                        data-testid={`timeline-note-btn-${event.id}`}
                        onClick={() => onRecordNoteForEvent(event.id)}
                      >
                        {messages.timelineRecordNoteAction}
                      </button>
                    ) : null}
                  </div>

                  {event.supportingItemRefs.length > 0 ? (
                    <div className="timeline-refs-row">
                      <span className="timeline-refs-label">
                        {messages.timelineSupportingHeading}:
                      </span>
                      <div className="timeline-ref-links">
                        {event.supportingItemRefs.map((ref) => (
                          <button
                            key={`${event.id}-${ref.itemId}-${ref.versionId}`}
                            type="button"
                            className="timeline-ref-link"
                            data-testid={`timeline-jump-${event.id}-${ref.itemId}-${ref.versionId}`}
                            onClick={() =>
                              onOpenEvidenceVersion({
                                itemId: ref.itemId,
                                versionId: ref.versionId,
                              })
                            }
                          >
                            {ref.code} {ref.versionId} · {pick(ref.title)}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {isHistoryOpen && event.hasUpdatedInterpretation ? (
                    <div
                      className="timeline-history-block"
                      data-testid={`timeline-history-${event.id}`}
                    >
                      <h4 className="timeline-history-heading">
                        {messages.timelineHistoryHeading}
                      </h4>
                      <ol className="timeline-history-list">
                        {event.interpretationHistory.map((entry) => (
                          <li key={entry.id} className="timeline-history-item">
                            <div className="timeline-history-meta">
                              <span className="timeline-history-label">
                                {pick(entry.label)}
                              </span>
                              <span
                                className={`timeline-epistemic ${getEpistemicClass(entry.epistemicStatus)}`}
                              >
                                {getEpistemicLabel(messages, entry.epistemicStatus)}
                              </span>
                              {entry.basisLabels.length > 0 ? (
                                <span className="timeline-history-basis">
                                  {entry.basisLabels.join(' · ')}
                                </span>
                              ) : null}
                            </div>
                            <p className="timeline-history-text">{pick(entry.text)}</p>
                          </li>
                        ))}
                      </ol>
                    </div>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </main>
  );
}
