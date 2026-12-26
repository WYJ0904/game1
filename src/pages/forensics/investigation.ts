import { CASE_001_CONTENT_PACK as pack } from '@/content/case001';
import {
  createInitialCaseProgress,
  evaluateCaseReport,
  evaluateCaseTriggerCitations,
  type CaseProgressState,
} from '@/content/engine';
import type { ReportSubmission } from '@/content/caseSchema';
import type { LocalizedText } from '@/modules/i18n';

export function line(zh: string, en: string): LocalizedText {
  return { 'zh-CN': zh, 'en-US': en };
}

export function evidence(id: string, version = 'v1') {
  const record = pack.evidenceItems
    .find((item) => item.id === id)
    ?.versions.find((v) => v.versionId === version);
  if (!record) throw new Error(`Missing record ${id}@${version}`);
  return record;
}

export function event(id: string) {
  const entry = pack.timeline.find((t) => t.id === id);
  if (!entry) throw new Error(`Missing timeline event ${id}`);
  return entry;
}

// Restore the late-game checkpoint through the same unlock rules as the workbench.
// New deductions are earned by reconstruction, tracing and physical verification.
type Citation = readonly [itemId: string, versionId?: string];
function resolve(
  state: CaseProgressState,
  triggerId: string,
  first: Citation,
  second: Citation,
) {
  const result = evaluateCaseTriggerCitations(
    pack,
    state,
    [first, second].map(([itemId, versionId = 'v1']) => ({ itemId, versionId })),
  );
  if (result.result.status !== 'matched' || result.result.trigger.id !== triggerId)
    throw new Error(`Cannot resolve ${triggerId}`);
  return result.nextState;
}
function lateGameCheckpoint() {
  let state = createInitialCaseProgress(pack);
  state = resolve(state, 'T01', ['E03-A'], ['E03-B']);
  state = resolve(state, 'T02', ['E03-C'], ['E04-B']);
  state = resolve(state, 'T03', ['E05-A'], ['E02-B']);
  state = resolve(state, 'T04', ['E06-B'], ['E02-B']);
  state = resolve(state, 'T05', ['E06-C'], ['E04-B', 'v2']);
  state = resolve(state, 'T06', ['E07-A'], ['E08-B']);
  return resolve(state, 'T07', ['E08-A'], ['E09-A']);
}
const checkpoint = lateGameCheckpoint();

export const fragments = {
  visit: {
    source: 'E03-C',
    time: 'TL-08',
    title: line('Robin 进入电梯', 'Robin enters the elevator'),
  },
  execution: {
    source: 'E10-C',
    time: 'TL-05',
    title: event('TL-05').initialInterpretation,
  },
  alarm: {
    source: 'E05-B',
    time: 'TL-06',
    title: line('现场发出事故告警', 'Accident alarm raised'),
  },
  spike: {
    source: 'E05-A',
    time: 'TL-02',
    title: line('心率与出汗指标骤升', 'Pulse and perspiration spike'),
  },
  receipt: {
    source: 'E10-A',
    time: 'TL-05',
    title: line('管理端受理危险请求', 'Console accepts the request'),
  },
  assault: {
    source: 'E01-B',
    time: 'TL-02',
    title: event('TL-02').initialInterpretation,
  },
  lookup: {
    source: 'E10-A',
    time: 'TL-04',
    title: line('Daniel 查看办公室占用', 'Daniel checks office occupancy'),
  },
};
export type Fragment = keyof typeof fragments;
export const fragmentIds = Object.keys(fragments) as Fragment[];
export const slots = ['first', 'second', 'third', 'fourth', 'after'] as const;
export type Slot = (typeof slots)[number];
export type Board = Partial<Record<Fragment, Slot | 'pending'>>;

export function place(board: Board, id: Fragment, target: Board[Fragment]): Board {
  const next = { ...board };
  if (target && target !== 'pending') {
    const other = fragmentIds.find((key) => board[key] === target);
    if (other) next[other] = board[id];
  }
  next[id] = target;
  return next;
}

