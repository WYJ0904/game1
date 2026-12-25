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
  type NotesFilterState,
} from '@/modules/workbench';

export interface NotesPanelProps {
  readonly pack: CaseContentPack;
  readonly progress: CaseProgressState;
  readonly notesState: DeductionNotesState;
  readonly epistemicBoard: EpistemicBoardView;
  readonly onAddNote: (input: DeductionNoteInput) => void;
  readonly onUpdateNote: (noteId: string, input: DeductionNoteInput) => void;
  readonly onDeleteNote: (noteId: string) => void;
  readonly onUpdateFilters: (patch: Partial<NotesFilterState>) => void;
  readonly onResetFilters: () => void;
  readonly onStartEditing: (noteId: string | null) => void;
  readonly onOpenEvidenceVersion: (citation: EvidenceCitation) => void;
  readonly onOpenTimelineEvent: (eventId: TimelineEventId) => void;
  readonly onOpenRelationshipGraph: (characterIds: readonly CharacterId[]) => void;
  readonly onBackToEvidence: () => void;
  readonly onOpenCharacters: () => void;
  readonly onOpenReport: () => void;
  /** Optional one-shot prefill trigger when navigating from Character or Timeline. */
  readonly initialDraftPreset?: {
    readonly kind?: DeductionNoteKind;
    readonly characterIds?: readonly CharacterId[];
    readonly timelineEventIds?: readonly TimelineEventId[];
    readonly key: number;
  } | null;
  readonly onConsumePreset?: () => void;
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
  onAddNote,
  onUpdateNote,
  onDeleteNote,
  onUpdateFilters,
  onResetFilters,
  onStartEditing,
  onOpenEvidenceVersion,
  onOpenTimelineEvent,
  onOpenRelationshipGraph,
  onBackToEvidence,
  onOpenCharacters,
  onOpenReport,
  initialDraftPreset,
  onConsumePreset,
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

  // Composer state (local UI only — never uploads or invokes AI)
  const [composerOpen, setComposerOpen] = useState(
    () => initialDraftPreset !== null && initialDraftPreset !== undefined,
  );
  const [draftTitle, setDraftTitle] = useState('');
  const [draftBody, setDraftBody] = useState('');
  const [draftKind, setDraftKind] = useState<DeductionNoteKind>(
    () => initialDraftPreset?.kind ?? 'hypothesis',
  );
  const [draftCitations, setDraftCitations] = useState<readonly EvidenceCitation[]>([]);
  const [draftCharacterIds, setDraftCharacterIds] = useState<readonly CharacterId[]>(
    () => initialDraftPreset?.characterIds ?? [],
  );
  const [draftTimelineIds, setDraftTimelineIds] = useState<readonly TimelineEventId[]>(
    () => initialDraftPreset?.timelineEventIds ?? [],
  );
  const [selectedCitationItemId, setSelectedCitationItemId] = useState<EvidenceItemId>(
    () => visibleItems[0]?.id ?? '',
  );
  const [selectedCitationVersionId, setSelectedCitationVersionId] =
    useState<EvidenceVersionId>(() => visibleItems[0]?.versions[0]?.versionId ?? '');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [consumedPresetKey, setConsumedPresetKey] = useState<number | null>(() =>
    initialDraftPreset ? initialDraftPreset.key : null,
  );

  // Apply new preset safely during render if key changed
  if (initialDraftPreset && initialDraftPreset.key !== consumedPresetKey) {
    setConsumedPresetKey(initialDraftPreset.key);
    onStartEditing(null);
    setComposerOpen(true);
    setDraftTitle('');
    setDraftBody('');
    setDraftKind(initialDraftPreset.kind ?? 'hypothesis');
    setDraftCitations([]);
    setDraftCharacterIds(initialDraftPreset.characterIds ?? []);
    setDraftTimelineIds(initialDraftPreset.timelineEventIds ?? []);
    if (onConsumePreset) onConsumePreset();
  }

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

  const openNewComposer = () => {
    onStartEditing(null);
    setDraftTitle('');
    setDraftBody('');
    setDraftKind('hypothesis');
    setDraftCitations([]);
    setDraftCharacterIds([]);
    setDraftTimelineIds([]);
    setComposerOpen(true);
  };

  const openEditComposer = (note: DeductionNote) => {
    onStartEditing(note.id);
    setDraftTitle(note.title);
    setDraftBody(note.body);
    setDraftKind(note.kind);
    setDraftCitations(note.citations);
    setDraftCharacterIds(note.characterIds);
    setDraftTimelineIds(note.timelineEventIds);
    setComposerOpen(true);
  };

