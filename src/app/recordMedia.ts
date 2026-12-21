/**
 * UI-layer photographic plate mapping for Task 01 synthetic demo records.
 * Keeps `src/content/schema.ts` and `mockFixture.ts` untouched to avoid
 * interfering with ongoing Task 02 content schema development.
 */
export interface RecordMediaAsset {
  readonly src: string;
  readonly altKey: 'zh-CN' | 'en-US';
  readonly alt: Readonly<Record<'zh-CN' | 'en-US', string>>;
}

export const HERO_OPENING_MEDIA = {
  src: '/assets/hero-opening.jpg',
  alt: {
    'zh-CN': '雨夜微光下的建筑档案长廊',
    'en-US': 'Dimly lit architectural archive corridor on a rainy night',
  },
} as const;

const RECORD_MEDIA_MAP: Readonly<
  Record<
    string,
    { readonly src: string; readonly alt: Readonly<Record<'zh-CN' | 'en-US', string>> }
  >
> = {
  'DEMO-01': {
    src: '/assets/record-entry-corridor.jpg',
    alt: {
      'zh-CN': '雨滴落于磨砂玻璃上的夜间入口走廊',
      'en-US': 'Rain-streaked nocturnal lobby glass entrance',
    },
  },
  'DEMO-02': {
    src: '/assets/record-receipt-desk.jpg',
    alt: {
      'zh-CN': '冷白光束下的黑色桌面空白档案纸与钢笔',
      'en-US': 'Blank archival sheets and steel pen on a dark matte desk',
    },
  },
  'DEMO-03': {
    src: '/assets/record-control-street.jpg',
    alt: {
      'zh-CN': '深夜细雨中空旷的城市高架桥远景',
      'en-US': 'Empty rain-wet city overpass at midnight',
    },
  },
};

const FALLBACK_MEDIA = {
  src: '/assets/record-receipt-desk.jpg',
  alt: {
    'zh-CN': '档案影像占位画面',
    'en-US': 'Archive visual placeholder',
  },
} as const;

export function getRecordMedia(recordId: string) {
  return RECORD_MEDIA_MAP[recordId] ?? FALLBACK_MEDIA;
}
