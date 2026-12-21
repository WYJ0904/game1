import { CASE_001_ITEMS_PART1, CASE_001_PACKAGES_PART1 } from './evidencePart1.ts';
import { CASE_001_ITEMS_PART2, CASE_001_PACKAGES_PART2 } from './evidencePart2.ts';

export const CASE_001_EVIDENCE_PACKAGES = [
  ...CASE_001_PACKAGES_PART1,
  ...CASE_001_PACKAGES_PART2,
] as const;

export const CASE_001_EVIDENCE_ITEMS = [
  ...CASE_001_ITEMS_PART1,
  ...CASE_001_ITEMS_PART2,
] as const;
