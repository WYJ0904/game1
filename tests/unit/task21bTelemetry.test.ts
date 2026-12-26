import { describe, expect, it, vi } from 'vitest';
import {
  TELEMETRY_EVENT_NAMES,
  createHttpTelemetryAdapter,
  sanitizeTelemetryEvent,
} from '@/modules/telemetry';
// @ts-expect-error ESM Pages Functions module tested directly
import { handleGameApiRequest } from '../../functions/_lib/handlers.mjs';

function createTelemetryD1() {
  const events: Record<string, unknown>[] = [];
  const dedupe = new Set<string>();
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
          return null;
        },
        async all() {
          return { results: [...events] };
        },
        async run() {
          if (normalized.startsWith('INSERT OR IGNORE INTO telemetry_dedupe')) {
            const key = String(this.args[0]);
            if (dedupe.has(key)) return { meta: { changes: 0 } };
            dedupe.add(key);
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
            });
            return { meta: { changes: 1 } };
          }
          return { meta: { changes: 0 } };
        },
      };
    },
  };
}

describe('Task 21-B — Privacy-Minimized 14-Event Telemetry & Protected Report', () => {
  it('strips prohibited meta/PII fields and never throws on network failure', async () => {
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
    expect(JSON.stringify(sanitized)).not.toContain('secret quote');

    const adapter = createHttpTelemetryAdapter({
      endpoint: '/api/telemetry/events',
      useBeacon: false,
      fetchImpl: failingFetch,
    });
    expect(() =>
      adapter.track({ name: 'game_open', timestamp: '2026-12-26T00:00:00.000Z' }),
    ).not.toThrow();
    // Deduplicated client-side
    adapter.track({ name: 'game_open', timestamp: '2026-12-26T00:00:01.000Z' });
    expect(failingFetch).toHaveBeenCalledTimes(1);
  });

  it('ingests all 14 core events, rejects forbidden PII fields, separates new registrations, excludes test traffic, and protects report', async () => {
    const db = createTelemetryD1();
    const env = {
      DB: db,
      TELEMETRY_REPORT_TOKEN: 'super-secret-read-only-report-token-123',
    };
    const postEvent = (body: Record<string, unknown>) =>
      handleGameApiRequest({
        request: new Request('https://game.thewyj.uk/api/telemetry/events', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Origin: 'https://game.thewyj.uk',
          },
          body: JSON.stringify(body),
        }),
        env,
      });

    // Reject PII/account fields
    const badRes = await postEvent({
      name: 'auth_success',
      sessionKey: 'session_alpha_123456',
      accountId: 'acc-forbidden',
    });
    expect(badRes.status).toBe(400);

    // Send all 14 events across 2 real sessions + 1 test session
    const s1 = 'session_alpha_123456';
    const s2 = 'session_beta_1234567';
    const sTest = 'session_test_1234567';

    for (const name of TELEMETRY_EVENT_NAMES) {
      await postEvent({
        name,
        sessionKey: s1,
        stageCode: name === 'chapter_reached' ? 'S1' : undefined,
        ruleCode: name === 'contradiction_result' ? 'T01' : undefined,
        endingCode:
          name === 'ending_seen' || name === 'case_completed' ? 'END-D' : undefined,
        outcome:
          name === 'contradiction_result' || name === 'save_result' ? 'ok' : undefined,
        authKind: name === 'auth_success' ? 'new_registration' : undefined,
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
    // Duplicate game_open must deduplicate server-side
    const dup = await postEvent({ name: 'game_open', sessionKey: s1 });
    expect((await dup.json()).deduplicated).toBe(true);

    // Session 2 logs in with EXISTING account -> must NOT count as new_registration
    await postEvent({ name: 'game_open', sessionKey: s2 });
    await postEvent({ name: 'case_start', sessionKey: s2 });
    await postEvent({
      name: 'auth_entry',
      sessionKey: s2,
      actionKind: 'signin_click',
    });
    await postEvent({
      name: 'auth_success',
      sessionKey: s2,
      authKind: 'existing_login',
    });

    // Test session must be excluded by default
    await postEvent({ name: 'game_open', sessionKey: sTest, isTest: true });

    // Unauthorized report access -> 403
    const unauth = await handleGameApiRequest({
      request: new Request('https://game.thewyj.uk/api/telemetry/report'),
      env,
    });
    expect(unauth.status).toBe(403);

    // Authorized read-only summary report -> 200
    const reportRes = await handleGameApiRequest({
      request: new Request('https://game.thewyj.uk/api/telemetry/report', {
        headers: { Authorization: `Bearer ${env.TELEMETRY_REPORT_TOKEN}` },
      }),
      env,
    });
    expect(reportRes.status).toBe(200);
    const report = await reportRes.json();

    expect(report.testSessionsExcluded).toBe(1);
    expect(report.funnel.observedSessions).toBe(2);
    expect(report.funnel.startedSessions).toBe(2);
    expect(report.funnel.firstClueSessions).toBe(1);
    expect(report.funnel.medianTimeToFirstClueMs).toBe(45000);
    expect(report.funnel.completedSessions).toBe(1);
    expect(report.funnel.trueEndingSessions).toBe(1);
    expect(report.funnel.trueEndingRate.value).toBe(1);
    expect(report.funnel.trueEndingPaths.objective).toBe(1);
    expect(report.funnel.replayRate.value).toBe(1);
    expect(report.funnel.shareIntentRate.value).toBe(1);
    // CRITICAL: existing login MUST NOT be counted as new registration!
    expect(report.aerisConversion.verifiedNewRegistrationSessions).toBe(1);
    expect(report.aerisConversion.verifiedExistingLoginSessions).toBe(1);
    expect(report.aerisConversion.cloudSaveSuccessSessions).toBe(1);
    expect(report.collectionGaps.length).toBeGreaterThanOrEqual(3);
  });
});
