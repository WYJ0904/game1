import type { AssetId, EvidenceItemId } from '@/content';
import type { LocalizedText } from '@/modules/i18n/types';

export interface DouyinImageAsset {
  readonly src: string;
  readonly alt: LocalizedText;
  readonly isAtmospheric: boolean;
}

export interface DouyinCctvKeyframe {
  readonly id: string;
  readonly indexLabel: string;
  readonly timeSeconds: number | null;
  readonly src: string;
  readonly alt: LocalizedText;
}

export interface DouyinCctvSpec {
  readonly itemId: 'E03-A' | 'E03-B';
  readonly cameraCode: string;
  readonly isHistorical: boolean;
  readonly isContinuousVideo: false;
  readonly mediaKind: 'keyframe_sequence';
  readonly keyframes: readonly DouyinCctvKeyframe[];
}

/**
 * Pure JPG / accepted keyframe media map for the Douyin Canvas 2D runtime.
 * All atmospheric plates and character portraits come verbatim from archived
 * untouched originals in assets-originals/ (zero .webp, zero regeneration).
 * CCTV uses the 8 accepted keyframes (zero .mp4 / h5.video).
 */
export const DOUYIN_HERO_MEDIA: DouyinImageAsset = {
  src: 'assets/hero-opening.jpg',
  alt: {
    'zh-CN': '雨夜微光下的建筑档案长廊（氛围画面）',
    'en-US': 'Dimly lit architectural archive corridor on a rainy night (mood plate)',
  },
  isAtmospheric: true,
};

export const DOUYIN_CORRIDOR_MEDIA: DouyinImageAsset = {
  src: 'detail/assets/record-entry-corridor.jpg',
  alt: {
    'zh-CN': '雨滴落于磨砂玻璃上的夜间入口走廊（氛围画面）',
    'en-US': 'Rain-streaked nocturnal lobby glass entrance (mood plate)',
  },
  isAtmospheric: true,
};

export const DOUYIN_DESK_MEDIA: DouyinImageAsset = {
  src: 'detail/assets/record-receipt-desk.jpg',
  alt: {
    'zh-CN': '冷白光束下的黑色桌面档案纸与钢笔（氛围画面）',
    'en-US': 'Archival sheets and steel pen on a dark matte desk (mood plate)',
  },
  isAtmospheric: true,
};

export const DOUYIN_STREET_MEDIA: DouyinImageAsset = {
  src: 'detail/assets/record-control-street.jpg',
  alt: {
    'zh-CN': '深夜细雨中空旷的城市高架桥远景（氛围画面）',
    'en-US': 'Empty rain-wet city overpass at midnight (mood plate)',
  },
  isAtmospheric: true,
};

export const DOUYIN_CHARACTER_MEDIA: Readonly<
  Partial<Record<AssetId, DouyinImageAsset>>
> = {
  'ASSET-CHAR-ALEX-PUBLIC': {
    src: 'detail/assets/characters/alex_public.jpg',
    alt: {
      'zh-CN': 'Alex Morgan 正式人物肖像（公开身份）',
      'en-US': 'Official portrait of Alex Morgan (public identity)',
    },
    isAtmospheric: false,
  },
  'ASSET-CHAR-ALEX-PRIVATE': {
    src: 'detail/assets/characters/alex_private.jpg',
    alt: {
      'zh-CN': 'Alex Morgan 正式人物肖像（另一身体状态）',
      'en-US': 'Official portrait of Alex Morgan (alternate physical state)',
    },
    isAtmospheric: false,
  },
  'ASSET-CHAR-ROBIN-PUBLIC': {
    src: 'detail/assets/characters/robin_public.jpg',
    alt: {
      'zh-CN': 'Robin Hale 正式人物肖像（公开身份）',
      'en-US': 'Official portrait of Robin Hale (public appearance)',
    },
    isAtmospheric: false,
  },
  'ASSET-CHAR-ROBIN-PRIVATE': {
    src: 'detail/assets/characters/robin_private.jpg',
    alt: {
      'zh-CN': 'Robin Hale 正式人物肖像（另一外观）',
      'en-US': 'Official portrait of Robin Hale (alternate appearance)',
    },
    isAtmospheric: false,
  },
  'ASSET-CHAR-DANIEL': {
    src: 'detail/assets/characters/daniel_reed.jpg',
    alt: {
      'zh-CN': 'Daniel Reed 正式人物肖像',
      'en-US': 'Official portrait of Daniel Reed',
    },
    isAtmospheric: false,
  },
  'ASSET-CHAR-ELLIOT': {
    src: 'detail/assets/characters/elliot_shaw.jpg',
    alt: {
      'zh-CN': 'Elliot Shaw 正式人物肖像',
      'en-US': 'Official portrait of Elliot Shaw',
    },
    isAtmospheric: false,
  },
  'ASSET-CHAR-CLAIRE': {
    src: 'detail/assets/characters/claire_reed.jpg',
    alt: {
      'zh-CN': 'Claire Reed 正式人物肖像',
      'en-US': 'Official portrait of Claire Reed',
    },
    isAtmospheric: false,
  },
};

