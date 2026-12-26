import { createAerisIdentityClient } from './aeris-client.mjs';
import {
  hmacBase64Url,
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
const DEDUPE_RETENTION_SECONDS = 30 * 24 * 60 * 60;
const RAW_EVENT_RETENTION_DAYS = 30;
const RAW_EVENT_RETENTION_MS = RAW_EVENT_RETENTION_DAYS * 24 * 60 * 60 * 1000;

async function pruneExpiredTelemetry(db) {
  if (!db) return;
  const nowSec = unixSeconds();
  const rawCutoffIso = new Date(Date.now() - RAW_EVENT_RETENTION_MS).toISOString();
  await db
    .prepare('DELETE FROM telemetry_events WHERE occurred_at <= ?1')
    .bind(rawCutoffIso)
    .run()
    .catch(() => {});
  await db
    .prepare('DELETE FROM telemetry_dedupe WHERE created_at <= ?1')
    .bind(nowSec - DEDUPE_RETENTION_SECONDS)
    .run()
    .catch(() => {});
}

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

function rateLimitKeySecret(env) {
  return String(
    env?.RATE_LIMIT_SALT || env?.AERIS_GAME_SSO_CLIENT_SECRET || 'cf-game-ephemeral-salt',
  );
}

/**
 * Atomic D1-backed sliding-window rate limiter (eliminates TOCTOU race).
 * Stores ZERO raw IP addresses — only keyed HMAC digests with short TTL.
 *
 * `failClosed`:
 * - Auth endpoints MUST fail closed (`503`) on DB error to prevent brute-force bypass.
 * - Telemetry ingest fails open (`202` skipped) so analytics never block gameplay.
 */
async function checkRateLimit(
  db,
  env,
  request,
  scope,
  limit,
  windowSeconds,
  { failClosed = false } = {},
) {
  if (!db) return failClosed ? { allowed: false, unavailable: true } : { allowed: true };
  try {
    const now = unixSeconds();
    const ip = String(request.headers.get('CF-Connecting-IP') || 'unknown').slice(0, 64);
    const windowBucket = Math.floor(now / windowSeconds);
    const bucketKey = await hmacBase64Url(
      rateLimitKeySecret(env),
      `rl:${scope}:${windowBucket}:${ip}`,
    );
    const expiresAt = (windowBucket + 1) * windowSeconds + 5;

    await db
      .prepare('DELETE FROM rate_limits WHERE expires_at <= ?1')
      .bind(now)
      .run()
      .catch(() => {});

    const updated = await db
      .prepare(
        `INSERT INTO rate_limits (bucket_key, count, expires_at)
         VALUES (?1, 1, ?2)
         ON CONFLICT(bucket_key) DO UPDATE SET
           count = CASE WHEN rate_limits.expires_at <= ?3 THEN 1 ELSE rate_limits.count + 1 END,
           expires_at = CASE WHEN rate_limits.expires_at <= ?3 THEN ?2 ELSE rate_limits.expires_at END
         RETURNING count, expires_at`,
      )
      .bind(bucketKey, expiresAt, now)
      .first();

    if (!updated) {
      return failClosed ? { allowed: false, unavailable: true } : { allowed: true };
    }
    if (Number(updated.count) > limit) {
      return {
        allowed: false,
        retryAfter: Math.max(1, Number(updated.expires_at) - now),
      };
    }
    return { allowed: true };
  } catch {
    return failClosed ? { allowed: false, unavailable: true } : { allowed: true };
  }
}

/**
 * Records a server-verified conversion event (event_source = 'server').
 * NEVER stores accountId in telemetry_events — uses a one-way HMAC dedupe key only.
 */
async function recordServerVerifiedEvent(
  db,
  env,
  {
    eventName,
    dedupeRaw,
    authKind = null,
    actionKind = null,
    outcome = null,
    isTest = 0,
  },
) {
  if (!db) return;
  try {
    const now = unixSeconds();
    const opaqueSessionKey = await hmacBase64Url(
      rateLimitKeySecret(env),
      `srv:${dedupeRaw}`,
    );
    const dedupeKey = `srv:${eventName}:${opaqueSessionKey}`;
    const dedupeRes = await db
      .prepare(
        'INSERT OR IGNORE INTO telemetry_dedupe (dedupe_key, event_name, created_at) VALUES (?1, ?2, ?3)',
      )
      .bind(dedupeKey, eventName, now)
      .run();
    if (Number(dedupeRes?.meta?.changes ?? 0) === 0) {
      return;
    }

    // Opportunistic retention cleanup of expired raw events AND dedupe markers (> 30 days).
    await pruneExpiredTelemetry(db);

    await db
      .prepare(
        `INSERT INTO telemetry_events (
           event_name, occurred_at, session_key, stage_code, rule_code,
           ending_code, outcome, auth_kind, action_kind, hint_tier, elapsed_ms, is_test, event_source
         ) VALUES (?1, ?2, ?3, NULL, NULL, NULL, ?4, ?5, ?6, NULL, NULL, ?7, 'server')`,
      )
      .bind(
        eventName,
        new Date().toISOString(),
        opaqueSessionKey.slice(0, 43),
        outcome,
        authKind,
        actionKind,
        isTest ? 1 : 0,
      )
      .run();
  } catch {
    // Telemetry failures MUST never break auth or cloud save operations.
  }
}

/**
 * Strictly fail-closed session verification:
 * 1. If Aeris identity service is disabled/unconfigured -> `service_disabled` (never authenticates!).
 * 2. If local session row is missing, expired, revoked, or lacks `aeris_grant` -> definitive failure.
 * 3. Calls Aeris `introspect`:
 *    - Definitive invalidation (`401` / `active === false` / `sub` mismatch / `exp` passed):
 *      marks `revoked_at` in `game_sessions`, clears cookie, returns `401` (NEVER touches `game_saves`!).
 *    - Transient outage (`5xx` / timeout / network error / `429`):
 *      DOES NOT revoke session, DOES NOT clear cookie, returns `upstream_unavailable` (`503`, retryable!).
 */
async function resolveAuthenticatedSession(request, env, aerisClient) {
  if (!aerisClient.isConfigured) {
    return { status: 'service_disabled' };
  }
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
  if (!row.aeris_grant || typeof row.aeris_grant !== 'string') {
    await db
      .prepare('UPDATE game_sessions SET revoked_at = ?1 WHERE token_hash = ?2')
      .bind(new Date().toISOString(), tokenHash)
      .run();
    return { status: 'invalid' };
  }

  const check = await aerisClient.introspect(row.aeris_grant);
  if (!check.ok) {
    if (check.transient) {
      // Transient upstream outage: preserve session row, cookie, and cloud saves!
      return { status: 'upstream_unavailable' };
    }
    // Definitive rejection (e.g. 401/403 from Aeris) -> revoke local session.
    await db
      .prepare('UPDATE game_sessions SET revoked_at = ?1 WHERE token_hash = ?2')
      .bind(new Date().toISOString(), tokenHash)
      .run();
    return { status: 'revoked' };
  }

  if (check.data?.active !== true) {
    await db
      .prepare('UPDATE game_sessions SET revoked_at = ?1 WHERE token_hash = ?2')
      .bind(new Date().toISOString(), tokenHash)
      .run();
    return { status: 'revoked' };
  }

  // Strict subject binding check: Aeris grant subject MUST match local session account_id.
  const remoteSub = String(check.data?.sub ?? '').trim();
  if (!remoteSub || remoteSub !== String(row.account_id)) {
    await db
      .prepare('UPDATE game_sessions SET revoked_at = ?1 WHERE token_hash = ?2')
      .bind(new Date().toISOString(), tokenHash)
      .run();
    return { status: 'invalid' };
  }

  // Respect Aeris grant expiration if provided.
  const remoteExp = check.data?.exp;
  if (
    remoteExp !== undefined &&
    remoteExp !== null &&
    Number(remoteExp) <= unixSeconds()
  ) {
    await db
      .prepare('UPDATE game_sessions SET revoked_at = ?1 WHERE token_hash = ?2')
      .bind(new Date().toISOString(), tokenHash)
      .run();
    return { status: 'expired' };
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
    const isServerVerified = (row.event_source ?? 'client') === 'server';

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
        // STRICT: count verified new registrations & logins ONLY from server-written events!
        if (!isServerVerified) {
          sessions.authSuccessUnverified.add(sk);
        } else if (row.auth_kind === 'new_registration') {
          sessions.authSuccessNewReg.add(sk);
        } else if (row.auth_kind === 'existing_login') {
          sessions.authSuccessLogin.add(sk);
        } else {
          sessions.authSuccessUnverified.add(sk);
        }
        break;
      case 'save_result':
        if (row.outcome === 'ok') {
          // STRICT: only count cloud save success from server-written events!
          if (isServerVerified) {
            saveCounts.ok += 1;
            sessions.saveSuccess.add(sk);
          }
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
    retentionPolicy: {
      rawEventsDays: RAW_EVENT_RETENTION_DAYS,
      dedupeKeysDays: Math.round(DEDUPE_RETENTION_SECONDS / 86400),
      rateLimits: 'ephemeral_window_auto_pruned',
    },
    testSessionsExcluded: testExcludedCount,
    includedEvents: filtered.length,
    collectionGaps: [
      'Anonymous ephemeral session keys cannot guarantee cross-device human deduplication.',
      'share_action counts player share intent (copy/card/native prompt), not confirmed social posting.',
      'verifiedNewRegistrationSessions, verifiedExistingLoginSessions, and cloudSaveSuccessSessions are strictly derived from server-verified event_source=server records; client-submitted conversion claims are rejected.',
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
      clientAuthIntent: {
        metricBasis: 'anonymous_client_sessions',
        signInClickSessions: sessions.authEntrySignIn.size,
        registerClickSessions: sessions.authEntryRegister.size,
      },
      serverVerifiedConversions: {
        metricBasis: 'server_verified_hmac_deduped',
        uniqueNewRegistrations: sessions.authSuccessNewReg.size,
        verifiedLoginEvents: sessions.authSuccessLogin.size,
        uniqueCloudSaveAccounts: sessions.saveSuccess.size,
      },
      // Legacy top-level keys retained for compatibility with scripts/telemetry-report.mjs
      authEntrySignInSessions: sessions.authEntrySignIn.size,
      authEntryRegisterSessions: sessions.authEntryRegister.size,
      verifiedExistingLoginSessions: sessions.authSuccessLogin.size,
      verifiedNewRegistrationSessions: sessions.authSuccessNewReg.size,
      unverifiedAuthSuccessSessions: sessions.authSuccessUnverified.size,
      // Explicitly omit cross-basis conversion ratios to avoid misleading apples-to-oranges rates.
      newRegistrationConversionFromEntry: {
        value: null,
        numerator: sessions.authSuccessNewReg.size,
        denominator: sessions.authEntryRegister.size,
        basisMismatch: true,
        note: 'Server-verified unique accounts and anonymous client session keys are not directly comparable without linking PII.',
      },
      cloudSaveSuccessSessions: sessions.saveSuccess.size,
      cloudSaveConversionFromStart: {
        value: null,
        numerator: sessions.saveSuccess.size,
        denominator: startCount,
        basisMismatch: true,
        note: 'Server-verified unique saved accounts and anonymous client session keys are not directly comparable without linking PII.',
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
    if (!aerisClient.isConfigured) {
      return jsonResponse({ status: 'unconfigured' });
    }
    const resolved = await resolveAuthenticatedSession(request, env, aerisClient);
    if (resolved.status === 'upstream_unavailable') {
      // Do NOT clear valid session cookie during transient upstream outage.
      return jsonResponse(
        { status: 'guest', reason: 'service_unavailable', retryable: true },
        503,
      );
    }
    if (resolved.status !== 'authenticated') {
      const clear =
        resolved.status === 'invalid' ||
        resolved.status === 'expired' ||
        resolved.status === 'revoked'
          ? { 'Set-Cookie': buildClearSessionCookie(request) }
          : {};
      return jsonResponse(
        {
          status: resolved.status === 'service_disabled' ? 'unconfigured' : 'guest',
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

    const isRegister = path === '/api/auth/register';
    const rl = await checkRateLimit(
      env.DB,
      env,
      request,
      isRegister ? 'auth_register' : 'auth_sign_in',
      isRegister ? 10 : 20,
      isRegister ? 300 : 60,
      { failClosed: true },
    );
    if (!rl.allowed) {
      if (rl.unavailable) {
        return errorResponse(
          'rate_limit_unavailable',
          'Authentication temporarily unavailable.',
          503,
          { retryable: true },
        );
      }
      return jsonResponse(
        { ok: false, error: 'rate_limited', message: 'Too many requests.' },
        429,
        { 'Retry-After': String(rl.retryAfter) },
      );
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
        authResult.status === 401 ||
        authResult.status === 403 ||
        authResult.status === 409 ||
        authResult.status === 428 ||
        authResult.status === 429
          ? authResult.status
          : 503;
      return errorResponse(authResult.code, 'Authentication failed.', status, {
        ...(authResult.transient ? { retryable: true } : {}),
      });
    }

    const accountId = String(authResult.data?.accountId ?? '').trim();
    const aerisGrant =
      typeof authResult.data?.grant === 'string' && authResult.data.grant.length >= 16
        ? authResult.data.grant
        : '';
    if (!accountId || accountId.length > 128 || !aerisGrant) {
      return errorResponse('aeris_invalid_response', 'Invalid identity response.', 502);
    }

    // Authoritative authKind comes ONLY from server operation (never client body).
    const authKind = isRegister ? 'new_registration' : 'existing_login';
    const displayHint = safeDisplayHint(authResult.data?.displayHint ?? username);

    const opaqueToken = randomOpaqueToken(32);
    const tokenHash = await sha256Hex(opaqueToken);
    const localExp = unixSeconds() + getSessionTtlSeconds();
    const remoteExp = Number(authResult.data?.exp);
    const expiresAt =
      Number.isFinite(remoteExp) && remoteExp > unixSeconds()
        ? Math.min(localExp, Math.floor(remoteExp))
        : localExp;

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

    // Server-verified auth_success telemetry (deduplicated per account for new_registration).
    const isTestEnv = String(env?.GAME_ENV ?? '').toLowerCase() === 'test' ? 1 : 0;
    await recordServerVerifiedEvent(env.DB, env, {
      eventName: 'auth_success',
      dedupeRaw: isRegister ? `reg:${accountId}` : `login:${tokenHash}`,
      authKind,
      outcome: 'ok',
      isTest: isTestEnv,
    });

    return jsonResponse(
      {
        ok: true,
        status: 'authenticated',
        sessionActive: true,
        displayHint,
        authKind,
      },
      isRegister ? 201 : 200,
      {
        'Set-Cookie': buildSessionCookie(
          request,
          opaqueToken,
          Math.max(1, expiresAt - unixSeconds()),
        ),
      },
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

    // Strict fail-closed session verification against Aeris.
    const resolved = await resolveAuthenticatedSession(request, env, aerisClient);
    if (
      resolved.status === 'service_disabled' ||
      resolved.status === 'upstream_unavailable' ||
      resolved.status === 'unavailable'
    ) {
      return errorResponse(
        resolved.status === 'service_disabled'
          ? 'aeris_not_configured'
          : 'aeris_unavailable',
        'Identity verification temporarily unavailable. Existing cloud saves are preserved.',
        503,
        { retryable: resolved.status === 'upstream_unavailable' },
      );
    }
    if (resolved.status !== 'authenticated') {
      return jsonResponse(
        {
          ok: false,
          error: resolved.status === 'expired' ? 'session_expired' : 'unauthorized',
          message: 'Valid Aeris session required for cloud saves.',
        },
        401,
        { 'Set-Cookie': buildClearSessionCookie(request) },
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
      const isTestEnv = String(env?.GAME_ENV ?? '').toLowerCase() === 'test' ? 1 : 0;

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

        await recordServerVerifiedEvent(env.DB, env, {
          eventName: 'save_result',
          dedupeRaw: `save:${accountId}:${caseId}`,
          outcome: 'ok',
          actionKind: 'save_upload',
          isTest: isTestEnv,
        });

        return jsonResponse({
          ok: true,
          mode: 'cloud',
          revision: nextRev,
          updatedAt: nowIso,
        });
      }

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

      await recordServerVerifiedEvent(env.DB, env, {
        eventName: 'save_result',
        dedupeRaw: `save:${accountId}:${caseId}`,
        outcome: 'ok',
        actionKind: 'save_upload',
        isTest: isTestEnv,
      });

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
    const rl = await checkRateLimit(env.DB, env, request, 'telemetry_ingest', 60, 60);
    if (!rl.allowed) {
      return jsonResponse(
        { ok: false, error: 'rate_limited', message: 'Too many telemetry events.' },
        429,
        { 'Retry-After': String(rl.retryAfter) },
      );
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

    // SECURITY: clients MUST NOT forge server-verified auth_success or save_result: ok!
    if (ev.name === 'auth_success') {
      return errorResponse(
        'server_verified_event_only',
        'auth_success is recorded exclusively by the server after Aeris verification.',
        403,
      );
    }
    if (ev.name === 'save_result' && ev.outcome === 'ok') {
      return errorResponse(
        'server_verified_event_only',
        'save_result success is recorded exclusively by the server after D1 write.',
        403,
      );
    }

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

    // Opportunistic retention cleanup of expired raw events & dedupe entries (> 30 days).
    await pruneExpiredTelemetry(env.DB);

    await env.DB.prepare(
      `INSERT INTO telemetry_events (
         event_name, occurred_at, session_key, stage_code, rule_code,
         ending_code, outcome, auth_kind, action_kind, hint_tier, elapsed_ms, is_test, event_source
       ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, 'client')`,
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

    // Apply 30-day raw-event retention before computing the read-only summary report.
    await pruneExpiredTelemetry(env.DB);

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
      `SELECT event_name, occurred_at, session_key, stage_code, rule_code, ending_code, outcome, auth_kind, action_kind, hint_tier, elapsed_ms, is_test, event_source
       FROM telemetry_events ${where} ORDER BY occurred_at ASC`,
    );
    const result = params.length ? await stmt.bind(...params).all() : await stmt.all();
    const rows = Array.isArray(result?.results) ? result.results : [];

    return jsonResponse(buildTelemetryReport(rows, { includeTest, from, to }));
  }

  return errorResponse('not_found', 'Not found.', 404);
}
