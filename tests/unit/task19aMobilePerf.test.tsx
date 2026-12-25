import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { resolvePublicAssetUrl } from '@/app/assetUrl';
import { appRoutes } from '@/app/routes';
import { CASE_001_CONTENT_PACK } from '@/content';
import { HOME_PUBLIC_METADATA } from '@/content/case001/publicPreview';
import { I18nProvider } from '@/modules/i18n';

function renderWorkbench(locale: 'zh-CN' | 'en-US' = 'zh-CN') {
  const router = createMemoryRouter(appRoutes, {
    initialEntries: ['/workbench'],
  });
  return render(
    <I18nProvider defaultLocale={locale}>
      <RouterProvider router={router} />
    </I18nProvider>,
  );
}

describe('Task 18-A legacy fixes — independent CCTV error handling & controls', () => {
  it('keeps transcript collapsed by default in normal E03-A and E03-B states', async () => {
    const user = userEvent.setup();
    renderWorkbench('zh-CN');
    await user.click(screen.getByTestId('opening-skip-btn'));
    await user.click(screen.getByTestId('tutorial-skip-btn'));
    await user.click(screen.getByRole('button', { name: /E03-A/ }));

    expect(screen.getByTestId('cctv-transcript-toggle-E03-A')).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(screen.queryByTestId('cctv-transcript-body-E03-A')).not.toBeInTheDocument();
  });

  it('isolates a single broken keyframe thumbnail without disabling healthy video or spoiling transcript', async () => {
    const user = userEvent.setup();
    renderWorkbench('zh-CN');
    await user.click(screen.getByTestId('opening-skip-btn'));
    await user.click(screen.getByTestId('tutorial-skip-btn'));
    await user.click(screen.getByRole('button', { name: /E03-A/ }));

    const kf01Btn = screen.getByTestId('cctv-kf-E03-A-01');
    const kf01Img = kf01Btn.querySelector('img');
    expect(kf01Img).not.toBeNull();

    // Break ONLY keyframe 01 thumbnail
    fireEvent.error(kf01Img!);

    // Thumbnail switches to clean fallback placeholder (no broken img inside button)
    expect(screen.getByTestId('cctv-kf-fallback-E03-A-01')).toBeInTheDocument();
    expect(kf01Btn.querySelector('img')).toBeNull();

    // Other healthy thumbnails stay intact
    expect(screen.getByTestId('cctv-kf-E03-A-02').querySelector('img')).not.toBeNull();

    // Video MUST remain healthy, controls enabled, transcript STILL collapsed
    expect(screen.getByTestId('cctv-video-E03-A')).toBeInTheDocument();
    expect(screen.getByTestId('cctv-play-E03-A')).not.toBeDisabled();
    expect(screen.getByTestId('cctv-replay-E03-A')).not.toBeDisabled();
    expect(screen.getByTestId('cctv-seek-E03-A')).not.toBeDisabled();
    expect(screen.queryByTestId('cctv-transcript-body-E03-A')).not.toBeInTheDocument();
    expect(screen.getByTestId('cctv-feed-E03-A')).toHaveAttribute(
      'data-media-fallback',
      'none',
    );
  });

  it('disables play/pause/replay/seek controls when video fails while keeping keyframes reviewable', async () => {
    const user = userEvent.setup();
    renderWorkbench('zh-CN');
    await user.click(screen.getByTestId('opening-skip-btn'));
    await user.click(screen.getByTestId('tutorial-skip-btn'));
    await user.click(screen.getByRole('button', { name: /E03-A/ }));

    const videoEl = screen.getByTestId('cctv-video-E03-A');
    fireEvent.error(videoEl);

    // Dead video controls are disabled
    expect(screen.getByTestId('cctv-play-E03-A')).toBeDisabled();
    expect(screen.getByTestId('cctv-replay-E03-A')).toBeDisabled();
    expect(screen.getByTestId('cctv-seek-E03-A')).toBeDisabled();
    expect(screen.getByTestId('cctv-video-disabled-note-E03-A')).toBeInTheDocument();

    // Keyframes stay browsable via prev/next buttons
    expect(screen.getByTestId('cctv-fallback-img-E03-A')).toBeInTheDocument();
    expect(screen.getByTestId('cctv-next-E03-A')).not.toBeDisabled();
    await user.click(screen.getByTestId('cctv-next-E03-A'));
    expect(screen.getByTestId('cctv-kf-E03-A-02')).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    // When all keyframes fail too, fallback becomes pure text with zero broken img
    for (const label of ['01', '02', '03', '04']) {
      const btn = screen.getByTestId(`cctv-kf-E03-A-${label}`);
      const img = btn.querySelector('img');
      if (img) fireEvent.error(img);
    }
    expect(screen.getByTestId('cctv-media-unavailable-E03-A')).toBeInTheDocument();
    expect(screen.getByTestId('cctv-feed-E03-A')).toHaveAttribute(
      'data-media-fallback',
      'text',
    );
    expect(screen.getByTestId('cctv-zoom-in-E03-A')).toBeDisabled();
    expect(screen.getByTestId('cctv-transcript-body-E03-A')).toBeInTheDocument();
  });

  it('pauses active CCTV video when page moves to background (visibilitychange)', async () => {
    const user = userEvent.setup();
    renderWorkbench('zh-CN');
    await user.click(screen.getByTestId('opening-skip-btn'));
    await user.click(screen.getByTestId('tutorial-skip-btn'));
    await user.click(screen.getByRole('button', { name: /E03-A/ }));

    const videoEl = screen.getByTestId('cctv-video-E03-A') as HTMLVideoElement;
    const pauseSpy = vi.spyOn(videoEl, 'pause').mockImplementation(() => {});
    Object.defineProperty(videoEl, 'paused', {
      configurable: true,
      get: () => false,
    });
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      get: () => true,
    });

    document.dispatchEvent(new Event('visibilitychange'));
    expect(pauseSpy).toHaveBeenCalledTimes(1);

    Object.defineProperty(document, 'hidden', {
      configurable: true,
      get: () => false,
    });
    pauseSpy.mockRestore();
  });
});

