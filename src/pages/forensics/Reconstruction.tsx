import { Fragment as Group, useState, type DragEvent } from 'react';
import { useI18n, type LocalizedText } from '@/modules/i18n';
import {
  checkBoard,
  event,
  evidence,
  fragmentIds,
  fragments,
  line,
  place,
  slots,
  type Board,
  type Fragment,
} from './investigation';

interface Props {
  board: Board;
  update: (board: Board) => void;
  proceed: () => void;
}

export function Reconstruction({ board, update, proceed }: Props) {
  const { pick, locale } = useI18n();
  const [active, select] = useState<Fragment>();
  const [notice, setNotice] = useState<LocalizedText>();
  const t = (zh: string, en: string) => pick(line(zh, en));
  const remaining = fragmentIds.filter((id) => !board[id]);
  const pending = fragmentIds.filter((id) => board[id] === 'pending');
  function move(target: Board[Fragment], id = active) {
    if (!id) {
      setNotice(
        line('先点选一条记录，或直接拖入。', 'Choose an entry first, or drag it here.'),
      );
      return;
    }
    update(place(board, id, target));
    setNotice(undefined);
    select(undefined);
  }
  function drop(target: Board[Fragment]) {
    return {
      onDragOver: (e: DragEvent) => e.preventDefault(),
      onDrop: (e: DragEvent) => {
        e.preventDefault();
        const id = fragmentIds.find((k) => k === e.dataTransfer.getData('text/plain'));
        if (id) move(target, id);
      },
    };
  }
  function sourceText(id: Fragment) {
    const item = fragments[id];
    if (item.source === 'E10-A') {
      const row = evidence(item.source).auditRows!.find(
        (r) => r.time === event(item.time).displayTime,
      )!;
      return [pick(row.source), pick(row.eventLabel), pick(row.status)].join(' / ');
    }
    if (item.source === 'E05-B') return pick(evidence(item.source).keyFields[1]!.value);
    return pick(evidence(item.source).summary);
  }
  function entry(id: Fragment) {
    const item = fragments[id];
    const time = event(item.time);
    return (
      <button
        key={id}
        type="button"
        className="fx-entry"
        aria-pressed={active === id}
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData('text/plain', id);
          select(id);
        }}
        onClick={() => {
          setNotice(undefined);
          if (active && active !== id && board[id] && board[id] !== 'pending')
            move(board[id]);
          else select(active === id ? undefined : id);
        }}
      >
        <span>
          {time.timeKind === 'approximate' && locale === 'en-US'
            ? '~21:10'
            : time.displayTime}
        </span>
        <span>{pick(item.title)}</span>
        <small>{item.source}</small>
      </button>
    );
  }
  const windowTime =
    board.timing === 'signal'
      ? t('时间不明', 'Unknown')
      : board.timing
        ? event('TL-07').displayTime
        : '—';
  const [tier, setTier] = useState(0);
  return (
    <section className="fx-stage">
      <h1>{t('来访时，Alex 还活着吗？', 'Who could have been there?')}</h1>
      <p>
        {t(
          '选择时间依据。拖放或点选记录查看依据，再点空位，从早到晚排列，把推测留在待核区。',
          'Select an entry to inspect its source, then a position, earliest first. Set unproven claims aside.',
        )}
      </p>
      <div className="fx-sources">
        <label>
          {t('死亡区间依据', 'Death window')}
          <select
            aria-label={t('死亡区间依据', 'Death window')}
            value={board.timing ?? ''}
            onChange={(e) => {
              update({ ...board, timing: e.target.value as Board['timing'] });
              setNotice(undefined);
            }}
          >
            <option disabled value="">
              {t('选择来源', 'Source')}
            </option>
            <option value="signal">E05-A · {t('信号中断', 'Signal loss')}</option>
            {(['v1', 'v2'] as const).map((v) => (
              <option value={v} key={v}>
                E02-A · {pick(evidence('E02-A', v).versionLabel)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('到访依据', 'Arrival record')}
          <select
            aria-label={t('到访依据', 'Arrival record')}
            value={board.arrival ?? ''}
            onChange={(e) => {
              update({ ...board, arrival: e.target.value as Board['arrival'] });
              setNotice(undefined);
            }}
          >
            <option disabled value="">
              {t('选择来源', 'Source')}
            </option>
            <option value="reservation">E04-A · {t('晚餐预约', 'Reservation')}</option>
            <option value="elevator">E03-C · {t('电梯日志', 'Elevator log')}</option>
            <option value="testimony">E04-B · {t('伴侣供述', 'Statement')}</option>
          </select>
        </label>
        <button onClick={() => setTier((tier + 1) % 3)}>
          {tier === 2
            ? t('收起提示', 'Hide hint')
            : t('调查提示', 'Hint') + ' ' + (tier + 1)}
        </button>
      </div>
      {tier > 0 && (
        <p>
          {tier === 1
            ? t(
                '同一时刻可以有事实和解释。试着分开它们。',
                'A fact and an interpretation can share a timestamp.',
              )
            : t(
                '寻找补充复核与机器日志。界面回执和生理变化各自能证明什么？',
                'Check the supplemental review and machine log. What can the receipt and the spike prove?',
              )}
        </p>
      )}
      <div className="fx-split">
        <div>
          <h2>{t('散落的记录', 'Loose records')}</h2>
          <div {...drop(undefined)} className="fx-loose">
            {remaining.map(entry)}
            {!remaining.length && (
              <p>
                {t(
                  '全部已放置。点选两条可交换位置。',
                  'All placed. Select two entries to swap them.',
                )}
              </p>
            )}
          </div>
          <div {...drop('pending')} className="fx-pending">
            <button className="fx-target" onClick={() => move('pending')}>
              ＋ {t('待核假说', 'Hold as a hypothesis')}
            </button>
            {pending.map(entry)}
          </div>
        </div>
        <div>
          <h2>
            {t('案发当晚', 'Incident night')} <small>{t('已校时', 'Calibrated')}</small>
          </h2>
          <div className="fx-axis">
            {slots.map((slot, i) => {
              const id = fragmentIds.find((key) => board[key] === slot);
              return (
                <Group key={slot}>
                  {slot === 'after' && (
                    <div className="fx-window">
                      <span>{windowTime}</span>
                      {t('死亡估计区间', 'Estimated death window')}{' '}
                      <small>
                        {board.timing === 'signal'
                          ? 'E05-A'
                          : board.timing
                            ? 'E02-A ' + board.timing
                            : ''}
                      </small>
                    </div>
                  )}
                  <div className="fx-position" {...drop(slot)}>
                    {id ? (
                      entry(id)
                    ) : (
                      <button
                        className="fx-target"
                        aria-label={t(`时间位置 ${i + 1}`, `Position ${i + 1}`)}
                        onClick={() => move(slot)}
                      >
                        ＋ {t('放入记录', 'Place entry')}
                      </button>
                    )}
                  </div>
                </Group>
              );
            })}
          </div>
        </div>
      </div>
      <div className="fx-actions">
        <span role="status">
          {notice
            ? pick(notice)
            : active
              ? sourceText(active)
              : t('时间线只收录可核实的事件', 'You can also drag entries')}
        </span>
        {active && board[active] && (
          <button onClick={() => move(undefined)}>{t('撤回这条', 'Remove entry')}</button>
        )}
        <button
          className="fx-primary"
          onClick={() => {
            const issue = checkBoard(board);
            if (issue) setNotice(issue);
            else proceed();
          }}
        >
          {t('核验时间线', 'Check chronology')}
        </button>
      </div>
    </section>
  );
}
