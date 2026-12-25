import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { CCTV_CLIP_SPECS } from '@/app/cctvMedia';
import { CHARACTER_PORTRAIT_MEDIA } from '@/app/characterMedia';
import {
  HERO_OPENING_MEDIA,
  MEDIA_CCTV_INCIDENT_THUMB,
  MEDIA_CCTV_REFERENCE_THUMB,
  MEDIA_CORRIDOR,
  MEDIA_DANIEL_THUMB,
  MEDIA_DESK,
  MEDIA_ELLIOT_THUMB,
  MEDIA_ROBIN_PUBLIC_THUMB,
  MEDIA_STREET,
  SCENE_FLOORPLAN_MEDIA,
} from '@/app/recordMedia';
import { appRoutes } from '@/app/routes';
import {
  CASE_001_CONTENT_PACK,
  createInitialCaseProgress,
  evaluateCaseReport,
  evaluateCaseTriggerCitations,
  versionKey,
  type EvidenceCitation,
} from '@/content';
import { TUTORIAL_STEPS } from '@/modules/guidance';
import { I18nProvider } from '@/modules/i18n';

function renderRoute(initialEntry: string, locale: 'zh-CN' | 'en-US' = 'zh-CN') {
  const router = createMemoryRouter(appRoutes, {
    initialEntries: [initialEntry],
  });
  return render(
    <I18nProvider defaultLocale={locale}>
      <RouterProvider router={router} />
    </I18nProvider>,
  );
}

describe('Task 17 legacy fixes — T01 media distinction & T10 E09-B field accuracy', () => {
  it('distinguishes E03-A continuous video from E03-B historical keyframes in T01 hints and tutorial (zh-CN & en-US)', () => {
    const t01 = CASE_001_CONTENT_PACK.triggers.find((t) => t.id === 'T01')!;
    const tier1 = t01.hints.find((h) => h.tier === 1)!;
    const tier3 = t01.hints.find((h) => h.tier === 3)!;

    // Never describe both E03-A and E03-B as video clips
    expect(tier1.text['zh-CN']).not.toContain('两段不同日期的录像');
    expect(tier1.text['zh-CN']).toContain('连续监控录像');
    expect(tier1.text['zh-CN']).toContain('历史监控关键帧');
    expect(tier1.text['en-US']).not.toMatch(/two video clips/i);
    expect(tier1.text['en-US']).toMatch(/continuous CCTV video/i);
    expect(tier1.text['en-US']).toMatch(/historical CCTV keyframes/i);

    expect(tier3.text['zh-CN']).toContain('连续监控录像（E03-A）');
    expect(tier3.text['zh-CN']).toContain('历史监控关键帧（E03-B）');
    expect(tier3.text['en-US']).not.toMatch(/reference clip/i);
    expect(tier3.text['en-US']).toMatch(/historical CCTV keyframes \(E03-B\)/i);

    expect(t01.playerJudgment['zh-CN']).toContain('历史监控关键帧');
    expect(t01.playerJudgment['en-US']).toMatch(/historical CCTV keyframes/i);

    const inspectStep = TUTORIAL_STEPS.find((s) => s.id === 'inspect_cctv')!;
    expect(inspectStep.body['zh-CN']).toContain('连续监控录像');
    expect(inspectStep.body['zh-CN']).toContain('历史监控关键帧');
    expect(inspectStep.body['en-US']).toMatch(/continuous video/i);
    expect(inspectStep.body['en-US']).toMatch(/historical keyframes/i);

    const e03b = CASE_001_CONTENT_PACK.evidenceItems.find((i) => i.id === 'E03-B')!;
    const e03bV1 = e03b.versions[0]!;
    expect(e03bV1.body['zh-CN']).not.toContain('常规电梯录像');
    expect(e03bV1.body['zh-CN']).toContain('历史监控关键帧');
    expect(e03bV1.body['en-US']).toMatch(/historical elevator CCTV keyframes/i);
    expect(e03bV1.keyFields.some((f) => f.label['zh-CN'] === '录像对象')).toBe(false);
  });

  it('aligns T10 Tier 2 hint with actual E09-B official keyFields without spoiling conclusions', () => {
    const e09b = CASE_001_CONTENT_PACK.evidenceItems.find((i) => i.id === 'E09-B')!;
    const fieldLabelsZh = e09b.versions[0]!.keyFields.map((f) => f.label['zh-CN']);
    const fieldLabelsEn = e09b.versions[0]!.keyFields.map((f) => f.label['en-US']);

    const t10 = CASE_001_CONTENT_PACK.triggers.find((t) => t.id === 'T10')!;
    const tier2 = t10.hints.find((h) => h.tier === 2)!;

    // Obsolete field names must be gone
    expect(tier2.text['zh-CN']).not.toContain('外部请求参与');
    expect(tier2.text['en-US']).not.toMatch(/external request role/i);

    // Must cite actual E09-B fields
    expect(fieldLabelsZh).toContain('事故类型');
    expect(fieldLabelsZh).toContain('外部请求核验');
    expect(fieldLabelsEn).toContain('Accident Mechanism');
    expect(fieldLabelsEn).toContain('External Request Check');

    expect(tier2.text['zh-CN']).toContain('事故类型');
    expect(tier2.text['zh-CN']).toContain('外部请求核验');
    expect(tier2.text['en-US']).toContain('Accident Mechanism');
    expect(tier2.text['en-US']).toContain('External Request Check');
  });
});

