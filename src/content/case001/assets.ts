import type { MediaAssetEntry } from '../caseSchema.ts';

// Keep the original metadata field compatible while pointing to the public source archive.
export const DRIVE_CHARACTER_FOLDER_URL =
  'https://github.com/WYJ0904/game1/tree/main/assets-originals/characters';

const VERIFIED_LOCAL_PORTRAIT_META = (
  filename: string,
  sha256: string,
  bytes: number,
  mountTask: 'Task 08' | 'Task 09' = 'Task 08',
) =>
  ({
    planRecorded: true,
    physicallyInspectedThisSession: true,
    planSourceRef: `Game1_裂痕档案_V1.0正式开发计划书.txt §3 / ${mountTask} / Task 18-A`,
    lastCheckOutcome: {
      'zh-CN': `已从本地官方归档核验（Game1_正式人物素材_14张.zip，895×1120 JPEG，${bytes} bytes，SHA-256 ${sha256}）；原件保留于 assets-originals/characters/${filename}，优化版 WebP（q85）挂载于 public/assets/characters/${filename.replace('.jpg', '.webp')}。本轮 Google Drive 令牌服务暂时超时，未重下 Drive 远端副本。`,
      'en-US': `Verified from local official archive (Game1_正式人物素材_14张.zip, 895×1120 JPEG, ${bytes} bytes, SHA-256 ${sha256}). Untouched original preserved at assets-originals/characters/${filename}; optimized WebP (q85) served from public/assets/characters/${filename.replace('.jpg', '.webp')}. Drive token service timed out this session so remote Drive copy was not re-fetched.`,
    },
  }) as const;

const MOUNTED_PORTRAIT_NOTE = {
  'zh-CN':
    '已核验并接入的官方正式人物肖像（原始 895×1120 JPEG 归档于 assets-originals/characters/，运行时输出优化版 q85 WebP），严格按解锁条件展示。',
  'en-US':
    'Physically verified official character portrait (original 895×1120 JPEG preserved in assets-originals/characters/, optimized q85 WebP served at runtime), displayed strictly under unlock conditions.',
} as const;

const VERIFIED_LOCAL_SHEET_META = (filename: string, sha256: string, bytes: number) =>
  ({
    planRecorded: true,
    physicallyInspectedThisSession: true,
    planSourceRef: 'Game1_裂痕档案_V1.0正式开发计划书.txt §3 / Task 18-A',
    lastCheckOutcome: {
      'zh-CN': `已从本地官方归档逐张目视核验 ${filename}（1344×756 JPEG，${bytes} bytes，SHA-256 ${sha256}）：五视图与表情/服饰细节与对应正式肖像一致；仅作开发核验，不纳入运行时发布包。本轮 Google Drive 令牌服务暂时超时。`,
      'en-US': `Visually verified ${filename} from local official archive (1344×756 JPEG, ${bytes} bytes, SHA-256 ${sha256}): turnaround, expressions, and wardrobe match its portrait. Reference-only and excluded from runtime bundle. Drive token service timed out this session.`,
    },
  }) as const;

