import type { CaseContentPack } from '../caseSchema.ts';
import { CASE_001_ASSETS } from './assets.ts';
import { CASE_001_CHARACTERS, CASE_001_RELATIONSHIPS } from './characters.ts';
import { CASE_001_ENDINGS, CASE_001_INSUFFICIENT_FEEDBACK } from './endings.ts';
import { CASE_001_EVIDENCE_ITEMS, CASE_001_EVIDENCE_PACKAGES } from './evidence.ts';
import { CASE_001_METADATA } from './metadata.ts';
import { CASE_001_STAGES } from './stages.ts';
import { CASE_001_TIMELINE } from './timeline.ts';
import { CASE_001_TRIGGERS } from './triggers.ts';

/**
 * Formal Case 001 data pack (data strictly separated from runtime engine & UI).
 * Future cases (case002, ...) can implement the exact same CaseContentPack interface.
 */
export const CASE_001_CONTENT_PACK: CaseContentPack = {
  metadata: CASE_001_METADATA,
  assets: CASE_001_ASSETS,
  characters: CASE_001_CHARACTERS,
  relationships: CASE_001_RELATIONSHIPS,
  stages: CASE_001_STAGES,
  timeline: CASE_001_TIMELINE,
  evidencePackages: CASE_001_EVIDENCE_PACKAGES,
  evidenceItems: CASE_001_EVIDENCE_ITEMS,
  triggers: CASE_001_TRIGGERS,
  endings: CASE_001_ENDINGS,
  insufficientFeedback: CASE_001_INSUFFICIENT_FEEDBACK,
};
