import { CASE_001_CONTENT_PACK as pack } from '@/content/case001';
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

export const fragments = {
  visit: {
    source: 'E03-C',
    time: 'TL-08',
    title: line('Robin 进入电梯', 'Robin enters the elevator'),
  },
  execution: {
    source: 'E10-A',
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
    source: 'E05-A',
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
export type Board = Partial<Record<Fragment, Slot | 'pending'>> & {
  timing?: 'signal' | 'v1' | 'v2';
  arrival?: 'reservation' | 'testimony' | 'elevator';
};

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
      '管理端只记录了受理。执行还缺哪一端的记录？',
      'The console confirms receipt. Which tier could confirm execution?',
    );
  if (!board.timing || !board.arrival)
    return line(
      '还缺时间依据。要用什么限定死亡和到访？',
      'Choose the sources that bound death and arrival.',
    );
  if (board.timing === 'signal')
    return line(
      '传感器失联没有给出医学时间上限。',
      'Signal loss supplies no medical upper bound.',
    );
  if (board.timing === 'v1')
    return line(
      '初检只有估计。该区间得到独立复核了吗？',
      'The first estimate is provisional. Was the interval independently reviewed?',
    );
  if (board.arrival !== 'elevator')
    return line(
      '需要独立于当事人的到场记录。',
      'Find a record of presence independent of the witness.',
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
  terminal?: boolean;
  outcome?: boolean;
  alarm?: boolean;
  origin?: boolean;
  control?: boolean;
  telemetry?: boolean;
  damage?: boolean;
  risk?: boolean;
};
export function reconstructed(f: Findings) {
  return (
    f.tracedId === requestId &&
    f.terminal &&
    f.outcome &&
    f.alarm &&
    f.origin &&
    f.control &&
    f.telemetry &&
    f.damage &&
    f.risk
  );
}

export const requestId = pack.evidenceItems.find((i) => i.id === 'E10-A')!.linkedEventId!;
