import type { MediaAssetEntry } from '../caseSchema.ts';

export const DRIVE_CHARACTER_FOLDER_URL =
  'https://drive.google.com/drive/folders/1GthYsmgYik3emofNgcFavOdCFXss1xLk';

const HISTORICAL_PORTRAIT_META = {
  planRecorded: true,
  physicallyInspectedThisSession: false,
  planSourceRef: 'Game1_裂痕档案_V1.0正式开发计划书.txt §3',
  lastCheckOutcome: {
    'zh-CN':
      '历史核验：计划书第3节记录已存于 Drive 且为 895×1120 JPEG；本次 Task 02 实物核验：gdrive CLI 令牌服务超时，未重新下载或逐张检查原图。',
    'en-US':
      'Historical record: plan Section 3 notes 895×1120 JPEG files present on Drive; Task 02 physical check: gdrive CLI token service timed out, so originals were not re-downloaded or visually inspected.',
  },
} as const;

const HISTORICAL_SHEET_META = {
  planRecorded: true,
  physicallyInspectedThisSession: false,
  planSourceRef: 'Game1_裂痕档案_V1.0正式开发计划书.txt §3',
  lastCheckOutcome: {
    'zh-CN':
      '历史核验：计划书第3节记录文件名齐全（幕后设定参考图）；本次 Task 02 未重新下载或逐张审查，保留至 Task 18 完成逐张复核。',
    'en-US':
      'Historical record: plan Section 3 lists filenames present (behind-the-scenes reference sheets); not downloaded or reviewed individually in Task 02, scheduled for Task 18 review.',
  },
} as const;

const VERIFIED_PORTRAIT_NOTE = {
  'zh-CN':
    '引用自正式开发计划书（第3节）的历史清单记录：Google Drive「素材／游戏素材／人物」目录，895×1120 JPEG，约4:5 半写实数字绘画风格；本次 Task 02 会话未逐张实物核验，不得擅自重新生成或覆盖原件。',
  'en-US':
    'Mapped from historical inventory in plan Section 3: Google Drive "Assets / Game Assets / Characters", 895×1120 JPEG (~4:5) semi-realistic digital painting. Not physically re-inspected during Task 02; do not regenerate or overwrite.',
} as const;

const VERIFIED_SHEET_NOTE = {
  'zh-CN':
    '引用自正式开发计划书第3节的历史清单记录（14张角色素材之一，同名幕后设定参考图），仅作视觉连续性参考，不作为网页运行时必需资源。本次未逐张审查，归属 Task 18 复核。',
  'en-US':
    'Mapped from historical inventory in plan Section 3 (one of 14 character assets; companion reference sheet). Reference-only, not required at runtime. Not visually audited in this session; scheduled for Task 18.',
} as const;

/**
 * Official character asset manifest (14 files: 7 runtime portraits + 7 reference sheets)
 * plus explicitly marked planned placeholders for non-character Task 18 media.
 */
