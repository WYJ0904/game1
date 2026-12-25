import type {
  CaseContentPack,
  CaseProgressState,
  EvidenceCitation,
  TimelineEventId,
} from '@/content';
import { versionKey } from '@/content';
import type { CharacterId } from '@/content/schema';
import { isVersionUnlocked } from './selectors';
import { projectTimelineEvents } from './timeline';
import type {
  DeductionNote,
  DeductionNoteKind,
  DeductionNotesState,
  InvestigationWorkbenchState,
  NotesFilterState,
  RelationshipHypothesisEndpoints,
} from './types';

const MAX_NOTE_TITLE_LENGTH = 120;
const MAX_NOTE_BODY_LENGTH = 2000;

export interface NoteDraftPreset {
  readonly kind?: DeductionNoteKind;
  readonly characterIds?: readonly CharacterId[];
  readonly relationshipFromId?: CharacterId;
  readonly relationshipToId?: CharacterId;
  readonly timelineEventIds?: readonly TimelineEventId[];
}

export type NotePendingDiscardAction =
  | { readonly kind: 'new' }
  | { readonly kind: 'edit'; readonly note: DeductionNote }
  | { readonly kind: 'close' }
  | { readonly kind: 'preset'; readonly preset: NoteDraftPreset };

export interface NoteComposerState {
  readonly open: boolean;
  readonly editingNoteId: string | null;
  readonly dirty: boolean;
  readonly title: string;
  readonly body: string;
  readonly kind: DeductionNoteKind;
  readonly citations: readonly EvidenceCitation[];
  readonly characterIds: readonly CharacterId[];
  readonly relationshipFromId: CharacterId | '';
  readonly relationshipToId: CharacterId | '';
  readonly timelineEventIds: readonly TimelineEventId[];
  readonly pendingDiscardAction: NotePendingDiscardAction | null;
}

export function createEmptyNoteComposerState(): NoteComposerState {
  return {
    open: false,
    editingNoteId: null,
    dirty: false,
    title: '',
    body: '',
    kind: 'hypothesis',
    citations: [],
    characterIds: [],
    relationshipFromId: '',
    relationshipToId: '',
    timelineEventIds: [],
    pendingDiscardAction: null,
  };
}

export function createComposerFromPreset(preset: NoteDraftPreset): NoteComposerState {
  const fromId = preset.relationshipFromId ?? '';
  const toId = preset.relationshipToId ?? '';
  const mergedChars = Array.from(
    new Set([
      ...(fromId ? [fromId] : []),
      ...(toId ? [toId] : []),
      ...(preset.characterIds ?? []),
    ]),
  );
  return {
    open: true,
    editingNoteId: null,
    dirty: false,
    title: '',
    body: '',
    kind: preset.kind ?? 'hypothesis',
    citations: [],
    characterIds: mergedChars,
    relationshipFromId: fromId,
    relationshipToId: toId,
    timelineEventIds: preset.timelineEventIds ? [...preset.timelineEventIds] : [],
    pendingDiscardAction: null,
  };
}

export function createComposerFromNote(note: DeductionNote): NoteComposerState {
  let fromId: CharacterId | '' = note.relationshipEndpoints?.fromCharacterId ?? '';
  let toId: CharacterId | '' = note.relationshipEndpoints?.toCharacterId ?? '';
  if (
    note.kind === 'relationship_hypothesis' &&
    !fromId &&
    !toId &&
    note.characterIds.length === 2
  ) {
    fromId = note.characterIds[0] ?? '';
    toId = note.characterIds[1] ?? '';
  }
  return {
    open: true,
    editingNoteId: note.id,
    dirty: false,
    title: note.title,
    body: note.body,
    kind: note.kind,
    citations: [...note.citations],
    characterIds: [...note.characterIds],
    relationshipFromId: fromId,
    relationshipToId: toId,
    timelineEventIds: [...note.timelineEventIds],
    pendingDiscardAction: null,
  };
}

export function createInitialNotesFilters(): NotesFilterState {
  return {
    kind: 'all',
    characterId: 'all',
    searchQuery: '',
  };
}

export function createInitialNotesState(): DeductionNotesState {
  return {
    items: [],
    sequence: 0,
    filters: createInitialNotesFilters(),
    selectedNoteId: null,
    editingNoteId: null,
  };
}

export interface DeductionNoteInput {
  readonly title: string;
  readonly body: string;
  readonly kind: DeductionNoteKind;
  readonly citations?: readonly EvidenceCitation[];
  readonly characterIds?: readonly CharacterId[];
  readonly relationshipEndpoints?: RelationshipHypothesisEndpoints | null;
  readonly timelineEventIds?: readonly TimelineEventId[];
}

