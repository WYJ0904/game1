import { useEffect, useRef, useState } from 'react';
import { useAudio } from '@/modules/audio';
import { useI18n } from '@/modules/i18n';

/**
 * Restrained Runway × Ferrari header audio control (Task 18-B).
 * Zero border-radius, zero shadows, keyboard accessible, full zh-CN / en-US labels.
 */
export function AudioControl() {
  const { locale } = useI18n();
  const isZh = locale === 'zh-CN';
  const { settings, toggleMute, setVolume, toggleAmbient, playSfx } = useAudio();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onPointerDown);
    };
  }, [open]);

  const pct = settings.muted ? 0 : Math.round(settings.volume * 100);

  return (
    <div className="d04-audio-wrap" ref={containerRef}>
      <button
        type="button"
        className="locale-toggle d04-audio-trigger"
        aria-expanded={open}
        aria-label={isZh ? '声音与环境音设置' : 'Audio and ambience settings'}
        data-testid="audio-toggle"
        onClick={() => {
          setOpen((v) => !v);
          playSfx('click');
        }}
      >
        {settings.muted
          ? isZh
            ? '静音'
            : 'MUTED'
          : isZh
            ? `音效 ${pct}%`
            : `SFX ${pct}%`}
      </button>

      {open && (
        <div
          className="d04-audio-popover"
          role="region"
          aria-label={isZh ? '音量控制' : 'Volume control'}
          data-testid="audio-popover"
        >
          <div className="d04-audio-row">
            <label htmlFor="cf-master-volume">
              {isZh ? '主音量' : 'Volume'} ({pct}%)
            </label>
            <input
              id="cf-master-volume"
              type="range"
              min={0}
              max={100}
              step={5}
              value={pct}
              onChange={(e) => setVolume(Number(e.target.value) / 100)}
              data-testid="audio-volume-slider"
            />
          </div>

          <div className="d04-audio-buttons">
            <button
              type="button"
              className="btn-text is-bright"
              data-testid="audio-mute-button"
              aria-pressed={settings.muted}
              onClick={toggleMute}
            >
              {settings.muted
                ? isZh
                  ? '取消静音'
                  : 'Unmute'
                : isZh
                  ? '一键静音'
                  : 'Mute'}
            </button>

            <button
              type="button"
              className="btn-text is-bright"
              data-testid="audio-ambient-button"
              aria-pressed={settings.ambientActive}
              onClick={toggleAmbient}
            >
              {settings.ambientActive
                ? isZh
                  ? '关闭悬疑环境音'
                  : 'Stop ambience'
                : isZh
                  ? '开启悬疑环境音'
                  : 'Play ambience'}
            </button>
          </div>

          <p className="d04-audio-note">
            {isZh
              ? '原创程序合成环境音与交互音效 · 无配音'
              : 'Original procedural ambience & UI audio · No voiceover'}
          </p>
        </div>
      )}
    </div>
  );
}
