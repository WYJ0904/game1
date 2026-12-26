import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '@/modules/i18n';
import { PrototypePage } from '@/pages/PrototypePage';

function renderPrototype() {
  return render(
    <I18nProvider defaultLocale="zh-CN">
      <MemoryRouter initialEntries={['/prototype']}>
        <PrototypePage />
      </MemoryRouter>
    </I18nProvider>,
  );
}

describe('Core Gameplay Vertical Slice (/prototype)', () => {
  it('enforces honest CCTV formats, rejects irrelevant/overreaching claims, and resolves T01 via real engine', () => {
    renderPrototype();

    // E03-A uses real video, E03-B has NO play button and marks time unrecorded
    expect(screen.getByTestId('vs-video-E03-A')).toBeInTheDocument();
    expect(screen.getByTestId('vs-play-E03-A')).toBeInTheDocument();
    expect(screen.queryByTestId('vs-play-E03-B')).not.toBeInTheDocument();
    expect(screen.getByTestId('vs-monitor-E03-B')).toHaveTextContent('未记录时刻');

    // Hints start collapsed and expand on demand
    expect(screen.queryByTestId('vs-hints-panel')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('vs-hints-toggle'));
    expect(screen.getByTestId('vs-hints-panel')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('vs-hint-next-T01'));
    expect(screen.getByTestId('vs-hints-panel')).toHaveTextContent('L1');
    fireEvent.click(screen.getByTestId('vs-hints-toggle'));

    // Negative 1: irrelevant attire observations rejected
    fireEvent.click(screen.getByTestId('vs-obs-E03-A-face_attire'));
    fireEvent.click(screen.getByTestId('vs-obs-E03-B-belongings'));
    fireEvent.click(screen.getByTestId('vs-form-hypothesis-btn'));
    fireEvent.click(screen.getByTestId('vs-hyp-working_link'));
    fireEvent.click(screen.getByTestId('vs-confirm-hypothesis-btn'));
    expect(screen.getByTestId('vs-hyp-feedback')).toHaveTextContent('还不足以支撑');

    // Negative 2: overreaching claim rejected with epistemic boundary
    fireEvent.click(screen.getByTestId('vs-hyp-confirm_same'));
    fireEvent.click(screen.getByTestId('vs-confirm-hypothesis-btn'));
    expect(screen.getByTestId('vs-hyp-feedback')).toHaveTextContent('不能直接定性身份');
    fireEvent.click(screen.getByRole('button', { name: '关闭' }));

    // Negative 3: spatial mark on elevator door of frame 03 rejected
    fireEvent.click(screen.getByTestId('vs-kf-E03-A-03'));
    fireEvent.click(screen.getByTestId('vs-mark-toggle-E03-A'));
    const layerA = screen.getByTestId('vs-mark-layer-E03-A');
    layerA.getBoundingClientRect = () =>
      ({
        left: 0,
        top: 0,
        width: 320,
        height: 180,
        right: 320,
        bottom: 180,
        x: 0,
        y: 0,
        toJSON: () => {},
      }) as DOMRect;
    fireEvent.click(layerA, { clientX: 48, clientY: 81 }); // door
    fireEvent.click(screen.getByTestId('vs-obs-E03-A-hand_wrist'));
    fireEvent.click(screen.getByTestId('vs-obs-E03-B-hand_wrist'));
    fireEvent.click(screen.getByTestId('vs-form-hypothesis-btn'));
    fireEvent.click(screen.getByTestId('vs-hyp-working_link'));
    fireEvent.click(screen.getByTestId('vs-confirm-hypothesis-btn'));
    expect(screen.getByTestId('vs-hyp-feedback')).toHaveTextContent('还不足以支撑');
    fireEvent.click(screen.getByRole('button', { name: '关闭' }));

    // Positive: mark wrist on E03-A frame 03 + E03-B frame 02 -> resolves T01!
    fireEvent.click(screen.getByTestId('vs-mark-toggle-E03-A'));
    const layerA2 = screen.getByTestId('vs-mark-layer-E03-A');
    layerA2.getBoundingClientRect = () =>
      ({
        left: 0,
        top: 0,
        width: 320,
        height: 180,
        right: 320,
        bottom: 180,
        x: 0,
        y: 0,
        toJSON: () => {},
      }) as DOMRect;
    fireEvent.click(layerA2, { clientX: 160, clientY: 99 }); // wrist
    fireEvent.click(screen.getByTestId('vs-obs-E03-A-hand_wrist'));

    fireEvent.click(screen.getByTestId('vs-kf-E03-B-02'));
    fireEvent.click(screen.getByTestId('vs-mark-toggle-E03-B'));
    const layerB = screen.getByTestId('vs-mark-layer-E03-B');
    layerB.getBoundingClientRect = () =>
      ({
        left: 0,
        top: 0,
        width: 320,
        height: 180,
        right: 320,
        bottom: 180,
        x: 0,
        y: 0,
        toJSON: () => {},
      }) as DOMRect;
    fireEvent.click(layerB, { clientX: 160, clientY: 99 }); // wrist
    fireEvent.click(screen.getByTestId('vs-obs-E03-B-hand_wrist'));

    fireEvent.click(screen.getByTestId('vs-form-hypothesis-btn'));
    fireEvent.click(screen.getByTestId('vs-hyp-working_link'));
    fireEvent.click(screen.getByTestId('vs-confirm-hypothesis-btn'));

    expect(screen.getByTestId('vs-t01-done-card')).toBeInTheDocument();
  });

  it('plays beat-by-beat Robin interrogation, rejects non-contradicting evidence, and resolves T02 on E03-C', () => {
    renderPrototype();

    // Quick accessible path through T01
    fireEvent.click(screen.getByTestId('vs-obs-E03-A-hand_wrist'));
    fireEvent.click(screen.getByTestId('vs-obs-E03-B-hand_wrist'));
    fireEvent.click(screen.getByTestId('vs-form-hypothesis-btn'));
    fireEvent.click(screen.getByTestId('vs-hyp-working_link'));
    fireEvent.click(screen.getByTestId('vs-confirm-hypothesis-btn'));
    fireEvent.click(screen.getByTestId('vs-go-interrogation-btn'));

    // Lands in interrogation scene with T01 supplemental topic unlocked!
    expect(screen.getByTestId('vs-interrogation-scene')).toBeInTheDocument();
    expect(screen.getByTestId('vs-topic-PI-T01-HABIT')).toBeInTheDocument();
    expect(screen.getByTestId('vs-robin-portrait')).toHaveAttribute(
      'src',
      expect.stringContaining('robin_public'),
    );

    // Beat-by-beat dialogue advancement
    if (screen.queryByTestId('vs-next-beat-btn')) {
      fireEvent.click(screen.getByTestId('vs-next-beat-btn'));
    }

    // Negative: present Dinner Reservation (E04-A) -> Robin stays unshaken
    fireEvent.click(screen.getByTestId('vs-present-evidence-btn'));
    fireEvent.click(screen.getByTestId('vs-evidence-E04-A'));
    fireEvent.click(screen.getByTestId('vs-submit-present-btn'));
    expect(screen.getByTestId('vs-confront-feedback')).toHaveTextContent('餐厅预约');
    expect(screen.queryByTestId('vs-prototype-complete')).not.toBeInTheDocument();

    // Negative: present CCTV alone (E03-A) -> demands objective timing
    fireEvent.click(screen.getByTestId('vs-present-evidence-btn'));
    fireEvent.click(screen.getByTestId('vs-evidence-E03-A'));
    fireEvent.click(screen.getByTestId('vs-submit-present-btn'));
    expect(screen.getByTestId('vs-confront-feedback')).toHaveTextContent(
      '确切的进出时间',
    );

    // Positive: present Calibrated Elevator Log (E03-C) -> resolves T02!
    fireEvent.click(screen.getByTestId('vs-present-evidence-btn'));
    fireEvent.click(screen.getByTestId('vs-evidence-E03-C'));
    fireEvent.click(screen.getByTestId('vs-submit-present-btn'));
    expect(screen.getByTestId('vs-prototype-complete')).toBeInTheDocument();
    expect(screen.getByTestId('vs-robin-portrait')).toHaveAttribute(
      'src',
      expect.stringContaining('robin_private'),
    );
    expect(screen.getByTestId('vs-topic-PI-T02-VISIT')).toBeInTheDocument();
  });
});
