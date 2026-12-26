import { describe, expect, it, vi } from 'vitest';
import {
  TELEMETRY_EVENT_NAMES,
  createHttpTelemetryAdapter,
  sanitizeTelemetryEvent,
} from '@/modules/telemetry';
// @ts-expect-error ESM Pages Functions module tested directly
import { handleGameApiRequest } from '../../functions/_lib/handlers.mjs';
// @ts-expect-error ESM Pages Functions module tested directly
import { hmacBase64Url } from '../../functions/_lib/crypto.mjs';

function createTelemetryD1() {
  const events: Record<string, unknown>[] = [];
  const sessions = new Map<string, Record<string, unknown>>();
  const dedupe = new Set<string>();
  const rateLimits = new Map<string, Record<string, unknown>>();
  let seq = 1;

  return {
    events,
    prepare(sql: string) {
      const normalized = sql.replace(/\s+/g, ' ').trim();
      return {
        args: [] as unknown[],
        bind(...args: unknown[]) {
          this.args = args;
          return this;
        },
        async first() {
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
          if (normalized.includes('FROM game_sessions WHERE token_hash = ?1')) {
            return sessions.get(String(this.args[0])) ?? null;
          }
          return null;
        },
        async all() {
          return { results: [...events] };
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
          if (normalized.startsWith('DELETE FROM rate_limits'))
            return { meta: { changes: 0 } };
          if (normalized.startsWith('UPDATE rate_limits SET count = count + 1')) {
            const r = rateLimits.get(String(this.args[0]));
            if (r) r.count = Number(r.count) + 1;
            return { meta: { changes: r ? 1 : 0 } };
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
            if (dedupe.has(key)) return { meta: { changes: 0 } };
            dedupe.add(key);
            return { meta: { changes: 1 } };
          }
          if (normalized.startsWith('DELETE FROM telemetry_dedupe'))
            return { meta: { changes: 0 } };
          if (
            normalized.startsWith('DELETE FROM telemetry_events WHERE occurred_at <=')
          ) {
            const cutoff = String(this.args[0]);
            let removed = 0;
            for (let i = events.length - 1; i >= 0; i -= 1) {
              if (String(events[i]?.occurred_at ?? '') <= cutoff) {
                events.splice(i, 1);
                removed += 1;
              }
            }
            return { meta: { changes: removed } };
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
              events.push({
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
              events.push({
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

describe('Task 21-B — Server-Verified Telemetry, Anti-Forgery & Protected Report', () => {
  it('strips prohibited meta/PII fields and never throws on network failure', () => {
    const failingFetch = vi.fn(async () => {
      throw new Error('network down');
    }) as unknown as typeof fetch;

    const sanitized = sanitizeTelemetryEvent(
      {
        name: 'contradiction_result',
        timestamp: '2026-12-26T00:00:00.000Z',
        stageCode: 'S2',
        ruleCode: 'T02',
        outcome: 'ok',
        meta: { email: 'leak@example.com', testimony: 'secret quote' },
      },
      'anon_session_key_123456',
    );
    expect(sanitized).not.toHaveProperty('meta');
    expect(JSON.stringify(sanitized)).not.toContain('leak@example.com');

    const adapter = createHttpTelemetryAdapter({
      endpoint: '/api/telemetry/events',
      useBeacon: false,
      fetchImpl: failingFetch,
    });
    expect(() =>
      adapter.track({ name: 'game_open', timestamp: '2026-12-26T00:00:00.000Z' }),
    ).not.toThrow();
    adapter.track({ name: 'game_open', timestamp: '2026-12-26T00:00:01.000Z' });
    expect(failingFetch).toHaveBeenCalledTimes(1);
  });

  it('rejects client-forged auth_success & save_result:ok, records server-verified conversions, excludes test traffic, and protects report', async () => {
    const db = createTelemetryD1();
    const env = {
      DB: db,
      GAME_ENV: 'production',
      AERIS_GAME_SSO_ENABLED: 'true',
      AERIS_GAME_SSO_ISSUER: 'https://thewyj.uk',
      GAME_APP_ORIGIN: 'https://game.thewyj.uk',
      AERIS_GAME_SSO_CLIENT_ID: 'game-test-client',
      AERIS_GAME_SSO_CLIENT_SECRET: 'test-secret-key-0123456789abcdef0123456789',
      TELEMETRY_REPORT_TOKEN: 'super-secret-read-only-report-token-123',
    };
    const mockAeris = vi.fn(async (url: string, init: RequestInit) => {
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
      expect(url).toBe('https://thewyj.uk/api/internal/game-identity/v1');
      expect(headers['X-Game-Proof']).toBe(
        await hmacBase64Url(env.AERIS_GAME_SSO_CLIENT_SECRET, msg),
      );
      const parsed = JSON.parse(rawBody) as { op: string };
      if (parsed.op === 'register') {
        return Response.json({
          accountId: 'acc-real-new',
          displayHint: 'NewUser',
          grant: 'grant_real_new_0123456789abcdef0123456789',
          exp: Math.floor(Date.now() / 1000) + 3600,
        });
      }
      return Response.json({
        accountId: 'acc-existing',
        displayHint: 'OldUser',
        grant: 'grant_existing_0123456789abcdef0123456789',
        exp: Math.floor(Date.now() / 1000) + 3600,
      });
    });

    const postEvent = (body: Record<string, unknown>, ip = '198.51.100.1') =>
      handleGameApiRequest({
        request: new Request('https://game.thewyj.uk/api/telemetry/events', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Origin: 'https://game.thewyj.uk',
            'CF-Connecting-IP': ip,
          },
          body: JSON.stringify(body),
        }),
        env,
      });

    // 1. Forged client PII rejected (400)
    expect(
      (
        await postEvent({
          name: 'game_open',
          sessionKey: 'session_alpha_123456',
          accountId: 'acc-forbidden',
        })
      ).status,
    ).toBe(400);

    // 2. Forged client auth_success MUST be rejected (403)!
    const forgedAuth = await postEvent({
      name: 'auth_success',
      sessionKey: 'session_attacker_123',
      authKind: 'new_registration',
    });
    expect(forgedAuth.status).toBe(403);

    // 3. Forged client save_result ok MUST be rejected (403)!
    const forgedSave = await postEvent({
      name: 'save_result',
      sessionKey: 'session_attacker_123',
      outcome: 'ok',
    });
    expect(forgedSave.status).toBe(403);

    // 4. Client may report legitimate non-conversion gameplay events (12 client events)
    for (const name of TELEMETRY_EVENT_NAMES) {
      if (name === 'auth_success') continue;
      if (name === 'save_result') {
        await postEvent({
          name,
          sessionKey: 'session_alpha_123456',
          outcome: 'fail',
          actionKind: 'save_conflict',
        });
        continue;
      }
      await postEvent({
        name,
        sessionKey: 'session_alpha_123456',
        stageCode: name === 'chapter_reached' ? 'S1' : undefined,
        ruleCode: name === 'contradiction_result' ? 'T01' : undefined,
        endingCode:
          name === 'ending_seen' || name === 'case_completed' ? 'END-D' : undefined,
        outcome: name === 'contradiction_result' ? 'ok' : undefined,
        actionKind:
          name === 'auth_entry'
            ? 'register_click'
            : name === 'ending_seen'
              ? 'true_ending_objective'
              : name === 'share_action'
                ? 'share_copy'
                : undefined,
        hintTier: name === 'hint_used' ? 1 : undefined,
        elapsedMs: name === 'first_clue' ? 45000 : undefined,
      });
    }

    // 5. Real server-verified registration & login via /api/auth/*
    const regRes = await handleGameApiRequest(
      {
        request: new Request('https://game.thewyj.uk/api/auth/register', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Origin: 'https://game.thewyj.uk',
          },
          body: JSON.stringify({
            username: 'realnew',
            password: 'Password123!',
            confirmPassword: 'Password123!',
            termsAccepted: true,
          }),
        }),
        env,
      },
      { fetchImpl: mockAeris },
    );
    expect(regRes.status).toBe(201);

    const loginRes = await handleGameApiRequest(
      {
        request: new Request('https://game.thewyj.uk/api/auth/sign-in', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Origin: 'https://game.thewyj.uk',
          },
          body: JSON.stringify({ username: 'olduser', password: 'Password123!' }),
        }),
        env,
      },
      { fetchImpl: mockAeris },
    );
    expect(loginRes.status).toBe(200);

    // 6. Test traffic excluded from report
    await postEvent({
      name: 'game_open',
      sessionKey: 'session_test_1234567',
      isTest: true,
    });

    // 7. Seed an expired raw event (> 30 days old) and confirm retention deletes it!
    db.events.push({
      id: 9999,
      event_name: 'game_open',
      occurred_at: '2025-01-01T00:00:00.000Z',
      session_key: 'ancient_expired_sess_01',
      stage_code: null,
      rule_code: null,
      ending_code: null,
      outcome: null,
      auth_kind: null,
      action_kind: null,
      hint_tier: null,
      elapsed_ms: null,
      is_test: 0,
      event_source: 'client',
    });

    // Unauthorized report -> 403
    const unauth = await handleGameApiRequest({
      request: new Request('https://game.thewyj.uk/api/telemetry/report'),
      env,
    });
    expect(unauth.status).toBe(403);

    // 8. Authorized report reflects ONLY real server-verified conversions, prunes >30d raw events,
    // and sets cross-basis ratios to null with basisMismatch: true.
    const reportRes = await handleGameApiRequest({
      request: new Request('https://game.thewyj.uk/api/telemetry/report', {
        headers: { Authorization: `Bearer ${env.TELEMETRY_REPORT_TOKEN}` },
      }),
      env,
    });
    expect(reportRes.status).toBe(200);
    const report = await reportRes.json();

    expect(db.events.some((e) => e.session_key === 'ancient_expired_sess_01')).toBe(
      false,
    );
    expect(report.testSessionsExcluded).toBe(1);
    expect(report.retentionPolicy.rawEventsDays).toBe(30);
    expect(report.aerisConversion.verifiedNewRegistrationSessions).toBe(1);
    expect(report.aerisConversion.verifiedExistingLoginSessions).toBe(1);
    expect(report.aerisConversion.unverifiedAuthSuccessSessions).toBe(0);
    expect(report.aerisConversion.cloudSaveSuccessSessions).toBe(0);
    expect(report.aerisConversion.cloudSaveEvents.conflict).toBe(1);
    expect(report.aerisConversion.newRegistrationConversionFromEntry.value).toBeNull();
    expect(report.aerisConversion.newRegistrationConversionFromEntry.basisMismatch).toBe(
      true,
    );
    expect(report.aerisConversion.cloudSaveConversionFromStart.value).toBeNull();
    expect(report.aerisConversion.cloudSaveConversionFromStart.basisMismatch).toBe(true);

    // 9. Auth rate-limit MUST fail closed (503) when rate_limits DB throws!
    const brokenDb = {
      prepare: () => ({
        bind: () => ({
          first: async () => {
            throw new Error('D1 rate limit outage');
          },
          run: async () => {
            throw new Error('D1 rate limit outage');
          },
        }),
      }),
    };
    const authRlFail = await handleGameApiRequest({
      request: new Request('https://game.thewyj.uk/api/auth/sign-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'https://game.thewyj.uk' },
        body: JSON.stringify({ username: 'alice', password: 'Password123!' }),
      }),
      env: { ...env, DB: brokenDb },
    });
    expect(authRlFail.status).toBe(503);

    // 9. Rate limit enforces 429 after 60 requests from same hashed IP
    let hit429 = false;
    for (let i = 0; i < 65; i += 1) {
      const r = await postEvent(
        {
          name: 'contradiction_result',
          sessionKey: 'session_rl_123456789',
          outcome: 'insufficient',
        },
        '203.0.113.77',
      );
      if (r.status === 429) {
        hit429 = true;
        expect(r.headers.get('Retry-After')).toBeTruthy();
        break;
      }
    }
    expect(hit429).toBe(true);
  });
});