export const CASE_001_ASSETS: readonly MediaAssetEntry[] = [
  // --- Alex Morgan (public + private) ---
  {
    id: 'ASSET-CHAR-ALEX-PUBLIC',
    filename: 'alex_public.jpg',
    kind: 'character_portrait',
    status: 'plan_recorded_drive_original',
    format: 'JPEG',
    dimensions: { width: 895, height: 1120 },
    aspectRatio: '4:5',
    driveFolderUrl: DRIVE_CHARACTER_FOLDER_URL,
    verificationMeta: HISTORICAL_PORTRAIT_META,
    verificationNote: VERIFIED_PORTRAIT_NOTE,
    characterId: 'CHAR-ALEX',
    variant: 'public',
    runtimeVisible: true,
    referenceOnly: false,
    visibility: 'initial',
    sourceTask: 'Pre-existing Drive baseline / Task 18 optimization',
    alt: {
      'zh-CN': 'Alex Morgan 公开身份肖像',
      'en-US': 'Alex Morgan public identity portrait',
    },
  },
  {
    id: 'ASSET-CHAR-ALEX-PUBLIC-SHEET',
    filename: 'alex_public_sheet.jpg',
    kind: 'character_reference_sheet',
    status: 'plan_recorded_drive_original',
    format: 'JPEG',
    driveFolderUrl: DRIVE_CHARACTER_FOLDER_URL,
    verificationMeta: HISTORICAL_SHEET_META,
    verificationNote: VERIFIED_SHEET_NOTE,
    characterId: 'CHAR-ALEX',
    variant: 'public',
    runtimeVisible: false,
    referenceOnly: true,
    visibility: 'conditional',
    unlockCondition: { triggersResolved: ['T04'] },
    sourceTask: 'Pre-existing Drive baseline / Task 18 audit',
    alt: {
      'zh-CN': 'Alex Morgan 公开身份设定参考表',
      'en-US': 'Alex Morgan public identity reference sheet',
    },
  },
  {
    id: 'ASSET-CHAR-ALEX-PRIVATE',
    filename: 'alex_private.jpg',
    kind: 'character_portrait',
    status: 'plan_recorded_drive_original',
    format: 'JPEG',
    dimensions: { width: 895, height: 1120 },
    aspectRatio: '4:5',
    driveFolderUrl: DRIVE_CHARACTER_FOLDER_URL,
    verificationMeta: HISTORICAL_PORTRAIT_META,
    verificationNote: VERIFIED_PORTRAIT_NOTE,
    characterId: 'CHAR-ALEX',
    variant: 'private',
    runtimeVisible: true,
    referenceOnly: false,
    visibility: 'conditional',
    unlockCondition: { triggersResolved: ['T04'] },
    sourceTask: 'Pre-existing Drive baseline / Task 18 optimization',
    alt: {
      'zh-CN': 'Alex Morgan 另一身体状态肖像（解锁后可见）',
      'en-US': 'Alex Morgan alternate physical-state portrait (unlocked after discovery)',
    },
  },
  {
    id: 'ASSET-CHAR-ALEX-PRIVATE-SHEET',
    filename: 'alex_private_sheet.jpg',
    kind: 'character_reference_sheet',
    status: 'plan_recorded_drive_original',
    format: 'JPEG',
    driveFolderUrl: DRIVE_CHARACTER_FOLDER_URL,
    verificationMeta: HISTORICAL_SHEET_META,
    verificationNote: VERIFIED_SHEET_NOTE,
    characterId: 'CHAR-ALEX',
    variant: 'private',
    runtimeVisible: false,
    referenceOnly: true,
    visibility: 'conditional',
    unlockCondition: { triggersResolved: ['T04'] },
    sourceTask: 'Pre-existing Drive baseline / Task 18 audit',
    alt: {
      'zh-CN': 'Alex Morgan 另一身体状态设定参考表',
      'en-US': 'Alex Morgan alternate physical-state reference sheet',
    },
  },

  // --- Robin Hale (public + private) ---
  {
    id: 'ASSET-CHAR-ROBIN-PUBLIC',
    filename: 'robin_public.jpg',
    kind: 'character_portrait',
    status: 'plan_recorded_drive_original',
    format: 'JPEG',
    dimensions: { width: 895, height: 1120 },
    aspectRatio: '4:5',
    driveFolderUrl: DRIVE_CHARACTER_FOLDER_URL,
    verificationMeta: HISTORICAL_PORTRAIT_META,
    verificationNote: VERIFIED_PORTRAIT_NOTE,
    characterId: 'CHAR-ROBIN',
    variant: 'public',
    runtimeVisible: true,
    referenceOnly: false,
    visibility: 'initial',
    sourceTask: 'Pre-existing Drive baseline / Task 18 optimization',
    alt: {
      'zh-CN': 'Robin Hale 公开身份肖像',
      'en-US': 'Robin Hale public identity portrait',
    },
  },
  {
    id: 'ASSET-CHAR-ROBIN-PUBLIC-SHEET',
    filename: 'robin_public_sheet.jpg',
    kind: 'character_reference_sheet',
    status: 'plan_recorded_drive_original',
    format: 'JPEG',
    driveFolderUrl: DRIVE_CHARACTER_FOLDER_URL,
    verificationMeta: HISTORICAL_SHEET_META,
    verificationNote: VERIFIED_SHEET_NOTE,
    characterId: 'CHAR-ROBIN',
    variant: 'public',
    runtimeVisible: false,
    referenceOnly: true,
    visibility: 'conditional',
    unlockCondition: { triggersResolved: ['T02'] },
    sourceTask: 'Pre-existing Drive baseline / Task 18 audit',
    alt: {
      'zh-CN': 'Robin Hale 公开身份设定参考表',
      'en-US': 'Robin Hale public identity reference sheet',
    },
  },
  {
    id: 'ASSET-CHAR-ROBIN-PRIVATE',
    filename: 'robin_private.jpg',
    kind: 'character_portrait',
    status: 'plan_recorded_drive_original',
    format: 'JPEG',
    dimensions: { width: 895, height: 1120 },
    aspectRatio: '4:5',
    driveFolderUrl: DRIVE_CHARACTER_FOLDER_URL,
    verificationMeta: HISTORICAL_PORTRAIT_META,
    verificationNote: VERIFIED_PORTRAIT_NOTE,
    characterId: 'CHAR-ROBIN',
    variant: 'private',
    runtimeVisible: true,
    referenceOnly: false,
    visibility: 'conditional',
    unlockCondition: { triggersResolved: ['T02'] },
    sourceTask: 'Pre-existing Drive baseline / Task 18 optimization',
    alt: {
      'zh-CN': 'Robin Hale 另一身体状态肖像（解锁后可见）',
      'en-US': 'Robin Hale alternate physical-state portrait (unlocked after discovery)',
    },
  },
  {
    id: 'ASSET-CHAR-ROBIN-PRIVATE-SHEET',
    filename: 'robin_private_sheet.jpg',
    kind: 'character_reference_sheet',
    status: 'plan_recorded_drive_original',
    format: 'JPEG',
    driveFolderUrl: DRIVE_CHARACTER_FOLDER_URL,
    verificationMeta: HISTORICAL_SHEET_META,
    verificationNote: VERIFIED_SHEET_NOTE,
    characterId: 'CHAR-ROBIN',
    variant: 'private',
    runtimeVisible: false,
    referenceOnly: true,
    visibility: 'conditional',
    unlockCondition: { triggersResolved: ['T02'] },
    sourceTask: 'Pre-existing Drive baseline / Task 18 audit',
    alt: {
      'zh-CN': 'Robin Hale 另一身体状态设定参考表',
      'en-US': 'Robin Hale alternate physical-state reference sheet',
    },
  },

  // --- Daniel Reed ---
  {
    id: 'ASSET-CHAR-DANIEL',
    filename: 'daniel_reed.jpg',
    kind: 'character_portrait',
    status: 'plan_recorded_drive_original',
    format: 'JPEG',
    dimensions: { width: 895, height: 1120 },
    aspectRatio: '4:5',
    driveFolderUrl: DRIVE_CHARACTER_FOLDER_URL,
    verificationMeta: HISTORICAL_PORTRAIT_META,
    verificationNote: VERIFIED_PORTRAIT_NOTE,
    characterId: 'CHAR-DANIEL',
    variant: 'standard',
    runtimeVisible: true,
    referenceOnly: false,
    visibility: 'initial',
    sourceTask: 'Pre-existing Drive baseline / Task 18 optimization',
    alt: {
      'zh-CN': 'Daniel Reed 肖像',
      'en-US': 'Daniel Reed portrait',
    },
  },
  {
    id: 'ASSET-CHAR-DANIEL-SHEET',
    filename: 'daniel_reed_sheet.jpg',
    kind: 'character_reference_sheet',
    status: 'plan_recorded_drive_original',
    format: 'JPEG',
    driveFolderUrl: DRIVE_CHARACTER_FOLDER_URL,
    verificationMeta: HISTORICAL_SHEET_META,
    verificationNote: VERIFIED_SHEET_NOTE,
    characterId: 'CHAR-DANIEL',
    variant: 'standard',
    runtimeVisible: false,
    referenceOnly: true,
    visibility: 'initial',
    sourceTask: 'Pre-existing Drive baseline / Task 18 audit',
    alt: {
      'zh-CN': 'Daniel Reed 设定参考表',
      'en-US': 'Daniel Reed reference sheet',
    },
  },

  // --- Elliot Shaw ---
  {
    id: 'ASSET-CHAR-ELLIOT',
    filename: 'elliot_shaw.jpg',
    kind: 'character_portrait',
    status: 'plan_recorded_drive_original',
    format: 'JPEG',
    dimensions: { width: 895, height: 1120 },
    aspectRatio: '4:5',
    driveFolderUrl: DRIVE_CHARACTER_FOLDER_URL,
    verificationMeta: HISTORICAL_PORTRAIT_META,
    verificationNote: VERIFIED_PORTRAIT_NOTE,
    characterId: 'CHAR-ELLIOT',
    variant: 'standard',
    runtimeVisible: true,
    referenceOnly: false,
    visibility: 'initial',
    sourceTask: 'Pre-existing Drive baseline / Task 18 optimization',
    alt: {
      'zh-CN': 'Elliot Shaw 肖像',
      'en-US': 'Elliot Shaw portrait',
    },
  },
  {
    id: 'ASSET-CHAR-ELLIOT-SHEET',
    filename: 'elliot_shaw_sheet.jpg',
    kind: 'character_reference_sheet',
    status: 'plan_recorded_drive_original',
    format: 'JPEG',
    driveFolderUrl: DRIVE_CHARACTER_FOLDER_URL,
    verificationMeta: HISTORICAL_SHEET_META,
    verificationNote: VERIFIED_SHEET_NOTE,
    characterId: 'CHAR-ELLIOT',
    variant: 'standard',
    runtimeVisible: false,
    referenceOnly: true,
    visibility: 'initial',
    sourceTask: 'Pre-existing Drive baseline / Task 18 audit',
    alt: {
      'zh-CN': 'Elliot Shaw 设定参考表',
      'en-US': 'Elliot Shaw reference sheet',
    },
  },

  // --- Claire Reed ---
  {
    id: 'ASSET-CHAR-CLAIRE',
    filename: 'claire_reed.jpg',
    kind: 'character_portrait',
    status: 'plan_recorded_drive_original',
    format: 'JPEG',
    dimensions: { width: 895, height: 1120 },
    aspectRatio: '4:5',
    driveFolderUrl: DRIVE_CHARACTER_FOLDER_URL,
    verificationMeta: HISTORICAL_PORTRAIT_META,
    verificationNote: VERIFIED_PORTRAIT_NOTE,
    characterId: 'CHAR-CLAIRE',
    variant: 'standard',
    runtimeVisible: true,
    referenceOnly: false,
    visibility: 'initial',
    sourceTask: 'Pre-existing Drive baseline / Task 18 optimization',
    alt: {
      'zh-CN': 'Claire Reed 肖像',
      'en-US': 'Claire Reed portrait',
    },
  },
  {
    id: 'ASSET-CHAR-CLAIRE-SHEET',
    filename: 'claire_reed_sheet.jpg',
    kind: 'character_reference_sheet',
    status: 'plan_recorded_drive_original',
    format: 'JPEG',
    driveFolderUrl: DRIVE_CHARACTER_FOLDER_URL,
    verificationMeta: HISTORICAL_SHEET_META,
    verificationNote: VERIFIED_SHEET_NOTE,
    characterId: 'CHAR-CLAIRE',
    variant: 'standard',
    runtimeVisible: false,
    referenceOnly: true,
    visibility: 'initial',
    sourceTask: 'Pre-existing Drive baseline / Task 18 audit',
    alt: {
      'zh-CN': 'Claire Reed 设定参考表',
      'en-US': 'Claire Reed reference sheet',
    },
  },

  // --- Non-character verified scene schematic & planned Task 07 / Task 18 media ---
  {
    id: 'ASSET-SCENE-OFFICE-DIAGRAM',
    filename: 'scene-office-floorplan.svg',
    kind: 'scene_diagram',
    status: 'physically_verified_local',
    format: 'SVG',
    dimensions: { width: 1200, height: 675 },
    aspectRatio: '16:9',
    verificationMeta: {
      planRecorded: true,
      physicallyInspectedThisSession: true,
      planSourceRef: 'Game1_裂痕档案_V1.0正式开发计划书.txt §11 (Task 06 / Task 18)',
      lastCheckOutcome: {
        'zh-CN':
          '已制作并核验第一章原创非血腥平面示意图（public/assets/scene-office-floorplan.svg）；统一整理与精修归属 Task 18。',
        'en-US':
          'Original non-graphic Chapter 1 floor schematic created and verified locally (public/assets/scene-office-floorplan.svg); final asset consolidation remains in Task 18.',
      },
    },
    verificationNote: {
      'zh-CN':
        '原创非血腥案发现场平面示意图，严格依据初查记录绘制；未确认尺寸与陈设仅作空间示意，不构成决定性证据。',
      'en-US':
        'Original non-graphic floor schematic derived strictly from preliminary scene notes; unconfirmed dimensions and furnishings are illustrative only.',
    },
    runtimeVisible: true,
    referenceOnly: false,
    visibility: 'initial',
    sourceTask: 'Task 06 / Task 18',
    alt: {
      'zh-CN': 'CTO 办公室非血腥平面示意图（原创示意，非实际现场照片）',
      'en-US': 'CTO office non-graphic floor schematic (illustrative, not a photograph)',
    },
  },
  {
    id: 'ASSET-CCTV-INCIDENT-CLIP',
    filename: 'cctv/e03a-incident.mp4',
    kind: 'cctv_clip',
    status: 'physically_verified_local',
    format: 'MP4',
    dimensions: { width: 1280, height: 720 },
    aspectRatio: '16:9',
    verificationMeta: {
      planRecorded: true,
      physicallyInspectedThisSession: true,
      planSourceRef: 'Game1_裂痕档案_V1.0正式开发计划书.txt §11 (Task 07 / Task 18)',
      lastCheckOutcome: {
        'zh-CN':
          '已依据正式 robin_private.jpg / robin_private_sheet.jpg 完成制作并逐帧放大核验（public/assets/cctv/e03a-incident.mp4，H.264 yuv420p 1280×720 8.0s 15fps，252927 bytes）：固定机位无漂移、帽檐遮面无法直接识别、左腕无表无表带、右手轻触左腕内侧、无错误手指或剧透标记。',
        'en-US':
          'Produced from official robin_private.jpg / robin_private_sheet.jpg and zoom-audited frame by frame (public/assets/cctv/e03a-incident.mp4, H.264 yuv420p 1280×720 8.0s 15fps, 252927 bytes): locked camera, face obscured by cap brim, bare left wrist with no watch, right fingertips touching inner left wrist, clean hand anatomy, zero spoiler overlays.',
      },
    },
    verificationNote: {
      'zh-CN':
        '案发当晚电梯监控本地原创短片（public/assets/cctv/e03a-incident.mp4）及 4 张关键帧（e03a-frame-01~04.jpg），来源与核验记录已留存。',
      'en-US':
        'Original local incident-night elevator CCTV clip (public/assets/cctv/e03a-incident.mp4) and 4 keyframes (e03a-frame-01..04.jpg) with provenance and frame audit recorded.',
    },
    runtimeVisible: true,
    referenceOnly: false,
    visibility: 'initial',
    sourceTask: 'Task 07 / Task 18',
    alt: {
      'zh-CN': '案发当晚电梯监控影像（含本地关键帧与等效文字记录）',
      'en-US':
        'Incident-night elevator CCTV footage (with local keyframes and text equivalent)',
    },
  },
  {
    id: 'ASSET-CCTV-REFERENCE-CLIP',
    filename: 'cctv/e03b-reference.placeholder.mp4',
    kind: 'cctv_clip',
    status: 'planned_placeholder',
    format: 'MP4',
    verificationMeta: {
      planRecorded: true,
      physicallyInspectedThisSession: false,
      planSourceRef: 'Game1_裂痕档案_V1.0正式开发计划书.txt §11 (Task 07 / Task 18)',
      lastCheckOutcome: {
        'zh-CN':
          '待补齐：已基于 robin_public.jpg / robin_public_sheet.jpg 试制 v1，但逐帧放大核验发现手表表盘朝向外侧（不符合“反戴朝内”设定）已退回；后续重制触发图像生成模型额度上限（HTTP 429，约 2 小时后重置）。本次不上线错误画面，运行期安全降级为同机位空电梯背景与等效文字记录。',
        'en-US':
          'Pending regeneration: v1 draft from robin_public.jpg / robin_public_sheet.jpg was rejected during zoom frame audit because the watch dial faced outward rather than inward; subsequent regeneration hit image-generation quota limit (HTTP 429, resets in ~2h). Defective frame withheld; runtime cleanly falls back to the locked empty elevator plate plus text equivalent.',
      },
    },
    verificationNote: {
      'zh-CN':
        '待补齐：历史电梯监控参照片段（待额度恢复后依据 robin_public.jpg / robin_public_sheet.jpg 重制并逐帧核验表盘朝内）。',
      'en-US':
        'Pending regeneration: historical reference elevator CCTV clip from robin_public.jpg / robin_public_sheet.jpg with verified inward-facing watch dial.',
    },
    runtimeVisible: true,
    referenceOnly: false,
    visibility: 'initial',
    sourceTask: 'Task 07 / Task 18',
    alt: {
      'zh-CN': '历史电梯监控参考影像（影像待归档，含等效文字记录）',
      'en-US':
        'Historical reference elevator CCTV footage (pending archive, with text equivalent)',
    },
  },
];
