import { Fragment as Group, useState, type DragEvent } from 'react';
import { useI18n, type LocalizedText } from '@/modules/i18n';
import {
  checkBoard,
  event,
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
  const windowTime = event('TL-07').displayTime;
  return (
    <section className="fx-stage">
      <h1>{t('谁赶得上案发？', 'Who could have been there?')}</h1>
      <p>
        {t(
          '点记录，再点空位。按时间从早到晚排列，把无法证实的说法留在待核区。',
          'Select an entry and a position, earliest first. Set unproven claims aside.',
        )}
      </p>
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
                      {t('死亡估计区间', 'Estimated death window')} <small>E02-A</small>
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
              ? pick(fragments[active].title)
              : t('也可以拖放记录', 'You can also drag entries')}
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
