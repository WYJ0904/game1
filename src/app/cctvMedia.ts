import type { EvidenceItemId } from '@/content';
import type { LocalizedText } from '@/modules/i18n';
import { resolvePublicAssetUrl } from './assetUrl';

export type CctvFeedItemId = 'E03-A' | 'E03-B';

export interface CctvKeyframeEntry {
  readonly id: string;
  readonly indexLabel: string;
  readonly timeSeconds: number | null;
  readonly src: string;
  readonly alt: LocalizedText;
}

export interface CctvClipMediaSpec {
  readonly itemId: CctvFeedItemId;
  readonly mode: 'video' | 'keyframes';
  readonly cameraCode: string;
  readonly videoSrc?: string;
  readonly posterSrc: string;
  readonly durationSeconds: number | null;
  readonly isHistorical: boolean;
  readonly keyframes: readonly CctvKeyframeEntry[];
}

export const CCTV_CLIP_SPECS: Readonly<Record<CctvFeedItemId, CctvClipMediaSpec>> = {
  'E03-A': {
    itemId: 'E03-A',
    mode: 'video',
    cameraCode: 'CAM-ELEV-01',
    videoSrc: resolvePublicAssetUrl('/assets/cctv/e03a-incident.mp4'),
    posterSrc: resolvePublicAssetUrl('/assets/cctv/e03a-frame-01.jpg'),
    durationSeconds: 8,
    isHistorical: false,
    keyframes: [
      {
        id: 'e03a-f1',
        indexLabel: '01',
        timeSeconds: 0.6,
        src: resolvePublicAssetUrl('/assets/cctv/e03a-frame-01.jpg'),
        alt: {
          'zh-CN': '案发当晚电梯监控录像 · 关键帧 01',
          'en-US': 'Incident-night elevator CCTV video · Frame 01',
        },
      },
      {
        id: 'e03a-f2',
        indexLabel: '02',
        timeSeconds: 3.0,
        src: resolvePublicAssetUrl('/assets/cctv/e03a-frame-02.jpg'),
        alt: {
          'zh-CN': '案发当晚电梯监控录像 · 关键帧 02',
          'en-US': 'Incident-night elevator CCTV video · Frame 02',
        },
      },
      {
        id: 'e03a-f3',
        indexLabel: '03',
        timeSeconds: 5.0,
        src: resolvePublicAssetUrl('/assets/cctv/e03a-frame-03.jpg'),
        alt: {
          'zh-CN': '案发当晚电梯监控录像 · 关键帧 03',
          'en-US': 'Incident-night elevator CCTV video · Frame 03',
        },
      },
      {
        id: 'e03a-f4',
        indexLabel: '04',
        timeSeconds: 7.4,
        src: resolvePublicAssetUrl('/assets/cctv/e03a-frame-04.jpg'),
        alt: {
          'zh-CN': '案发当晚电梯监控录像 · 关键帧 04',
          'en-US': 'Incident-night elevator CCTV video · Frame 04',
        },
      },
    ],
  },
  'E03-B': {
    itemId: 'E03-B',
    mode: 'keyframes',
    cameraCode: 'CAM-ELEV-01',
    posterSrc: resolvePublicAssetUrl('/assets/cctv/e03b-frame-01.jpg'),
    durationSeconds: null,
    isHistorical: true,
    keyframes: [
      {
        id: 'e03b-f1',
        indexLabel: '01',
        timeSeconds: null,
        src: resolvePublicAssetUrl('/assets/cctv/e03b-frame-01.jpg'),
        alt: {
          'zh-CN': '历史电梯监控关键帧 · 帧 01',
          'en-US': 'Historical elevator CCTV keyframe · Frame 01',
        },
      },
      {
        id: 'e03b-f2',
        indexLabel: '02',
        timeSeconds: null,
        src: resolvePublicAssetUrl('/assets/cctv/e03b-frame-02.jpg'),
        alt: {
          'zh-CN': '历史电梯监控关键帧 · 帧 02',
          'en-US': 'Historical elevator CCTV keyframe · Frame 02',
        },
      },
      {
        id: 'e03b-f3',
        indexLabel: '03',
        timeSeconds: null,
        src: resolvePublicAssetUrl('/assets/cctv/e03b-frame-03.jpg'),
        alt: {
          'zh-CN': '历史电梯监控关键帧 · 帧 03',
          'en-US': 'Historical elevator CCTV keyframe · Frame 03',
        },
      },
      {
        id: 'e03b-f4',
        indexLabel: '04',
        timeSeconds: null,
        src: resolvePublicAssetUrl('/assets/cctv/e03b-frame-04.jpg'),
        alt: {
          'zh-CN': '历史电梯监控关键帧 · 帧 04',
          'en-US': 'Historical elevator CCTV keyframe · Frame 04',
        },
      },
    ],
  },
};

export function isCctvFeedItemId(itemId: EvidenceItemId): itemId is CctvFeedItemId {
  return itemId === 'E03-A' || itemId === 'E03-B';
}