export function checkBoard(board: Board) {
  if (fragmentIds.some((id) => !board[id]))
    return line(
      '还有记录没归位。推测可以留在待核区。',
      'Place every entry. Leave unverified claims on hold.',
    );
  if (board.assault !== 'pending')
    return line(
      '监测能记录出汗，能证明发生过搏斗吗？',
      'The sensor measured perspiration. Can it prove a struggle?',
    );
  if (board.execution !== 'pending')
    return line(
      '笔录只说明 Daniel 相信发生了什么。执行还缺哪一端的记录？',
      'Daniel describes what he believes. Which tier could confirm execution?',
    );
  if (board.visit !== 'after')
    return line(
      '把电梯时间与死亡区间的上限再对一次。',
      'Compare elevator arrival with the end of the death window.',
    );
  const ordered = slots.map((slot) => fragmentIds.find((key) => board[key] === slot));
  let last = 0;
  for (const key of ordered) {
    if (!key)
      return line(
        '有客观记录留在了待核区。检查空位。',
        'A documented event is on hold. Check the empty positions.',
      );
    const minute = event(fragments[key].time).startMinute;
    if (minute < last)
      return line(
        `${fragments[key].source} 放晚了。可点选后交换位置。`,
        `${fragments[key].source} is too late. Select it and swap positions.`,
      );
    last = minute;
  }
  return null;
}

export type Theory = 'ceo' | 'partner' | 'lawyer';
export const theories = {
  ceo: {
    name: 'Daniel Reed',
    role: line('CEO', 'CEO'),
    source: 'E10-C',
    claim: line('Daniel 的危险请求造成了 Alex 的死亡。', 'Daniel’s request killed Alex.'),
  },
  partner: {
    name: 'Robin Hale',
    role: line('伴侣', 'Partner'),
    source: 'E04-B',
    claim: line(
      'Robin 隐瞒到访，在办公室杀害了 Alex。',
      'Robin concealed a visit and killed Alex in the office.',
    ),
  },
  lawyer: {
    name: 'Elliot Shaw',
    role: line('律师', 'Lawyer'),
    source: 'E07-B',
    claim: line(
      'Elliot 明知计划，泄密参与了谋杀。',
      'Elliot knowingly enabled the murder by leaking the plan.',
    ),
  },
};

export type Findings = {
  tracedId?: string;
  outcome?: boolean;
  alarm?: boolean;
  control?: boolean;
  telemetry?: boolean;
  damage?: boolean;
  risk?: boolean;
};
export function reconstructed(f: Findings) {
  return (
    f.tracedId === requestId &&
    f.outcome &&
    f.alarm &&
    f.control &&
    f.telemetry &&
    f.damage &&
    f.risk
  );
}

export function report(board: Board, findings: Findings, theory: Theory | 'accident') {
  let progress = checkpoint;
  const aligned = !checkBoard(board);
  if (aligned) progress = resolve(progress, 'T11', ['E02-A', 'v2'], ['E03-C']);
  if (findings.control && findings.alarm)
    progress = resolve(progress, 'T08', ['E05-B'], ['E10-A']);
  if (findings.outcome && findings.tracedId === requestId)
    progress = resolve(progress, 'T09', ['E10-A'], ['E10-B']);
  if (reconstructed(findings)) progress = resolve(progress, 'T10', ['E09-B'], ['E10-B']);

  // Earlier chapters supply the signed case file. Append only the late records examined here.
  const citations: ReportSubmission['citations'] = [
    ...['E02-B', 'E07-B', 'E10-C'].map((itemId) => ({ itemId, versionId: 'v2' })),
    { itemId: 'E04-B', versionId: 'v2' },
    { itemId: 'E04-B', versionId: 'v3' },
    ...[
      'E03-C',
      'E05-A',
      'E06-A',
      'E06-B',
      'E06-C',
      'E07-A',
      'E08-A',
      'E08-B',
      'E09-A',
      'E10-A',
    ].map((itemId) => ({ itemId, versionId: 'v1' })),
    ...(aligned
      ? [
          { itemId: 'E02-A', versionId: 'v2' },
          { itemId: 'E05-B', versionId: 'v1' },
        ]
      : []),
    ...(findings.outcome ? [{ itemId: 'E10-B', versionId: 'v1' }] : []),
    ...(findings.damage ? [{ itemId: 'E09-B', versionId: 'v1' }] : []),
  ];
  const attempt = theory === 'ceo' || theory === 'accident';
  return evaluateCaseReport(pack, progress, {
    deathNature: theory === 'accident' ? 'accident' : 'intentional_homicide',
    ceo: { hasIntent: attempt, committedAttempt: attempt, causedDeath: theory === 'ceo' },
    partner: {
      isFirstResponder: true,
      concealedOrAlteredScene: true,
      causedDeath: theory === 'partner',
    },
    lawyer: {
      leakedInfo: theory !== 'partner',
      knewCriminalIntent: theory === 'lawyer',
      causedDeath: theory === 'lawyer',
    },
    citations,
  });
}

export const requestId = pack.evidenceItems.find((i) => i.id === 'E10-A')!.linkedEventId!;