function sanitizePlainText(raw: string, maxLength: number): string {
  return raw.replace(/\r\n/g, '\n').trim().slice(0, maxLength);
}

function sanitizeCitations(
  pack: CaseContentPack,
  progress: CaseProgressState,
  raw: readonly EvidenceCitation[] | undefined,
): readonly EvidenceCitation[] {
  if (!raw || raw.length === 0) return [];
  const seen = new Set<string>();
  const valid: EvidenceCitation[] = [];
  for (const cit of raw) {
    if (!cit.itemId.trim() || !cit.versionId.trim()) continue;
    if (!isVersionUnlocked(pack, progress, cit.itemId, cit.versionId)) continue;
    const key = versionKey(cit.itemId, cit.versionId);
    if (seen.has(key)) continue;
    seen.add(key);
    valid.push({ itemId: cit.itemId, versionId: cit.versionId });
  }
  return valid;
}

function sanitizeCharacterIds(
  pack: CaseContentPack,
  raw: readonly CharacterId[] | undefined,
): readonly CharacterId[] {
  if (!raw || raw.length === 0) return [];
  const knownIds = new Set(pack.characters.filter((c) => !c.isPlayer).map((c) => c.id));
  return Array.from(new Set(raw.filter((id) => knownIds.has(id))));
}

function sanitizeTimelineEventIds(
  pack: CaseContentPack,
  progress: CaseProgressState,
  raw: readonly TimelineEventId[] | undefined,
): readonly TimelineEventId[] {
  if (!raw || raw.length === 0) return [];
  const visibleIds = new Set(projectTimelineEvents(pack, progress).map((e) => e.id));
  return Array.from(new Set(raw.filter((id) => visibleIds.has(id))));
}

function sanitizeRelationshipEndpoints(
  pack: CaseContentPack,
  kind: DeductionNoteKind,
  raw: RelationshipHypothesisEndpoints | null | undefined,
): RelationshipHypothesisEndpoints | null {
  if (kind !== 'relationship_hypothesis' || !raw) return null;
  const knownIds = new Set(pack.characters.filter((c) => !c.isPlayer).map((c) => c.id));
  if (
    !knownIds.has(raw.fromCharacterId) ||
    !knownIds.has(raw.toCharacterId) ||
    raw.fromCharacterId === raw.toCharacterId
  ) {
    return null;
  }
  return {
    fromCharacterId: raw.fromCharacterId,
    toCharacterId: raw.toCharacterId,
  };
}

function mergeEndpointCharacters(
  baseCharacterIds: readonly CharacterId[],
  endpoints: RelationshipHypothesisEndpoints | null,
): readonly CharacterId[] {
  if (!endpoints) return baseCharacterIds;
  return Array.from(
    new Set([endpoints.fromCharacterId, endpoints.toCharacterId, ...baseCharacterIds]),
  );
}

/**
 * Adds a player-authored deduction note strictly in local session memory.
 * Never uploads, invokes AI, or promotes notes into verified facts.
 */
export function addDeductionNote(
  pack: CaseContentPack,
  state: InvestigationWorkbenchState,
  input: DeductionNoteInput,
): InvestigationWorkbenchState {
  const title = sanitizePlainText(input.title, MAX_NOTE_TITLE_LENGTH);
  const body = sanitizePlainText(input.body, MAX_NOTE_BODY_LENGTH);
  if (!title && !body) return state;

  const relationshipEndpoints = sanitizeRelationshipEndpoints(
    pack,
    input.kind,
    input.relationshipEndpoints,
  );
  const characterIds = mergeEndpointCharacters(
    sanitizeCharacterIds(pack, input.characterIds),
    relationshipEndpoints,
  );

  const nextSeq = state.notes.sequence + 1;
  const note: DeductionNote = {
    id: `NOTE-${nextSeq}`,
    title: title || body.slice(0, 32),
    body,
    kind: input.kind,
    citations: sanitizeCitations(pack, state.progress, input.citations),
    characterIds,
    relationshipEndpoints,
    timelineEventIds: sanitizeTimelineEventIds(
      pack,
      state.progress,
      input.timelineEventIds,
    ),
    createdAtSeq: nextSeq,
    updatedAtSeq: nextSeq,
  };

  return {
    ...state,
    notes: {
      ...state.notes,
      sequence: nextSeq,
      items: [note, ...state.notes.items],
      selectedNoteId: note.id,
      editingNoteId: null,
    },
  };
}