describe('Task 18-A — Local-only media registries, manifest integrity & home loading boundary', () => {
  it('uses strictly local URLs with zero remote CDN links, zero reference sheets, and all 14 character assets tracked', () => {
    const urls = new Set<string>(['/favicon.svg']);
    for (const spec of Object.values(CCTV_CLIP_SPECS)) {
      if (spec.videoSrc) urls.add(spec.videoSrc);
      urls.add(spec.posterSrc);
      for (const kf of spec.keyframes) urls.add(kf.src);
    }
    for (const entry of Object.values(CHARACTER_PORTRAIT_MEDIA)) {
      if (entry) urls.add(entry.src);
    }
    for (const entry of [
      HERO_OPENING_MEDIA,
      SCENE_FLOORPLAN_MEDIA,
      MEDIA_CORRIDOR,
      MEDIA_DESK,
      MEDIA_STREET,
      MEDIA_CCTV_INCIDENT_THUMB,
      MEDIA_CCTV_REFERENCE_THUMB,
      MEDIA_ROBIN_PUBLIC_THUMB,
      MEDIA_ELLIOT_THUMB,
      MEDIA_DANIEL_THUMB,
    ]) {
      urls.add(entry.src);
    }

    for (const url of urls) {
      expect(url.startsWith('/')).toBe(true);
      expect(url).not.toMatch(/^https?:\/\//i);
      expect(url).not.toContain('_sheet.');
    }

    // Duplicate e03a-poster.jpg replaced by e03a-frame-01.jpg
    expect(CCTV_CLIP_SPECS['E03-A'].posterSrc).toBe('/assets/cctv/e03a-frame-01.jpg');

    const charAssets = CASE_001_CONTENT_PACK.assets.filter(
      (a) => a.kind === 'character_portrait' || a.kind === 'character_reference_sheet',
    );
    expect(charAssets).toHaveLength(14);
    const sheets = charAssets.filter((a) => a.kind === 'character_reference_sheet');
    expect(sheets).toHaveLength(7);
    for (const sheet of sheets) {
      expect(sheet.referenceOnly).toBe(true);
      expect(sheet.runtimeVisible).toBe(false);
      expect(sheet.verificationMeta.physicallyInspectedThisSession).toBe(true);
      expect(sheet.dimensions).toEqual({ width: 1344, height: 756 });
    }
  });

  it('does not load character portraits, locked alternates, or CCTV video on the public home page', () => {
    renderRoute('/');
    const imgs = Array.from(document.querySelectorAll('img'));
    const srcs = imgs.map((img) => img.getAttribute('src') ?? '');

    expect(document.querySelectorAll('video')).toHaveLength(0);
    for (const src of srcs) {
      expect(src).not.toContain('/assets/characters/');
      expect(src).not.toContain('alex_private');
      expect(src).not.toContain('robin_private');
      expect(src).not.toContain('_sheet');
      expect(src).not.toMatch(/\.mp4$/i);
    }
    expect(srcs).toContain('/assets/hero-opening.webp');
    expect(srcs).toContain('/assets/cctv/e03a-frame-01.jpg');
  });
});

describe('Task 18-A — Media failure fallbacks, zero-media completability & ending regression', () => {
  it('handles play() rejection, total media loss (video + keyframe error), and still lets the player resolve T01', async () => {
    const user = userEvent.setup();
    renderRoute('/workbench', 'zh-CN');
    await user.click(screen.getByTestId('opening-skip-btn'));
    await user.click(screen.getByTestId('tutorial-skip-btn'));
    await user.click(screen.getByRole('button', { name: /E03-A/ }));

    // Simulate low-performance mobile play() rejection
    const videoEl = screen.getByTestId('cctv-video-E03-A') as HTMLVideoElement;
    const playSpy = vi
      .spyOn(videoEl, 'play')
      .mockRejectedValueOnce(new Error('NotSupportedError'));
    await user.click(screen.getByTestId('cctv-play-E03-A'));
    expect(await screen.findByTestId('cctv-fallback-notice-E03-A')).toBeInTheDocument();
    expect(screen.getByTestId('cctv-fallback-img-E03-A')).toBeInTheDocument();
    expect(screen.getByTestId('cctv-transcript-body-E03-A')).toBeInTheDocument();
    playSpy.mockRestore();

    // Now simulate keyframe image ALSO failing -> crisp unavailable card, NO broken img
    fireEvent.error(screen.getByTestId('cctv-fallback-img-E03-A'));
    expect(screen.getByTestId('cctv-media-unavailable-E03-A')).toBeInTheDocument();
    expect(screen.queryByTestId('cctv-fallback-img-E03-A')).not.toBeInTheDocument();
    expect(screen.getByTestId('cctv-feed-E03-A')).toHaveAttribute(
      'data-media-fallback',
      'text',
    );
    // Transcript stays expanded & bilingual toggle preserves fallback
    await user.click(screen.getByRole('button', { name: '切换语言' }));
    expect(screen.getByTestId('cctv-media-unavailable-E03-A')).toBeInTheDocument();
    expect(screen.getByTestId('cctv-transcript-body-E03-A')).toBeInTheDocument();

    // Pin E03-A, switch to E03-B, fail E03-B keyframe image too
    await user.click(screen.getByTestId('cctv-pin-E03-A'));
    const archive = screen.getByLabelText('Accessible Evidence');
    await user.click(within(archive).getByRole('button', { name: /E03-B/ }));
    fireEvent.error(screen.getByTestId('cctv-keyframe-img-E03-B'));
    expect(screen.getByTestId('cctv-media-unavailable-E03-B')).toBeInTheDocument();
    expect(screen.getByTestId('cctv-transcript-body-E03-B')).toBeInTheDocument();
    await user.click(screen.getByTestId('cctv-pin-E03-B'));

    // Even with ZERO video & ZERO keyframe images, T01 can still be resolved!
    await user.click(screen.getByTestId('proposition-identity_link'));
    await user.click(screen.getByRole('button', { name: 'Submit Deduction' }));
    expect(screen.getByTestId('deduction-feedback')).toHaveAttribute(
      'data-status',
      'matched',
    );
  });

  it('falls back gracefully when browser reports mp4 unsupported + NETWORK_NO_SOURCE', async () => {
    const user = userEvent.setup();
    renderRoute('/workbench', 'en-US');
    await user.click(screen.getByTestId('opening-skip-btn'));
    await user.click(screen.getByTestId('tutorial-skip-btn'));
    await user.click(screen.getByRole('button', { name: /E03-A/ }));

    const videoEl = screen.getByTestId('cctv-video-E03-A') as HTMLVideoElement;
    vi.spyOn(videoEl, 'canPlayType').mockReturnValue('');
    Object.defineProperty(videoEl, 'networkState', {
      configurable: true,
      get: () => 3, // HTMLMediaElement.NETWORK_NO_SOURCE
    });

    await user.click(screen.getByTestId('cctv-play-E03-A'));
    expect(screen.getByTestId('cctv-fallback-notice-E03-A')).toBeInTheDocument();
    expect(screen.getByTestId('cctv-fallback-img-E03-A')).toBeInTheDocument();
    expect(screen.getByTestId('cctv-transcript-body-E03-A')).toBeInTheDocument();
  });

  it('falls back to initials when a portrait image fails in the mobile character roster', async () => {
    const user = userEvent.setup();
    renderRoute('/workbench', 'zh-CN');
    await user.click(screen.getByTestId('opening-skip-btn'));
    await user.click(screen.getByTestId('tutorial-skip-btn'));
    await user.click(screen.getByRole('button', { name: '人物档案' }));

    const roster = screen.getByTestId('relationship-mobile-roster');
    const firstImg = roster.querySelector('img');
    expect(firstImg).not.toBeNull();
    fireEvent.error(firstImg!);
    expect(roster.querySelectorAll('.rel-node-fallback').length).toBeGreaterThan(0);
  });

  it('preserves reachability of all 4 formal endings (END-A/B/C/D) after Task 17/18-A updates', () => {
    const solve = (
      progress: ReturnType<typeof createInitialCaseProgress>,
      a: EvidenceCitation,
      b: EvidenceCitation,
    ) => {
      const { nextState, result } = evaluateCaseTriggerCitations(
        CASE_001_CONTENT_PACK,
        progress,
        [a, b],
      );
      expect(result.status).toBe('matched');
      return result.status === 'matched' ? nextState : progress;
    };

    let p = createInitialCaseProgress(CASE_001_CONTENT_PACK);
    p = solve(
      p,
      { itemId: 'E03-A', versionId: 'v1' },
      { itemId: 'E03-B', versionId: 'v1' },
    ); // T01
    p = solve(
      p,
      { itemId: 'E03-C', versionId: 'v1' },
      { itemId: 'E04-B', versionId: 'v1' },
    ); // T02
    p = solve(
      p,
      { itemId: 'E05-A', versionId: 'v1' },
      { itemId: 'E02-B', versionId: 'v1' },
    ); // T03
    p = solve(
      p,
      { itemId: 'E06-B', versionId: 'v1' },
      { itemId: 'E02-B', versionId: 'v1' },
    ); // T04
    p = solve(
      p,
      { itemId: 'E06-C', versionId: 'v1' },
      { itemId: 'E04-B', versionId: 'v2' },
    ); // T05
    p = solve(
      p,
      { itemId: 'E07-A', versionId: 'v1' },
      { itemId: 'E08-B', versionId: 'v1' },
    ); // T06

    const endA = CASE_001_CONTENT_PACK.endings.find((e) => e.id === 'END-A')!;
    const endB = CASE_001_CONTENT_PACK.endings.find((e) => e.id === 'END-B')!;
    const endC = CASE_001_CONTENT_PACK.endings.find((e) => e.id === 'END-C')!;
    const endD = CASE_001_CONTENT_PACK.endings.find((e) => e.id === 'END-D')!;

    expect(
      evaluateCaseReport(CASE_001_CONTENT_PACK, p, {
        ...endA.expectedVerdict,
        citations: [
          { itemId: 'E03-C', versionId: 'v1' },
          { itemId: 'E04-B', versionId: 'v2' },
        ],
      }),
    ).toMatchObject({ status: 'ending_reached', ending: { id: 'END-A' } });

    expect(
      evaluateCaseReport(CASE_001_CONTENT_PACK, p, {
        ...endB.expectedVerdict,
        citations: [
          { itemId: 'E07-A', versionId: 'v1' },
          { itemId: 'E07-B', versionId: 'v2' },
          { itemId: 'E08-B', versionId: 'v1' },
        ],
      }),
    ).toMatchObject({ status: 'ending_reached', ending: { id: 'END-B' } });

    const pWithT07 = solve(
      p,
      { itemId: 'E08-A', versionId: 'v1' },
      { itemId: 'E09-A', versionId: 'v1' },
    );
    expect(pWithT07.unlockedVersionKeys).toContain(versionKey('E10-C', 'v2'));
    expect(
      evaluateCaseReport(CASE_001_CONTENT_PACK, pWithT07, {
        ...endC.expectedVerdict,
        citations: [
          { itemId: 'E08-A', versionId: 'v1' },
          { itemId: 'E09-A', versionId: 'v1' },
          { itemId: 'E10-A', versionId: 'v1' },
          { itemId: 'E10-C', versionId: 'v2' },
        ],
      }),
    ).toMatchObject({ status: 'ending_reached', ending: { id: 'END-C' } });

    let pTrue = solve(
      p,
      { itemId: 'E05-B', versionId: 'v1' },
      { itemId: 'E10-A', versionId: 'v1' },
    ); // T08
    pTrue = solve(
      pTrue,
      { itemId: 'E10-A', versionId: 'v1' },
      { itemId: 'E10-B', versionId: 'v1' },
    ); // T09
    pTrue = solve(
      pTrue,
      { itemId: 'E09-B', versionId: 'v1' },
      { itemId: 'E05-B', versionId: 'v1' },
    ); // T10
    pTrue = solve(
      pTrue,
      { itemId: 'E02-A', versionId: 'v2' },
      { itemId: 'E03-C', versionId: 'v1' },
    ); // T11

    expect(
      evaluateCaseReport(CASE_001_CONTENT_PACK, pTrue, {
        ...endD.expectedVerdict,
        citations: [
          { itemId: 'E02-A', versionId: 'v2' },
          { itemId: 'E02-B', versionId: 'v2' },
          { itemId: 'E03-C', versionId: 'v1' },
          { itemId: 'E04-B', versionId: 'v3' },
          { itemId: 'E05-A', versionId: 'v1' },
          { itemId: 'E05-B', versionId: 'v1' },
          { itemId: 'E06-A', versionId: 'v1' },
          { itemId: 'E06-B', versionId: 'v1' },
          { itemId: 'E06-C', versionId: 'v1' },
          { itemId: 'E07-A', versionId: 'v1' },
          { itemId: 'E07-B', versionId: 'v2' },
          { itemId: 'E08-A', versionId: 'v1' },
          { itemId: 'E08-B', versionId: 'v1' },
          { itemId: 'E09-A', versionId: 'v1' },
          { itemId: 'E09-B', versionId: 'v1' },
          { itemId: 'E10-A', versionId: 'v1' },
          { itemId: 'E10-B', versionId: 'v1' },
          { itemId: 'E10-C', versionId: 'v1' },
        ],
      }),
    ).toMatchObject({ status: 'ending_reached', ending: { id: 'END-D' } });
  });
});
