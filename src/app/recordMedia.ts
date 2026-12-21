/**
 * UI-layer photographic plate mapping for Case 001 evidence items and packages.
 * Reuses only approved, spoiler-free atmospheric photographs in public/assets/.
 * Character portraits remain deferred until Task 18 physical asset verification.
 */
export interface RecordMediaAsset {
  readonly src: string;
  readonly alt: Readonly<Record<'zh-CN' | 'en-US', string>>;
}

export const HERO_OPENING_MEDIA: RecordMediaAsset = {
  src: '/assets/hero-opening.jpg',
  alt: {
    'zh-CN': '雨夜微光下的建筑档案长廊',
    'en-US': 'Dimly lit architectural archive corridor on a rainy night',
  },
};

const MEDIA_CORRIDOR: RecordMediaAsset = {
  src: '/assets/record-entry-corridor.jpg',
  alt: {
    'zh-CN': '雨滴落于磨砂玻璃上的夜间入口走廊',
    'en-US': 'Rain-streaked nocturnal lobby glass entrance',
  },
};

const MEDIA_DESK: RecordMediaAsset = {
  src: '/assets/record-receipt-desk.jpg',
  alt: {
    'zh-CN': '冷白光束下的黑色桌面档案纸与钢笔',
    'en-US': 'Archival sheets and steel pen on a dark matte desk',
  },
};

const MEDIA_STREET: RecordMediaAsset = {
  src: '/assets/record-control-street.jpg',
  alt: {
    'zh-CN': '深夜细雨中空旷的城市高架桥远景',
    'en-US': 'Empty rain-wet city overpass at midnight',
  },
};

const RECORD_MEDIA_MAP: Readonly<Record<string, RecordMediaAsset>> = {
  // Formal Case 001 packages (E01–E10)
  E01: MEDIA_DESK,
  E02: MEDIA_DESK,
  E03: MEDIA_CORRIDOR,
  E04: MEDIA_STREET,
  E05: MEDIA_CORRIDOR,
  E06: MEDIA_DESK,
  E07: MEDIA_STREET,
  E08: MEDIA_DESK,
  E09: MEDIA_CORRIDOR,
  E10: MEDIA_STREET,

  // Formal Case 001 items — distinct atmospheric assignments
  'E01-A': MEDIA_DESK,
  'E01-B': MEDIA_CORRIDOR,
  'E02-A': MEDIA_STREET,
  'E02-B': MEDIA_DESK,
  'E03-A': MEDIA_CORRIDOR,
  'E03-B': MEDIA_CORRIDOR,
  'E03-C': MEDIA_STREET,
  'E04-A': MEDIA_STREET,
  'E04-B': MEDIA_DESK,

  // Task 01 synthetic fixtures (retained solely for legacy unit tests)
  'DEMO-01': MEDIA_CORRIDOR,
  'DEMO-02': MEDIA_DESK,
  'DEMO-03': MEDIA_STREET,
};

export function getRecordMedia(recordOrPackageId: string): RecordMediaAsset {
  const direct = RECORD_MEDIA_MAP[recordOrPackageId];
  if (direct) return direct;
  const packagePrefix = recordOrPackageId.split('-')[0];
  if (packagePrefix && RECORD_MEDIA_MAP[packagePrefix]) {
    return RECORD_MEDIA_MAP[packagePrefix];
  }
  return MEDIA_DESK;
}
