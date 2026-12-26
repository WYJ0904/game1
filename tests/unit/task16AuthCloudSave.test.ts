import { describe, expect, it, vi } from 'vitest';
import { CASE_001_CONTENT_PACK } from '@/content';
import { evaluateCaseTriggerCitations } from '@/content/engine';
import {
  createCloudSaveController,
  createHttpCloudSaveAdapter,
  snapshotToWorkbenchState,
  workbenchStateToSnapshot,
} from '@/modules/save';
import { createInitialWorkbenchState } from '@/modules/workbench';
// @ts-expect-error ESM Pages Functions module tested directly
import { handleGameApiRequest } from '../../functions/_lib/handlers.mjs';
// @ts-expect-error ESM Pages Functions module tested directly
import { hmacBase64Url } from '../../functions/_lib/crypto.mjs';

/** Minimal deterministic in-memory D1 fake supporting the exact queries in handlers.mjs. */
function createFakeD1() {
  const sessions = new Map<string, Record<string, unknown>>();
  const saves = new Map<string, Record<string, unknown>>();
  const telemetryEvents: Record<string, unknown>[] = [];
  const telemetryDedupe = new Set<string>();
  let seq = 1;

  return {
    sessions,
    saves,
    telemetryEvents,
    prepare(sql: string) {
      const normalized = sql.replace(/\s+/g, ' ').trim();
      return {
        args: [] as unknown[],
        bind(...args: unknown[]) {
          this.args = args;
          return this;
        },
        async first() {
          if (normalized.includes('FROM game_sessions WHERE token_hash = ?1')) {
            return sessions.get(String(this.args[0])) ?? null;
          }
          if (
            normalized.includes('FROM game_saves WHERE account_id = ?1 AND case_id = ?2')
          ) {
            return saves.get(`${this.args[0]}::${this.args[1]}`) ?? null;
          }
          return null;
        },
        async all() {
          if (normalized.includes('FROM telemetry_events')) {
            return { results: [...telemetryEvents] };
          }
          return { results: [] };
        },
        async run() {
          if (normalized.startsWith('INSERT INTO game_sessions')) {
            const [
              token_hash,
              account_id,
              display_hint,
              aeris_grant,
              auth_kind,
              created_at,
              expires_at,
            ] = this.args;
            sessions.set(String(token_hash), {
              token_hash,
              account_id,
              display_hint,
              aeris_grant,
              auth_kind,
              created_at,
              expires_at,
              revoked_at: null,
            });
            return { meta: { changes: 1 } };
          }
          if (normalized.startsWith('UPDATE game_sessions SET revoked_at')) {
            const [revoked_at, token_hash] = this.args;
            const row = sessions.get(String(token_hash));
            if (!row) return { meta: { changes: 0 } };
            row.revoked_at = revoked_at;
            return { meta: { changes: 1 } };
          }
          if (normalized.startsWith('INSERT OR IGNORE INTO game_saves')) {
            const [
              account_id,
              case_id,
              content_version,
              locale,
              stage,
              unlocked_evidence_ids_json,
              resolved_trigger_ids_json,
              hint_level_by_stage_json,
              ending_id,
              updated_at,
            ] = this.args;
            const key = `${account_id}::${case_id}`;
            if (saves.has(key)) return { meta: { changes: 0 } };
            saves.set(key, {
              account_id,
              case_id,
              content_version,
              locale,
              stage,
              unlocked_evidence_ids_json,
              resolved_trigger_ids_json,
              hint_level_by_stage_json,
              ending_id,
              revision: 1,
              updated_at,
            });
            return { meta: { changes: 1 } };
          }
          if (normalized.startsWith('UPDATE game_saves')) {
            const [
              content_version,
              locale,
              stage,
              unlocked_evidence_ids_json,
              resolved_trigger_ids_json,
              hint_level_by_stage_json,
              ending_id,
              revision,
              updated_at,
              account_id,
              case_id,
              expected_rev,
            ] = this.args;
            const key = `${account_id}::${case_id}`;
            const row = saves.get(key);
            if (!row || Number(row.revision) !== Number(expected_rev)) {
              return { meta: { changes: 0 } };
            }
            saves.set(key, {
              account_id,
              case_id,
              content_version,
              locale,
              stage,
              unlocked_evidence_ids_json,
              resolved_trigger_ids_json,
              hint_level_by_stage_json,
              ending_id,
              revision,
              updated_at,
            });
            return { meta: { changes: 1 } };
          }
          if (normalized.startsWith('DELETE FROM game_saves')) {
            const key = `${this.args[0]}::${this.args[1]}`;
            const existed = saves.delete(key);
            return { meta: { changes: existed ? 1 : 0 } };
          }
          if (normalized.startsWith('INSERT OR IGNORE INTO telemetry_dedupe')) {
            const key = String(this.args[0]);
            if (telemetryDedupe.has(key)) return { meta: { changes: 0 } };
            telemetryDedupe.add(key);
            return { meta: { changes: 1 } };
          }
          if (normalized.startsWith('INSERT INTO telemetry_events')) {
            const [
              event_name,
              occurred_at,
              session_key,
              stage_code,
              rule_code,
              ending_code,
              outcome,
              auth_kind,
              action_kind,
              hint_tier,
              elapsed_ms,
              is_test,
            ] = this.args;
            telemetryEvents.push({
              id: seq++,
              event_name,
              occurred_at,
              session_key,
              stage_code,
              rule_code,
              ending_code,
              outcome,
              auth_kind,
              action_kind,
              hint_tier,
              elapsed_ms,
              is_test,
            });
            return { meta: { changes: 1 } };
          }
          return { meta: { changes: 0 } };
        },
      };
    },
  };
}

