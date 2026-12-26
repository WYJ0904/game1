import type {
  CloudSaveAdapter,
  LoadSaveResult,
  ProgressSnapshot,
  SaveOutcome,
} from './types';

function isValidSnapshot(value: unknown): value is ProgressSnapshot {
  if (!value || typeof value !== 'object') return false;
  const r = value as Record<string, unknown>;
  return (
    typeof r.caseId === 'string' &&
    typeof r.contentVersion === 'string' &&
    (r.locale === 'zh-CN' || r.locale === 'en-US') &&
    typeof r.stage === 'string' &&
    Array.isArray(r.unlockedEvidenceIds) &&
    Array.isArray(r.resolvedTriggerIds) &&
    typeof r.hintLevelByStage === 'object' &&
    r.hintLevelByStage !== null &&
    typeof r.revision === 'number' &&
    typeof r.updatedAt === 'string'
  );
}

export interface HttpCloudSaveOptions {
  readonly baseUrl?: string;
  readonly fetchImpl?: typeof fetch;
}

/**
 * Same-origin BFF client for versioned per-account cloud saves (Task 16).
 * - Relies strictly on HttpOnly session cookies (credentials: 'same-origin').
 * - NEVER passes user_id or account tokens from the client.
 * - Preserves remote cloud records on 409 conflicts or 422 version mismatches.
 */
export function createHttpCloudSaveAdapter(
  options: HttpCloudSaveOptions = {},
): CloudSaveAdapter {
  const baseUrl = (options.baseUrl ?? '').replace(/\/+$/, '');
  const fetchImpl = options.fetchImpl ?? globalThis.fetch.bind(globalThis);

  async function loadLatestResult(caseId: string): Promise<LoadSaveResult> {
    try {
      const response = await fetchImpl(
        `${baseUrl}/api/saves/${encodeURIComponent(caseId)}`,
        {
          method: 'GET',
          credentials: 'same-origin',
          cache: 'no-store',
        },
      );
      if (response.status === 401) {
        return { ok: false, snapshot: null, reason: 'unauthorized' };
      }
      if (response.status === 503) {
        return { ok: false, snapshot: null, reason: 'not_configured' };
      }
      if (!response.ok) {
        return { ok: false, snapshot: null, reason: 'error' };
      }
      const data = (await response.json().catch(() => null)) as Record<
        string,
        unknown
      > | null;
      if (!data || data.snapshot === null) {
        return { ok: true, snapshot: null };
      }
      if (!isValidSnapshot(data.snapshot)) {
        return { ok: false, snapshot: null, reason: 'incompatible_version' };
      }
      return { ok: true, snapshot: data.snapshot };
    } catch {
      return { ok: false, snapshot: null, reason: 'network_error' };
    }
  }

  return {
    isConfigured: true,
    loadLatestResult,
    async loadLatest(caseId: string): Promise<ProgressSnapshot | null> {
      const res = await loadLatestResult(caseId);
      return res.ok ? res.snapshot : null;
    },
    async saveSnapshot(
      snapshot: ProgressSnapshot,
      expectedRevision: number | null = snapshot.revision > 0 ? snapshot.revision : null,
    ): Promise<SaveOutcome> {
      try {
        const response = await fetchImpl(
          `${baseUrl}/api/saves/${encodeURIComponent(snapshot.caseId)}`,
          {
            method: 'PUT',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              caseId: snapshot.caseId,
              contentVersion: snapshot.contentVersion,
              locale: snapshot.locale,
              stage: snapshot.stage,
              unlockedEvidenceIds: snapshot.unlockedEvidenceIds,
              resolvedTriggerIds: snapshot.resolvedTriggerIds,
              hintLevelByStage: snapshot.hintLevelByStage,
              endingId: snapshot.endingId,
              expectedRevision,
              updatedAt: snapshot.updatedAt,
            }),
          },
        );
        const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
        if (response.status === 401) {
          return { ok: false, reason: 'unauthorized' };
        }
        if (response.status === 503) {
          return { ok: false, reason: 'not_configured' };
        }
        if (response.status === 422) {
          return { ok: false, reason: 'incompatible_version' };
        }
        if (response.status === 409) {
          return {
            ok: false,
            reason: 'conflict',
            remoteSnapshot: isValidSnapshot(data.remoteSnapshot)
              ? data.remoteSnapshot
              : undefined,
          };
        }
        if (!response.ok) {
          return { ok: false, reason: 'error' };
        }
        return {
          ok: true,
          mode: 'cloud',
          revision: typeof data.revision === 'number' ? data.revision : 1,
          updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : undefined,
        };
      } catch {
        return { ok: false, reason: 'network_error' };
      }
    },
    async deleteSave(caseId: string): Promise<{ readonly ok: boolean }> {
      try {
        const response = await fetchImpl(
          `${baseUrl}/api/saves/${encodeURIComponent(caseId)}`,
          {
            method: 'DELETE',
            credentials: 'same-origin',
          },
        );
        return { ok: response.ok };
      } catch {
        return { ok: false };
      }
    },
  };
}
