/**
 * Exact 14 anonymous funnel event contracts from Section 13.1 of the formal plan.
 * Strictly prohibits account IDs, raw testimony text, PII, browser fingerprints, or precise location.
 */
export const TELEMETRY_EVENT_NAMES = [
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
] as const;

export type TelemetryEventName = (typeof TELEMETRY_EVENT_NAMES)[number];

export type TelemetryOutcome = 'ok' | 'insufficient' | 'fail' | 'unknown';
export type TelemetryAuthKind = 'existing_login' | 'new_registration' | 'unverified';
export type TelemetryActionKind =
  | 'signin_click'
  | 'register_click'
  | 'save_upload'
  | 'save_restore'
  | 'save_conflict'
  | 'share_copy'
  | 'share_native'
  | 'share_card'
  | 'replay_new_run'
  | 'replay_return_snapshot'
  | 'true_ending_objective'
  | 'true_ending_post_confession';

export interface AnonymousTelemetryEvent {
  readonly name: TelemetryEventName;
  readonly timestamp: string;
  readonly stageCode?: string;
  readonly ruleCode?: string;
  readonly endingCode?: string;
  readonly outcome?: TelemetryOutcome;
  readonly authKind?: TelemetryAuthKind;
  readonly actionKind?: TelemetryActionKind;
  readonly hintTier?: 1 | 2 | 3;
  readonly elapsedMs?: number;
  readonly isTest?: boolean;
  readonly meta?: Readonly<Record<string, string | number | boolean>>;
}

export interface SanitizedTelemetryPayload {
  readonly name: TelemetryEventName;
  readonly timestamp: string;
  readonly sessionKey: string;
  readonly stageCode?: string;
  readonly ruleCode?: string;
  readonly endingCode?: string;
  readonly outcome?: TelemetryOutcome;
  readonly authKind?: TelemetryAuthKind;
  readonly actionKind?: TelemetryActionKind;
  readonly hintTier?: 1 | 2 | 3;
  readonly elapsedMs?: number;
  readonly isTest?: boolean;
}

export interface TelemetryAdapter {
  readonly isConfigured: boolean;
  track: (event: AnonymousTelemetryEvent) => void;
}
