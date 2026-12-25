import { useMemo, useState } from 'react';
import type {
  CaseContentPack,
  CaseProgressState,
  EvidenceCitation,
  EvidenceItemId,
  EvidenceVersionId,
  TimelineEventId,
} from '@/content';
import { versionKey } from '@/content';
import type { CharacterId } from '@/content/schema';
import type { EpistemicBoardView } from '@/modules/deduction';
import { useI18n } from '@/modules/i18n';
import type { MessageDictionary } from '@/modules/i18n/types';
import {
  filterDeductionNotes,
  getVisibleEvidenceItems,
  projectTimelineEvents,
  type DeductionNote,
  type DeductionNoteInput,
  type DeductionNoteKind,
  type DeductionNotesState,
  type NoteComposerState,
  type NotesFilterState,
  type RelationshipHypothesisEndpoints,
} from '@/modules/workbench';

export interface NotesPanelProps {
  readonly pack: CaseContentPack;
  readonly progress: CaseProgressState;
  readonly notesState: DeductionNotesState;
  readonly epistemicBoard: EpistemicBoardView;
  readonly composer: NoteComposerState;
  readonly onUpdateComposer: (
    updater: (prev: NoteComposerState) => NoteComposerState,
  ) => void;
  readonly onRequestNewComposer: () => void;
  readonly onRequestEditComposer: (note: DeductionNote) => void;
  readonly onRequestCloseComposer: () => void;
  readonly onConfirmDiscard: () => void;
  readonly onKeepEditing: () => void;
  readonly onSaveNote: (editingNoteId: string | null, input: DeductionNoteInput) => void;
  readonly onDeleteNote: (noteId: string) => void;
  readonly onUpdateFilters: (patch: Partial<NotesFilterState>) => void;
  readonly onResetFilters: () => void;
  readonly onOpenEvidenceVersion: (citation: EvidenceCitation) => void;
  readonly onOpenTimelineEvent: (eventId: TimelineEventId) => void;
  readonly onOpenRelationshipGraph: (characterIds: readonly CharacterId[]) => void;
  readonly onBackToEvidence: () => void;
  readonly onOpenCharacters: () => void;
  readonly onOpenReport: () => void;
}

function getNoteKindLabel(messages: MessageDictionary, kind: DeductionNoteKind): string {
  switch (kind) {
    case 'hypothesis':
      return messages.notesKindHypothesis;
    case 'relationship_hypothesis':
      return messages.notesKindRelationshipHypothesis;
    case 'observation':
      return messages.notesKindObservation;
    case 'open_question':
      return messages.notesKindOpenQuestion;
  }
}

