import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AuthModal } from '@/components/auth/AuthModal';
import { FooterNotice } from '@/components/FooterNotice';
import { HeaderBar } from '@/components/HeaderBar';
import { appConfig } from '@/config/env';
import { CASE_001_CONTENT_PACK } from '@/content';
import { useAudio } from '@/modules/audio';
import { useAuth } from '@/modules/auth';
import { useI18n } from '@/modules/i18n';
import {
  createCloudSaveController,
  createCloudSaveStub,
  createHttpCloudSaveAdapter,
  hasMeaningfulProgress,
  snapshotToWorkbenchState,
  workbenchStateToSnapshot,
  type CloudSyncStatus,
  type ProgressSnapshot,
} from '@/modules/save';
import { useTelemetry } from '@/modules/telemetry';
import {
  createInitialWorkbenchState,
  type InvestigationWorkbenchState,
} from '@/modules/workbench';
import {
  WorkbenchSessionSlotContext,
  type WorkbenchSessionSlot,
} from './WorkbenchSessionSlot';

function isWorkbenchState(value: unknown): value is InvestigationWorkbenchState {
  if (!value || typeof value !== 'object') return false;
  const r = value as Record<string, unknown>;
  return (
    typeof r.progress === 'object' &&
    r.progress !== null &&
    typeof r.closingReport === 'object' &&
    r.closingReport !== null
  );
}

