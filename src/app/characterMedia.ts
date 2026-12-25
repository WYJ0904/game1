import type { AssetId } from '@/content';
import type { LocalizedText } from '@/modules/i18n/types';
import { resolvePublicAssetUrl } from './assetUrl';

/**
 * Runtime character portrait media registry for physically verified official portraits
 * sourced from the local official archive (originals preserved in assets-originals/characters/)
 * and served as optimized WebP (q85, 895×1120) under public/assets/characters/.
 *
 * Strictly excludes all behind-the-scenes reference sheets (*_sheet.jpg).
 * All 7 official runtime portraits (including conditional alternate-state portraits)
 * are mounted locally; unlock gating is enforced upstream by getVisibleCharacterState()
 * and CaseProgressState.
 */
export interface CharacterPortraitMedia {
  readonly assetId: AssetId;
  readonly src: string;
  readonly variant: 'public' | 'private' | 'standard';
  readonly variantLabel: LocalizedText;
  readonly alt: LocalizedText;
}

export const CHARACTER_PORTRAIT_MEDIA: Readonly<
  Partial<Record<AssetId, CharacterPortraitMedia>>
> = {
  'ASSET-CHAR-ALEX-PUBLIC': {
    assetId: 'ASSET-CHAR-ALEX-PUBLIC',
    src: resolvePublicAssetUrl('/assets/characters/alex_public.webp'),
    variant: 'public',
    variantLabel: {
      'zh-CN': '公开身份肖像',
      'en-US': 'Public Identity Portrait',
    },
    alt: {
      'zh-CN': 'Alex Morgan 正式人物肖像（公开身份）',
      'en-US': 'Official portrait of Alex Morgan (public identity)',
    },
  },
  'ASSET-CHAR-ALEX-PRIVATE': {
    assetId: 'ASSET-CHAR-ALEX-PRIVATE',
    src: resolvePublicAssetUrl('/assets/characters/alex_private.webp'),
    variant: 'private',
    variantLabel: {
      'zh-CN': '另一身体状态肖像（研究核验解锁）',
      'en-US': 'Alternate Physical State (Unlocked)',
    },
    alt: {
      'zh-CN': 'Alex Morgan 正式人物肖像（另一身体状态，核验解锁后可见）',
      'en-US':
        'Official portrait of Alex Morgan (alternate physical state, unlocked after verification)',
    },
  },
  'ASSET-CHAR-ROBIN-PUBLIC': {
    assetId: 'ASSET-CHAR-ROBIN-PUBLIC',
    src: resolvePublicAssetUrl('/assets/characters/robin_public.webp'),
    variant: 'public',
    variantLabel: {
      'zh-CN': '公开身份肖像',
      'en-US': 'Public Appearance',
    },
    alt: {
      'zh-CN': 'Robin Hale 正式人物肖像（公开身份）',
      'en-US': 'Official portrait of Robin Hale (public appearance)',
    },
  },
  'ASSET-CHAR-ROBIN-PRIVATE': {
    assetId: 'ASSET-CHAR-ROBIN-PRIVATE',
    src: resolvePublicAssetUrl('/assets/characters/robin_private.webp'),
    variant: 'private',
    variantLabel: {
      'zh-CN': '另一外观肖像（质证解锁）',
      'en-US': 'Alternate Appearance (Unlocked)',
    },
    alt: {
      'zh-CN': 'Robin Hale 正式人物肖像（另一外观，质证后解锁）',
      'en-US':
        'Official portrait of Robin Hale (alternate appearance, unlocked after confrontation)',
    },
  },
  'ASSET-CHAR-DANIEL': {
    assetId: 'ASSET-CHAR-DANIEL',
    src: resolvePublicAssetUrl('/assets/characters/daniel_reed.webp'),
    variant: 'standard',
    variantLabel: {
      'zh-CN': '正式人物肖像',
      'en-US': 'Official Portrait',
    },
    alt: {
      'zh-CN': 'Daniel Reed 正式人物肖像',
      'en-US': 'Official portrait of Daniel Reed',
    },
  },
  'ASSET-CHAR-ELLIOT': {
    assetId: 'ASSET-CHAR-ELLIOT',
    src: resolvePublicAssetUrl('/assets/characters/elliot_shaw.webp'),
    variant: 'standard',
    variantLabel: {
      'zh-CN': '正式人物肖像',
      'en-US': 'Official Portrait',
    },
    alt: {
      'zh-CN': 'Elliot Shaw 正式人物肖像',
      'en-US': 'Official portrait of Elliot Shaw',
    },
  },
  'ASSET-CHAR-CLAIRE': {
    assetId: 'ASSET-CHAR-CLAIRE',
    src: resolvePublicAssetUrl('/assets/characters/claire_reed.webp'),
    variant: 'standard',
    variantLabel: {
      'zh-CN': '正式人物肖像',
      'en-US': 'Official Portrait',
    },
    alt: {
      'zh-CN': 'Claire Reed 正式人物肖像',
      'en-US': 'Official portrait of Claire Reed',
    },
  },
};

export function getCharacterPortraitMedia(
  assetId: AssetId,
): CharacterPortraitMedia | null {
  return CHARACTER_PORTRAIT_MEDIA[assetId] ?? null;
}