function makeEnv(db: ReturnType<typeof createFakeD1>) {
  return {
    DB: db,
    AERIS_GAME_SSO_ENABLED: 'true',
    AERIS_GAME_SSO_ISSUER: 'https://thewyj.uk',
    GAME_APP_ORIGIN: 'https://game.thewyj.uk',
    AERIS_GAME_SSO_CLIENT_ID: 'game-test-client',
    AERIS_GAME_SSO_CLIENT_SECRET: 'test-secret-key-0123456789abcdef0123456789',
    TELEMETRY_REPORT_TOKEN: 'report-token-0123456789abcdef0123456789',
  };
}

function extractCookiePair(res: Response): string {
  const header = res.headers.get('Set-Cookie') ?? '';
  return header.split(';')[0] ?? '';
}

function makeMockAerisFetch(env: ReturnType<typeof makeEnv>) {
  const accounts: Record<string, { id: string; password: string; hint: string }> = {
    alice: { id: 'acc-alice', password: 'password-alice', hint: 'Alice' },
    bob: { id: 'acc-bob', password: 'password-bob', hint: 'Bob' },
  };
  const revokedGrants = new Set<string>();

  return vi.fn(async (url: string, init: RequestInit) => {
    expect(url).toBe('https://thewyj.uk/api/internal/game-identity/v1');
    const headers = init.headers as Record<string, string>;
    const rawBody = String(init.body ?? '');
    const msg = [
      'game-native-v1',
      env.AERIS_GAME_SSO_ISSUER,
      env.GAME_APP_ORIGIN,
      headers['X-Game-Client'],
      headers['X-Game-Time'],
      headers['X-Game-Nonce'],
      rawBody,
    ].join('\n');
    const expectedProof = await hmacBase64Url(env.AERIS_GAME_SSO_CLIENT_SECRET, msg);
    expect(headers['X-Game-Proof']).toBe(expectedProof);

    const parsed = JSON.parse(rawBody) as {
      op: string;
      input: Record<string, unknown>;
      grant?: string;
    };
    if (parsed.op === 'login') {
      const user = accounts[String(parsed.input.username)];
      if (!user || user.password !== String(parsed.input.secret)) {
        return Response.json({ error: 'invalid_credentials' }, { status: 401 });
      }
      return Response.json({
        accountId: user.id,
        displayHint: user.hint,
        grant: `grant_${user.id}`,
      });
    }
    if (parsed.op === 'register') {
      const u = String(parsed.input.username);
      if (accounts[u]) return Response.json({ error: 'username_taken' }, { status: 409 });
      accounts[u] = { id: `acc-${u}`, password: String(parsed.input.secret), hint: u };
      return Response.json({
        accountId: `acc-${u}`,
        displayHint: u,
        grant: `grant_acc-${u}`,
      });
    }
    if (parsed.op === 'introspect') {
      return Response.json({
        active: !revokedGrants.has(String(parsed.grant)),
      });
    }
    if (parsed.op === 'revoke') {
      if (parsed.grant) revokedGrants.add(parsed.grant);
      return Response.json({ ok: true });
    }
    return Response.json({ error: 'unknown_op' }, { status: 400 });
  });
}