describe('Task 19-A — Homepage lightweight data parity & subpath asset resolution', () => {
  it('keeps HOME_PUBLIC_METADATA strictly synchronized with CASE_001_CONTENT_PACK', () => {
    expect(HOME_PUBLIC_METADATA.publicTitle).toEqual(
      CASE_001_CONTENT_PACK.metadata.publicTitle,
    );
    expect(HOME_PUBLIC_METADATA.publicHook).toEqual(
      CASE_001_CONTENT_PACK.metadata.publicHook,
    );
    expect(HOME_PUBLIC_METADATA.settingSummary).toEqual(
      CASE_001_CONTENT_PACK.metadata.settingSummary,
    );

    for (const preview of HOME_PUBLIC_METADATA.previewItems) {
      const fullItem = CASE_001_CONTENT_PACK.evidenceItems.find(
        (i) => i.id === preview.id,
      );
      expect(fullItem, preview.id).toBeDefined();
      expect(preview.code).toBe(fullItem!.code);
      expect(preview.title).toEqual(fullItem!.title);
      expect(preview.source).toEqual(fullItem!.source);
      expect(preview.recordedAt).toBe(fullItem!.versions[0]!.recordedAt);
    }
  });

  it('resolves local asset paths cleanly for default root base', () => {
    expect(resolvePublicAssetUrl('/assets/hero-opening.webp')).toBe(
      '/assets/hero-opening.webp',
    );
    expect(resolvePublicAssetUrl('assets/cctv/e03a-frame-01.jpg')).toBe(
      '/assets/cctv/e03a-frame-01.jpg',
    );
    expect(resolvePublicAssetUrl('/favicon.svg')).toBe('/favicon.svg');
  });
});
