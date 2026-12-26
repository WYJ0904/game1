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
// @ts-expect-error ESM Pages Functions module tested directly
import { resolveAerisConfig } from '../../functions/_lib/aeris-client.mjs';

/** Minimal deterministic in-memory D1 fake supporting migrations 0001 + 0002. */
function createFakeD1() {
  const sessions = new Map<string, Record<string, unknown>>();
  const saves = new Map<string, Record<string, unknown>>();
  const rateLimits = new Map<string, Record<string, unknown>>();
  const telemetryEvents: Record<string, unknown>[] = [];
  const telemetryDedupe = new Set<string>();
  let seq = 1;

  return {
    sessions,
    saves,
    rateLimits,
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
          if (normalized.includes('FROM rate_limits WHERE bucket_key = ?1')) {
            return rateLimits.get(String(this.args[0])) ?? null;
          }
          if (normalized.startsWith('INSERT INTO rate_limits')) {
            const key = String(this.args[0]);
            const nextExp = Number(this.args[1]);
            const now = Number(this.args[2]);
            const prev = rateLimits.get(key);
            const count =
              prev && Number(prev.expires_at) > now ? Number(prev.count) + 1 : 1;
            const expires_at =
              prev && Number(prev.expires_at) > now ? Number(prev.expires_at) : nextExp;
            const row = { bucket_key: key, count, expires_at };
            rateLimits.set(key, row);
            return row;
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
          if (normalized.startsWith('DELETE FROM rate_limits')) {
            const cutoff = Number(this.args[0]);
            for (const [k, v] of rateLimits.entries()) {
              if (Number(v.expires_at) <= cutoff) rateLimits.delete(k);
            }
            return { meta: { changes: 0 } };
          }
          if (normalized.startsWith('UPDATE rate_limits SET count = count + 1')) {
            const row = rateLimits.get(String(this.args[0]));
            if (row) row.count = Number(row.count) + 1;
            return { meta: { changes: row ? 1 : 0 } };
          }
          if (normalized.startsWith('INSERT OR REPLACE INTO rate_limits')) {
            rateLimits.set(String(this.args[0]), {
              bucket_key: this.args[0],
              count: 1,
              expires_at: this.args[1],
            });
            return { meta: { changes: 1 } };
          }
          if (normalized.startsWith('INSERT OR IGNORE INTO telemetry_dedupe')) {
            const key = String(this.args[0]);
            if (telemetryDedupe.has(key)) return { meta: { changes: 0 } };
            telemetryDedupe.add(key);
            return { meta: { changes: 1 } };
          }
          if (normalized.startsWith('DELETE FROM telemetry_dedupe')) {
            return { meta: { changes: 0 } };
          }
          if (normalized.startsWith('INSERT INTO telemetry_events')) {
            const isServer = normalized.includes("'server'");
            if (isServer) {
              const [
                event_name,
                occurred_at,
                session_key,
                outcome,
                auth_kind,
                action_kind,
                is_test,
              ] = this.args;
              telemetryEvents.push({
                id: seq++,
                event_name,
                occurred_at,
                session_key,
                stage_code: null,
                rule_code: null,
                ending_code: null,
                outcome,
                auth_kind,
                action_kind,
                hint_tier: null,
                elapsed_ms: null,
                is_test,
                event_source: 'server',
              });
            } else {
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
                event_source: 'client',
              });
            }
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
    GAME_ENV: 'production',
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
  const grants = new Map<string, { sub: string; exp: number; active: boolean }>();
  let mode: 'normal' | 'outage' | 'wrong_sub' = 'normal';

  const fn = vi.fn(async (url: string, init: RequestInit) => {
    expect(url).toBe('https://thewyj.uk/api/internal/game-identity/v1');
    expect(init.redirect).toBe('error');
    if (mode === 'outage') {
      return Response.json({ error: 'upstream_down' }, { status: 503 });
    }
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
    const futureExp = Math.floor(Date.now() / 1000) + 3600;
    if (parsed.op === 'login') {
      const user = accounts[String(parsed.input.username)];
      if (!user || user.password !== String(parsed.input.secret)) {
        return Response.json({ error: 'invalid_credentials' }, { status: 401 });
      }
      const grant = `grant_${user.id}_${Math.random().toString(36).slice(2, 12)}`;
      grants.set(grant, { sub: user.id, exp: futureExp, active: true });
      return Response.json({
        accountId: user.id,
        displayHint: user.hint,
        grant,
        exp: futureExp,
      });
    }
    if (parsed.op === 'register') {
      const u = String(parsed.input.username);
      if (accounts[u]) return Response.json({ error: 'username_taken' }, { status: 409 });
      const id = `acc-${u}`;
      accounts[u] = { id, password: String(parsed.input.secret), hint: u };
      const grant = `grant_${id}_${Math.random().toString(36).slice(2, 12)}`;
      grants.set(grant, { sub: id, exp: futureExp, active: true });
      return Response.json({ accountId: id, displayHint: u, grant, exp: futureExp });
    }
    if (parsed.op === 'introspect') {
      const rec = grants.get(String(parsed.grant));
      if (!rec || !rec.active) return Response.json({ active: false });
      return Response.json({
        active: true,
        sub: mode === 'wrong_sub' ? 'acc-impostor' : rec.sub,
        exp: rec.exp,
      });
    }
    if (parsed.op === 'revoke') {
      const rec = grants.get(String(parsed.grant));
      if (rec) rec.active = false;
      return Response.json({ revoked: true });
    }
    return Response.json({ error: 'unknown_op' }, { status: 400 });
  });

  return {
    fetch: fn,
    setMode(next: 'normal' | 'outage' | 'wrong_sub') {
      mode = next;
    },
  };
}

describe('Task 16 — Fail-Closed Auth, Subject Binding, Outage Preservation & Isolation', () => {
  it('enforces HTTPS-only outside localhost and fails closed when unconfigured', async () => {
    expect(
      resolveAerisConfig({
        GAME_ENV: 'production',
        AERIS_GAME_SSO_ENABLED: 'true',
        AERIS_GAME_SSO_ISSUER: 'http://thewyj.uk',
        GAME_APP_ORIGIN: 'https://game.thewyj.uk',
        AERIS_GAME_SSO_CLIENT_ID: 'game-client',
        AERIS_GAME_SSO_CLIENT_SECRET: 'secret-0123456789abcdef0123456789abcdef',
      }),
    ).toBeNull();

    const db = createFakeD1();
    const res = await handleGameApiRequest({
      request: new Request('https://game.thewyj.uk/api/auth/session'),
      env: { DB: db },
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'unconfigured' });
  });

  it('denies cloud save access when SSO disabled, distinguishes transient outage from revocation, checks subject binding, and isolates accounts', async () => {
    const db = createFakeD1();
    const env = makeEnv(db);
    const mock = makeMockAerisFetch(env);
    const call = (path: string, init: RequestInit = {}, overrideEnv = env) =>
      handleGameApiRequest(
        { request: new Request(`https://game.thewyj.uk${path}`, init), env: overrideEnv },
        { fetchImpl: mock.fetch },
      );

    // 1. CSRF rejection
    const csrfRes = await call('/api/auth/sign-in', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' },
      body: JSON.stringify({ username: 'alice', password: 'password-alice' }),
    });
    expect(csrfRes.status).toBe(403);

    // 2. Alice signs in -> HttpOnly, Secure, SameSite=Lax cookie + server-verified telemetry
    const aliceLogin = await call('/api/auth/sign-in', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://game.thewyj.uk' },
      body: JSON.stringify({ username: 'alice', password: 'password-alice' }),
    });
    expect(aliceLogin.status).toBe(200);
    const aliceCookie = extractCookiePair(aliceLogin);
    expect(
      db.telemetryEvents.some(
        (e) =>
          e.event_name === 'auth_success' &&
          e.event_source === 'server' &&
          e.auth_kind === 'existing_login',
      ),
    ).toBe(true);

    // 3. Alice saves progress -> server records verified save_result ok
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
    expect(
      db.telemetryEvents.some(
        (e) =>
          e.event_name === 'save_result' &&
          e.event_source === 'server' &&
          e.outcome === 'ok',
      ),
    ).toBe(true);

    // 4. FAIL-CLOSED: if Aeris SSO is turned off, existing session MUST NOT access cloud saves!
    const disabledRead = await call(
      '/api/saves/case-001-final-command',
      { method: 'GET', headers: { Cookie: aliceCookie } },
      { ...env, AERIS_GAME_SSO_ENABLED: 'false' },
    );
    expect(disabledRead.status).toBe(503);

    // 5. TRANSIENT OUTAGE: 503 retryable, MUST NOT clear cookie or revoke session or delete save!
    mock.setMode('outage');
    const outageRead = await call('/api/saves/case-001-final-command', {
      method: 'GET',
      headers: { Cookie: aliceCookie },
    });
    expect(outageRead.status).toBe(503);
    expect(outageRead.headers.get('Set-Cookie')).toBeNull();
    expect((await outageRead.json()).retryable).toBe(true);

    // Outage recovers -> same session still works & save is intact!
    mock.setMode('normal');
    const recoveredRead = await call('/api/saves/case-001-final-command', {
      method: 'GET',
      headers: { Cookie: aliceCookie },
    });
    expect(recoveredRead.status).toBe(200);
    expect((await recoveredRead.json()).snapshot.stage).toBe('S2');

    // 6. SUBJECT MISMATCH -> definitively rejected (401) & revoked!
    mock.setMode('wrong_sub');
    const subMismatch = await call('/api/saves/case-001-final-command', {
      method: 'GET',
      headers: { Cookie: aliceCookie },
    });
    expect(subMismatch.status).toBe(401);
    expect(subMismatch.headers.get('Set-Cookie') ?? '').toContain('Max-Age=0');

    // Restore normal mode -> revoked session remains dead (401), save still untouched in DB!
    mock.setMode('normal');
    expect(db.saves.has('acc-alice::case-001-final-command')).toBe(true);
    const deadSession = await call('/api/saves/case-001-final-command', {
      method: 'GET',
      headers: { Cookie: aliceCookie },
    });
    expect(deadSession.status).toBe(401);

    // 7. Re-login Alice & verify Bob isolation + 409 conflict + 422 version guard + sign-out
    const aliceRelogin = await call('/api/auth/sign-in', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://game.thewyj.uk' },
      body: JSON.stringify({ username: 'alice', password: 'password-alice' }),
    });
    const aliceCookie2 = extractCookiePair(aliceRelogin);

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
    expect((await bobRead.json()).snapshot).toBeNull();

    const conflictRes = await call('/api/saves/case-001-final-command', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://game.thewyj.uk',
        Cookie: aliceCookie2,
      },
      body: JSON.stringify({ ...baseSave, stage: 'S3', expectedRevision: 0 }),
    });
    expect(conflictRes.status).toBe(409);

    const badVerRes = await call('/api/saves/case-001-final-command', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://game.thewyj.uk',
        Cookie: aliceCookie2,
      },
      body: JSON.stringify({ ...baseSave, contentVersion: '9.9.9', expectedRevision: 1 }),
    });
    expect(badVerRes.status).toBe(422);

    const signOutRes = await call('/api/auth/sign-out', {
      method: 'POST',
      headers: { Origin: 'https://game.thewyj.uk', Cookie: aliceCookie2 },
    });
    expect(signOutRes.status).toBe(200);
    const afterSignOut = await call('/api/saves/case-001-final-command', {
      method: 'GET',
      headers: { Cookie: aliceCookie2 },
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

  it('never drops newer progress added while an earlier save is in flight and isolates rapid account switches', async () => {
    const base = createInitialWorkbenchState(CASE_001_CONTENT_PACK);
    const snap1 = {
      ...workbenchStateToSnapshot(CASE_001_CONTENT_PACK, base, 'zh-CN', 0),
      stage: 'S2' as const,
      resolvedTriggerIds: ['T01'],
    };
    const snap2 = {
      ...snap1,
      stage: 'S3' as const,
      resolvedTriggerIds: ['T01', 'T02'],
    };

    const savedPayloads: Array<{ stage: string; expectedRevision: number | null }> = [];
    let releaseFirst!: () => void;
    const firstGate = new Promise<void>((resolve) => {
      releaseFirst = resolve;
    });

    const controller = createCloudSaveController({
      debounceMs: 5,
      adapter: {
        isConfigured: true,
        loadLatest: async () => null,
        saveSnapshot: async (snapshot, expectedRevision) => {
          savedPayloads.push({
            stage: snapshot.stage,
            expectedRevision: expectedRevision ?? null,
          });
          if (savedPayloads.length === 1) {
            await firstGate;
            return { ok: true, mode: 'cloud', revision: 1 };
          }
          return { ok: true, mode: 'cloud', revision: 2 };
        },
      },
    });

    const p1 = controller.activateForAuthenticatedUser(
      'case-001-final-command',
      snap1,
      true,
    );
    // Wait until snap1 is genuinely in flight
    await Promise.resolve();
    await Promise.resolve();
    // User unlocks T02 / reaches S3 while snap1 is still in flight!
    controller.scheduleSave(snap2);
    releaseFirst();
    await p1;

    expect(savedPayloads).toEqual([
      { stage: 'S2', expectedRevision: null },
      { stage: 'S3', expectedRevision: 1 },
    ]);
    expect(controller.getRevision()).toBe(2);
    expect(controller.hasPendingSave()).toBe(false);

    // Cross-account epoch isolation: Account A slow load resolving after Account B activates MUST be ignored!
    let resolveAccountALoad!: () => void;
    let loadCalls = 0;
    const snapB = { ...snap1, stage: 'S5' as const, revision: 9 };
    const switchController = createCloudSaveController({
      debounceMs: 5,
      adapter: {
        isConfigured: true,
        loadLatest: async () => null,
        loadLatestResult: async () => {
          loadCalls += 1;
          if (loadCalls === 1) {
            await new Promise<void>((r) => {
              resolveAccountALoad = r;
            });
            return { ok: true, snapshot: { ...snap1, stage: 'S2', revision: 1 } };
          }
          return { ok: true, snapshot: snapB };
        },
        saveSnapshot: async () => ({ ok: true, mode: 'cloud', revision: 10 }),
      },
    });

    const loadA = switchController.activateForAuthenticatedUser(
      'case-001-final-command',
      snap1,
      false,
    );
    switchController.deactivateAndClear();
    const loadB = await switchController.activateForAuthenticatedUser(
      'case-001-final-command',
      snap1,
      false,
    );
    resolveAccountALoad();
    const resultA = await loadA;

    expect(resultA.action).toBe('error');
    expect(loadB.action).toBe('restored_remote');
    expect(switchController.getRevision()).toBe(9);
  });
});