describe('Task 16 — BFF Auth, Account Isolation, Security & Optimistic Concurrency', () => {
  it('fails closed in unconfigured mode without crashing', async () => {
    const db = createFakeD1();
    const res = await handleGameApiRequest({
      request: new Request('https://game.thewyj.uk/api/auth/session'),
      env: { DB: db },
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'unconfigured' });

    const signInRes = await handleGameApiRequest({
      request: new Request('https://game.thewyj.uk/api/auth/sign-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'https://game.thewyj.uk' },
        body: JSON.stringify({ username: 'alice', password: 'password-alice' }),
      }),
      env: { DB: db },
    });
    expect(signInRes.status).toBe(503);
  });

  it('enforces HttpOnly cookies, two-account isolation, forged user_id rejection, 409 conflicts, 422 version guard, and sign-out revocation', async () => {
    const db = createFakeD1();
    const env = makeEnv(db);
    const mockFetch = makeMockAerisFetch(env);
    const call = (path: string, init: RequestInit = {}) =>
      handleGameApiRequest(
        { request: new Request(`https://game.thewyj.uk${path}`, init), env },
        { fetchImpl: mockFetch },
      );

    // 1. CSRF rejection
    const csrfRes = await call('/api/auth/sign-in', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' },
      body: JSON.stringify({ username: 'alice', password: 'password-alice' }),
    });
    expect(csrfRes.status).toBe(403);

    // 2. Alice signs in -> HttpOnly, Secure, SameSite=Lax cookie; NO token in JSON body
    const aliceLogin = await call('/api/auth/sign-in', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://game.thewyj.uk' },
      body: JSON.stringify({ username: 'alice', password: 'password-alice' }),
    });
    expect(aliceLogin.status).toBe(200);
    const setCookie = aliceLogin.headers.get('Set-Cookie') ?? '';
    expect(setCookie).toContain('__Host-cf_game_session=');
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('Secure');
    expect(setCookie).toContain('SameSite=Lax');
    expect(aliceLogin.headers.get('Cache-Control')).toBe('no-store');
    const aliceJson = await aliceLogin.json();
    expect(aliceJson.authKind).toBe('existing_login');
    expect(aliceJson.token).toBeUndefined();
    expect(aliceJson.accountId).toBeUndefined();
    const aliceCookie = extractCookiePair(aliceLogin);

    // 3. Alice saves initial progress
    const baseSave = {
      caseId: 'case-001-final-command',
      contentVersion: '1.0.0',
      locale: 'zh-CN',
      stage: 'S2',
      unlockedEvidenceIds: ['E01-A', 'E03-A'],
      resolvedTriggerIds: ['T01'],
      hintLevelByStage: { S1: 1 },
      endingId: null,
      expectedRevision: null,
    };
    const save1 = await call('/api/saves/case-001-final-command', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://game.thewyj.uk',
        Cookie: aliceCookie,
      },
      body: JSON.stringify(baseSave),
    });
    expect(save1.status).toBe(201);
    expect((await save1.json()).revision).toBe(1);

    // 4. Forged accountId rejected strictly
    const forgedPut = await call('/api/saves/case-001-final-command', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://game.thewyj.uk',
        Cookie: aliceCookie,
      },
      body: JSON.stringify({ ...baseSave, accountId: 'acc-bob' }),
    });
    expect(forgedPut.status).toBe(400);

    // 5. Bob signs in -> isolated from Alice even with spoofed ?user_id=acc-alice
    const bobLogin = await call('/api/auth/sign-in', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://game.thewyj.uk' },
      body: JSON.stringify({ username: 'bob', password: 'password-bob' }),
    });
    const bobCookie = extractCookiePair(bobLogin);
    const bobRead = await call('/api/saves/case-001-final-command?user_id=acc-alice', {
      method: 'GET',
      headers: { Cookie: bobCookie },
    });
    expect(bobRead.status).toBe(200);
    expect((await bobRead.json()).snapshot).toBeNull();

    // 6. Concurrent stale save returns 409 with authoritative remoteSnapshot
    const conflictRes = await call('/api/saves/case-001-final-command', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://game.thewyj.uk',
        Cookie: aliceCookie,
      },
      body: JSON.stringify({ ...baseSave, stage: 'S3', expectedRevision: 0 }),
    });
    expect(conflictRes.status).toBe(409);
    const conflictBody = await conflictRes.json();
    expect(conflictBody.error).toBe('conflict');
    expect(conflictBody.remoteSnapshot.revision).toBe(1);

    // 7. Incompatible version returns 422 and preserves remote save
    const badVerRes = await call('/api/saves/case-001-final-command', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://game.thewyj.uk',
        Cookie: aliceCookie,
      },
      body: JSON.stringify({ ...baseSave, contentVersion: '9.9.9', expectedRevision: 1 }),
    });
    expect(badVerRes.status).toBe(422);
    const stillThere = await call('/api/saves/case-001-final-command', {
      method: 'GET',
      headers: { Cookie: aliceCookie },
    });
    expect((await stillThere.json()).snapshot.stage).toBe('S2');

    // 8. Sign-out revokes session so subsequent read returns 401
    const signOutRes = await call('/api/auth/sign-out', {
      method: 'POST',
      headers: { Origin: 'https://game.thewyj.uk', Cookie: aliceCookie },
    });
    expect(signOutRes.status).toBe(200);
    const afterSignOut = await call('/api/saves/case-001-final-command', {
      method: 'GET',
      headers: { Cookie: aliceCookie },
    });
    expect(afterSignOut.status).toBe(401);
  });
});

