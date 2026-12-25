import { resolvePublicAssetUrl } from './assetUrl';

/**
 * UI-layer visual plate mapping for Case 001 evidence items and packages.
 * Explicitly separates verified original scene schematics (isAtmospheric: false)
 * from atmospheric mood photographs (isAtmospheric: true) so atmosphere images
 * are never mispresented as actual crime-scene photography or CCTV footage.
 * Character portraits and atmospheric plates are served as optimized WebP (q85) from
 * public/assets/ while untouched original JPEGs are preserved under assets-originals/.
 */
export interface RecordMediaAsset {
  readonly src: string;
  readonly alt: Readonly<Record<'zh-CN' | 'en-US', string>>;
  readonly isAtmospheric: boolean;
}

export const HERO_OPENING_MEDIA: RecordMediaAsset = {
  src: resolvePublicAssetUrl('/assets/hero-opening.webp'),
  alt: {
    'zh-CN': '雨夜微光下的建筑档案长廊（氛围画面）',
    'en-US': 'Dimly lit architectural archive corridor on a rainy night (mood plate)',
  },
  isAtmospheric: true,
};

export const SCENE_FLOORPLAN_MEDIA: RecordMediaAsset = {
  src: resolvePublicAssetUrl('/assets/scene-office-floorplan.svg'),
  alt: {
    'zh-CN': 'Veyl Systems CTO 办公室非血腥平面示意图（非实际现场照片）',
    'en-US':
      'Veyl Systems CTO office non-graphic floor schematic (illustrative, not a photograph)',
  },
  isAtmospheric: false,
};

export const MEDIA_CORRIDOR: RecordMediaAsset = {
  src: resolvePublicAssetUrl('/assets/record-entry-corridor.webp'),
  alt: {
    'zh-CN': '雨滴落于磨砂玻璃上的夜间入口走廊（氛围画面）',
    'en-US': 'Rain-streaked nocturnal lobby glass entrance (mood plate)',
  },
  isAtmospheric: true,
};

export const MEDIA_DESK: RecordMediaAsset = {
  src: resolvePublicAssetUrl('/assets/record-receipt-desk.webp'),
  alt: {
    'zh-CN': '冷白光束下的黑色桌面档案纸与钢笔（氛围画面）',
    'en-US': 'Archival sheets and steel pen on a dark matte desk (mood plate)',
  },
  isAtmospheric: true,
};

export const MEDIA_STREET: RecordMediaAsset = {
  src: resolvePublicAssetUrl('/assets/record-control-street.webp'),
  alt: {
    'zh-CN': '深夜细雨中空旷的城市高架桥远景（氛围画面）',
    'en-US': 'Empty rain-wet city overpass at midnight (mood plate)',
  },
  isAtmospheric: true,
};

export const MEDIA_CCTV_INCIDENT_THUMB: RecordMediaAsset = {
  src: resolvePublicAssetUrl('/assets/cctv/e03a-frame-01.jpg'),
  alt: {
    'zh-CN': '案发当晚电梯监控画面缩略图',
    'en-US': 'Incident-night elevator CCTV thumbnail',
  },
  isAtmospheric: false,
};

export const MEDIA_CCTV_REFERENCE_THUMB: RecordMediaAsset = {
  src: resolvePublicAssetUrl('/assets/cctv/e03b-frame-01.jpg'),
  alt: {
    'zh-CN': '历史电梯监控关键帧缩略图',
    'en-US': 'Historical elevator CCTV keyframe thumbnail',
  },
  isAtmospheric: false,
};

export const MEDIA_ROBIN_PUBLIC_THUMB: RecordMediaAsset = {
  src: resolvePublicAssetUrl('/assets/characters/robin_public.webp'),
  alt: {
    'zh-CN': 'Robin Hale 公开身份人物肖像',
    'en-US': 'Robin Hale public identity portrait',
  },
  isAtmospheric: false,
};

export const MEDIA_ELLIOT_THUMB: RecordMediaAsset = {
  src: resolvePublicAssetUrl('/assets/characters/elliot_shaw.webp'),
  alt: {
    'zh-CN': 'Elliot Shaw 正式人物肖像',
    'en-US': 'Elliot Shaw official portrait',
  },
  isAtmospheric: false,
};

export const MEDIA_DANIEL_THUMB: RecordMediaAsset = {
  src: resolvePublicAssetUrl('/assets/characters/daniel_reed.webp'),
  alt: {
    'zh-CN': 'Daniel Reed 正式人物肖像',
    'en-US': 'Daniel Reed official portrait',
  },
  isAtmospheric: false,
};

const RECORD_MEDIA_MAP: Readonly<Record<string, RecordMediaAsset>> = {
  // Formal Case 001 packages (E01–E10)
  E01: SCENE_FLOORPLAN_MEDIA,
  E02: MEDIA_DESK,
  E03: MEDIA_CORRIDOR,
  E04: MEDIA_STREET,
  E05: MEDIA_CORRIDOR,
  E06: MEDIA_DESK,
  E07: MEDIA_STREET,
  E08: MEDIA_DESK,
  E09: MEDIA_CORRIDOR,
  E10: MEDIA_STREET,

  // Formal Case 001 items — distinct visual assignments
  'E01-A': MEDIA_DESK,
  'E01-B': SCENE_FLOORPLAN_MEDIA,
  'E02-A': MEDIA_STREET,
  'E02-B': MEDIA_DESK,
  'E03-A': MEDIA_CCTV_INCIDENT_THUMB,
  'E03-B': MEDIA_CCTV_REFERENCE_THUMB,
  'E03-C': MEDIA_STREET,
  'E04-A': MEDIA_STREET,
  'E04-B': MEDIA_ROBIN_PUBLIC_THUMB,
  'E07-B': MEDIA_ELLIOT_THUMB,
  'E10-C': MEDIA_DANIEL_THUMB,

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
