import { createAerisIdentityClient } from './aeris-client.mjs';
import {
  randomOpaqueToken,
  sha256Hex,
  timingSafeEqualStr,
  unixSeconds,
} from './crypto.mjs';
import {
  buildClearSessionCookie,
  buildSessionCookie,
  errorResponse,
  getSessionTtlSeconds,
  isSameOriginMutationAllowed,
  jsonResponse,
  readBoundedJson,
  readSessionCookie,
} from './http.mjs';
import {
  SUPPORTED_CASE_IDS,
  validateSavePayload,
  validateTelemetryEvent,
} from './validation.mjs';

const ONCE_PER_SESSION_EVENTS = new Set([
  'game_open',
  'case_start',
  'first_clue',
  'first_report',
  'case_completed',
]);

const STAGES_ORDERED = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'];
const ENDINGS_ORDERED = ['END-A', 'END-B', 'END-C', 'END-D'];

function safeDisplayHint(rawHint) {
  const s = String(rawHint ?? '').trim();
  if (!s) return 'Aeris';
  return s.slice(0, 32);
}

function rowToSnapshot(row) {
  return {
    caseId: row.case_id,
    contentVersion: row.content_version,
    locale: row.locale,
    stage: row.stage,
    unlockedEvidenceIds: JSON.parse(row.unlocked_evidence_ids_json || '[]'),
    resolvedTriggerIds: JSON.parse(row.resolved_trigger_ids_json || '[]'),
    hintLevelByStage: JSON.parse(row.hint_level_by_stage_json || '{}'),
    endingId: row.ending_id ?? null,
    revision: Number(row.revision),
    updatedAt: row.updated_at,
  };
}

async function resolveAuthenticatedSession(request, env, aerisClient) {
  const rawToken = readSessionCookie(request);
  if (!rawToken) return { status: 'missing' };
  const db = env?.DB;
  if (!db) return { status: 'unavailable' };

  const tokenHash = await sha256Hex(rawToken);
  const row = await db
    .prepare(
      'SELECT token_hash, account_id, display_hint, aeris_grant, auth_kind, expires_at, revoked_at FROM game_sessions WHERE token_hash = ?1',
    )
    .bind(tokenHash)
    .first();

  if (!row) return { status: 'invalid' };
  if (row.revoked_at) return { status: 'revoked' };
  if (Number(row.expires_at) <= unixSeconds()) {
    return { status: 'expired' };
  }

  // Optional live grant introspection when Aeris backchannel is configured.
  if (aerisClient.isConfigured && row.aeris_grant) {
    const check = await aerisClient.introspect(row.aeris_grant);
    if (check.status === 401 || (check.ok && check.data?.active === false)) {
      await db
        .prepare('UPDATE game_sessions SET revoked_at = ?1 WHERE token_hash = ?2')
        .bind(new Date().toISOString(), tokenHash)
        .run();
      return { status: 'revoked' };
    }
  }

  return { status: 'authenticated', session: row };
}

function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[mid]
    : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

function ratio(numerator, denominator) {
  if (!denominator || denominator <= 0) return null;
  return Number((numerator / denominator).toFixed(4));
}