describe('Task 16 — Snapshot Mapper & CloudSaveController', () => {
  it('maps live workbench state cleanly into minimized snapshot and restores accurately', () => {
    const base = createInitialWorkbenchState(CASE_001_CONTENT_PACK);
    const step = evaluateCaseTriggerCitations(CASE_001_CONTENT_PACK, base.progress, [
      { itemId: 'E03-A', versionId: 'v1' },
      { itemId: 'E03-B', versionId: 'v1' },
    ]);
    expect(step.result.status).toBe('matched');
    const progressed = createInitialWorkbenchState(CASE_001_CONTENT_PACK, step.nextState);
    const snap = workbenchStateToSnapshot(CASE_001_CONTENT_PACK, progressed, 'en-US', 3);

    expect(snap.caseId).toBe('case-001-final-command');
    expect(snap.resolvedTriggerIds).toContain('T01');
    expect(JSON.stringify(snap)).not.toContain('password');

    const restored = snapshotToWorkbenchState(CASE_001_CONTENT_PACK, snap);
    expect(restored.progress.resolvedTriggerIds).toContain('T01');
  });

  it('detects mid-game login conflict without silent overwrite and clears state on sign-out', async () => {
    const base = createInitialWorkbenchState(CASE_001_CONTENT_PACK);
    const localSnap = {
      ...workbenchStateToSnapshot(CASE_001_CONTENT_PACK, base, 'zh-CN', 0),
      stage: 'S2' as const,
      resolvedTriggerIds: ['T01'],
    };
    const remoteSnap = {
      ...localSnap,
      stage: 'S4' as const,
      resolvedTriggerIds: ['T01', 'T02', 'T06'],
      revision: 4,
    };

    const adapter = createHttpCloudSaveAdapter({
      fetchImpl: vi.fn(async () =>
        Response.json({ ok: true, snapshot: remoteSnap }),
      ) as unknown as typeof fetch,
    });
    const controller = createCloudSaveController({ adapter, debounceMs: 5 });

    const res = await controller.activateForAuthenticatedUser(
      'case-001-final-command',
      localSnap,
      true,
    );
    expect(res.action).toBe('conflict');
    expect(controller.getStatus().state).toBe('conflict');

    controller.deactivateAndClear();
    expect(controller.getStatus().state).toBe('guest_session_only');
    expect(controller.getRevision()).toBeNull();
  });
});