export const DOUYIN_CCTV_SPECS: Readonly<Record<'E03-A' | 'E03-B', DouyinCctvSpec>> = {
  'E03-A': {
    itemId: 'E03-A',
    cameraCode: 'CAM-ELEV-01',
    isHistorical: false,
    isContinuousVideo: false,
    mediaKind: 'keyframe_sequence',
    keyframes: [
      {
        id: 'e03a-f1',
        indexLabel: '01',
        timeSeconds: 0.6,
        src: 'detail/assets/cctv/e03a-frame-01.jpg',
        alt: {
          'zh-CN': '案发当晚电梯监控关键帧 01',
          'en-US': 'Incident-night elevator CCTV keyframe 01',
        },
      },
      {
        id: 'e03a-f2',
        indexLabel: '02',
        timeSeconds: 3.0,
        src: 'detail/assets/cctv/e03a-frame-02.jpg',
        alt: {
          'zh-CN': '案发当晚电梯监控关键帧 02',
          'en-US': 'Incident-night elevator CCTV keyframe 02',
        },
      },
      {
        id: 'e03a-f3',
        indexLabel: '03',
        timeSeconds: 5.0,
        src: 'detail/assets/cctv/e03a-frame-03.jpg',
        alt: {
          'zh-CN': '案发当晚电梯监控关键帧 03',
          'en-US': 'Incident-night elevator CCTV keyframe 03',
        },
      },
      {
        id: 'e03a-f4',
        indexLabel: '04',
        timeSeconds: 7.4,
        src: 'detail/assets/cctv/e03a-frame-04.jpg',
        alt: {
          'zh-CN': '案发当晚电梯监控关键帧 04',
          'en-US': 'Incident-night elevator CCTV keyframe 04',
        },
      },
    ],
  },
  'E03-B': {
    itemId: 'E03-B',
    cameraCode: 'CAM-ELEV-01',
    isHistorical: true,
    isContinuousVideo: false,
    mediaKind: 'keyframe_sequence',
    keyframes: [
      {
        id: 'e03b-f1',
        indexLabel: '01',
        timeSeconds: null,
        src: 'detail/assets/cctv/e03b-frame-01.jpg',
        alt: {
          'zh-CN': '历史电梯监控关键帧 01',
          'en-US': 'Historical elevator CCTV keyframe 01',
        },
      },
      {
        id: 'e03b-f2',
        indexLabel: '02',
        timeSeconds: null,
        src: 'detail/assets/cctv/e03b-frame-02.jpg',
        alt: {
          'zh-CN': '历史电梯监控关键帧 02',
          'en-US': 'Historical elevator CCTV keyframe 02',
        },
      },
      {
        id: 'e03b-f3',
        indexLabel: '03',
        timeSeconds: null,
        src: 'detail/assets/cctv/e03b-frame-03.jpg',
        alt: {
          'zh-CN': '历史电梯监控关键帧 03',
          'en-US': 'Historical elevator CCTV keyframe 03',
        },
      },
      {
        id: 'e03b-f4',
        indexLabel: '04',
        timeSeconds: null,
        src: 'detail/assets/cctv/e03b-frame-04.jpg',
        alt: {
          'zh-CN': '历史电梯监控关键帧 04',
          'en-US': 'Historical elevator CCTV keyframe 04',
        },
      },
    ],
  },
};

export function isCctvItem(itemId: EvidenceItemId): itemId is 'E03-A' | 'E03-B' {
  return itemId === 'E03-A' || itemId === 'E03-B';
}

export function getDouyinRecordMedia(itemId: string): DouyinImageAsset {
  if (itemId === 'E03-A') {
    return {
      src: DOUYIN_CCTV_SPECS['E03-A'].keyframes[0]!.src,
      alt: DOUYIN_CCTV_SPECS['E03-A'].keyframes[0]!.alt,
      isAtmospheric: false,
    };
  }
  if (itemId === 'E03-B') {
    return {
      src: DOUYIN_CCTV_SPECS['E03-B'].keyframes[0]!.src,
      alt: DOUYIN_CCTV_SPECS['E03-B'].keyframes[0]!.alt,
      isAtmospheric: false,
    };
  }
  if (itemId === 'E04-B') {
    return DOUYIN_CHARACTER_MEDIA['ASSET-CHAR-ROBIN-PUBLIC']!;
  }
  if (itemId === 'E07-B') {
    return DOUYIN_CHARACTER_MEDIA['ASSET-CHAR-ELLIOT']!;
  }
  if (itemId === 'E10-C') {
    return DOUYIN_CHARACTER_MEDIA['ASSET-CHAR-DANIEL']!;
  }
  const prefix = itemId.split('-')[0];
  if (prefix === 'E03' || prefix === 'E05' || prefix === 'E09') {
    return DOUYIN_CORRIDOR_MEDIA;
  }
  if (prefix === 'E04' || prefix === 'E07' || prefix === 'E10') {
    return DOUYIN_STREET_MEDIA;
  }
  return DOUYIN_DESK_MEDIA;
}
