import type { EvidenceItemId } from '@/content';
import type { LocalizedText } from '@/modules/i18n';

export type CctvFeedItemId = 'E03-A' | 'E03-B';

export interface CctvKeyframeEntry {
  readonly id: string;
  readonly indexLabel: string;
  readonly timeSeconds: number;
  readonly src: string;
  readonly alt: LocalizedText;
}

export interface CctvClipMediaSpec {
  readonly itemId: CctvFeedItemId;
  readonly cameraCode: string;
  readonly mediaAvailable: boolean;
  readonly videoSrc: string;
  readonly posterSrc: string;
  readonly durationSeconds: number;
  readonly isHistorical: boolean;
  readonly keyframes: readonly CctvKeyframeEntry[];
}

export const CCTV_CLIP_SPECS: Readonly<Record<CctvFeedItemId, CctvClipMediaSpec>> = {
  'E03-A': {
    itemId: 'E03-A',
    cameraCode: 'CAM-ELEV-01',
    mediaAvailable: true,
    videoSrc: '/assets/cctv/e03a-incident.mp4',
    posterSrc: '/assets/cctv/e03a-poster.jpg',
    durationSeconds: 8,
    isHistorical: false,
    keyframes: [
      {
        id: 'e03a-f1',
        indexLabel: '01',
        timeSeconds: 0.4,
        src: '/assets/cctv/e03a-frame-01.jpg',
        alt: {
          'zh-CN': '案发当晚电梯监控 · 帧 01',
          'en-US': 'Incident-night elevator CCTV · Frame 01',
        },
      },
      {
        id: 'e03a-f2',
        indexLabel: '02',
        timeSeconds: 2.2,
        src: '/assets/cctv/e03a-frame-02.jpg',
        alt: {
          'zh-CN': '案发当晚电梯监控 · 帧 02',
          'en-US': 'Incident-night elevator CCTV · Frame 02',
        },
      },
      {
        id: 'e03a-f3',
        indexLabel: '03',
        timeSeconds: 4.4,
        src: '/assets/cctv/e03a-frame-03.jpg',
        alt: {
          'zh-CN': '案发当晚电梯监控 · 帧 03',
          'en-US': 'Incident-night elevator CCTV · Frame 03',
        },
      },
      {
        id: 'e03a-f4',
        indexLabel: '04',
        timeSeconds: 6.6,
        src: '/assets/cctv/e03a-frame-04.jpg',
        alt: {
          'zh-CN': '案发当晚电梯监控 · 帧 04',
          'en-US': 'Incident-night elevator CCTV · Frame 04',
        },
      },
    ],
  },
  'E03-B': {
    itemId: 'E03-B',
    cameraCode: 'CAM-ELEV-01',
    mediaAvailable: false,
    videoSrc: '/assets/cctv/e03b-reference.mp4',
    posterSrc: '/assets/cctv/elevator-empty-base.jpg',
    durationSeconds: 8,
    isHistorical: true,
    keyframes: [
      {
        id: 'e03b-base',
        indexLabel: '01',
        timeSeconds: 0,
        src: '/assets/cctv/elevator-empty-base.jpg',
        alt: {
          'zh-CN': '固定机位电梯空景参考画面（历史监控人物影像待归档）',
          'en-US':
            'Fixed-camera empty elevator reference plate (historical subject clip pending archive)',
        },
      },
    ],
  },
};

export function isCctvFeedItemId(itemId: EvidenceItemId): itemId is CctvFeedItemId {
  return itemId === 'E03-A' || itemId === 'E03-B';
}
