import { CASE_001_CONTENT_PACK } from '../src/content/case001/index.ts';
import { validateCaseContentPack } from '../src/content/validator.ts';

const report = validateCaseContentPack(CASE_001_CONTENT_PACK);

console.log(
  `[validate-content] ${report.caseId} v${report.contentVersion} — ${report.valid ? 'VALID' : 'INVALID'}`,
);
console.log(
  `[validate-content] characters=${report.stats.characters} relationships=${report.stats.relationships} characterAssets=${report.stats.characterAssets} (${report.stats.characterPortraits} portraits + ${report.stats.characterSheets} sheets)`,
);
console.log(
  `[validate-content] stages=${report.stats.stages} timeline=${report.stats.timelineEvents} packages=${report.stats.evidencePackages} items=${report.stats.evidenceItems} versions=${report.stats.evidenceVersions} triggers=${report.stats.triggers} endings=${report.stats.endings}`,
);
console.log(
  `[validate-content] reachability: stages=${report.stats.reachableStages}/${report.stats.stages} items=${report.stats.reachableItems}/${report.stats.evidenceItems} versions=${report.stats.reachableVersions}/${report.stats.evidenceVersions} triggers=${report.stats.reachableTriggers}/${report.stats.triggers}`,
);
console.log(
  `[validate-content] pre-confession resolvable triggers: ${report.stats.preConfessionReachableTriggers.join(', ')}`,
);

if (report.warnings.length > 0) {
  console.warn(`[validate-content] warnings (${report.warnings.length}):`);
  for (const w of report.warnings) {
    console.warn(`  WARN [${w.code}] ${w.path}: ${w.message}`);
  }
}

if (!report.valid) {
  console.error(`[validate-content] errors (${report.errors.length}):`);
  for (const e of report.errors) {
    console.error(`  ERROR [${e.code}] ${e.path}: ${e.message}`);
  }
  process.exit(1);
}