export function updateDeductionNote(
  pack: CaseContentPack,
  state: InvestigationWorkbenchState,
  noteId: string,
  input: DeductionNoteInput,
): InvestigationWorkbenchState {
  const exists = state.notes.items.some((n) => n.id === noteId);
  if (!exists) return state;

  const title = sanitizePlainText(input.title, MAX_NOTE_TITLE_LENGTH);
  const body = sanitizePlainText(input.body, MAX_NOTE_BODY_LENGTH);
  if (!title && !body) return state;

  const nextSeq = state.notes.sequence + 1;
  const citations = sanitizeCitations(pack, state.progress, input.citations);
  const relationshipEndpoints = sanitizeRelationshipEndpoints(
    pack,
    input.kind,
    input.relationshipEndpoints,
  );
  const characterIds = mergeEndpointCharacters(
    sanitizeCharacterIds(pack, input.characterIds),
    relationshipEndpoints,
  );
  const timelineEventIds = sanitizeTimelineEventIds(
    pack,
    state.progress,
    input.timelineEventIds,
  );

  return {
    ...state,
    notes: {
      ...state.notes,
      sequence: nextSeq,
      items: state.notes.items.map((note) =>
        note.id === noteId
          ? {
              ...note,
              title: title || body.slice(0, 32),
              body,
              kind: input.kind,
              citations,
              characterIds,
              relationshipEndpoints,
              timelineEventIds,
              updatedAtSeq: nextSeq,
            }
          : note,
      ),
      selectedNoteId: noteId,
      editingNoteId: null,
    },
  };
}

export function deleteDeductionNote(
  state: InvestigationWorkbenchState,
  noteId: string,
): InvestigationWorkbenchState {
  const nextItems = state.notes.items.filter((note) => note.id !== noteId);
  if (nextItems.length === state.notes.items.length) return state;

  const nextSelected =
    state.notes.selectedNoteId === noteId
      ? (nextItems[0]?.id ?? null)
      : state.notes.selectedNoteId;
  const nextEditing =
    state.notes.editingNoteId === noteId ? null : state.notes.editingNoteId;

  return {
    ...state,
    notes: {
      ...state.notes,
      items: nextItems,
      selectedNoteId: nextSelected,
      editingNoteId: nextEditing,
    },
  };
}

export function setNotesFilters(
  state: InvestigationWorkbenchState,
  patch: Partial<NotesFilterState>,
): InvestigationWorkbenchState {
  return {
    ...state,
    notes: {
      ...state.notes,
      filters: {
        ...state.notes.filters,
        ...patch,
      },
    },
  };
}

export function resetNotesFilters(
  state: InvestigationWorkbenchState,
): InvestigationWorkbenchState {
  return {
    ...state,
    notes: {
      ...state.notes,
      filters: createInitialNotesFilters(),
    },
  };
}

export function selectNote(
  state: InvestigationWorkbenchState,
  noteId: string | null,
): InvestigationWorkbenchState {
  return {
    ...state,
    notes: {
      ...state.notes,
      selectedNoteId: noteId,
    },
  };
}

export function startEditingNote(
  state: InvestigationWorkbenchState,
  noteId: string | null,
): InvestigationWorkbenchState {
  return {
    ...state,
    notes: {
      ...state.notes,
      editingNoteId: noteId,
    },
  };
}

/**
 * Prunes any locked citations or invisible timeline references if progress changes
 * while keeping player-authored plain-text notes intact.
 */
export function pruneNotesForProgress(
  pack: CaseContentPack,
  notes: DeductionNotesState,
  nextProgress: CaseProgressState,
): DeductionNotesState {
  if (notes.items.length === 0) return notes;
  const visibleEventIds = new Set(
    projectTimelineEvents(pack, nextProgress).map((e) => e.id),
  );
  const nextItems = notes.items.map((note) => ({
    ...note,
    citations: note.citations.filter((c) =>
      isVersionUnlocked(pack, nextProgress, c.itemId, c.versionId),
    ),
    timelineEventIds: note.timelineEventIds.filter((id) => visibleEventIds.has(id)),
  }));
  return { ...notes, items: nextItems };
}

export function filterDeductionNotes(
  notes: readonly DeductionNote[],
  filters: NotesFilterState,
  pack: CaseContentPack,
  locale: 'zh-CN' | 'en-US',
): readonly DeductionNote[] {
  const query = filters.searchQuery.trim().toLowerCase();
  const charNameById = new Map(pack.characters.map((c) => [c.id, c.name[locale]]));

  return notes.filter((note) => {
    if (filters.kind !== 'all' && note.kind !== filters.kind) return false;
    if (
      filters.characterId !== 'all' &&
      !note.characterIds.includes(filters.characterId)
    ) {
      return false;
    }
    if (query.length > 0) {
      const haystack = [
        note.title,
        note.body,
        ...note.citations.map((c) => `${c.itemId} ${c.versionId}`),
        ...note.characterIds.map((id) => charNameById.get(id) ?? id),
        ...note.timelineEventIds,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}
