import { describe, expect, it } from 'vitest';
import { enUS } from '@/modules/i18n/messages/en-US';
import { zhCN } from '@/modules/i18n/messages/zh-CN';
import { DEMO_CONTENT_PACK } from '@/content';

describe('bilingual dictionary & fixture parity', () => {
  it('defines the exact same message keys for zh-CN and en-US', () => {
    const zhKeys = Object.keys(zhCN).sort();
    const enKeys = Object.keys(enUS).sort();
    expect(zhKeys).toEqual(enKeys);
  });

  it('keeps no empty translation values', () => {
    for (const [key, value] of Object.entries(zhCN)) {
      expect(value.trim().length, `zh-CN.${key}`).toBeGreaterThan(0);
    }
    for (const [key, value] of Object.entries(enUS)) {
      expect(value.trim().length, `en-US.${key}`).toBeGreaterThan(0);
    }
  });

  it('marks Task 01 fixture strictly as demo-only with bilingual entries', () => {
    expect(DEMO_CONTENT_PACK.isDemoOnly).toBe(true);
    expect(DEMO_CONTENT_PACK.records.length).toBeGreaterThanOrEqual(3);
    for (const record of DEMO_CONTENT_PACK.records) {
      expect(record.isDemoFixture).toBe(true);
      expect(record.title['zh-CN'].length).toBeGreaterThan(0);
      expect(record.title['en-US'].length).toBeGreaterThan(0);
      for (const version of record.versions) {
        expect(version.summary['zh-CN'].length).toBeGreaterThan(0);
        expect(version.summary['en-US'].length).toBeGreaterThan(0);
      }
    }
  });
});
