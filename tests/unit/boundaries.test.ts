import { describe, expect, it } from 'vitest';
import { createAerisAuthStub, sanitizeReturnPath } from '@/modules/auth';
import { createCloudSaveStub, createMemoryGuestStore } from '@/modules/save';
import { TELEMETRY_EVENT_NAMES, createNoOpTelemetryAdapter } from '@/modules/telemetry';

describe('reserved external module boundaries', () => {
  it('keeps Aeris auth stub unconfigured and in guest mode', async () => {
    const auth = createAerisAuthStub();
    expect(auth.isConfigured).toBe(false);
    expect(await auth.getSession()).toEqual({ status: 'guest' });
    expect(await auth.startSignIn('/workbench')).toEqual({
      ok: false,
      reason: 'not_configured',
    });
    expect(await auth.startRegister('/workbench')).toEqual({
      ok: false,
      reason: 'not_configured',
    });
    expect(await auth.signOut()).toEqual({ ok: true });
  });

  it('prevents open redirect paths in sanitizeReturnPath', () => {
    expect(sanitizeReturnPath('/workbench')).toBe('/workbench');
    expect(sanitizeReturnPath('https://evil.example')).toBe('/');
    expect(sanitizeReturnPath('//evil.example')).toBe('/');
    expect(sanitizeReturnPath('javascript:alert(1)')).toBe('/');
  });

  it('stores guest snapshot ephemerally in memory and leaves cloud save unconfigured', async () => {
    const guestStore = createMemoryGuestStore();
    expect(guestStore.read()).toBeNull();
    const saveRes = guestStore.write({
      caseId: 'case-000-architecture-demo',
      contentVersion: '0.1.0-demo',
      locale: 'zh-CN',
      stage: 'S1',
      unlockedEvidenceIds: ['DEMO-01'],
      resolvedTriggerIds: [],
      hintLevelByStage: {},
      endingId: null,
      revision: 1,
      updatedAt: '2026-12-21T14:00:00.000Z',
    });
    expect(saveRes).toEqual({ ok: true, mode: 'memory', revision: 1 });
    expect(guestStore.read()?.revision).toBe(1);
    guestStore.clear();
    expect(guestStore.read()).toBeNull();

    const cloud = createCloudSaveStub();
    expect(cloud.isConfigured).toBe(false);
    expect(await cloud.loadLatest('case-000-architecture-demo')).toBeNull();
    expect(
      await cloud.saveSnapshot({
        caseId: 'case-000-architecture-demo',
        contentVersion: '0.1.0-demo',
        locale: 'zh-CN',
        stage: 'S1',
        unlockedEvidenceIds: [],
        resolvedTriggerIds: [],
        hintLevelByStage: {},
        endingId: null,
        revision: 1,
        updatedAt: '2026-12-21T14:00:00.000Z',
      }),
    ).toEqual({ ok: false, reason: 'not_configured' });
  });

  it('reserves all 14 anonymous telemetry event names with a no-op adapter', () => {
    expect(TELEMETRY_EVENT_NAMES).toHaveLength(14);
    expect(new Set(TELEMETRY_EVENT_NAMES).size).toBe(14);
    const telemetry = createNoOpTelemetryAdapter();
    expect(telemetry.isConfigured).toBe(false);
    expect(() =>
      telemetry.track({
        name: 'game_open',
        timestamp: '2026-12-21T14:00:00.000Z',
      }),
    ).not.toThrow();
  });
});