const VERIFIED_SHEET_NOTE = {
  'zh-CN':
    '已从本地官方人物归档逐张核验的幕后设定参考表（1344×756 JPEG，14张角色素材之一），仅作视觉连续性核验，不纳入运行时发布包。',
  'en-US':
    'Individually verified behind-the-scenes reference sheet from the local official archive (1344×756 JPEG, one of 14 character assets). Reference-only and excluded from the runtime bundle.',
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
    status: 'physically_verified_local',
    format: 'JPEG',
    dimensions: { width: 895, height: 1120 },
    aspectRatio: '4:5',
    driveFolderUrl: DRIVE_CHARACTER_FOLDER_URL,
    verificationMeta: VERIFIED_LOCAL_PORTRAIT_META(
      'alex_public.jpg',
      'D50C10AF24638875A5D063CF23A28441DED60C4FC8DD746B947368BA51E05C06',
      537176,
    ),
    verificationNote: MOUNTED_PORTRAIT_NOTE,
    characterId: 'CHAR-ALEX',
    variant: 'public',
    runtimeVisible: true,
    referenceOnly: false,
    visibility: 'initial',
    sourceTask: 'Pre-existing Drive baseline / Task 08 mount / Task 18 optimization',
    alt: {
      'zh-CN': 'Alex Morgan 公开身份肖像',
      'en-US': 'Alex Morgan public identity portrait',
    },
  },
  {
    id: 'ASSET-CHAR-ALEX-PUBLIC-SHEET',
    filename: 'alex_public_sheet.jpg',
    kind: 'character_reference_sheet',
    status: 'physically_verified_local',
    format: 'JPEG',
    dimensions: { width: 1344, height: 756 },
    aspectRatio: '16:9',
    driveFolderUrl: DRIVE_CHARACTER_FOLDER_URL,
    verificationMeta: VERIFIED_LOCAL_SHEET_META(
      'alex_public_sheet.jpg',
      '5112A6EFB6B745F88B8690336C3B97D36235BA7455446A29D4B8CC3F72CD9786',
      668238,
    ),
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
    status: 'physically_verified_local',
    format: 'JPEG',
    dimensions: { width: 895, height: 1120 },
    aspectRatio: '4:5',
    driveFolderUrl: DRIVE_CHARACTER_FOLDER_URL,
    verificationMeta: VERIFIED_LOCAL_PORTRAIT_META(
      'alex_private.jpg',
      'EB3B185C583C9805B80D8A086E5B1D9B4AFD3E13797C96D8A35FF79F377D8DC7',
      563386,
      'Task 09',
    ),
    verificationNote: MOUNTED_PORTRAIT_NOTE,
    characterId: 'CHAR-ALEX',
    variant: 'private',
    runtimeVisible: true,
    referenceOnly: false,
    visibility: 'conditional',
    unlockCondition: { triggersResolved: ['T04'] },
    sourceTask: 'Pre-existing Drive baseline / Task 09 mount / Task 18 optimization',
    alt: {
      'zh-CN': 'Alex Morgan 另一身体状态肖像（解锁后可见）',
      'en-US': 'Alex Morgan alternate physical-state portrait (unlocked after discovery)',
    },
  },
  {
    id: 'ASSET-CHAR-ALEX-PRIVATE-SHEET',
    filename: 'alex_private_sheet.jpg',
    kind: 'character_reference_sheet',
    status: 'physically_verified_local',
    format: 'JPEG',
    dimensions: { width: 1344, height: 756 },
    aspectRatio: '16:9',
    driveFolderUrl: DRIVE_CHARACTER_FOLDER_URL,
    verificationMeta: VERIFIED_LOCAL_SHEET_META(
      'alex_private_sheet.jpg',
      '968A67F569E105BB1E1D34D6DF26DBE08E4A491D061492624569866D164DFCEF',
      659007,
    ),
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
    status: 'physically_verified_local',
    format: 'JPEG',
    dimensions: { width: 895, height: 1120 },
    aspectRatio: '4:5',
    driveFolderUrl: DRIVE_CHARACTER_FOLDER_URL,
    verificationMeta: VERIFIED_LOCAL_PORTRAIT_META(
      'robin_public.jpg',
      'E40745DCB1DF618D87ADF289D98CD57DEBB92398B6E08B563CAC16090CD3972A',
      628782,
    ),
    verificationNote: MOUNTED_PORTRAIT_NOTE,
    characterId: 'CHAR-ROBIN',
    variant: 'public',
    runtimeVisible: true,
    referenceOnly: false,
    visibility: 'initial',
    sourceTask: 'Pre-existing Drive baseline / Task 08 mount / Task 18 optimization',
    alt: {
      'zh-CN': 'Robin Hale 公开身份肖像',
      'en-US': 'Robin Hale public identity portrait',
    },
  },
  {
    id: 'ASSET-CHAR-ROBIN-PUBLIC-SHEET',
    filename: 'robin_public_sheet.jpg',
    kind: 'character_reference_sheet',
    status: 'physically_verified_local',
    format: 'JPEG',
    dimensions: { width: 1344, height: 756 },
    aspectRatio: '16:9',
    driveFolderUrl: DRIVE_CHARACTER_FOLDER_URL,
    verificationMeta: VERIFIED_LOCAL_SHEET_META(
      'robin_public_sheet.jpg',
      'F4BD198C059E8A7D00EBC5AFB36A54E50DC2F5B77CE681307A65F5BD5B4B3F9F',
      677795,
    ),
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
    status: 'physically_verified_local',
    format: 'JPEG',
    dimensions: { width: 895, height: 1120 },
    aspectRatio: '4:5',
    driveFolderUrl: DRIVE_CHARACTER_FOLDER_URL,
    verificationMeta: VERIFIED_LOCAL_PORTRAIT_META(
      'robin_private.jpg',
      '343A1CC5E33D951840CD1205C35F237EEAD990C324D81DF2B0AC745BF1CBA4D1',
      607393,
    ),
    verificationNote: MOUNTED_PORTRAIT_NOTE,
    characterId: 'CHAR-ROBIN',
    variant: 'private',
    runtimeVisible: true,
    referenceOnly: false,
    visibility: 'conditional',
    unlockCondition: { triggersResolved: ['T02'] },
    sourceTask: 'Pre-existing Drive baseline / Task 08 mount / Task 18 optimization',
    alt: {
      'zh-CN': 'Robin Hale 另一身体状态肖像（解锁后可见）',
      'en-US': 'Robin Hale alternate physical-state portrait (unlocked after discovery)',
    },
  },
  {
    id: 'ASSET-CHAR-ROBIN-PRIVATE-SHEET',
    filename: 'robin_private_sheet.jpg',
    kind: 'character_reference_sheet',
    status: 'physically_verified_local',
    format: 'JPEG',
    dimensions: { width: 1344, height: 756 },
    aspectRatio: '16:9',
    driveFolderUrl: DRIVE_CHARACTER_FOLDER_URL,
    verificationMeta: VERIFIED_LOCAL_SHEET_META(
      'robin_private_sheet.jpg',
      'C5A72B5F8010F8105FF74BAA3260494BA4B5F0E01186E0A72FB545A8030FB621',
      703548,
    ),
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
    status: 'physically_verified_local',
    format: 'JPEG',
    dimensions: { width: 895, height: 1120 },
    aspectRatio: '4:5',
    driveFolderUrl: DRIVE_CHARACTER_FOLDER_URL,
    verificationMeta: VERIFIED_LOCAL_PORTRAIT_META(
      'daniel_reed.jpg',
      '60DBDEC002EB04A37A80AD9B4586974FD2B554B724D00E0B7C603674452F2ABE',
      589058,
    ),
    verificationNote: MOUNTED_PORTRAIT_NOTE,
    characterId: 'CHAR-DANIEL',
    variant: 'standard',
    runtimeVisible: true,
    referenceOnly: false,
    visibility: 'initial',
    sourceTask: 'Pre-existing Drive baseline / Task 08 mount / Task 18 optimization',
    alt: {
      'zh-CN': 'Daniel Reed 肖像',
      'en-US': 'Daniel Reed portrait',
    },
  },
  {
    id: 'ASSET-CHAR-DANIEL-SHEET',
    filename: 'daniel_reed_sheet.jpg',
    kind: 'character_reference_sheet',
    status: 'physically_verified_local',
    format: 'JPEG',
    dimensions: { width: 1344, height: 756 },
    aspectRatio: '16:9',
    driveFolderUrl: DRIVE_CHARACTER_FOLDER_URL,
    verificationMeta: VERIFIED_LOCAL_SHEET_META(
      'daniel_reed_sheet.jpg',
      '736DF9D956A82E68FF5BC68C46D2F276740BE3D378107E93E29FBF90113FA115',
      660166,
    ),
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
    status: 'physically_verified_local',
    format: 'JPEG',
    dimensions: { width: 895, height: 1120 },
    aspectRatio: '4:5',
    driveFolderUrl: DRIVE_CHARACTER_FOLDER_URL,
    verificationMeta: VERIFIED_LOCAL_PORTRAIT_META(
      'elliot_shaw.jpg',
      'AB5CC1C7330B5D98EA0BCB8FBB3292D441D6FAD64DE46BAC07F9526DBC298EC7',
      625181,
    ),
    verificationNote: MOUNTED_PORTRAIT_NOTE,
    characterId: 'CHAR-ELLIOT',
    variant: 'standard',
    runtimeVisible: true,
    referenceOnly: false,
    visibility: 'initial',
    sourceTask: 'Pre-existing Drive baseline / Task 08 mount / Task 18 optimization',
    alt: {
      'zh-CN': 'Elliot Shaw 肖像',
      'en-US': 'Elliot Shaw portrait',
    },
  },
  {
    id: 'ASSET-CHAR-ELLIOT-SHEET',
    filename: 'elliot_shaw_sheet.jpg',
    kind: 'character_reference_sheet',
    status: 'physically_verified_local',
    format: 'JPEG',
    dimensions: { width: 1344, height: 756 },
    aspectRatio: '16:9',
    driveFolderUrl: DRIVE_CHARACTER_FOLDER_URL,
    verificationMeta: VERIFIED_LOCAL_SHEET_META(
      'elliot_shaw_sheet.jpg',
      '31A4363CB710B9A299DBAEE15CA1F29B2242F6CC2AD834F202EEEC1B68F580C6',
      663977,
    ),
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
    status: 'physically_verified_local',
    format: 'JPEG',
    dimensions: { width: 895, height: 1120 },
    aspectRatio: '4:5',
    driveFolderUrl: DRIVE_CHARACTER_FOLDER_URL,
    verificationMeta: VERIFIED_LOCAL_PORTRAIT_META(
      'claire_reed.jpg',
      '14F75C372B1DC406CCF4C6FEAC45236240DB883066FF083D1A766B18F8548D5C',
      663761,
    ),
    verificationNote: MOUNTED_PORTRAIT_NOTE,
    characterId: 'CHAR-CLAIRE',
    variant: 'standard',
    runtimeVisible: true,
    referenceOnly: false,
    visibility: 'initial',
    sourceTask: 'Pre-existing Drive baseline / Task 08 mount / Task 18 optimization',
    alt: {
      'zh-CN': 'Claire Reed 肖像',
      'en-US': 'Claire Reed portrait',
    },
  },
  {
    id: 'ASSET-CHAR-CLAIRE-SHEET',
    filename: 'claire_reed_sheet.jpg',
    kind: 'character_reference_sheet',
    status: 'physically_verified_local',
    format: 'JPEG',
    dimensions: { width: 1344, height: 756 },
    aspectRatio: '16:9',
    driveFolderUrl: DRIVE_CHARACTER_FOLDER_URL,
    verificationMeta: VERIFIED_LOCAL_SHEET_META(
      'claire_reed_sheet.jpg',
      'F041057EEC611A37499C3EFCE09C91300A655F9CF4B1CF730710422AE9C9B3AA',
      660737,
    ),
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
          '已接入经项目所有者验收的正式 A 段连续监控录像（public/assets/cctv/e03a-incident.mp4，1280×720 16:9 H.264 High yuv420p 24fps 192帧 8.0s 无音轨，609847 bytes，SHA-256 CB535FA821FE56F4D630DBBEBC8D4B527FE6EA9624AE51C33E1325000D776E8A）及同步抽取的 4 张关键帧（e03a-frame-01~04.jpg）。',
        'en-US':
          'Mounted owner-accepted formal A continuous CCTV video (public/assets/cctv/e03a-incident.mp4, 1280×720 16:9 H.264 High yuv420p 24fps 192 frames 8.0s, no audio, 609847 bytes, SHA-256 CB535FA821FE56F4D630DBBEBC8D4B527FE6EA9624AE51C33E1325000D776E8A) plus 4 synced keyframes (e03a-frame-01..04.jpg).',
      },
    },
    verificationNote: {
      'zh-CN':
        '案发当晚电梯连续监控录像（public/assets/cctv/e03a-incident.mp4）及 4 张同步关键帧（e03a-frame-01~04.jpg）。',
      'en-US':
        'Incident-night elevator continuous CCTV video (public/assets/cctv/e03a-incident.mp4) and 4 synced keyframes (e03a-frame-01..04.jpg).',
    },
    runtimeVisible: true,
    referenceOnly: false,
    visibility: 'initial',
    sourceTask: 'Task 07 / Task 18',
    alt: {
      'zh-CN': '案发当晚电梯连续监控录像（含同步关键帧与等效文字记录）',
      'en-US':
        'Incident-night elevator continuous CCTV video (with synced keyframes and text equivalent)',
    },
  },
  {
    id: 'ASSET-CCTV-REFERENCE-CLIP',
    filename: 'cctv/e03b-frame-01.jpg..e03b-frame-04.jpg',
    kind: 'cctv_clip',
    status: 'physically_verified_local',
    format: 'JPEG',
    dimensions: { width: 1280, height: 720 },
    aspectRatio: '16:9',
    verificationMeta: {
      planRecorded: true,
      physicallyInspectedThisSession: true,
      planSourceRef: 'Game1_裂痕档案_V1.0正式开发计划书.txt §11 (Task 07 / Task 18)',
      lastCheckOutcome: {
        'zh-CN':
          '经项目所有者确认，E03-B 采用“历史监控关键帧查阅模式”，接入 4 张已验收正式原图（源自 1344×756 核定原图等比缩放至 1280×720：e03b-frame-01~04.jpg），支持逐帧切换、手动放大查看与双监控对照。界面明确标示为关键帧序列，不伪造连续录像或精确时刻。',
        'en-US':
          'Per owner decision, E03-B uses Historical Keyframe Review Mode with 4 accepted official frames (scaled cleanly from 1344×756 originals to 1280×720: e03b-frame-01..04.jpg), supporting step switching, manual zoom inspection, and dual comparison. Clearly labeled as a keyframe sequence—no forged continuous video or timestamp.',
      },
    },
    verificationNote: {
      'zh-CN':
        '历史电梯监控 4 张已验收关键帧（public/assets/cctv/e03b-frame-01~04.jpg），无连续录像，未记录精确时刻。',
      'en-US':
        'Four accepted historical elevator CCTV keyframes (public/assets/cctv/e03b-frame-01..04.jpg); no continuous video or recorded exact timestamp.',
    },
    runtimeVisible: true,
    referenceOnly: false,
    visibility: 'initial',
    sourceTask: 'Task 07 / Task 18',
    alt: {
      'zh-CN': '历史电梯监控关键帧序列（共 4 帧，支持逐帧切换与放大查看）',
      'en-US':
        'Historical elevator CCTV keyframe sequence (4 frames, step view and manual zoom)',
    },
  },
];