  const handleCloseComposer = () => {
    setComposerOpen(false);
    onStartEditing(null);
  };

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    if (!draftTitle.trim() && !draftBody.trim()) return;
    const payload: DeductionNoteInput = {
      title: draftTitle,
      body: draftBody,
      kind: draftKind,
      citations: draftCitations,
      characterIds: draftCharacterIds,
      timelineEventIds: draftTimelineIds,
    };
    if (notesState.editingNoteId) {
      onUpdateNote(notesState.editingNoteId, payload);
    } else {
      onAddNote(payload);
    }
    setComposerOpen(false);
    setDraftTitle('');
    setDraftBody('');
    setDraftCitations([]);
    setDraftCharacterIds([]);
    setDraftTimelineIds([]);
  };

  const handleAddDraftCitation = () => {
    if (!effectiveCitationItem || !effectiveCitationVersionId) return;
    const key = versionKey(effectiveCitationItem.id, effectiveCitationVersionId);
    if (draftCitations.some((c) => versionKey(c.itemId, c.versionId) === key)) return;
    setDraftCitations((prev) => [
      ...prev,
      { itemId: effectiveCitationItem.id, versionId: effectiveCitationVersionId },
    ]);
  };

  const toggleCharacterLink = (charId: CharacterId) => {
    setDraftCharacterIds((prev) =>
      prev.includes(charId) ? prev.filter((id) => id !== charId) : [...prev, charId],
    );
  };

  const toggleTimelineLink = (eventId: TimelineEventId) => {
    setDraftTimelineIds((prev) =>
      prev.includes(eventId) ? prev.filter((id) => id !== eventId) : [...prev, eventId],
    );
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
          {!composerOpen ? (
            <button
              type="button"
              className="btn-cta notes-new-cta"
              data-testid="notes-new-btn"
              onClick={openNewComposer}
            >
              {messages.notesNewAction}
            </button>
          ) : null}
        </div>

        {composerOpen ? (
          <form
            className="notes-composer"
            data-testid="notes-composer-form"
            onSubmit={handleSave}
          >
            <h4 className="reader-sub-heading">
              {notesState.editingNoteId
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
                  value={draftTitle}
                  placeholder={messages.notesTitlePlaceholder}
                  onChange={(e) => setDraftTitle(e.target.value)}
                />
              </label>

              <label className="timeline-filter-field">
                <span className="timeline-filter-label">{messages.notesKindLabel}</span>
                <select
                  className="timeline-select"
                  data-testid="notes-input-kind"
                  value={draftKind}
                  onChange={(e) => setDraftKind(e.target.value as DeductionNoteKind)}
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

            {draftKind === 'relationship_hypothesis' ? (
              <p className="rel-boundary-note">{messages.notesRelHypothesisHint}</p>
            ) : null}

            <label className="timeline-filter-field">
              <span className="timeline-filter-label">{messages.notesBodyLabel}</span>
              <textarea
                className="notes-textarea"
                data-testid="notes-input-body"
                maxLength={2000}
                rows={4}
                value={draftBody}
                placeholder={messages.notesBodyPlaceholder}
                onChange={(e) => setDraftBody(e.target.value)}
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
              {draftCitations.length > 0 ? (
                <div className="notes-chip-row">
                  {draftCitations.map((cit) => (
                    <button
                      key={versionKey(cit.itemId, cit.versionId)}
                      type="button"
                      className="timeline-ref-link"
                      onClick={() =>
                        setDraftCitations((prev) =>
                          prev.filter(
                            (entry) =>
                              versionKey(entry.itemId, entry.versionId) !==
                              versionKey(cit.itemId, cit.versionId),
                          ),
                        )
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

            {/* Link known characters */}
            <div className="notes-picker-block">
              <span className="timeline-filter-label">
                {messages.notesCharactersLabel}
              </span>
              <div className="notes-chip-row">
                {knownCharacters.map((char) => {
                  const active = draftCharacterIds.includes(char.id);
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
                  const active = draftTimelineIds.includes(evt.id);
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
                disabled={!draftTitle.trim() && !draftBody.trim()}
              >
                {messages.notesSaveAction}
              </button>
              <button
                type="button"
                className="btn-text is-bright"
                data-testid="notes-cancel-btn"
                onClick={handleCloseComposer}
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
                      onClick={() => openEditComposer(note)}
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
