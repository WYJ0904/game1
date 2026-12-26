import type {
  AnonymousTelemetryEvent,
  SanitizedTelemetryPayload,
  TelemetryAdapter,
} from './types';

const ONCE_PER_SESSION = new Set<string>([
  'game_open',
  'case_start',
  'first_clue',
  'first_report',
  'case_completed',
]);

function generateEphemeralSessionKey(): string {
  const bytes = new Uint8Array(18);
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

const VALID_STAGES = new Set(['S1', 'S2', 'S3', 'S4', 'S5', 'S6']);
const VALID_ENDINGS = new Set(['END-A', 'END-B', 'END-C', 'END-D']);
const VALID_RULE = /^[A-Za-z0-9_-]{1,32}$/;

/**
 * Strips any unexpected/sensitive fields (e.g. meta, raw prose, account IDs, URLs, IPs)
 * so only strictly allow-listed anonymous funnel fields can ever leave the browser.
 */
export function sanitizeTelemetryEvent(
  event: AnonymousTelemetryEvent,
  sessionKey: string,
): SanitizedTelemetryPayload {
  const payload: {
    name: AnonymousTelemetryEvent['name'];
    timestamp: string;
    sessionKey: string;
    stageCode?: string;
    ruleCode?: string;
    endingCode?: string;
    outcome?: AnonymousTelemetryEvent['outcome'];
    authKind?: AnonymousTelemetryEvent['authKind'];
    actionKind?: AnonymousTelemetryEvent['actionKind'];
    hintTier?: 1 | 2 | 3;
    elapsedMs?: number;
    isTest?: boolean;
  } = {
    name: event.name,
    timestamp: event.timestamp,
    sessionKey,
  };

  if (event.stageCode && VALID_STAGES.has(event.stageCode)) {
    payload.stageCode = event.stageCode;
  }
  if (event.ruleCode && VALID_RULE.test(event.ruleCode)) {
    payload.ruleCode = event.ruleCode;
  }
  if (event.endingCode && VALID_ENDINGS.has(event.endingCode)) {
    payload.endingCode = event.endingCode;
  }
  if (event.outcome) {
    payload.outcome = event.outcome;
  }
  if (event.authKind) {
    payload.authKind = event.authKind;
  }
  if (event.actionKind) {
    payload.actionKind = event.actionKind;
  }
  if (event.hintTier === 1 || event.hintTier === 2 || event.hintTier === 3) {
    payload.hintTier = event.hintTier;
  }
  if (
    typeof event.elapsedMs === 'number' &&
    Number.isFinite(event.elapsedMs) &&
    event.elapsedMs >= 0 &&
    event.elapsedMs <= 86400000
  ) {
    payload.elapsedMs = Math.round(event.elapsedMs);
  }
  if (event.isTest === true) {
    payload.isTest = true;
  }
  return payload;
}

/**
 * No-op telemetry adapter used when telemetry is disabled or unconfigured.
 * Telemetry failures or disabled states MUST never interrupt gameplay.
 */
export function createNoOpTelemetryAdapter(): TelemetryAdapter {
  return {
    isConfigured: false,
    track(_event: AnonymousTelemetryEvent): void {
      // Intentionally no-op when disabled.
    },
  };
}

export interface HttpTelemetryAdapterOptions {
  readonly endpoint: string;
  readonly isTest?: boolean;
  readonly fetchImpl?: typeof fetch;
  readonly useBeacon?: boolean;
  readonly onDispatched?: (payload: SanitizedTelemetryPayload) => void;
}

/**
 * Privacy-minimized anonymous telemetry adapter (Task 21-B).
 * - Uses an ephemeral in-memory random session key (never written to localStorage, zero fingerprinting).
 * - Deduplicates first-time / once-per-session / per-stage events client-side (server also deduplicates).
 * - Completely non-blocking: swallows all network errors and respects Do Not Track.
 */
export function createHttpTelemetryAdapter(
  options: HttpTelemetryAdapterOptions,
): TelemetryAdapter & {
  readonly resetSession: () => void;
  readonly getSessionKey: () => string;
} {
  const fetchImpl = options.fetchImpl ?? globalThis.fetch?.bind(globalThis);
  let sessionKey = generateEphemeralSessionKey();
  const seenKeys = new Set<string>();

  function shouldSend(payload: SanitizedTelemetryPayload): boolean {
    if (typeof navigator !== 'undefined' && navigator.doNotTrack === '1') {
      return false;
    }
    let key: string | null = null;
    if (ONCE_PER_SESSION.has(payload.name)) {
      key = payload.name;
    } else if (payload.name === 'chapter_reached' && payload.stageCode) {
      key = `chapter_reached:${payload.stageCode}`;
    } else if (payload.name === 'ending_seen' && payload.endingCode) {
      key = `ending_seen:${payload.endingCode}`;
    }
    if (key) {
      if (seenKeys.has(key)) return false;
      seenKeys.add(key);
    }
    return true;
  }

  return {
    isConfigured: true,
    getSessionKey: () => sessionKey,
    resetSession: () => {
      sessionKey = generateEphemeralSessionKey();
      seenKeys.clear();
    },
    track(event: AnonymousTelemetryEvent): void {
      try {
        const sanitized = sanitizeTelemetryEvent(
          { ...event, isTest: options.isTest ?? event.isTest },
          sessionKey,
        );
        if (!shouldSend(sanitized)) return;
        options.onDispatched?.(sanitized);

        const body = JSON.stringify(sanitized);
        if (
          options.useBeacon !== false &&
          typeof navigator !== 'undefined' &&
          typeof navigator.sendBeacon === 'function'
        ) {
          const blob = new Blob([body], { type: 'application/json' });
          if (navigator.sendBeacon(options.endpoint, blob)) {
            return;
          }
        }
        if (fetchImpl) {
          void fetchImpl(options.endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body,
            keepalive: true,
            credentials: 'omit',
          }).catch(() => {
            // Telemetry failure MUST never affect gameplay.
          });
        }
      } catch {
        // Swallow any unexpected serialization/runtime error.
      }
    },
  };
}