export function WorkbenchShell() {
  const { locale, messages } = useI18n();
  const isZh = locale === 'zh-CN';
  const { pathname } = useLocation();
  const isHome = pathname === '/';
  const { session } = useAuth();
  const { playSfx, setTension } = useAudio();
  const { track, markCaseStart, elapsedSinceCaseStartMs } = useTelemetry();

  const [sessionState, setSessionState] = useState<unknown>(null);
  const [uxState, setUxState] = useState<unknown>(null);
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>({
    state: 'guest_session_only',
  });

  const sessionStateRef = useRef<unknown>(null);
  const localeRef = useRef(locale);

  useEffect(() => {
    sessionStateRef.current = sessionState;
  }, [sessionState]);

  useEffect(() => {
    localeRef.current = locale;
  }, [locale]);

  const prevAuthStatusRef = useRef<string>(session.status);
  const prevTriggersRef = useRef<number>(0);
  const prevStagesRef = useRef<Set<string>>(new Set());
  const prevDeductionSeqRef = useRef<number>(0);
  const prevHistorySeqRef = useRef<number>(0);
  const prevEndingKeyRef = useRef<string | null>(null);
  const prevHintTotalRef = useRef<number>(0);

  const cloudAdapter = useMemo(() => {
    if (appConfig.features.cloudSave && appConfig.endpoints.saveApiBaseUrl) {
      return createHttpCloudSaveAdapter({
        baseUrl:
          appConfig.endpoints.saveApiBaseUrl === 'same-origin'
            ? ''
            : appConfig.endpoints.saveApiBaseUrl,
      });
    }
    return createCloudSaveStub();
  }, []);

  const controller = useMemo(
    () =>
      createCloudSaveController({
        adapter: cloudAdapter,
        debounceMs: 600,
        onStatusChange: (next) => setSyncStatus(next),
        onSaveOutcome: (outcome, action) => {
          // Successful cloud saves (outcome: 'ok') are recorded authoritatively by the server;
          // clients report ONLY failure / conflict signals for availability tracking.
          if (!outcome.ok) {
            track({
              name: 'save_result',
              outcome: 'fail',
              actionKind: action,
            });
          }
        },
      }),
    [cloudAdapter, track],
  );

  // Subtle ambient tension modulation by route.
  useEffect(() => {
    if (pathname === '/') setTension('calm');
    else if (pathname.startsWith('/forensics')) setTension('forensic');
    else setTension('investigation');
  }, [pathname, setTension]);

  // Handle authentication state transitions (mid-game sign-in merge & sign-out cleanup).
  useEffect(() => {
    const prev = prevAuthStatusRef.current;
    prevAuthStatusRef.current = session.status;

    if (session.status === 'authenticated' && prev !== 'authenticated') {
      // auth_success is recorded authoritatively by the server inside /api/auth/sign-in|register.
      const current = isWorkbenchState(sessionStateRef.current)
        ? sessionStateRef.current
        : createInitialWorkbenchState(CASE_001_CONTENT_PACK);
      const localSnap = workbenchStateToSnapshot(
        CASE_001_CONTENT_PACK,
        current,
        localeRef.current,
        0,
      );
      void controller
        .activateForAuthenticatedUser(
          CASE_001_CONTENT_PACK.metadata.caseId,
          localSnap,
          hasMeaningfulProgress(localSnap),
        )
        .then((res) => {
          if (res.action === 'restored_remote') {
            try {
              const restored = snapshotToWorkbenchState(
                CASE_001_CONTENT_PACK,
                res.snapshot,
              );
              setSessionState(restored);
            } catch {
              // Incompatible remote record stays preserved in cloud.
            }
          }
        });
    } else if (session.status !== 'authenticated' && prev === 'authenticated') {
      controller.deactivateAndClear();
      // Clear authenticated account state from memory so a subsequent sign-in never sees Account A's progress.
      setSessionState(null);
      prevTriggersRef.current = 0;
      prevStagesRef.current = new Set();
      prevDeductionSeqRef.current = 0;
      prevHistorySeqRef.current = 0;
      prevEndingKeyRef.current = null;
      prevHintTotalRef.current = 0;
    }
  }, [session, controller, track]);

  // Observe live game state for telemetry (14 events), subtle SFX, and auto-cloud-save.
  useEffect(() => {
    if (!isWorkbenchState(sessionState)) return;
    const progress = sessionState.progress;

    // chapter_reached
    for (const st of progress.unlockedStageIds) {
      if (!prevStagesRef.current.has(st)) {
        prevStagesRef.current.add(st);
        track({ name: 'chapter_reached', stageCode: st });
        if (st !== 'S1') playSfx('transition');
      }
    }

    // first_clue
    const currentStage =
      progress.unlockedStageIds[progress.unlockedStageIds.length - 1] ?? 'S1';
    const triggerCount = progress.resolvedTriggerIds.length;
    if (triggerCount > 0 && prevTriggersRef.current === 0) {
      track({
        name: 'first_clue',
        stageCode: currentStage,
        elapsedMs: elapsedSinceCaseStartMs(),
      });
    }
    prevTriggersRef.current = triggerCount;

    // contradiction_result & SFX
    if (sessionState.deductionSequence > prevDeductionSeqRef.current) {
      prevDeductionSeqRef.current = sessionState.deductionSequence;
      const fb = sessionState.deductionFeedback;
      if (fb) {
        const isOk = fb.status === 'matched' || fb.status === 'already_resolved';
        track({
          name: 'contradiction_result',
          stageCode: currentStage,
          ruleCode:
            fb.status === 'matched' || fb.status === 'already_resolved'
              ? fb.triggerId
              : undefined,
          outcome: isOk ? 'ok' : 'insufficient',
        });
        playSfx(isOk ? 'match' : 'insufficient');
      }
    }

    // hint_used
    const revealedHints = sessionState.guidance.hints.revealedTierByTrigger;
    let totalHintTiers = 0;
    let latestTier: 1 | 2 | 3 = 1;
    for (const t of Object.values(revealedHints)) {
      if (typeof t === 'number' && t > 0) {
        totalHintTiers += t;
        if (t >= 1 && t <= 3) latestTier = t as 1 | 2 | 3;
      }
    }
    if (totalHintTiers > prevHintTotalRef.current) {
      track({
        name: 'hint_used',
        stageCode: currentStage,
        hintTier: latestTier,
      });
    }
    prevHintTotalRef.current = totalHintTiers;

    // first_report
    if (sessionState.closingReport.historySequence > prevHistorySeqRef.current) {
      if (
        prevHistorySeqRef.current === 0 &&
        sessionState.closingReport.history.length > 0
      ) {
        track({ name: 'first_report', stageCode: currentStage });
        playSfx('stamp');
      }
      prevHistorySeqRef.current = sessionState.closingReport.historySequence;
    }

    // ending_seen & case_completed
    const activeEnding = sessionState.closingReport.activeEnding;
    if (activeEnding) {
      const endingKey = `${activeEnding.endingId}:${activeEnding.reportVersionNumber}`;
      if (endingKey !== prevEndingKeyRef.current) {
        prevEndingKeyRef.current = endingKey;
        const actionKind =
          activeEnding.endingId === 'END-D'
            ? activeEnding.matchedPathId === 'objective_pre_confession'
              ? 'true_ending_objective'
              : 'true_ending_post_confession'
            : undefined;
        track({
          name: 'ending_seen',
          endingCode: activeEnding.endingId,
          actionKind,
          elapsedMs: elapsedSinceCaseStartMs(),
        });
        track({
          name: 'case_completed',
          endingCode: activeEnding.endingId,
          elapsedMs: elapsedSinceCaseStartMs(),
        });
        setTension('closing');
        playSfx(activeEnding.endingKind === 'true' ? 'ending_true' : 'ending_false');
      }
    } else if (prevEndingKeyRef.current !== null) {
      // Returned to pre-submission snapshot for replay/review.
      prevEndingKeyRef.current = null;
      track({ name: 'replay_start', actionKind: 'replay_return_snapshot' });
    }

    // Auto-save for authenticated users only.
    if (session.status === 'authenticated') {
      const snap = workbenchStateToSnapshot(
        CASE_001_CONTENT_PACK,
        sessionState,
        locale,
        controller.getRevision() ?? 0,
      );
      controller.scheduleSave(snap);
    }
  }, [
    sessionState,
    session.status,
    locale,
    controller,
    track,
    elapsedSinceCaseStartMs,
    playSfx,
    setTension,
  ]);

  const handleSetState = useCallback(
    (updater: unknown) => {
      markCaseStart();
      if (typeof updater === 'function') {
        setSessionState((prev: unknown) => (updater as (p: unknown) => unknown)(prev));
      } else {
        setSessionState(updater);
      }
    },
    [markCaseStart],
  );

  const handleSetUxState = useCallback((updater: unknown) => {
    if (typeof updater === 'function') {
      setUxState((prev: unknown) => (updater as (p: unknown) => unknown)(prev));
    } else {
      setUxState(updater);
    }
  }, []);

  const handleResolveKeepLocal = useCallback(
    (local: ProgressSnapshot, remoteRevision: number) => {
      void controller.resolveKeepLocal(local, remoteRevision);
    },
    [controller],
  );

  const handleResolveRestoreRemote = useCallback(
    (remote: ProgressSnapshot) => {
      try {
        const restored = snapshotToWorkbenchState(CASE_001_CONTENT_PACK, remote);
        setSessionState(restored);
        controller.resolveRestoreRemote(remote);
      } catch {
        // Keep current state intact on incompatible snapshot.
      }
    },
    [controller],
  );

  const handleRetrySave = useCallback(() => {
    void controller.flushNow();
  }, [controller]);

  const syncLabel =
    session.status === 'authenticated'
      ? syncStatus.state === 'saving'
        ? isZh
          ? '同步中…'
          : 'Syncing…'
        : syncStatus.state === 'saved'
          ? isZh
            ? `已云端保存 · r${syncStatus.revision}`
            : `Saved · r${syncStatus.revision}`
          : syncStatus.state === 'error'
            ? isZh
              ? '保存异常'
              : 'Sync error'
            : session.displayHint
      : null;

  const slot = useMemo<WorkbenchSessionSlot>(
    () => ({
      state: sessionState,
      setState: handleSetState,
      uxState,
      setUxState: handleSetUxState,
    }),
    [sessionState, handleSetState, uxState, handleSetUxState],
  );

  return (
    <WorkbenchSessionSlotContext.Provider value={slot}>
      <a href="#main-content" className="skip-link">
        {messages.skipToMain}
      </a>
      <HeaderBar syncLabel={syncLabel} />
      <main
        id="main-content"
        className={`app-main${isHome ? '' : ' app-main--inset'}`}
        tabIndex={-1}
      >
        <Outlet />
      </main>
      <FooterNotice />
      <AuthModal
        syncStatus={syncStatus}
        onResolveKeepLocal={handleResolveKeepLocal}
        onResolveRestoreRemote={handleResolveRestoreRemote}
        onRetrySave={handleRetrySave}
      />
    </WorkbenchSessionSlotContext.Provider>
  );
}