export function NotesPanel({
  pack,
  progress,
  notesState,
  epistemicBoard,
  composer,
  onUpdateComposer,
  onRequestNewComposer,
  onRequestEditComposer,
  onRequestCloseComposer,
  onConfirmDiscard,
  onKeepEditing,
  onSaveNote,
  onDeleteNote,
  onUpdateFilters,
  onResetFilters,
  onOpenEvidenceVersion,
  onOpenTimelineEvent,
  onOpenRelationshipGraph,
  onBackToEvidence,
  onOpenCharacters,
  onOpenReport,
}: NotesPanelProps) {
  const { locale, messages, pick } = useI18n();

  const visibleItems = useMemo(
    () => getVisibleEvidenceItems(pack, progress),
    [pack, progress],
  );
  const itemById = useMemo(
    () => new Map(visibleItems.map((item) => [item.id, item])),
    [visibleItems],
  );
  const knownCharacters = useMemo(
    () => pack.characters.filter((c) => !c.isPlayer),
    [pack.characters],
  );
  const characterNameById = useMemo(
    () => new Map(knownCharacters.map((c) => [c.id, pick(c.name)])),
    [knownCharacters, pick],
  );
  const visibleTimelineEvents = useMemo(
    () => projectTimelineEvents(pack, progress),
    [pack, progress],
  );
  const timelineById = useMemo(
    () => new Map(visibleTimelineEvents.map((e) => [e.id, e])),
    [visibleTimelineEvents],
  );

  // Pure local UI picker state (never calls parent setState during render!)
  const [selectedCitationItemId, setSelectedCitationItemId] = useState<EvidenceItemId>(
    () => visibleItems[0]?.id ?? '',
  );
  const [selectedCitationVersionId, setSelectedCitationVersionId] =
    useState<EvidenceVersionId>(() => visibleItems[0]?.versions[0]?.versionId ?? '');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const effectiveCitationItem =
    itemById.get(selectedCitationItemId) ?? visibleItems[0] ?? null;
  const effectiveCitationVersionId =
    effectiveCitationItem &&
    effectiveCitationItem.versions.some((v) => v.versionId === selectedCitationVersionId)
      ? selectedCitationVersionId
      : (effectiveCitationItem?.versions[0]?.versionId ?? '');

  const filteredNotes = useMemo(
    () => filterDeductionNotes(notesState.items, notesState.filters, pack, locale),
    [notesState.items, notesState.filters, pack, locale],
  );

  const hasActiveFilter =
    notesState.filters.kind !== 'all' ||
    notesState.filters.characterId !== 'all' ||
    notesState.filters.searchQuery.trim().length > 0;

  const isRelHypothesis = composer.kind === 'relationship_hypothesis';
  const sameEndpointError =
    isRelHypothesis &&
    composer.relationshipFromId !== '' &&
    composer.relationshipToId !== '' &&
    composer.relationshipFromId === composer.relationshipToId;

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    if (!composer.title.trim() && !composer.body.trim()) return;
    if (sameEndpointError) return;

    let relationshipEndpoints: RelationshipHypothesisEndpoints | null = null;
    if (
      isRelHypothesis &&
      composer.relationshipFromId !== '' &&
      composer.relationshipToId !== '' &&
      composer.relationshipFromId !== composer.relationshipToId
    ) {
      relationshipEndpoints = {
        fromCharacterId: composer.relationshipFromId,
        toCharacterId: composer.relationshipToId,
      };
    }

    const mergedCharacterIds = relationshipEndpoints
      ? Array.from(
          new Set([
            relationshipEndpoints.fromCharacterId,
            relationshipEndpoints.toCharacterId,
            ...composer.characterIds,
          ]),
        )
      : composer.characterIds;

    const payload: DeductionNoteInput = {
      title: composer.title,
      body: composer.body,
      kind: composer.kind,
      citations: composer.citations,
      characterIds: mergedCharacterIds,
      relationshipEndpoints,
      timelineEventIds: composer.timelineEventIds,
    };

    // Explicitly pass composer.editingNoteId (null when creating a new note!)
    // so New Note can NEVER overwrite an existing note.
    onSaveNote(composer.editingNoteId, payload);
  };

  const handleAddDraftCitation = () => {
    if (!effectiveCitationItem || !effectiveCitationVersionId) return;
    const key = versionKey(effectiveCitationItem.id, effectiveCitationVersionId);
    onUpdateComposer((prev) => {
      if (prev.citations.some((c) => versionKey(c.itemId, c.versionId) === key)) {
        return prev;
      }
      return {
        ...prev,
        dirty: true,
        citations: [
          ...prev.citations,
          { itemId: effectiveCitationItem.id, versionId: effectiveCitationVersionId },
        ],
      };
    });
  };

  const toggleCharacterLink = (charId: CharacterId) => {
    onUpdateComposer((prev) => {
      const exists = prev.characterIds.includes(charId);
      const nextCharIds = exists
        ? prev.characterIds.filter((id) => id !== charId)
        : [...prev.characterIds, charId];
      // Clear endpoint only if user explicitly untoggles an active endpoint
      const nextFrom =
        exists && prev.relationshipFromId === charId ? '' : prev.relationshipFromId;
      const nextTo =
        exists && prev.relationshipToId === charId ? '' : prev.relationshipToId;
      return {
        ...prev,
        dirty: true,
        characterIds: nextCharIds,
        relationshipFromId: nextFrom,
        relationshipToId: nextTo,
      };
    });
  };

  const toggleTimelineLink = (eventId: TimelineEventId) => {
    onUpdateComposer((prev) => ({
      ...prev,
      dirty: true,
      timelineEventIds: prev.timelineEventIds.includes(eventId)
        ? prev.timelineEventIds.filter((id) => id !== eventId)
        : [...prev.timelineEventIds, eventId],
    }));
  };

  const renderSystemGroup = (
    heading: string,
    entries: typeof epistemicBoard.establishedFacts,
    toneClass: string,
    testId: string,
  ) => (
    <div className={`notes-system-group ${toneClass}`} data-testid={testId}>
      <h4 className="notes-system-group-heading">
        {heading} ({entries.length})
      </h4>
      {entries.length > 0 ? (
        <ul className="notes-system-list">
          {entries.map((entry) => (
            <li key={entry.triggerId} className="notes-system-item">
              <div className="notes-system-meta">
                <span className="notes-system-code">{entry.triggerId}</span>
                <span className="notes-system-label">{pick(entry.hypothesisLabel)}</span>
              </div>
              <p className="notes-system-body">{pick(entry.resultConclusion)}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="deduction-footnote">{messages.notesSystemEmptyGroup}</p>
      )}
    </div>
  );

  return (
    <main
      className="wb-zone wb-zone-notes notes-panel"
      aria-labelledby="notes-heading"
      data-testid="notes-panel"
    >
      <div className="timeline-head">
        <div>
          <h2 id="notes-heading" className="timeline-heading">
            {messages.notesHeading}
          </h2>
          <p className="timeline-subtitle">{messages.notesSubtitle}</p>
        </div>
        <div className="timeline-head-actions">
          <button type="button" className="btn-text is-bright" onClick={onBackToEvidence}>
            {messages.notesBackToEvidenceAction}
          </button>
          <button type="button" className="btn-text" onClick={onOpenCharacters}>
            {messages.notesOpenCharactersAction}
          </button>
          <button type="button" className="btn-text" onClick={onOpenReport}>
            {messages.notesOpenReportAction}
          </button>
        </div>
      </div>

      <p className="notes-local-boundary">{messages.notesLocalBoundaryNote}</p>

      {/* SECTION 1: Player-Authored Notes (Strictly separated from verified system facts) */}
      <section
        className="notes-section"
        aria-labelledby="notes-player-heading"
        data-testid="notes-player-section"
      >
        <div className="notes-section-head">
          <h3 id="notes-player-heading" className="notes-section-heading">
            {messages.notesPlayerSectionHeading} ({notesState.items.length})
          </h3>
          {!composer.open || composer.editingNoteId !== null ? (
            <button
              type="button"
              className="btn-cta notes-new-cta"
              data-testid="notes-new-btn"
              onClick={onRequestNewComposer}
            >
              {messages.notesNewAction}
            </button>
          ) : null}
        </div>

        {/* Unsaved changes confirmation banner (never silently discards user input!) */}
        {composer.pendingDiscardAction ? (
          <div
            className="notes-discard-banner"
            role="alert"
            data-testid="notes-unsaved-confirm"
          >
            <p className="notes-discard-title">{messages.notesUnsavedDiscardTitle}</p>
            <p className="notes-discard-body">{messages.notesUnsavedDiscardBody}</p>
            <div className="notes-discard-actions">
              <button
                type="button"
                className="btn-outline"
                data-testid="notes-discard-confirm-btn"
                onClick={onConfirmDiscard}
              >
                {messages.notesUnsavedDiscardConfirm}
              </button>
              <button
                type="button"
                className="btn-text is-bright"
                data-testid="notes-keep-editing-btn"
                onClick={onKeepEditing}
              >
                {messages.notesUnsavedKeepEditing}
              </button>
            </div>
          </div>
        ) : null}

        {composer.open ? (
          <form
            className="notes-composer"
            data-testid="notes-composer-form"
            data-mode={composer.editingNoteId ? 'edit' : 'new'}
            data-editing-note-id={composer.editingNoteId ?? ''}
            onSubmit={handleSave}
          >
            <h4 className="reader-sub-heading">
              {composer.editingNoteId
                ? messages.notesFormHeadingEdit
                : messages.notesFormHeadingNew}
            </h4>

            <div className="notes-form-grid">
              <label className="timeline-filter-field">
                <span className="timeline-filter-label">{messages.notesTitleLabel}</span>
                <input
                  type="text"
                  className="timeline-search-input"
                  data-testid="notes-input-title"
                  maxLength={120}
                  value={composer.title}
                  placeholder={messages.notesTitlePlaceholder}
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    onUpdateComposer((prev) => ({
                      ...prev,
                      dirty: true,
                      title: nextTitle,
                    }));
                  }}
                />
              </label>

              <label className="timeline-filter-field">
                <span className="timeline-filter-label">{messages.notesKindLabel}</span>
                <select
                  className="timeline-select"
                  data-testid="notes-input-kind"
                  value={composer.kind}
                  onChange={(e) => {
                    const nextKind = e.target.value as DeductionNoteKind;
                    onUpdateComposer((prev) => ({
                      ...prev,
                      dirty: true,
                      kind: nextKind,
                    }));
                  }}
                >
                  <option value="hypothesis">{messages.notesKindHypothesis}</option>
                  <option value="relationship_hypothesis">
                    {messages.notesKindRelationshipHypothesis}
                  </option>
                  <option value="observation">{messages.notesKindObservation}</option>
                  <option value="open_question">{messages.notesKindOpenQuestion}</option>
                </select>
              </label>
            </div>

            {isRelHypothesis ? (
              <div className="notes-rel-endpoints-box">
                <p className="rel-boundary-note">{messages.notesRelHypothesisHint}</p>
                <div className="notes-form-grid">
                  <label className="timeline-filter-field">
                    <span className="timeline-filter-label">
                      {messages.notesRelEndpointFromLabel}
                    </span>
                    <select
                      className="timeline-select"
                      data-testid="notes-rel-endpoint-from"
                      value={composer.relationshipFromId}
                      onChange={(e) => {
                        const nextFrom = e.target.value as CharacterId | '';
                        onUpdateComposer((prev) => ({
                          ...prev,
                          dirty: true,
                          relationshipFromId: nextFrom,
                          characterIds:
                            nextFrom && !prev.characterIds.includes(nextFrom)
                              ? [...prev.characterIds, nextFrom]
                              : prev.characterIds,
                        }));
                      }}
                    >
                      <option value="">{messages.notesRelEndpointUnselected}</option>
                      {knownCharacters.map((char) => (
                        <option key={char.id} value={char.id}>
                          {pick(char.name)}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="timeline-filter-field">
                    <span className="timeline-filter-label">
                      {messages.notesRelEndpointToLabel}
                    </span>
                    <select
                      className="timeline-select"
                      data-testid="notes-rel-endpoint-to"
                      value={composer.relationshipToId}
                      onChange={(e) => {
                        const nextTo = e.target.value as CharacterId | '';
                        onUpdateComposer((prev) => ({
                          ...prev,
                          dirty: true,
                          relationshipToId: nextTo,
                          characterIds:
                            nextTo && !prev.characterIds.includes(nextTo)
                              ? [...prev.characterIds, nextTo]
                              : prev.characterIds,
                        }));
                      }}
                    >
                      <option value="">{messages.notesRelEndpointUnselected}</option>
                      {knownCharacters.map((char) => (
                        <option key={char.id} value={char.id}>
                          {pick(char.name)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                {sameEndpointError ? (
                  <p
                    className="notes-endpoint-error"
                    role="alert"
                    data-testid="notes-rel-endpoint-error"
                  >
                    {messages.notesRelEndpointSameError}
                  </p>
                ) : null}
              </div>
            ) : null}

            <label className="timeline-filter-field">
              <span className="timeline-filter-label">{messages.notesBodyLabel}</span>
              <textarea
                className="notes-textarea"
                data-testid="notes-input-body"
                maxLength={2000}
                rows={4}
                value={composer.body}
                placeholder={messages.notesBodyPlaceholder}
                onChange={(e) => {
                  const nextBody = e.target.value;
                  onUpdateComposer((prev) => ({
                    ...prev,
                    dirty: true,
                    body: nextBody,
                  }));
                }}
              />
            </label>

            {/* Attach unlocked exact evidence versions */}
            <div className="notes-picker-block">
              <span className="timeline-filter-label">
                {messages.notesCitationsLabel}
              </span>
              <div className="notes-citation-picker-row">
                <select
                  className="timeline-select"
                  data-testid="notes-cite-item-select"
                  value={effectiveCitationItem?.id ?? ''}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setSelectedCitationItemId(nextId);
                    const nextItem = itemById.get(nextId);
                    setSelectedCitationVersionId(nextItem?.versions[0]?.versionId ?? '');
                  }}
                >
                  {visibleItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.code} · {pick(item.title)}
                    </option>
                  ))}
                </select>
                <select
                  className="timeline-select"
                  data-testid="notes-cite-version-select"
                  value={effectiveCitationVersionId}
                  onChange={(e) => setSelectedCitationVersionId(e.target.value)}
                >
                  {(effectiveCitationItem?.versions ?? []).map((v) => (
                    <option key={v.versionId} value={v.versionId}>
                      {pick(v.versionLabel)}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn-outline"
                  data-testid="notes-cite-add-btn"
                  onClick={handleAddDraftCitation}
                >
                  {messages.notesCitationsAddAction}
                </button>
              </div>
              {composer.citations.length > 0 ? (
                <div className="notes-chip-row">
                  {composer.citations.map((cit) => (
                    <button
                      key={versionKey(cit.itemId, cit.versionId)}
                      type="button"
                      className="timeline-ref-link"
                      onClick={() =>
                        onUpdateComposer((prev) => ({
                          ...prev,
                          dirty: true,
                          citations: prev.citations.filter(
                            (entry) =>
                              versionKey(entry.itemId, entry.versionId) !==
                              versionKey(cit.itemId, cit.versionId),
                          ),
                        }))
                      }
                    >
                      {cit.itemId} {cit.versionId} ×
                    </button>
                  ))}
                </div>
              ) : (
                <p className="deduction-footnote">{messages.notesCitationsEmpty}</p>
              )}
            </div>

            {/* Link known characters (for relationship hypotheses, extra chars stay reference-only) */}
            <div className="notes-picker-block">
              <span className="timeline-filter-label">
                {messages.notesCharactersLabel}
                {isRelHypothesis ? ` ${messages.notesRelRefCharactersHint}` : ''}
              </span>
              <div className="notes-chip-row">
                {knownCharacters.map((char) => {
                  const isEndpoint =
                    isRelHypothesis &&
                    (composer.relationshipFromId === char.id ||
                      composer.relationshipToId === char.id);
                  const active = composer.characterIds.includes(char.id) || isEndpoint;
                  return (
                    <button
                      key={char.id}
                      type="button"
                      className={`archival-filter-tab${active ? ' active' : ''}`}
                      aria-pressed={active}
                      data-testid={`notes-char-toggle-${char.id}`}
                      onClick={() => toggleCharacterLink(char.id)}
                    >
                      {pick(char.name)}
                      {isEndpoint ? ` · ${messages.notesRelEndpointBadge}` : ''}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Link visible timeline events */}
            <div className="notes-picker-block">
              <span className="timeline-filter-label">{messages.notesTimelineLabel}</span>
              <div className="notes-chip-row">
                {visibleTimelineEvents.map((evt) => {
                  const active = composer.timelineEventIds.includes(evt.id);
                  return (
                    <button
                      key={evt.id}
                      type="button"
                      className={`archival-filter-tab${active ? ' active' : ''}`}
                      aria-pressed={active}
                      data-testid={`notes-timeline-toggle-${evt.id}`}
                      onClick={() => toggleTimelineLink(evt.id)}
                    >
                      {evt.id} · {pick(evt.displayTime)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="notes-composer-actions">
              <button
                type="submit"
                className="btn-cta"
                data-testid="notes-save-btn"
                disabled={
                  (!composer.title.trim() && !composer.body.trim()) || sameEndpointError
                }
              >
                {messages.notesSaveAction}
              </button>
              <button
                type="button"
                className="btn-text is-bright"
                data-testid="notes-cancel-btn"
                onClick={onRequestCloseComposer}
              >
                {messages.notesCancelAction}
              </button>
            </div>
          </form>
        ) : null}

        {/* Notes filters */}
        <div
          className="timeline-filters notes-filters"
          aria-label={messages.notesFilterHeading}
        >
          <div className="timeline-filter-grid">
            <label className="timeline-filter-field">
              <span className="timeline-filter-label">
                {messages.notesFilterKindLabel}
              </span>
              <select
                className="timeline-select"
                data-testid="notes-filter-kind"
                value={notesState.filters.kind}
                onChange={(e) =>
                  onUpdateFilters({
                    kind: e.target.value as 'all' | DeductionNoteKind,
                  })
                }
              >
                <option value="all">{messages.timelineFilterAllLabel}</option>
                <option value="hypothesis">{messages.notesKindHypothesis}</option>
                <option value="relationship_hypothesis">
                  {messages.notesKindRelationshipHypothesis}
                </option>
                <option value="observation">{messages.notesKindObservation}</option>
                <option value="open_question">{messages.notesKindOpenQuestion}</option>
              </select>
            </label>

            <label className="timeline-filter-field">
              <span className="timeline-filter-label">
                {messages.notesFilterCharacterLabel}
              </span>
              <select
                className="timeline-select"
                data-testid="notes-filter-character"
                value={notesState.filters.characterId}
                onChange={(e) =>
                  onUpdateFilters({
                    characterId: e.target.value as 'all' | CharacterId,
                  })
                }
              >
                <option value="all">{messages.timelineFilterAllLabel}</option>
                {knownCharacters.map((char) => (
                  <option key={char.id} value={char.id}>
                    {pick(char.name)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="timeline-filter-bottom">
            <label className="timeline-search-field">
              <span className="timeline-filter-label">
                {messages.notesFilterSearchLabel}
              </span>
              <input
                type="search"
                className="timeline-search-input"
                data-testid="notes-filter-search"
                value={notesState.filters.searchQuery}
                placeholder={messages.notesFilterSearchPlaceholder}
                onChange={(e) => onUpdateFilters({ searchQuery: e.target.value })}
              />
            </label>
            {hasActiveFilter ? (
              <button
                type="button"
                className="btn-text is-bright timeline-reset-btn"
                data-testid="notes-filter-reset"
                onClick={onResetFilters}
              >
                {messages.notesFilterResetAction}
              </button>
            ) : null}
          </div>
        </div>

        {/* Notes list */}
        {filteredNotes.length === 0 ? (
          <div className="timeline-empty" data-testid="notes-empty">
            <h3>{messages.notesEmptyTitle}</h3>
            <p>{messages.notesEmptyBody}</p>
          </div>
        ) : (
          <ul className="notes-list" data-testid="notes-list">
            {filteredNotes.map((note) => {
              const isSelected = notesState.selectedNoteId === note.id;
              const endpoints = note.relationshipEndpoints ?? null;
              const refCharacters =
                note.kind === 'relationship_hypothesis' && endpoints
                  ? note.characterIds.filter(
                      (id) =>
                        id !== endpoints.fromCharacterId &&
                        id !== endpoints.toCharacterId,
                    )
                  : [];
              const missingEndpointsForMulti =
                note.kind === 'relationship_hypothesis' &&
                !endpoints &&
                note.characterIds.length >= 3;

              return (
                <li
                  key={note.id}
                  className={`notes-item${isSelected ? ' is-selected' : ''}`}
                  data-testid={`note-item-${note.id}`}
                >
                  <div className="notes-item-meta">
                    <span className="rel-epistemic-tag is-hypothesis">
                      {messages.notesPlayerTag} · {getNoteKindLabel(messages, note.kind)}
                    </span>
                    <span className="notes-item-id">{note.id}</span>
                  </div>

                  <h4 className="notes-item-title">{note.title}</h4>
                  {note.body ? <p className="notes-item-body">{note.body}</p> : null}

                  {note.kind === 'relationship_hypothesis' && endpoints ? (
                    <p
                      className="notes-endpoint-summary"
                      data-testid={`note-endpoints-${note.id}`}
                    >
                      {messages.notesRelEndpointSummaryLabel}:{' '}
                      {characterNameById.get(endpoints.fromCharacterId) ??
                        endpoints.fromCharacterId}{' '}
                      —{' '}
                      {characterNameById.get(endpoints.toCharacterId) ??
                        endpoints.toCharacterId}
                      {refCharacters.length > 0
                        ? ` · ${messages.notesRelRefCharactersLabel}: ${refCharacters
                            .map((id) => characterNameById.get(id) ?? id)
                            .join(' / ')}`
                        : ''}
                    </p>
                  ) : null}

                  {missingEndpointsForMulti ? (
                    <p
                      className="notes-endpoint-error"
                      data-testid={`note-endpoints-missing-${note.id}`}
                    >
                      {messages.notesRelEndpointMissingWarning}
                    </p>
                  ) : null}

                  {note.citations.length > 0 ? (
                    <div className="timeline-ref-links">
                      {note.citations.map((cit) => {
                        const item = itemById.get(cit.itemId);
                        return (
                          <button
                            key={versionKey(cit.itemId, cit.versionId)}
                            type="button"
                            className="timeline-ref-link"
                            data-testid={`note-jump-${note.id}-${cit.itemId}-${cit.versionId}`}
                            onClick={() => onOpenEvidenceVersion(cit)}
                          >
                            {messages.notesViewEvidenceAction}: {item?.code ?? cit.itemId}{' '}
                            {cit.versionId}
                          </button>
                        );
                      })}
                    </div>
                  ) : null}

                  {note.characterIds.length > 0 || note.timelineEventIds.length > 0 ? (
                    <div className="notes-item-links">
                      {note.characterIds.length > 0 ? (
                        <button
                          type="button"
                          className="btn-text"
                          data-testid={`note-graph-btn-${note.id}`}
                          onClick={() => onOpenRelationshipGraph(note.characterIds)}
                        >
                          {note.characterIds
                            .map((id) => characterNameById.get(id) ?? id)
                            .join(' · ')}{' '}
                          · {messages.notesViewOnGraphAction} →
                        </button>
                      ) : null}
                      {note.timelineEventIds.map((eventId) => {
                        const evt = timelineById.get(eventId);
                        return (
                          <button
                            key={`${note.id}-${eventId}`}
                            type="button"
                            className="btn-text"
                            onClick={() => onOpenTimelineEvent(eventId)}
                          >
                            {eventId}
                            {evt ? ` (${pick(evt.displayTime)})` : ''} ·{' '}
                            {messages.notesViewOnTimelineAction} →
                          </button>
                        );
                      })}
                    </div>
                  ) : null}

                  <div className="notes-item-actions">
                    <button
                      type="button"
                      className="btn-text is-bright"
                      data-testid={`note-edit-btn-${note.id}`}
                      onClick={() => onRequestEditComposer(note)}
                    >
                      {messages.notesEditAction}
                    </button>
                    {pendingDeleteId === note.id ? (
                      <>
                        <button
                          type="button"
                          className="btn-text is-accent-rule is-bright"
                          data-testid={`note-delete-confirm-${note.id}`}
                          onClick={() => {
                            onDeleteNote(note.id);
                            setPendingDeleteId(null);
                          }}
                        >
                          {messages.notesDeleteConfirmAction}
                        </button>
                        <button
                          type="button"
                          className="btn-text"
                          onClick={() => setPendingDeleteId(null)}
                        >
                          {messages.notesCancelAction}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="btn-text"
                        data-testid={`note-delete-btn-${note.id}`}
                        onClick={() => setPendingDeleteId(note.id)}
                      >
                        {messages.notesDeleteAction}
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* SECTION 2: Read-Only System Records (Formally Verified via Deduction Engine) */}
      <section
        className="notes-section notes-system-section"
        aria-labelledby="notes-system-heading"
        data-testid="notes-system-section"
      >
        <h3 id="notes-system-heading" className="notes-section-heading">
          {messages.notesSystemSectionHeading}
        </h3>
        <p className="timeline-subtitle">{messages.notesSystemSectionNote}</p>

        <div className="notes-system-grid">
          {renderSystemGroup(
            messages.notesSystemFactsHeading,
            epistemicBoard.establishedFacts,
            'is-fact',
            'notes-system-facts',
          )}
          {renderSystemGroup(
            messages.notesSystemConclusionsHeading,
            epistemicBoard.finalConclusions,
            'is-conclusion',
            'notes-system-conclusions',
          )}
          {renderSystemGroup(
            messages.notesSystemTestimoniesHeading,
            epistemicBoard.witnessTestimonies,
            'is-testimony',
            'notes-system-testimonies',
          )}
          {renderSystemGroup(
            messages.notesSystemHypothesesHeading,
            epistemicBoard.pendingHypotheses,
            'is-hypothesis',
            'notes-system-hypotheses',
          )}
        </div>
      </section>
    </main>
  );
}
