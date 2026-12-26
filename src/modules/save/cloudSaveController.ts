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
 * mid-game sign-in reconciliation, and sign-out cleanup.
 */
export function createCloudSaveController(options: CloudSaveControllerOptions) {
  const debounceMs = options.debounceMs ?? 600;
  let lastSavedRevision: number | null = null;
  let lastSavedFingerprint: string | null = null;
  let pendingSnapshot: ProgressSnapshot | null = null;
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
      return { ok: false, reason: 'error' };
    }

    const toSave = pendingSnapshot;
    const fp = snapshotFingerprint(toSave);
    if (fp === lastSavedFingerprint && lastSavedRevision !== null) {
      pendingSnapshot = null;
      return { ok: true, mode: 'cloud', revision: lastSavedRevision };
    }

    inFlight = true;
    emitStatus({ state: 'saving' });
    const outcome = await options.adapter.saveSnapshot(toSave, lastSavedRevision);
    inFlight = false;

    if (!active) {
      return { ok: false, reason: 'guest_only' };
    }

    if (outcome.ok) {
      lastSavedRevision = outcome.revision;
      lastSavedFingerprint = fp;
      pendingSnapshot = null;
      emitStatus({
        state: 'saved',
        revision: outcome.revision,
        updatedAt: outcome.updatedAt ?? toSave.updatedAt,
      });
      options.onSaveOutcome?.(outcome, 'save_upload');
      return outcome;
    }

    if (outcome.reason === 'conflict' && outcome.remoteSnapshot) {
      emitStatus({
        state: 'conflict',
        localSnapshot: toSave,
        remoteSnapshot: outcome.remoteSnapshot,
      });
      options.onSaveOutcome?.(outcome, 'save_conflict');
      return outcome;
    }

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
      active = true;
      clearTimer();
      pendingSnapshot = null;
      lastSavedRevision = null;
      lastSavedFingerprint = null;

      if (!options.adapter.isConfigured) {
        emitStatus({ state: 'error', reason: 'not_configured' });
        return { action: 'error', reason: 'not_configured' };
      }

      const loadRes = options.adapter.loadLatestResult
        ? await options.adapter.loadLatestResult(caseId)
        : {
            ok: true,
            snapshot: await options.adapter.loadLatest(caseId),
          };

      if (!active) return { action: 'error', reason: 'signed_out' };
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
        const saved = await flushNow();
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

      // If local and remote match identically, no conflict prompt is necessary.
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

      // Both local session and cloud save have distinct progress -> explicit user choice.
      lastSavedRevision = remote.revision;
      pendingSnapshot = localSnapshot;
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
      pendingSnapshot = snapshot;
      clearTimer();
      debounceTimer = setTimeout(() => {
        void flushNow();
      }, debounceMs);
    },

    flushNow,

    async resolveKeepLocal(localSnapshot: ProgressSnapshot, remoteRevision: number) {
      lastSavedRevision = remoteRevision;
      lastSavedFingerprint = null;
      pendingSnapshot = localSnapshot;
      return flushNow();
    },

    resolveRestoreRemote(remoteSnapshot: ProgressSnapshot) {
      clearTimer();
      pendingSnapshot = null;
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

    /** Clears all authenticated cloud state immediately on sign-out. */
    deactivateAndClear() {
      active = false;
      clearTimer();
      pendingSnapshot = null;
      lastSavedRevision = null;
      lastSavedFingerprint = null;
      emitStatus({ state: 'guest_session_only' });
    },
  };
}

export type CloudSaveController = ReturnType<typeof createCloudSaveController>;
