import { snapshotFingerprint } from './snapshotMapper';
import type { CloudSaveAdapter, ProgressSnapshot, SaveOutcome } from './types';

export type CloudSyncStatus =
  | { readonly state: 'idle' }
  | { readonly state: 'guest_session_only' }
  | { readonly state: 'saving' }
  | { readonly state: 'saved'; readonly revision: number; readonly updatedAt: string }
  | {
      readonly state: 'conflict';
      readonly localSnapshot: ProgressSnapshot;
      readonly remoteSnapshot: ProgressSnapshot;
    }
  | {
      readonly state: 'error';
      readonly reason:
        | 'unauthorized'
        | 'incompatible_version'
        | 'network_error'
        | 'not_configured'
        | 'error';
    };

export interface CloudSaveControllerOptions {
  readonly adapter: CloudSaveAdapter;
  readonly debounceMs?: number;
  readonly onStatusChange?: (status: CloudSyncStatus) => void;
  readonly onSaveOutcome?: (
    outcome: SaveOutcome,
    action: 'save_upload' | 'save_restore' | 'save_conflict',
  ) => void;
}

/**
 * Manages coalesced auto-save, optimistic concurrency conflict detection,
 * mid-game sign-in reconciliation, and strict session-epoch isolation.
 *
 * Concurrency & isolation invariants:
 * - Every activate/deactivate bumps `sessionEpoch`; stale in-flight requests from
 *   an earlier session/account are ALWAYS discarded and can never mutate state or
 *   corrupt another account's cloud save.
 * - Progress added while a save request is in flight is NEVER wiped when the
 *   earlier request finishes; the controller automatically chains a follow-up save.
 */
