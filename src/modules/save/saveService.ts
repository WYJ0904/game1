import type { CloudSaveAdapter, ProgressSnapshot, SaveOutcome } from './types';

/**
 * Ephemeral in-memory guest snapshot store.
 * Intentionally avoids persistent localStorage so guest progress follows
 * the frozen product policy (session-only; cloud persistence requires Aeris sign-in).
 */
export function createMemoryGuestStore() {
  let current: ProgressSnapshot | null = null;
  return {
    read(): ProgressSnapshot | null {
      return current;
    },
    write(snapshot: ProgressSnapshot): SaveOutcome {
      current = snapshot;
      return { ok: true, mode: 'memory', revision: snapshot.revision };
    },
    clear(): void {
      current = null;
    },
  };
}

/**
 * Task 01 unconfigured cloud save adapter stub (implemented in Task 16).
 */
export function createCloudSaveStub(): CloudSaveAdapter {
  return {
    isConfigured: false,
    async loadLatest(_caseId: string) {
      return null;
    },
    async saveSnapshot(_snapshot: ProgressSnapshot) {
      return { ok: false, reason: 'not_configured' };
    },
  };
}
