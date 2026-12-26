export const SUPPORTED_CASE_IDS = new Set(['case-001-final-command']);
export const SUPPORTED_CONTENT_VERSION = '1.0.0';
export const SUPPORTED_LOCALES = new Set(['zh-CN', 'en-US']);
export const SUPPORTED_STAGES = new Set(['S1', 'S2', 'S3', 'S4', 'S5', 'S6']);
export const SUPPORTED_ENDINGS = new Set(['END-A', 'END-B', 'END-C', 'END-D']);

export const ALLOWED_SAVE_KEYS = new Set([
  'caseId',
  'contentVersion',
  'locale',
  'stage',
  'unlockedEvidenceIds',
  'resolvedTriggerIds',
  'hintLevelByStage',
  'endingId',
  'expectedRevision',
  'updatedAt',
]);

export const TELEMETRY_EVENTS = new Set([
  'game_open',
  'case_start',
  'first_clue',
  'chapter_reached',
  'contradiction_result',
  'hint_used',
  'first_report',
  'ending_seen',
  'case_completed',
  'replay_start',
  'share_action',
  'auth_entry',
  'auth_success',
  'save_result',
]);

export const ALLOWED_TELEMETRY_KEYS = new Set([
  'name',
  'timestamp',
  'sessionKey',
  'stageCode',
  'ruleCode',
  'endingCode',
  'outcome',
  'authKind',
  'actionKind',
  'hintTier',
  'elapsedMs',
  'isTest',
]);

const ID_PATTERN = /^[A-Za-z0-9._:@-]{1,48}$/;
const SESSION_KEY_PATTERN = /^[A-Za-z0-9_-]{16,80}$/;

function isStringArray(value, maxLen = 128) {
  return (
    Array.isArray(value) &&
    value.length <= maxLen &&
    value.every((entry) => typeof entry === 'string' && ID_PATTERN.test(entry))
  );
}

export function validateSavePayload(raw, routeCaseId) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, code: 'invalid_save_payload' };
  }
  for (const key of Object.keys(raw)) {
    if (!ALLOWED_SAVE_KEYS.has(key)) {
      return { ok: false, code: 'unexpected_field', field: key };
    }
  }
  if (!SUPPORTED_CASE_IDS.has(routeCaseId) || raw.caseId !== routeCaseId) {
    return { ok: false, code: 'invalid_case_id' };
  }
  if (raw.contentVersion !== SUPPORTED_CONTENT_VERSION) {
    return { ok: false, code: 'incompatible_content_version' };
  }
  if (!SUPPORTED_LOCALES.has(raw.locale)) {
    return { ok: false, code: 'invalid_locale' };
  }
  if (!SUPPORTED_STAGES.has(raw.stage)) {
    return { ok: false, code: 'invalid_stage' };
  }
  if (!isStringArray(raw.unlockedEvidenceIds, 128)) {
    return { ok: false, code: 'invalid_unlocked_evidence' };
  }
  if (!isStringArray(raw.resolvedTriggerIds, 32)) {
    return { ok: false, code: 'invalid_resolved_triggers' };
  }
  if (
    !raw.hintLevelByStage ||
    typeof raw.hintLevelByStage !== 'object' ||
    Array.isArray(raw.hintLevelByStage)
  ) {
    return { ok: false, code: 'invalid_hint_levels' };
  }
  const cleanHints = {};
  for (const [k, v] of Object.entries(raw.hintLevelByStage)) {
    if (
      !SUPPORTED_STAGES.has(k) ||
      !Number.isInteger(v) ||
      Number(v) < 0 ||
      Number(v) > 3
    ) {
      return { ok: false, code: 'invalid_hint_levels' };
    }
    cleanHints[k] = Number(v);
  }
  if (raw.endingId !== null && !SUPPORTED_ENDINGS.has(raw.endingId)) {
    return { ok: false, code: 'invalid_ending_id' };
  }
  const expectedRevision =
    raw.expectedRevision === undefined || raw.expectedRevision === null
      ? null
      : Number(raw.expectedRevision);
  if (
    expectedRevision !== null &&
    (!Number.isInteger(expectedRevision) || expectedRevision < 0)
  ) {
    return { ok: false, code: 'invalid_expected_revision' };
  }

  return {
    ok: true,
    value: {
      caseId: routeCaseId,
      contentVersion: SUPPORTED_CONTENT_VERSION,
      locale: raw.locale,
      stage: raw.stage,
      unlockedEvidenceIds: [...new Set(raw.unlockedEvidenceIds)].sort(),
      resolvedTriggerIds: [...new Set(raw.resolvedTriggerIds)].sort(),
      hintLevelByStage: cleanHints,
      endingId: raw.endingId,
      expectedRevision,
    },
  };
}