export function createCloudSaveController(options: CloudSaveControllerOptions) {
  const debounceMs = options.debounceMs ?? 600;
  let sessionEpoch = 0;
  let lastSavedRevision: number | null = null;
  let lastSavedFingerprint: string | null = null;
  let pendingSnapshot: ProgressSnapshot | null = null;
  let pendingFingerprint: string | null = null;
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  let inFlight = false;
  let active = false;
  let currentStatus: CloudSyncStatus = { state: 'guest_session_only' };

  function emitStatus(next: CloudSyncStatus) {
    currentStatus = next;
    options.onStatusChange?.(next);
  }

  function clearTimer() {
    if (debounceTimer !== null) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
  }

  async function flushNow(): Promise<SaveOutcome> {
    clearTimer();
    if (!active || !options.adapter.isConfigured) {
      return { ok: false, reason: 'guest_only' };
    }
    if (!pendingSnapshot) {
      return {
        ok: true,
        mode: 'cloud',
        revision: lastSavedRevision ?? 0,
      };
    }
    if (inFlight) {
      // Keep pendingSnapshot intact — the active request will drain it upon completion.
      return { ok: false, reason: 'error' };
    }

    const epoch = sessionEpoch;
    const toSave = pendingSnapshot;
    const fp = pendingFingerprint ?? snapshotFingerprint(toSave);
    if (fp === lastSavedFingerprint && lastSavedRevision !== null) {
      if (pendingFingerprint === fp) {
        pendingSnapshot = null;
        pendingFingerprint = null;
      }
      return { ok: true, mode: 'cloud', revision: lastSavedRevision };
    }

    inFlight = true;
    emitStatus({ state: 'saving' });
    let outcome: SaveOutcome;
    try {
      outcome = await options.adapter.saveSnapshot(toSave, lastSavedRevision);
    } catch {
      outcome = { ok: false, reason: 'network_error' };
    }

    // Discard stale completion if user signed out or switched accounts mid-request.
    if (epoch !== sessionEpoch || !active) {
      return { ok: false, reason: 'guest_only' };
    }
    inFlight = false;

    if (outcome.ok) {
      lastSavedRevision = outcome.revision;
      lastSavedFingerprint = fp;
      // CRITICAL: Only clear pendingSnapshot if NO newer progress arrived during flight!
      const hasNewerPending =
        pendingSnapshot !== null &&
        (pendingFingerprint ?? snapshotFingerprint(pendingSnapshot)) !== fp;
      if (!hasNewerPending) {
        pendingSnapshot = null;
        pendingFingerprint = null;
        emitStatus({
          state: 'saved',
          revision: outcome.revision,
          updatedAt: outcome.updatedAt ?? toSave.updatedAt,
        });
      }
      options.onSaveOutcome?.(outcome, 'save_upload');
      if (hasNewerPending) {
        // Immediately drain the newer snapshot with the updated revision.
        return flushNow();
      }
      return outcome;
    }

    if (outcome.reason === 'conflict' && outcome.remoteSnapshot) {
      // Keep the latest local snapshot (newer pending if arrived during flight).
      const latestLocal = pendingSnapshot ?? toSave;
      emitStatus({
        state: 'conflict',
        localSnapshot: latestLocal,
        remoteSnapshot: outcome.remoteSnapshot,
      });
      options.onSaveOutcome?.(outcome, 'save_conflict');
      return outcome;
    }

    // Preserve pendingSnapshot so explicit retry or next progress flush never loses work.
    emitStatus({
      state: 'error',
      reason:
        outcome.reason === 'guest_only' || outcome.reason === 'conflict'
          ? 'error'
          : outcome.reason,
    });
    options.onSaveOutcome?.(outcome, 'save_upload');
    return outcome;
  }

  return {
    getStatus: () => currentStatus,
    getRevision: () => lastSavedRevision,
    hasPendingSave: () => pendingSnapshot !== null,

    /** Called immediately after successful Aeris sign-in or registration. */
    async activateForAuthenticatedUser(
      caseId: string,
      localSnapshot: ProgressSnapshot,
      hasLocalProgress: boolean,
    ): Promise<
      | { readonly action: 'uploaded'; readonly revision: number }
      | { readonly action: 'restored_remote'; readonly snapshot: ProgressSnapshot }
      | {
          readonly action: 'conflict';
          readonly localSnapshot: ProgressSnapshot;
          readonly remoteSnapshot: ProgressSnapshot;
        }
      | { readonly action: 'empty' }
      | { readonly action: 'error'; readonly reason: string }
    > {
      const epoch = ++sessionEpoch;
      active = true;
      inFlight = false;
      clearTimer();
      pendingSnapshot = null;
      pendingFingerprint = null;
      lastSavedRevision = null;
      lastSavedFingerprint = null;

      if (!options.adapter.isConfigured) {
        emitStatus({ state: 'error', reason: 'not_configured' });
        return { action: 'error', reason: 'not_configured' };
      }

      let loadRes;
      try {
        loadRes = options.adapter.loadLatestResult
          ? await options.adapter.loadLatestResult(caseId)
          : {
              ok: true,
              snapshot: await options.adapter.loadLatest(caseId),
            };
      } catch {
        loadRes = { ok: false, snapshot: null, reason: 'network_error' as const };
      }

      // Discard stale load if user signed out or switched accounts while loading.
      if (epoch !== sessionEpoch || !active) {
        return { action: 'error', reason: 'signed_out' };
      }
      if (!loadRes.ok) {
        emitStatus({ state: 'error', reason: loadRes.reason ?? 'error' });
        return { action: 'error', reason: loadRes.reason ?? 'error' };
      }

      const remote = loadRes.snapshot;
      if (!remote) {
        if (!hasLocalProgress) {
          emitStatus({ state: 'idle' });
          return { action: 'empty' };
        }
        pendingSnapshot = localSnapshot;
        pendingFingerprint = snapshotFingerprint(localSnapshot);
        const saved = await flushNow();
        if (epoch !== sessionEpoch || !active) {
          return { action: 'error', reason: 'signed_out' };
        }
        if (saved.ok) {
          return { action: 'uploaded', revision: saved.revision };
        }
        return { action: 'error', reason: saved.reason };
      }

      if (!hasLocalProgress) {
        lastSavedRevision = remote.revision;
        lastSavedFingerprint = snapshotFingerprint(remote);
        emitStatus({
          state: 'saved',
          revision: remote.revision,
          updatedAt: remote.updatedAt,
        });
        options.onSaveOutcome?.(
          { ok: true, mode: 'cloud', revision: remote.revision },
          'save_restore',
        );
        return { action: 'restored_remote', snapshot: remote };
      }

      if (snapshotFingerprint(localSnapshot) === snapshotFingerprint(remote)) {
        lastSavedRevision = remote.revision;
        lastSavedFingerprint = snapshotFingerprint(remote);
        emitStatus({
          state: 'saved',
          revision: remote.revision,
          updatedAt: remote.updatedAt,
        });
        return { action: 'restored_remote', snapshot: remote };
      }

      // Divergent local & remote progress -> explicit manual choice, never silent overwrite.
      lastSavedRevision = remote.revision;
      pendingSnapshot = localSnapshot;
      pendingFingerprint = snapshotFingerprint(localSnapshot);
      emitStatus({
        state: 'conflict',
        localSnapshot,
        remoteSnapshot: remote,
      });
      options.onSaveOutcome?.(
        { ok: false, reason: 'conflict', remoteSnapshot: remote },
        'save_conflict',
      );
      return { action: 'conflict', localSnapshot, remoteSnapshot: remote };
    },

    scheduleSave(snapshot: ProgressSnapshot) {
      if (!active || !options.adapter.isConfigured) return;
      if (currentStatus.state === 'conflict') return;
      const fp = snapshotFingerprint(snapshot);
      if (fp === lastSavedFingerprint && lastSavedRevision !== null && !inFlight) {
        return;
      }
      pendingSnapshot = snapshot;
      pendingFingerprint = fp;
      if (inFlight) {
        // Active request will immediately drain `pendingSnapshot` on success.
        return;
      }
      clearTimer();
      debounceTimer = setTimeout(() => {
        void flushNow();
      }, debounceMs);
    },

    flushNow,

    async resolveKeepLocal(localSnapshot: ProgressSnapshot, remoteRevision: number) {
      if (!active) return { ok: false as const, reason: 'guest_only' as const };
      lastSavedRevision = remoteRevision;
      lastSavedFingerprint = null;
      pendingSnapshot = localSnapshot;
      pendingFingerprint = snapshotFingerprint(localSnapshot);
      return flushNow();
    },

    resolveRestoreRemote(remoteSnapshot: ProgressSnapshot) {
      if (!active) return;
      clearTimer();
      pendingSnapshot = null;
      pendingFingerprint = null;
      lastSavedRevision = remoteSnapshot.revision;
      lastSavedFingerprint = snapshotFingerprint(remoteSnapshot);
      emitStatus({
        state: 'saved',
        revision: remoteSnapshot.revision,
        updatedAt: remoteSnapshot.updatedAt,
      });
      options.onSaveOutcome?.(
        { ok: true, mode: 'cloud', revision: remoteSnapshot.revision },
        'save_restore',
      );
    },

    /** Invalidates epoch & clears all authenticated cloud state immediately on sign-out. */
    deactivateAndClear() {
      sessionEpoch += 1;
      active = false;
      inFlight = false;
      clearTimer();
      pendingSnapshot = null;
      pendingFingerprint = null;
      lastSavedRevision = null;
      lastSavedFingerprint = null;
      emitStatus({ state: 'guest_session_only' });
    },
  };
}

export type CloudSaveController = ReturnType<typeof createCloudSaveController>;
