#!/usr/bin/env node
/**
 * Protected read-only CLI summary report viewer for Case Fracture (Task 21-B).
 * Fetches /api/telemetry/report using TELEMETRY_REPORT_TOKEN from env (never argv/URL)
 * and formats a concise funnel summary without any PII or account identifiers.
 *
 * Usage:
 *   TELEMETRY_REPORT_URL=https://game.thewyj.uk/api/telemetry/report \
 *   TELEMETRY_REPORT_TOKEN=<secret> \
 *   node scripts/telemetry-report.mjs [--from ISO] [--to ISO] [--include-test] [--json]
 */

const endpoint = process.env.TELEMETRY_REPORT_URL?.trim();
const token = process.env.TELEMETRY_REPORT_TOKEN?.trim();

if (!endpoint || !token) {
  console.error(
    'Missing TELEMETRY_REPORT_URL or TELEMETRY_REPORT_TOKEN environment variables.',
  );
  process.exit(1);
}

const args = process.argv.slice(2);
const url = new URL(endpoint);
const fromIdx = args.indexOf('--from');
const toIdx = args.indexOf('--to');
if (fromIdx >= 0 && args[fromIdx + 1]) url.searchParams.set('from', args[fromIdx + 1]);
if (toIdx >= 0 && args[toIdx + 1]) url.searchParams.set('to', args[toIdx + 1]);
if (args.includes('--include-test')) url.searchParams.set('includeTest', 'true');

const res = await fetch(url, {
  headers: { Authorization: `Bearer ${token}` },
});

if (!res.ok) {
  console.error(`Report request failed with HTTP ${res.status}`);
  process.exit(1);
}

const report = await res.json();
if (args.includes('--json')) {
  console.log(JSON.stringify(report, null, 2));
  process.exit(0);
}

const pct = (v) => (v === null || v === undefined ? 'N/A' : `${(v * 100).toFixed(1)}%`);
const f = report.funnel;
const a = report.aerisConversion;

console.log(`Case Fracture — Anonymous Funnel Report (${report.generatedAt})`);
console.log(
  `Events included: ${report.includedEvents} (test excluded: ${report.testSessionsExcluded})`,
);
console.log('');
console.log(`Observed sessions (game_open): ${f.observedSessions}`);
console.log(
  `Started sessions (case_start): ${f.startedSessions} (${pct(f.startRate.value)})`,
);
console.log(
  `First clue (first_clue):       ${f.firstClueSessions} (${pct(f.firstClueConversion.value)}) | median ${f.medianTimeToFirstClueMs ?? 'N/A'} ms`,
);
console.log(
  `First report (first_report):   ${f.firstReportSessions} (${pct(f.firstReportRate.value)})`,
);
console.log(
  `Completed (case_completed):    ${f.completedSessions} (${pct(f.completionRate.value)})`,
);
console.log(
  `True ending (END-D):           ${f.trueEndingSessions} (${pct(f.trueEndingRate.value)})`,
);
console.log(
  `Replay (replay_start):         ${f.replaySessions} (${pct(f.replayRate.value)})`,
);
console.log(
  `Share intent (share_action):   ${f.shareIntentSessions} (${pct(f.shareIntentRate.value)})`,
);
console.log('');
console.log('Stage drop-off:');
for (const s of f.stageFunnel) {
  console.log(
    `  ${s.stageCode}: ${s.reachedSessions} sessions (retention from prev: ${pct(s.retentionFromPrev)}, drop-off: ${s.dropOffCount})`,
  );
}
console.log('');
console.log('Aeris conversion (strictly separated bases — no cross-basis ratios):');
console.log(`  [Client anon sessions] Sign-in clicks:  ${a.authEntrySignInSessions}`);
console.log(`  [Client anon sessions] Register clicks: ${a.authEntryRegisterSessions}`);
console.log(
  `  [Server HMAC-deduped]  Existing logins: ${a.verifiedExistingLoginSessions}`,
);
console.log(
  `  [Server HMAC-deduped]  NEW accounts:    ${a.verifiedNewRegistrationSessions}`,
);
console.log(`  [Server HMAC-deduped]  Saved accounts:  ${a.cloudSaveSuccessSessions}`);
console.log(
  `  [Unverified client]    Rejected/unver.: ${a.unverifiedAuthSuccessSessions}`,
);
console.log('');
console.log('Collection gaps:');
for (const g of report.collectionGaps) {
  console.log(`  - ${g}`);
}