function buildTelemetryReport(
  rows,
  { includeTest = false, from = null, to = null } = {},
) {
  const filtered = rows.filter((row) => (includeTest ? true : Number(row.is_test) === 0));
  const testExcludedCount = includeTest
    ? 0
    : rows.filter((row) => Number(row.is_test) === 1).length;

  const sessions = {
    gameOpen: new Set(),
    caseStart: new Set(),
    firstClue: new Set(),
    firstReport: new Set(),
    caseCompleted: new Set(),
    trueEnding: new Set(),
    replayStart: new Set(),
    shareAction: new Set(),
    authEntrySignIn: new Set(),
    authEntryRegister: new Set(),
    authSuccessLogin: new Set(),
    authSuccessNewReg: new Set(),
    authSuccessUnverified: new Set(),
    saveSuccess: new Set(),
    saveFail: new Set(),
    hintUsers: new Set(),
  };

  const stages = Object.fromEntries(STAGES_ORDERED.map((s) => [s, new Set()]));
  const endingsSeen = Object.fromEntries(ENDINGS_ORDERED.map((e) => [e, 0]));
  const trueEndingPaths = { objective: 0, postConfession: 0 };
  const contradictions = { total: 0, ok: 0, insufficient: 0, fail: 0 };
  const hintsByTier = { 1: 0, 2: 0, 3: 0 };
  const saveCounts = { ok: 0, conflict: 0, fail: 0 };
  const firstClueTimesMs = [];
  const rawEventCounts = {};

  for (const row of filtered) {
    rawEventCounts[row.event_name] = (rawEventCounts[row.event_name] ?? 0) + 1;
    const sk = row.session_key;
    switch (row.event_name) {
      case 'game_open':
        sessions.gameOpen.add(sk);
        break;
      case 'case_start':
        sessions.caseStart.add(sk);
        break;
      case 'first_clue':
        sessions.firstClue.add(sk);
        if (typeof row.elapsed_ms === 'number' && row.elapsed_ms >= 0) {
          firstClueTimesMs.push(row.elapsed_ms);
        }
        break;
      case 'chapter_reached':
        if (row.stage_code && stages[row.stage_code]) {
          stages[row.stage_code].add(sk);
        }
        break;
      case 'contradiction_result':
        contradictions.total += 1;
        if (row.outcome === 'ok') contradictions.ok += 1;
        else if (row.outcome === 'insufficient') contradictions.insufficient += 1;
        else contradictions.fail += 1;
        break;
      case 'hint_used':
        sessions.hintUsers.add(sk);
        if (row.hint_tier >= 1 && row.hint_tier <= 3) {
          hintsByTier[row.hint_tier] += 1;
        }
        break;
      case 'first_report':
        sessions.firstReport.add(sk);
        break;
      case 'ending_seen':
        if (row.ending_code && row.ending_code in endingsSeen) {
          endingsSeen[row.ending_code] += 1;
        }
        if (row.ending_code === 'END-D') {
          sessions.trueEnding.add(sk);
          if (row.action_kind === 'true_ending_objective') {
            trueEndingPaths.objective += 1;
          } else if (row.action_kind === 'true_ending_post_confession') {
            trueEndingPaths.postConfession += 1;
          }
        }
        break;
      case 'case_completed':
        sessions.caseCompleted.add(sk);
        break;
      case 'replay_start':
        sessions.replayStart.add(sk);
        break;
      case 'share_action':
        sessions.shareAction.add(sk);
        break;
      case 'auth_entry':
        if (row.action_kind === 'register_click') sessions.authEntryRegister.add(sk);
        else sessions.authEntrySignIn.add(sk);
        break;
      case 'auth_success':
        if (row.auth_kind === 'new_registration') sessions.authSuccessNewReg.add(sk);
        else if (row.auth_kind === 'existing_login') sessions.authSuccessLogin.add(sk);
        else sessions.authSuccessUnverified.add(sk);
        break;
      case 'save_result':
        if (row.outcome === 'ok') {
          saveCounts.ok += 1;
          sessions.saveSuccess.add(sk);
        } else if (row.action_kind === 'save_conflict') {
          saveCounts.conflict += 1;
          sessions.saveFail.add(sk);
        } else {
          saveCounts.fail += 1;
          sessions.saveFail.add(sk);
        }
        break;
      default:
        break;
    }
  }

  const openCount = sessions.gameOpen.size;
  const startCount = sessions.caseStart.size;
  const firstClueCount = sessions.firstClue.size;
  const firstReportCount = sessions.firstReport.size;
  const completedCount = sessions.caseCompleted.size;
  const trueEndingCount = sessions.trueEnding.size;
  const replayCount = sessions.replayStart.size;
  const shareCount = sessions.shareAction.size;

  const stageFunnel = STAGES_ORDERED.map((stageCode, idx) => {
    const reached = stages[stageCode].size;
    const prev = idx === 0 ? startCount : stages[STAGES_ORDERED[idx - 1]].size;
    const dropOffCount = prev > reached ? prev - reached : 0;
    return {
      stageCode,
      reachedSessions: reached,
      retentionFromPrev: ratio(reached, prev),
      retentionFromStart: ratio(reached, startCount),
      dropOffCount,
    };
  });

  return {
    generatedAt: new Date().toISOString(),
    window: { from, to },
    testSessionsExcluded: testExcludedCount,
    includedEvents: filtered.length,
    collectionGaps: [
      'Anonymous ephemeral session keys cannot guarantee cross-device human deduplication.',
      'share_action counts player share intent (copy/card/native prompt), not confirmed social posting.',
      'auth_success new_registration counts only Aeris-verified new account registrations; unverified or existing logins are reported separately.',
    ],
    eventCounts: rawEventCounts,
    funnel: {
      observedSessions: openCount,
      startedSessions: startCount,
      startRate: {
        value: ratio(startCount, openCount),
        numerator: startCount,
        denominator: openCount,
      },
      firstClueSessions: firstClueCount,
      firstClueConversion: {
        value: ratio(firstClueCount, startCount),
        numerator: firstClueCount,
        denominator: startCount,
      },
      medianTimeToFirstClueMs: median(firstClueTimesMs),
      stageFunnel,
      firstReportSessions: firstReportCount,
      firstReportRate: {
        value: ratio(firstReportCount, startCount),
        numerator: firstReportCount,
        denominator: startCount,
      },
      completedSessions: completedCount,
      completionRate: {
        value: ratio(completedCount, startCount),
        numerator: completedCount,
        denominator: startCount,
      },
      trueEndingSessions: trueEndingCount,
      trueEndingRate: {
        value: ratio(trueEndingCount, completedCount),
        numerator: trueEndingCount,
        denominator: completedCount,
      },
      trueEndingPaths,
      endingsSeen,
      replaySessions: replayCount,
      replayRate: {
        value: ratio(replayCount, completedCount),
        numerator: replayCount,
        denominator: completedCount,
      },
      shareIntentSessions: shareCount,
      shareIntentRate: {
        value: ratio(shareCount, completedCount),
        numerator: shareCount,
        denominator: completedCount,
      },
    },
    gameplay: {
      contradictions,
      hints: {
        sessionsUsingHints: sessions.hintUsers.size,
        hintUsageRate: ratio(sessions.hintUsers.size, startCount),
        byTier: hintsByTier,
      },
    },
    aerisConversion: {
      authEntrySignInSessions: sessions.authEntrySignIn.size,
      authEntryRegisterSessions: sessions.authEntryRegister.size,
      verifiedExistingLoginSessions: sessions.authSuccessLogin.size,
      verifiedNewRegistrationSessions: sessions.authSuccessNewReg.size,
      unverifiedAuthSuccessSessions: sessions.authSuccessUnverified.size,
      newRegistrationConversionFromEntry: {
        value: ratio(sessions.authSuccessNewReg.size, sessions.authEntryRegister.size),
        numerator: sessions.authSuccessNewReg.size,
        denominator: sessions.authEntryRegister.size,
      },
      cloudSaveSuccessSessions: sessions.saveSuccess.size,
      cloudSaveConversionFromStart: {
        value: ratio(sessions.saveSuccess.size, startCount),
        numerator: sessions.saveSuccess.size,
        denominator: startCount,
      },
      cloudSaveEvents: saveCounts,
    },
  };
}

