import type { LocalizedText } from '@/modules/i18n/types';
import type { DeductionNoteKind } from '@/modules/workbench/types';

export interface PresetNoteTemplate {
  readonly id: string;
  readonly kind: DeductionNoteKind;
  readonly title: LocalizedText;
  readonly body: LocalizedText;
}

/**
 * Neutral, spoiler-free fixed note templates used in the Douyin runtime where
 * free text input is strictly prohibited by platform container policy.
 * Never reveals hidden culprits, locked evidence, or ending resolutions.
 */
export const DOUYIN_NOTE_KIND_LABELS: Readonly<Record<DeductionNoteKind, LocalizedText>> =
  {
    hypothesis: { 'zh-CN': '假说', 'en-US': 'Hypothesis' },
    relationship_hypothesis: { 'zh-CN': '关系假说', 'en-US': 'Relation Link' },
    observation: { 'zh-CN': '观察记录', 'en-US': 'Observation' },
    open_question: { 'zh-CN': '待查疑问', 'en-US': 'Open Question' },
  };

export const DOUYIN_PRESET_NOTE_TEMPLATES: readonly PresetNoteTemplate[] = [
  {
    id: 'PRESET-TIME-GAP',
    kind: 'open_question',
    title: { 'zh-CN': '核查时间窗口差异', 'en-US': 'Check timestamp gap' },
    body: {
      'zh-CN': '关联记录涉及相近时间窗口，需继续核对校对时钟与先后顺序。',
      'en-US': 'Linked records share a close window; verify calibrated times and order.',
    },
  },
  {
    id: 'PRESET-STATEMENT-CHECK',
    kind: 'hypothesis',
    title: { 'zh-CN': '证词与客观记录待互证', 'en-US': 'Cross-check statement' },
    body: {
      'zh-CN': '口头陈述仅代表证人视角，需与客观记录或补充版本独立比对。',
      'en-US': 'Testimony reflects perspective only; compare with objective records.',
    },
  },
  {
    id: 'PRESET-APPEARANCE-LINK',
    kind: 'observation',
    title: { 'zh-CN': '留意影像与外观细节', 'en-US': 'Note visual detail' },
    body: {
      'zh-CN': '保存当前画面与档案记录，便于后续与新开放条目对照。',
      'en-US': 'Bookmark this visual record for side-by-side review with new entries.',
    },
  },
  {
    id: 'PRESET-ANOMALY-TRACK',
    kind: 'open_question',
    title: { 'zh-CN': '追踪未解释异常项', 'en-US': 'Track unexplained anomaly' },
    body: {
      'zh-CN': '该处存在尚未解释的异常记录，暂不提前下结论，留待后续核验。',
      'en-US': 'An unexplained anomaly remains open pending independent verification.',
    },
  },
  {
    id: 'PRESET-REL-LINK',
    kind: 'relationship_hypothesis',
    title: { 'zh-CN': '待核实人员关联', 'en-US': 'Unverified person link' },
    body: {
      'zh-CN': '已选两名人员可能存在待验证的联系，不等同于已核实事实。',
      'en-US': 'Possible link between selected figures awaiting verification.',
    },
  },
  {
    id: 'PRESET-BOOKMARK-VERSION',
    kind: 'observation',
    title: { 'zh-CN': '收藏关键版本备查', 'en-US': 'Bookmark key version' },
    body: {
      'zh-CN': '保留当前精确版本号作为后续比对或结案报告候选引用。',
      'en-US': 'Keep this exact version pinned as a candidate report citation.',
    },
  },
  {
    id: 'PRESET-SCOPE-BOUNDARY',
    kind: 'observation',
    title: { 'zh-CN': '区分相关性与因果', 'en-US': 'Separate link vs cause' },
    body: {
      'zh-CN': '提醒复核：动机、接触或受理状态不等同于实际执行或直接因果。',
      'en-US': 'Reminder: motive, contact, or accepted status do not prove causation.',
    },
  },
  {
    id: 'PRESET-REPORT-CANDIDATE',
    kind: 'hypothesis',
    title: { 'zh-CN': '结案报告引用候选', 'en-US': 'Report citation candidate' },
    body: {
      'zh-CN': '在提交最终结案报告前，核查该证据版本是否支撑对应判断。',
      'en-US': 'Review whether this version supports the chosen closing verdict.',
    },
  },
];
