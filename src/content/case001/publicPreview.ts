import type { LocalizedText } from '@/modules/i18n/types';

export interface HomePublicPreviewItem {
  readonly id: 'E01-A' | 'E02-A' | 'E03-A';
  readonly code: string;
  readonly title: LocalizedText;
  readonly source: LocalizedText;
  readonly recordedAt: string;
}

export interface HomePublicMetadata {
  readonly publicTitle: LocalizedText;
  readonly publicHook: LocalizedText;
  readonly settingSummary: LocalizedText;
  readonly previewItems: readonly HomePublicPreviewItem[];
}

/**
 * Lightweight, strictly spoiler-free public homepage subset of CASE_001_CONTENT_PACK.
 * Extracted so the initial home route does not download or parse the full case data pack.
 * Parity with CASE_001_CONTENT_PACK is enforced by unit tests.
 */
export const HOME_PUBLIC_METADATA: HomePublicMetadata = {
  publicTitle: {
    'zh-CN': '第001案 · 最后的指令',
    'en-US': 'Case 001 · The Final Command',
  },
  publicHook: {
    'zh-CN': '嫌疑人认罪了。证据似乎也全都吻合。你会就此结案吗？',
    'en-US': 'The suspect confessed. The evidence seems to fit. Will you close the case?',
  },
  settingSummary: {
    'zh-CN':
      '2045 年，架空英语国家；不绑定现实国家、真实公司或现行司法制度。全部科技、日志与医疗记录均为虚构剧情设定。',
    'en-US':
      'Year 2045 in an unnamed fictional English-speaking country, unbound to any real state, company, or legal system. All tech, logs, and medical records are strictly fictional.',
  },
  previewItems: [
    {
      id: 'E01-A',
      code: 'E01-A',
      title: {
        'zh-CN': '接警记录与案情摘要',
        'en-US': 'Dispatch Record & Case Summary',
      },
      source: {
        'zh-CN': '警方接警中心与初查档案',
        'en-US': 'Police Dispatch & Preliminary Case Log',
      },
      recordedAt: '约 21:20',
    },
    {
      id: 'E02-A',
      code: 'E02-A',
      title: {
        'zh-CN': '伤情与死亡时间区间鉴定',
        'en-US': 'Injuries & Estimated Death Window',
      },
      source: {
        'zh-CN': '法医鉴定中心',
        'en-US': 'Forensic Examination Center',
      },
      recordedAt: '次日 02:10',
    },
    {
      id: 'E03-A',
      code: 'E03-A',
      title: {
        'zh-CN': '案发当晚电梯监控片段',
        'en-US': 'Incident-Night Elevator CCTV Clip',
      },
      source: {
        'zh-CN': '大楼物业电梯监控系统',
        'en-US': 'Building Elevator CCTV Archive',
      },
      recordedAt: '21:10—21:17',
    },
  ],
};