export function validateTelemetryEvent(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, code: 'invalid_event' };
  }
  for (const key of Object.keys(raw)) {
    if (!ALLOWED_TELEMETRY_KEYS.has(key)) {
      return { ok: false, code: 'forbidden_telemetry_field', field: key };
    }
  }
  if (!TELEMETRY_EVENTS.has(raw.name)) {
    return { ok: false, code: 'unknown_telemetry_event' };
  }
  if (typeof raw.sessionKey !== 'string' || !SESSION_KEY_PATTERN.test(raw.sessionKey)) {
    return { ok: false, code: 'invalid_session_key' };
  }
  const occurredAt =
    typeof raw.timestamp === 'string' && !Number.isNaN(Date.parse(raw.timestamp))
      ? new Date(raw.timestamp).toISOString()
      : new Date().toISOString();

  const stageCode =
    raw.stageCode === undefined
      ? null
      : SUPPORTED_STAGES.has(raw.stageCode)
        ? raw.stageCode
        : null;
  if (raw.stageCode !== undefined && stageCode === null) {
    return { ok: false, code: 'invalid_stage_code' };
  }

  const ruleCode =
    raw.ruleCode === undefined
      ? null
      : typeof raw.ruleCode === 'string' && ID_PATTERN.test(raw.ruleCode)
        ? raw.ruleCode
        : null;
  if (raw.ruleCode !== undefined && ruleCode === null) {
    return { ok: false, code: 'invalid_rule_code' };
  }

  const endingCode =
    raw.endingCode === undefined
      ? null
      : SUPPORTED_ENDINGS.has(raw.endingCode)
        ? raw.endingCode
        : null;
  if (raw.endingCode !== undefined && endingCode === null) {
    return { ok: false, code: 'invalid_ending_code' };
  }

  const allowedOutcomes = new Set(['ok', 'insufficient', 'fail', 'unknown']);
  const outcome =
    raw.outcome === undefined
      ? null
      : allowedOutcomes.has(raw.outcome)
        ? raw.outcome
        : null;
  if (raw.outcome !== undefined && outcome === null) {
    return { ok: false, code: 'invalid_outcome' };
  }

  const allowedAuthKinds = new Set(['existing_login', 'new_registration', 'unverified']);
  const authKind =
    raw.authKind === undefined
      ? null
      : allowedAuthKinds.has(raw.authKind)
        ? raw.authKind
        : null;
  if (raw.authKind !== undefined && authKind === null) {
    return { ok: false, code: 'invalid_auth_kind' };
  }

  const allowedActionKinds = new Set([
    'signin_click',
    'register_click',
    'save_upload',
    'save_restore',
    'save_conflict',
    'share_copy',
    'share_native',
    'share_card',
    'replay_new_run',
    'replay_return_snapshot',
    'true_ending_objective',
    'true_ending_post_confession',
  ]);
  const actionKind =
    raw.actionKind === undefined
      ? null
      : allowedActionKinds.has(raw.actionKind)
        ? raw.actionKind
        : null;
  if (raw.actionKind !== undefined && actionKind === null) {
    return { ok: false, code: 'invalid_action_kind' };
  }

  const hintTier =
    raw.hintTier === undefined
      ? null
      : Number.isInteger(raw.hintTier) && raw.hintTier >= 1 && raw.hintTier <= 3
        ? Number(raw.hintTier)
        : null;
  if (raw.hintTier !== undefined && hintTier === null) {
    return { ok: false, code: 'invalid_hint_tier' };
  }

  const elapsedMs =
    raw.elapsedMs === undefined
      ? null
      : Number.isInteger(raw.elapsedMs) && raw.elapsedMs >= 0 && raw.elapsedMs <= 86400000
        ? Number(raw.elapsedMs)
        : null;
  if (raw.elapsedMs !== undefined && elapsedMs === null) {
    return { ok: false, code: 'invalid_elapsed_ms' };
  }

  return {
    ok: true,
    value: {
      name: raw.name,
      occurredAt,
      sessionKey: raw.sessionKey,
      stageCode,
      ruleCode,
      endingCode,
      outcome,
      authKind,
      actionKind,
      hintTier,
      elapsedMs,
      isTest: raw.isTest === true ? 1 : 0,
    },
  };
}