export async function handleGameApiRequest(context, options = {}) {
  const { request, env } = context;
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();

  if (!path.startsWith('/api/')) {
    return errorResponse('not_found', 'Not found', 404);
  }

  // CSRF / Origin check on all state-mutating requests.
  if (!isSameOriginMutationAllowed(request)) {
    return errorResponse('cross_origin_rejected', 'Cross-origin request rejected', 403);
  }

  const aerisClient =
    options.aerisClient ??
    createAerisIdentityClient(env, { fetchImpl: options.fetchImpl });

  // ---------------------------
  // Auth Routes (Task 16)
  // ---------------------------
  if (path === '/api/auth/session' && method === 'GET') {
    if (!aerisClient.isConfigured && !env?.DB) {
      return jsonResponse({ status: 'unconfigured' });
    }
    const resolved = await resolveAuthenticatedSession(request, env, aerisClient);
    if (resolved.status !== 'authenticated') {
      const clear =
        resolved.status === 'invalid' ||
        resolved.status === 'expired' ||
        resolved.status === 'revoked'
          ? { 'Set-Cookie': buildClearSessionCookie(request) }
          : {};
      return jsonResponse(
        {
          status: aerisClient.isConfigured ? 'guest' : 'unconfigured',
          ...(resolved.status === 'expired' || resolved.status === 'revoked'
            ? { reason: resolved.status }
            : {}),
        },
        200,
        clear,
      );
    }
    return jsonResponse({
      status: 'authenticated',
      sessionActive: true,
      displayHint: resolved.session.display_hint,
      authKind: resolved.session.auth_kind,
    });
  }

  if (
    (path === '/api/auth/sign-in' || path === '/api/auth/register') &&
    method === 'POST'
  ) {
    if (!aerisClient.isConfigured) {
      return errorResponse(
        'aeris_not_configured',
        'Aeris unified account integration is not enabled in this environment.',
        503,
      );
    }
    if (!env?.DB) {
      return errorResponse('storage_unavailable', 'Session storage unavailable.', 503);
    }
    const parsed = await readBoundedJson(request, 4096);
    if (!parsed.ok) {
      return errorResponse(parsed.code, 'Invalid request body.', parsed.status);
    }
    const { username, password, confirmPassword, termsAccepted } = parsed.value;
    if (
      typeof username !== 'string' ||
      username.trim().length < 2 ||
      username.trim().length > 64 ||
      typeof password !== 'string' ||
      password.length < 6 ||
      password.length > 256
    ) {
      return errorResponse('invalid_credentials', 'Invalid credentials format.', 400);
    }

    const isRegister = path === '/api/auth/register';
    if (isRegister) {
      if (password !== confirmPassword) {
        return errorResponse('password_mismatch', 'Passwords do not match.', 400);
      }
      if (termsAccepted !== true) {
        return errorResponse(
          'terms_required',
          'You must accept the Aeris terms and privacy policy.',
          400,
        );
      }
    }

    const authResult = isRegister
      ? await aerisClient.register(username.trim(), password, confirmPassword, true)
      : await aerisClient.signIn(username.trim(), password);

    if (!authResult.ok) {
      const status =
        authResult.status === 401 || authResult.status === 403
          ? authResult.status
          : authResult.status === 409 || authResult.status === 429
            ? authResult.status
            : 502;
      return errorResponse(authResult.code, 'Authentication failed.', status);
    }

    const accountId = String(authResult.data?.accountId ?? '').trim();
    if (!accountId || accountId.length > 128) {
      return errorResponse('aeris_invalid_response', 'Invalid identity response.', 502);
    }
    const authKind = isRegister ? 'new_registration' : 'existing_login';
    const displayHint = safeDisplayHint(authResult.data?.displayHint ?? username);
    const aerisGrant =
      typeof authResult.data?.grant === 'string' ? authResult.data.grant : null;

    const opaqueToken = randomOpaqueToken(32);
    const tokenHash = await sha256Hex(opaqueToken);
    const expiresAt = unixSeconds() + getSessionTtlSeconds();

    await env.DB.prepare(
      `INSERT INTO game_sessions (token_hash, account_id, display_hint, aeris_grant, auth_kind, created_at, expires_at, revoked_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, NULL)`,
    )
      .bind(
        tokenHash,
        accountId,
        displayHint,
        aerisGrant,
        authKind,
        new Date().toISOString(),
        expiresAt,
      )
      .run();

    return jsonResponse(
      {
        ok: true,
        status: 'authenticated',
        sessionActive: true,
        displayHint,
        authKind,
      },
      isRegister ? 201 : 200,
      { 'Set-Cookie': buildSessionCookie(request, opaqueToken) },
    );
  }

  if (path === '/api/auth/sign-out' && method === 'POST') {
    const rawToken = readSessionCookie(request);
    if (rawToken && env?.DB) {
      const tokenHash = await sha256Hex(rawToken);
      const existing = await env.DB.prepare(
        'SELECT aeris_grant FROM game_sessions WHERE token_hash = ?1',
      )
        .bind(tokenHash)
        .first();
      await env.DB.prepare(
        'UPDATE game_sessions SET revoked_at = ?1 WHERE token_hash = ?2',
      )
        .bind(new Date().toISOString(), tokenHash)
        .run();
      if (existing?.aeris_grant && aerisClient.isConfigured) {
        await aerisClient.revoke(existing.aeris_grant).catch(() => {});
      }
    }
    return jsonResponse({ ok: true, status: 'guest' }, 200, {
      'Set-Cookie': buildClearSessionCookie(request),
    });
  }

  // ---------------------------
  // Cloud Save Routes (Task 16)
  // ---------------------------
  if (path.startsWith('/api/saves/')) {
    const caseId = decodeURIComponent(path.slice('/api/saves/'.length));
    if (!SUPPORTED_CASE_IDS.has(caseId)) {
      return errorResponse('invalid_case_id', 'Unknown case identifier.', 404);
    }
    if (!env?.DB) {
      return errorResponse('storage_unavailable', 'Cloud save unavailable.', 503);
    }

    // Strict server-verified session — NEVER trust client-supplied user_id/accountId.
    const resolved = await resolveAuthenticatedSession(request, env, aerisClient);
    if (resolved.status !== 'authenticated') {
      return errorResponse(
        resolved.status === 'expired' ? 'session_expired' : 'unauthorized',
        'Valid Aeris session required for cloud saves.',
        401,
        {},
      );
    }
    const accountId = resolved.session.account_id;

    if (method === 'GET') {
      const row = await env.DB.prepare(
        'SELECT * FROM game_saves WHERE account_id = ?1 AND case_id = ?2',
      )
        .bind(accountId, caseId)
        .first();
      if (!row) {
        return jsonResponse({ ok: true, snapshot: null });
      }
      return jsonResponse({ ok: true, snapshot: rowToSnapshot(row) });
    }

    if (method === 'PUT') {
      const parsed = await readBoundedJson(request, 16384);
      if (!parsed.ok) {
        return errorResponse(parsed.code, 'Invalid save payload.', parsed.status);
      }
      const checked = validateSavePayload(parsed.value, caseId);
      if (!checked.ok) {
        const status = checked.code === 'incompatible_content_version' ? 422 : 400;
        return errorResponse(checked.code, 'Save payload rejected.', status);
      }
      const data = checked.value;
      const nowIso = new Date().toISOString();

      const existing = await env.DB.prepare(
        'SELECT * FROM game_saves WHERE account_id = ?1 AND case_id = ?2',
      )
        .bind(accountId, caseId)
        .first();

      if (existing) {
        const currentRev = Number(existing.revision);
        if (data.expectedRevision === null || data.expectedRevision !== currentRev) {
          return jsonResponse(
            {
              ok: false,
              error: 'conflict',
              message: 'A newer cloud save exists for this account.',
              remoteSnapshot: rowToSnapshot(existing),
            },
            409,
          );
        }
        const nextRev = currentRev + 1;
        const updateRes = await env.DB.prepare(
          `UPDATE game_saves
           SET content_version = ?1,
               locale = ?2,
               stage = ?3,
               unlocked_evidence_ids_json = ?4,
               resolved_trigger_ids_json = ?5,
               hint_level_by_stage_json = ?6,
               ending_id = ?7,
               revision = ?8,
               updated_at = ?9
           WHERE account_id = ?10 AND case_id = ?11 AND revision = ?12`,
        )
          .bind(
            data.contentVersion,
            data.locale,
            data.stage,
            JSON.stringify(data.unlockedEvidenceIds),
            JSON.stringify(data.resolvedTriggerIds),
            JSON.stringify(data.hintLevelByStage),
            data.endingId,
            nextRev,
            nowIso,
            accountId,
            caseId,
            currentRev,
          )
          .run();

        const changes = Number(updateRes?.meta?.changes ?? 0);
        if (changes === 0) {
          const latest = await env.DB.prepare(
            'SELECT * FROM game_saves WHERE account_id = ?1 AND case_id = ?2',
          )
            .bind(accountId, caseId)
            .first();
          return jsonResponse(
            {
              ok: false,
              error: 'conflict',
              message: 'Concurrent save detected.',
              remoteSnapshot: latest ? rowToSnapshot(latest) : undefined,
            },
            409,
          );
        }

        return jsonResponse({
          ok: true,
          mode: 'cloud',
          revision: nextRev,
          updatedAt: nowIso,
        });
      }

      // First cloud save for this (account_id, case_id)
      if (data.expectedRevision !== null && data.expectedRevision > 0) {
        return errorResponse(
          'conflict',
          'Cloud save does not exist at the expected revision.',
          409,
        );
      }
      const insertRes = await env.DB.prepare(
        `INSERT OR IGNORE INTO game_saves (
           account_id, case_id, content_version, locale, stage,
           unlocked_evidence_ids_json, resolved_trigger_ids_json,
           hint_level_by_stage_json, ending_id, revision, updated_at
         ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, 1, ?10)`,
      )
        .bind(
          accountId,
          caseId,
          data.contentVersion,
          data.locale,
          data.stage,
          JSON.stringify(data.unlockedEvidenceIds),
          JSON.stringify(data.resolvedTriggerIds),
          JSON.stringify(data.hintLevelByStage),
          data.endingId,
          nowIso,
        )
        .run();

      const inserted = Number(insertRes?.meta?.changes ?? 0);
      if (inserted === 0) {
        const latest = await env.DB.prepare(
          'SELECT * FROM game_saves WHERE account_id = ?1 AND case_id = ?2',
        )
          .bind(accountId, caseId)
          .first();
        return jsonResponse(
          {
            ok: false,
            error: 'conflict',
            message: 'Concurrent initial save detected.',
            remoteSnapshot: latest ? rowToSnapshot(latest) : undefined,
          },
          409,
        );
      }

      return jsonResponse(
        { ok: true, mode: 'cloud', revision: 1, updatedAt: nowIso },
        201,
      );
    }

    if (method === 'DELETE') {
      await env.DB.prepare(
        'DELETE FROM game_saves WHERE account_id = ?1 AND case_id = ?2',
      )
        .bind(accountId, caseId)
        .run();
      return jsonResponse({ ok: true });
    }

    return errorResponse('method_not_allowed', 'Method not allowed.', 405);
  }

  // ---------------------------
  // Anonymous Telemetry Routes (Task 21-B)
  // ---------------------------
  if (path === '/api/telemetry/events' && method === 'POST') {
    if (!env?.DB) {
      return jsonResponse({ ok: true, accepted: false, reason: 'unavailable' }, 202);
    }
    const parsed = await readBoundedJson(request, 4096);
    if (!parsed.ok) {
      return errorResponse(parsed.code, 'Invalid telemetry body.', parsed.status);
    }
    const checked = validateTelemetryEvent(parsed.value);
    if (!checked.ok) {
      return errorResponse(checked.code, 'Telemetry event rejected.', 400);
    }
    const ev = checked.value;

    // Server-side deduplication for once-per-session and per-stage events.
    let dedupeKey = null;
    if (ONCE_PER_SESSION_EVENTS.has(ev.name)) {
      dedupeKey = `${ev.sessionKey}:${ev.name}`;
    } else if (ev.name === 'chapter_reached' && ev.stageCode) {
      dedupeKey = `${ev.sessionKey}:chapter_reached:${ev.stageCode}`;
    } else if (ev.name === 'ending_seen' && ev.endingCode) {
      dedupeKey = `${ev.sessionKey}:ending_seen:${ev.endingCode}`;
    }

    if (dedupeKey) {
      const dedupeRes = await env.DB.prepare(
        'INSERT OR IGNORE INTO telemetry_dedupe (dedupe_key, event_name, created_at) VALUES (?1, ?2, ?3)',
      )
        .bind(dedupeKey, ev.name, unixSeconds())
        .run();
      if (Number(dedupeRes?.meta?.changes ?? 0) === 0) {
        return jsonResponse({ ok: true, accepted: true, deduplicated: true }, 200);
      }
    }

    await env.DB.prepare(
      `INSERT INTO telemetry_events (
         event_name, occurred_at, session_key, stage_code, rule_code,
         ending_code, outcome, auth_kind, action_kind, hint_tier, elapsed_ms, is_test
       ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)`,
    )
      .bind(
        ev.name,
        ev.occurredAt,
        ev.sessionKey,
        ev.stageCode,
        ev.ruleCode,
        ev.endingCode,
        ev.outcome,
        ev.authKind,
        ev.actionKind,
        ev.hintTier,
        ev.elapsedMs,
        ev.isTest,
      )
      .run();

    return jsonResponse({ ok: true, accepted: true, deduplicated: false }, 202);
  }

  if (path === '/api/telemetry/report' && method === 'GET') {
    const expectedToken = String(env?.TELEMETRY_REPORT_TOKEN ?? '').trim();
    const authHeader = request.headers.get('Authorization') || '';
    const suppliedToken = authHeader.startsWith('Bearer ')
      ? authHeader.slice('Bearer '.length).trim()
      : '';

    if (
      !expectedToken ||
      expectedToken.length < 24 ||
      !suppliedToken ||
      !timingSafeEqualStr(suppliedToken, expectedToken)
    ) {
      return errorResponse(
        'forbidden',
        'Protected telemetry report requires a valid read-only bearer token.',
        403,
      );
    }
    if (!env?.DB) {
      return errorResponse('storage_unavailable', 'Telemetry store unavailable.', 503);
    }

    const from = url.searchParams.get('from');
    const to = url.searchParams.get('to');
    const includeTest = url.searchParams.get('includeTest') === 'true';

    const clauses = [];
    const params = [];
    if (from && !Number.isNaN(Date.parse(from))) {
      params.push(new Date(from).toISOString());
      clauses.push(`occurred_at >= ?${params.length}`);
    }
    if (to && !Number.isNaN(Date.parse(to))) {
      params.push(new Date(to).toISOString());
      clauses.push(`occurred_at <= ?${params.length}`);
    }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const stmt = env.DB.prepare(
      `SELECT event_name, occurred_at, session_key, stage_code, rule_code, ending_code, outcome, auth_kind, action_kind, hint_tier, elapsed_ms, is_test
       FROM telemetry_events ${where} ORDER BY occurred_at ASC`,
    );
    const result = params.length ? await stmt.bind(...params).all() : await stmt.all();
    const rows = Array.isArray(result?.results) ? result.results : [];

    return jsonResponse(buildTelemetryReport(rows, { includeTest, from, to }));
  }

  return errorResponse('not_found', 'Not found.', 404);
}
