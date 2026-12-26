import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AudioControl } from '@/components/audio/AudioControl';
import { AudioProvider, createSuspenseAudioEngine } from '@/modules/audio';
import { I18nProvider } from '@/modules/i18n';

describe('Task 18-B — Original Procedural Suspense Audio', () => {
  it('handles missing Web Audio API gracefully without throwing', () => {
    const engine = createSuspenseAudioEngine(0.5, false);
    expect(() => {
      engine.unlock();
      engine.startAmbient();
      engine.setTension('forensic');
      engine.playSfx('match');
      engine.playSfx('insufficient');
      engine.setVolume(0.8);
      engine.setMuted(true);
      engine.stopAmbient();
      engine.dispose();
    }).not.toThrow();
  });

  it('supports volume slider, mute toggle, ambient toggle, and Escape without writing localStorage', async () => {
    const user = userEvent.setup();
    localStorage.clear();

    render(
      <I18nProvider defaultLocale="zh-CN">
        <AudioProvider>
          <AudioControl />
        </AudioProvider>
      </I18nProvider>,
    );

    const trigger = screen.getByTestId('audio-toggle');
    expect(trigger).toHaveTextContent('音效 45%');

    await user.click(trigger);
    expect(screen.getByTestId('audio-popover')).toBeInTheDocument();

    await user.click(screen.getByTestId('audio-mute-button'));
    expect(trigger).toHaveTextContent('静音');

    await user.click(screen.getByTestId('audio-mute-button'));
    expect(trigger).toHaveTextContent('音效 45%');

    await user.click(screen.getByTestId('audio-ambient-button'));
    expect(screen.getByTestId('audio-ambient-button')).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await user.keyboard('{Escape}');
    expect(screen.queryByTestId('audio-popover')).not.toBeInTheDocument();

    // Respect zero-localStorage rule for guests.
    expect(localStorage.length).toBe(0);
  });
});
