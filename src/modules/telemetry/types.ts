/**
 * Exact 14 anonymous funnel event contracts from Section 13.1 of the formal plan.
 * Strictly prohibits account IDs, raw testimony text, PII, or precise location.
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

export interface AnonymousTelemetryEvent {
  readonly name: TelemetryEventName;
  readonly timestamp: string;
  readonly stageCode?: string;
  readonly ruleCode?: string;
  readonly endingCode?: string;
  readonly outcome?: 'ok' | 'insufficient' | 'fail' | 'unknown';
  readonly meta?: Readonly<Record<string, string | number | boolean>>;
}

export interface TelemetryAdapter {
  readonly isConfigured: boolean;
  track: (event: AnonymousTelemetryEvent) => void;
}
