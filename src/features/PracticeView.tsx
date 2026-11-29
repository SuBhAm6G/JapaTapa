import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CHANTS_PER_MALA,
  MANTRA_REGISTRY,
  PACE_CONFIG,
  PACE_ORDER,
  QUICK_TARGET_PRESETS,
  computeMalaRingState,
  formatDurationMmSs,
  snapToMultipleOfThree,
  toLocalDateKey,
  validateChantTargetInput,
  type ActiveSessionState,
  type JapaSessionRecord,
  type PaceId,
  type PracticeMode,
  type ScriptId,
  type UserPreferences,
} from '../domain';
import { soundEngine, triggerBeadHaptic, triggerMilestoneHaptic } from '../audio';
import {
  CelebrationOverlay,
  CloseSessionModal,
  GlassCounterButton,
  LiquidMorphRow,
  LyricHighlighter,
  MalaBeadRing,
  PadmaMayuraMandala,
  RecoveryBanner,
  SankalpaFloralBackdrop,
  VardhanaModal,
  type BeadBurstEvent,
} from '../components';
import { useAdaptiveGlass, useLiquidSheen, usePravahaLoop, useWakeLock } from '../hooks';
import { clearActiveSession, saveActiveSession } from '../storage';

interface PracticeViewProps {
  readonly preferences: UserPreferences;
  readonly recoverableSession: ActiveSessionState | null;
  readonly onClearRecoverable: () => void;
  readonly onInterruptActiveSession: (snapshot: ActiveSessionState) => void;
  readonly onSessionSaved: (record: JapaSessionRecord) => Promise<void>;
  readonly activeSessionRef: React.RefObject<{
    isActive: boolean;
    requestClose: () => void;
    requestStart: () => void;
  }>;
  readonly onSessionActiveChange: (isActive: boolean) => void;
}

function createUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `jt-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

export const PracticeView: React.FC<PracticeViewProps> = ({
  preferences,
  recoverableSession,
  onClearRecoverable,
  onInterruptActiveSession,
  onSessionSaved,
  activeSessionRef,
  onSessionActiveChange,
}) => {
  const mantra = MANTRA_REGISTRY['krishna-klesha-nashaya'];
  const adaptive = useAdaptiveGlass(preferences.glassMode);
  const cardSheen = useLiquidSheen(adaptive.enhancedEffects);
  const ctaSheen = useLiquidSheen(adaptive.enhancedEffects);

  // Idle Sankalpa configuration
  const [scriptOverride, setScriptOverride] = useState<ScriptId | null>(null);
  const [setupTarget, setSetupTarget] = useState<number>(preferences.defaultTarget);
  const [customTargetInput, setCustomTargetInput] = useState<string>(
    String(preferences.defaultTarget),
  );
  const [targetError, setTargetError] = useState<string | null>(null);
  const [setupPace, setSetupPace] = useState<PaceId>(preferences.defaultPace);
  const [setupMode, setSetupMode] = useState<PracticeMode>('pravaha');

  // Active session state
  const [activeSession, setActiveSession] = useState<ActiveSessionState | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [eyesClosedOverride, setEyesClosedOverride] = useState<boolean | null>(null);
  const [vardhanaOpen, setVardhanaOpen] = useState(false);
  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [pravahaResetSignal, setPravahaResetSignal] = useState(0);
  const [milestoneAnnouncement, setMilestoneAnnouncement] = useState('');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [lastBeadBurst, setLastBeadBurst] = useState<BeadBurstEvent | null>(null);
  const [celebrating, setCelebrating] = useState(false);

  const script = activeSession?.script ?? scriptOverride ?? preferences.defaultScript;
  const eyesClosedEnabled = eyesClosedOverride ?? preferences.eyesClosedMode;

  const lastTapTsRef = useRef(0);
  const burstSeqRef = useRef(1);
  const celebrationTimerRef = useRef<number | null>(null);
  const activeSessionLatestRef = useRef<ActiveSessionState | null>(null);
  const elapsedMsRef = useRef(0);
  const onInterruptRef = useRef(onInterruptActiveSession);

  useEffect(() => {
    return () => {
      if (celebrationTimerRef.current !== null) {
        window.clearTimeout(celebrationTimerRef.current);
      }
    };
  }, []);

  const triggerCelebration = useCallback((durationMs = 6500) => {
    if (!adaptive.enhancedEffects) return;
    setCelebrating(true);
    if (celebrationTimerRef.current !== null) {
      window.clearTimeout(celebrationTimerRef.current);
    }
    celebrationTimerRef.current = window.setTimeout(() => {
      setCelebrating(false);
      celebrationTimerRef.current = null;
    }, durationMs);
  }, [adaptive.enhancedEffects]);

  useEffect(() => {
    activeSessionLatestRef.current = activeSession;
    elapsedMsRef.current = elapsedMs;
    onInterruptRef.current = onInterruptActiveSession;
  }, [activeSession, elapsedMs, onInterruptActiveSession]);

  // Preserve unfinished session cleanly if practitioner navigates away (e.g. Sidebar -> Gayatri / Stats)
  useEffect(() => {
    return () => {
      const current = activeSessionLatestRef.current;
      if (!current) return;
      const snapshot: ActiveSessionState = {
        ...current,
        elapsedActiveMs: Math.round(elapsedMsRef.current),
        lastUpdatedAt: new Date().toISOString(),
        isPaused: true,
      };
      void saveActiveSession(snapshot).catch(() => undefined);
      onInterruptRef.current(snapshot);
    };
  }, []);

  useEffect(() => {
    onSessionActiveChange(activeSession !== null);
  }, [activeSession, onSessionActiveChange]);

  const isSessionActivelyRunning =
    activeSession !== null &&
    !activeSession.isPaused &&
    !vardhanaOpen &&
    !closeModalOpen;

  // Screen Wake Lock while session is actively running
  useWakeLock(isSessionActivelyRunning);

  // Active elapsed timer (1s tick)
  useEffect(() => {
    if (!isSessionActivelyRunning) return;
    let lastTick = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const delta = Math.max(0, now - lastTick);
      lastTick = now;
      setElapsedMs((prev) => prev + delta);
    }, 500);

    return () => window.clearInterval(timer);
  }, [isSessionActivelyRunning]);

  const persistActiveState = useCallback((state: ActiveSessionState) => {
    void saveActiveSession(state).catch(() => undefined);
  }, []);

  const startNewSession = useCallback(
    (overrideTarget?: number) => {
      soundEngine.unlock();
      onClearRecoverable();
      setSavedNotice(null);

      const chosenTarget = overrideTarget ?? setupTarget;
      const nowIso = new Date().toISOString();
      const fresh: ActiveSessionState = {
        id: createUuid(),
        mantraId: mantra.id,
        script,
        targetCount: chosenTarget,
        initialTargetCount: chosenTarget,
        completedCount: 0,
        elapsedActiveMs: 0,
        pace: setupPace,
        mode: setupMode,
        startedAt: nowIso,
        lastUpdatedAt: nowIso,
        isPaused: false,
      };

      setActiveSession(fresh);
      setElapsedMs(0);
      setVardhanaOpen(false);
      setCloseModalOpen(false);
      setMilestoneAnnouncement(
        `Session started. Goal ${chosenTarget} chants in ${PACE_CONFIG[setupPace].label} pace.`,
      );
      setPravahaResetSignal((n) => n + 1);
      persistActiveState(fresh);
    },
    [
      mantra.id,
      onClearRecoverable,
      persistActiveState,
      script,
      setupMode,
      setupPace,
      setupTarget,
    ],
  );

  const resumeRecoveredSession = useCallback(() => {
    if (!recoverableSession) return;
    soundEngine.unlock();
    setScriptOverride(recoverableSession.script);
    setActiveSession({
      ...recoverableSession,
      isPaused: recoverableSession.mode === 'pravaha',
    });
    setElapsedMs(recoverableSession.elapsedActiveMs);
    setVardhanaOpen(recoverableSession.completedCount >= recoverableSession.targetCount);
    onClearRecoverable();
  }, [onClearRecoverable, recoverableSession]);

  const advanceChant = useCallback(
    (source: 'manual' | 'pravaha') => {
      const current = activeSessionLatestRef.current;
      if (!current || vardhanaOpen || closeModalOpen) return;

      if (source === 'manual') {
        const now = performance.now();
        if (now - lastTapTsRef.current < 180) {
          return;
        }
        lastTapTsRef.current = now;
        soundEngine.unlock();
        setPravahaResetSignal((n) => n + 1);
      }

      if (current.completedCount >= current.targetCount) {
        return;
      }

      const nextCount = current.completedCount + 1;
      const reachedTarget = nextCount >= current.targetCount;
      const reachedMalaBoundary = nextCount % CHANTS_PER_MALA === 0;

      if (adaptive.enhancedEffects) {
        const ringBefore = computeMalaRingState(current.completedCount, current.targetCount);
        const burstIdx =
          ringBefore.activeBeadIndex ??
          Math.max(0, Math.min(ringBefore.ringSize - 1, ringBefore.completedInRing - 1));
        setLastBeadBurst({ index: burstIdx, seq: burstSeqRef.current });
        burstSeqRef.current += 1;
      }

      if (reachedTarget || reachedMalaBoundary) {
        soundEngine.play(preferences.completionSound);
        triggerMilestoneHaptic(preferences.hapticsEnabled);
        triggerCelebration(6800);
      } else {
        soundEngine.play(preferences.tapSound);
        triggerBeadHaptic(preferences.hapticsEnabled);
      }

      // Milestone screen-reader announcements without spamming every bead
      if (reachedTarget) {
        setMilestoneAnnouncement(
          `Goal of ${current.targetCount} chants reached. Extend or save session.`,
        );
      } else if (reachedMalaBoundary) {
        setMilestoneAnnouncement(`${nextCount} chants completed. Full Mala finished.`);
      } else if (nextCount === 27 || nextCount === 54 || nextCount % 27 === 0) {
        setMilestoneAnnouncement(`${nextCount} of ${current.targetCount} chants completed.`);
      }

      const updated: ActiveSessionState = {
        ...current,
        completedCount: nextCount,
        elapsedActiveMs: Math.round(elapsedMsRef.current),
        lastUpdatedAt: new Date().toISOString(),
        isPaused: reachedTarget ? true : current.isPaused,
      };

      setActiveSession(updated);
      persistActiveState(updated);

      if (reachedTarget) {
        setVardhanaOpen(true);
      }
    },
    [
      adaptive.enhancedEffects,
      closeModalOpen,
      persistActiveState,
      preferences.completionSound,
      preferences.hapticsEnabled,
      preferences.tapSound,
      triggerCelebration,
      vardhanaOpen,
    ],
  );

  // Drift-free pada progression loop (Auto Flow increments automatically; Manual sweeps as visual guide)
  const pravahaState = usePravahaLoop({
    enabled: activeSession !== null,
    isRunning: isSessionActivelyRunning,
    loopMode: activeSession?.mode === 'pravaha' ? 'auto' : 'guide',
    pace: activeSession?.pace ?? setupPace,
    padas: mantra.padas,
    onChantComplete: () => advanceChant('pravaha'),
    resetSignal: pravahaResetSignal,
  });

  const finalizeAndSaveSession = useCallback(async () => {
    const current = activeSessionLatestRef.current;
    if (!current) return;

    const nowDate = new Date();
    const nowIso = nowDate.toISOString();
    const durationSeconds = Math.max(1, Math.round(elapsedMsRef.current / 1000));

    if (current.completedCount > 0) {
      const record: JapaSessionRecord = {
        id: current.id,
        mantraId: current.mantraId,
        startedAt: current.startedAt,
        endedAt: nowIso,
        localDate: toLocalDateKey(nowDate),
        targetCount: current.targetCount,
        completedCount: current.completedCount,
        extendedCount: Math.max(0, current.targetCount - current.initialTargetCount),
        durationSeconds,
        pace: current.pace,
        mode: current.mode,
        completed: current.completedCount >= current.targetCount,
        updatedAt: nowIso,
        deletedAt: null,
      };
      await onSessionSaved(record);
      setSavedNotice(
        `Saved ${record.completedCount} chants (${formatDurationMmSs(record.durationSeconds)}) to Practice Log.`,
      );
      if (record.completed) {
        triggerCelebration(5600);
      }
    }

    await clearActiveSession().catch(() => undefined);
    setActiveSession(null);
    setElapsedMs(0);
    setVardhanaOpen(false);
    setCloseModalOpen(false);
  }, [onSessionSaved, triggerCelebration]);

  const discardActiveSession = useCallback(async () => {
    await clearActiveSession().catch(() => undefined);
    setActiveSession(null);
    setElapsedMs(0);
    setVardhanaOpen(false);
    setCloseModalOpen(false);
  }, []);

  const handleRequestClose = useCallback(() => {
    const current = activeSessionLatestRef.current;
    if (!current) return;
    if (current.completedCount === 0) {
      void discardActiveSession();
      return;
    }
    setActiveSession((prev) => (prev ? { ...prev, isPaused: true } : null));
    setCloseModalOpen(true);
  }, [discardActiveSession]);

  // Expose start/close triggers to top header bar
  useEffect(() => {
    activeSessionRef.current = {
      isActive: activeSession !== null,
      requestClose: handleRequestClose,
      requestStart: () => startNewSession(),
    };
  }, [activeSession, activeSessionRef, handleRequestClose, startNewSession]);

  // Keyboard Space / Enter support during active practice
  useEffect(() => {
    if (!activeSession || vardhanaOpen || closeModalOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== ' ' && event.key !== 'Enter') return;
      const target = event.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName.toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select' || tag === 'button' || tag === 'a') {
          return;
        }
      }
      event.preventDefault();
      advanceChant('manual');
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeSession, advanceChant, closeModalOpen, vardhanaOpen]);

  const handleExtendVardhana = (additionalChants: number) => {
    setActiveSession((prev) => {
      if (!prev) return null;
      const updated: ActiveSessionState = {
        ...prev,
        targetCount: prev.targetCount + additionalChants,
        elapsedActiveMs: Math.round(elapsedMsRef.current),
        lastUpdatedAt: new Date().toISOString(),
        isPaused: false,
      };
      persistActiveState(updated);
      return updated;
    });
    setVardhanaOpen(false);
    setPravahaResetSignal((n) => n + 1);
    setMilestoneAnnouncement(`Session extended by ${additionalChants} chants.`);
  };

  const handleSelectTarget = (value: number) => {
    const snapped = snapToMultipleOfThree(value);
    setSetupTarget(snapped);
    setCustomTargetInput(String(snapped));
    setTargetError(null);
  };

  const handleCustomTargetChange = (raw: string) => {
    setCustomTargetInput(raw);
    if (raw.trim() === '') {
      setTargetError('Enter a multiple of 3.');
      return;
    }
    const res = validateChantTargetInput(raw);
    if (res.valid) {
      setSetupTarget(res.value);
      setTargetError(null);
    } else {
      setTargetError(res.error);
    }
  };

  const elapsedSeconds = useMemo(() => Math.floor(elapsedMs / 1000), [elapsedMs]);
  const activeStatusLabel = activeSession
    ? activeSession.isPaused
      ? 'Paused'
      : activeSession.mode === 'pravaha'
        ? 'Auto Flow'
        : 'Manual'
    : 'Ready';

  // =========================================================================
  // IDLE: Sankalpa Setup Screen
  // =========================================================================
  if (!activeSession) {
    return (
      <div className="w-full max-w-xl mx-auto space-y-5 pb-6">
        <CelebrationOverlay active={adaptive.enhancedEffects && celebrating} />
        {recoverableSession && (
          <RecoveryBanner
            recoverableSession={recoverableSession}
            onResume={resumeRecoveredSession}
            onDiscard={() => {
              void clearActiveSession().catch(() => undefined);
              onClearRecoverable();
            }}
          />
        )}

        {savedNotice && (
          <div
            role="status"
            className="rounded-2xl border border-[var(--border-gold)] bg-[var(--bg-surface)] px-4 py-3 text-center text-xs sm:text-sm font-medium text-[var(--accent-primary)] shadow-xs"
          >
            {savedNotice}
          </div>
        )}

        {/* Layered Ambient Mandala + Mantra Heading + Full Mantra Display */}
        <div className="relative">
          <div className="parallax-layer-mandala pointer-events-none absolute -top-12 inset-x-0 flex justify-center overflow-visible">
            <PadmaMayuraMandala className="w-[310px] h-[310px] sm:w-[370px] sm:h-[370px]" />
          </div>

          <header className="relative z-10 text-center space-y-1 mb-4">
            <p className="text-[11px] uppercase tracking-[0.18em] font-semibold text-[var(--accent-gold)]">
              Practice (Sadhana)
            </p>
            <h1 className="font-display-serif text-3xl sm:text-4xl font-bold text-[var(--ink-primary)]">
              {mantra.name}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--ink-muted)]">{mantra.subtitle}</p>
          </header>

          {/* Full Mantra Display with 3-script switcher */}
          <div className="relative z-10">
            <LyricHighlighter
              padas={mantra.padas}
              script={script}
              onScriptChange={setScriptOverride}
              activePadaIndex={null}
              isFlowActive={false}
              enhancedEffects={adaptive.enhancedEffects}
            />
          </div>
        </div>

        {/* Blooming Colorful Vector Flowers behind Session Goal Liquid Glass Card */}
        <div className="relative">
          <SankalpaFloralBackdrop enhancedEffects={adaptive.enhancedEffects} />

          {/* Session Goal (Sankalpa) Setup */}
          <section
            aria-label="Session Goal setup"
            {...cardSheen}
            className="celestial-glass relative z-10 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 p-5 sm:p-6 shadow-[var(--shadow-soft)] space-y-5"
          >
          <div>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <h2 className="text-sm font-bold text-[var(--ink-primary)]">
                Session Goal <span className="font-normal text-[var(--ink-muted)]">(Sankalpa)</span>
              </h2>
              <span className="text-xs text-[var(--ink-muted)]">
                Chant Count (Avritti) · multiples of 3
              </span>
            </div>

            {/* Prominent Full Mala (108) Button */}
            <button
              type="button"
              onClick={() => handleSelectTarget(108)}
              className={`w-full mb-2.5 rounded-2xl border px-4 py-3 text-sm font-semibold transition-colors cursor-pointer flex items-center justify-between ${
                setupTarget === 108
                  ? 'liquid-btn--selected-gold border-[var(--accent-gold)] bg-[var(--accent-gold-soft)] text-[var(--ink-primary)]'
                  : 'liquid-btn border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:border-[var(--accent-gold)]'
              }`}
            >
              <span>Full Mala (108)</span>
              <span className="text-xs font-medium text-[var(--accent-primary-deep)]">
                Traditional 108 beads
              </span>
            </button>

            {/* Quick Presets with Morphing Liquid Jewel Lens */}
            <LiquidMorphRow
              activeIndex={QUICK_TARGET_PRESETS.indexOf(
                setupTarget as (typeof QUICK_TARGET_PRESETS)[number],
              )}
              variant="jewel"
              enhancedEffects={adaptive.enhancedEffects}
              className="grid grid-cols-5 gap-2"
            >
              {QUICK_TARGET_PRESETS.map((preset) => {
                const active = setupTarget === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleSelectTarget(preset)}
                    className={`rounded-xl border py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer tabular-nums ${
                      adaptive.enhancedEffects
                        ? active
                          ? 'liquid-morph-btn-slot liquid-morph-btn-slot--jewel-active'
                          : 'liquid-btn'
                        : active
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[#FCF9F2]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-primary)] hover:border-[var(--accent-primary)]/50'
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </LiquidMorphRow>

            {/* Custom Multiple-of-3 Stepper & Input */}
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                aria-label="Decrease chant goal by 3"
                onClick={() => handleSelectTarget(Math.max(3, setupTarget - 3))}
                className="liquid-btn rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm font-bold text-[var(--ink-primary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
              >
                -3
              </button>
              <div className="flex-1">
                <label htmlFor="sankalpa-custom-input" className="sr-only">
                  Custom chant count (multiple of 3)
                </label>
                <input
                  id="sankalpa-custom-input"
                  type="number"
                  min={3}
                  max={10800}
                  step={3}
                  value={customTargetInput}
                  onChange={(e) => handleCustomTargetChange(e.target.value)}
                  className="liquid-input w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-center text-sm font-semibold text-[var(--ink-primary)] tabular-nums"
                />
              </div>
              <button
                type="button"
                aria-label="Increase chant goal by 3"
                onClick={() => handleSelectTarget(setupTarget + 3)}
                className="liquid-btn rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm font-bold text-[var(--ink-primary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
              >
                +3
              </button>
            </div>
            {targetError && (
              <p className="mt-1.5 text-xs text-red-700" role="alert">
                {targetError}
              </p>
            )}
          </div>

          {/* Pace (Laya) with Morphing Clear Liquid Lens */}
          <div>
            <h3 className="text-sm font-bold text-[var(--ink-primary)] mb-2">
              Pace <span className="font-normal text-[var(--ink-muted)]">(Laya)</span>
            </h3>
            <LiquidMorphRow
              activeIndex={PACE_ORDER.indexOf(setupPace)}
              variant="neutral"
              enhancedEffects={adaptive.enhancedEffects}
              className="grid grid-cols-3 gap-2"
            >
              {PACE_ORDER.map((paceId) => {
                const meta = PACE_CONFIG[paceId];
                const selected = setupPace === paceId;
                return (
                  <button
                    key={paceId}
                    type="button"
                    onClick={() => setSetupPace(paceId)}
                    className={`rounded-xl border px-2.5 py-2.5 text-center transition-colors cursor-pointer ${
                      adaptive.enhancedEffects
                        ? selected
                          ? 'liquid-morph-btn-slot'
                          : 'liquid-btn'
                        : selected
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--accent-primary)]/40'
                    }`}
                  >
                    <div className="text-xs sm:text-sm font-bold text-[var(--ink-primary)]">
                      {meta.label}
                    </div>
                    <div className="text-[11px] italic text-[var(--accent-primary)]">
                      {meta.sanskritTerm}
                    </div>
                    <div className="text-[10px] text-[var(--ink-muted)] mt-0.5">
                      {(meta.totalDurationMs / 1000).toFixed(1)}s / mantra
                    </div>
                  </button>
                );
              })}
            </LiquidMorphRow>
          </div>

          {/* Mode Toggle: Auto Flow (Default) vs Manual Tap with Morphing Clear Liquid Lens */}
          <div>
            <h3 className="text-sm font-bold text-[var(--ink-primary)] mb-2">Mode</h3>
            <LiquidMorphRow
              activeIndex={setupMode === 'pravaha' ? 0 : 1}
              variant="neutral"
              enhancedEffects={adaptive.enhancedEffects}
              className="grid grid-cols-2 gap-2"
            >
              <button
                type="button"
                onClick={() => setSetupMode('pravaha')}
                className={`rounded-xl border px-3 py-2.5 text-center cursor-pointer ${
                  adaptive.enhancedEffects
                    ? setupMode === 'pravaha'
                      ? 'liquid-morph-btn-slot'
                      : 'liquid-btn'
                    : setupMode === 'pravaha'
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]'
                }`}
              >
                <div className="text-xs sm:text-sm font-bold text-[var(--ink-primary)]">
                  Auto <span className="font-normal">(Pravaha)</span>
                </div>
                <div className="text-[11px] text-[var(--ink-muted)]">
                  Auto-counts after each mantra
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSetupMode('manual')}
                className={`rounded-xl border px-3 py-2.5 text-center cursor-pointer ${
                  adaptive.enhancedEffects
                    ? setupMode === 'manual'
                      ? 'liquid-morph-btn-slot'
                      : 'liquid-btn'
                    : setupMode === 'manual'
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]'
                }`}
              >
                <div className="text-xs sm:text-sm font-bold text-[var(--ink-primary)]">
                  Manual
                </div>
                <div className="text-[11px] text-[var(--ink-muted)]">
                  Tap to count at your own breath
                </div>
              </button>
            </LiquidMorphRow>
          </div>

          <button
            type="button"
            disabled={targetError !== null}
            onClick={() => startNewSession()}
            {...ctaSheen}
            className="liquid-btn-primary w-full rounded-2xl bg-[var(--accent-primary)] px-5 py-3.5 text-sm sm:text-base font-semibold text-[#FCF9F2] shadow-md hover:bg-[var(--accent-primary-deep)] disabled:opacity-50 transition-colors cursor-pointer"
          >
            Begin Practice (Sadhana) · {setupTarget} Chants
          </button>
        </section>
        </div>
      </div>
    );
  }

  // =========================================================================
  // ACTIVE PRACTICE CANVAS
  // =========================================================================
  return (
    <div className="w-full max-w-2xl mx-auto flex-1 flex flex-col items-center space-y-4 pb-2">
      {/* Effect #8: Sanctum Focus Spotlight (Dhyana Vignette) in Celestial mode */}
      {adaptive.enhancedEffects && isSessionActivelyRunning && (
        <div
          data-testid="dhyana-vignette"
          aria-hidden="true"
          className="dhyana-vignette pointer-events-none fixed inset-0 z-0"
        />
      )}

      {/* Effect #7: Rewarding Soothing End-of-Session Celebration */}
      <CelebrationOverlay active={adaptive.enhancedEffects && celebrating} />

      {/* Screen reader polite milestone announcements */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {milestoneAnnouncement}
      </div>

      {/* Adaptive 3D Bead Ring */}
      <MalaBeadRing
        completedCount={activeSession.completedCount}
        targetCount={activeSession.targetCount}
        activeChantProgress={pravahaState.chantProgress}
        reducedMotion={adaptive.reducedMotion}
        dhyanaActive={eyesClosedEnabled}
        enhancedEffects={adaptive.enhancedEffects}
        pace={activeSession.pace}
        celebrating={celebrating}
        lastBeadBurst={lastBeadBurst}
        statusLabel={activeStatusLabel}
        elapsedLabel={formatDurationMmSs(elapsedSeconds)}
      />

      {/* Synchronized Pada-by-Pada Mantra Display */}
      <LyricHighlighter
        padas={mantra.padas}
        script={script}
        onScriptChange={(nextScript) => {
          setScriptOverride(nextScript);
          setActiveSession((prev) =>
            prev ? { ...prev, script: nextScript } : null,
          );
        }}
        activePadaIndex={pravahaState.activePadaIndex}
        padaProgress={pravahaState.padaProgress}
        isFlowActive={activeSession.mode === 'pravaha' && !activeSession.isPaused}
        enhancedEffects={adaptive.enhancedEffects}
      />

      {/* Mid-session Pace (Laya), Mode & Pause Controls */}
      <div className="celestial-glass w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-xs">
        <div className="flex items-center gap-2 text-xs text-[var(--ink-secondary)] tabular-nums">
          <span className="font-semibold text-[var(--ink-primary)]">
            {formatDurationMmSs(elapsedSeconds)}
          </span>
          <span aria-hidden="true">·</span>
          <div className="liquid-pill-track inline-flex rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-0.5">
            {PACE_ORDER.map((paceId) => (
              <button
                key={paceId}
                type="button"
                onClick={() => {
                  setActiveSession((prev) => {
                    if (!prev) return null;
                    const next = { ...prev, pace: paceId };
                    persistActiveState(next);
                    return next;
                  });
                }}
                className={`px-2 py-0.5 rounded-full text-[11px] font-medium cursor-pointer ${
                  activeSession.pace === paceId
                    ? 'liquid-btn-primary bg-[var(--accent-primary)] text-[#FCF9F2]'
                    : 'text-[var(--ink-secondary)]'
                }`}
              >
                {PACE_CONFIG[paceId].label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {activeSession.mode === 'pravaha' && (
            <button
              type="button"
              onClick={() =>
                setActiveSession((prev) => {
                  if (!prev) return null;
                  const next = { ...prev, isPaused: !prev.isPaused };
                  persistActiveState(next);
                  return next;
                })
              }
              className="liquid-btn--selected rounded-full border border-[var(--accent-primary)]/40 bg-[var(--accent-primary-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent-primary)] cursor-pointer"
            >
              {activeSession.isPaused ? 'Resume' : 'Pause'}
            </button>
          )}

          <button
            type="button"
            aria-label={`Counting mode: ${activeSession.mode === 'pravaha' ? 'Auto' : 'Manual'}. Click to switch.`}
            onClick={() => {
              setActiveSession((prev) => {
                if (!prev) return null;
                const nextMode: PracticeMode =
                  prev.mode === 'pravaha' ? 'manual' : 'pravaha';
                const next = { ...prev, mode: nextMode, isPaused: false };
                persistActiveState(next);
                return next;
              });
              setPravahaResetSignal((n) => n + 1);
            }}
            className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
              activeSession.mode === 'pravaha'
                ? 'liquid-btn--selected border-[var(--accent-primary)]/45 bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                : 'liquid-btn border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:bg-[var(--bg-surface-muted)]'
            }`}
          >
            {activeSession.mode === 'pravaha' ? 'Auto' : 'Manual'}
          </button>

          <button
            type="button"
            aria-pressed={eyesClosedEnabled}
            onClick={() => setEyesClosedOverride(!eyesClosedEnabled)}
            className={`rounded-full border px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
              eyesClosedEnabled
                ? 'liquid-btn--selected-gold border-[var(--accent-gold)] bg-[var(--accent-gold-soft)] text-[var(--ink-primary)]'
                : 'liquid-btn border-[var(--border-subtle)] text-[var(--ink-muted)]'
            }`}
          >
            Dhyana Touch
          </button>
        </div>
      </div>

      {/* Widened Lower-Canvas Tap Zone + Adaptive Glassmorphism Counter Button */}
      <div
        data-testid="dhyana-tap-zone"
        onClick={() => {
          if (eyesClosedEnabled) {
            advanceChant('manual');
          }
        }}
        className={`w-full flex-1 min-h-[190px] sm:min-h-[220px] rounded-3xl border border-dashed py-8 px-6 flex flex-col items-center justify-center transition-colors ${
          eyesClosedEnabled
            ? 'border-[var(--border-gold)] bg-[var(--bg-surface)]/45 cursor-pointer'
            : 'border-transparent'
        }`}
      >
        <GlassCounterButton
          completedCount={activeSession.completedCount}
          targetCount={activeSession.targetCount}
          isPravaha={activeSession.mode === 'pravaha'}
          isPaused={activeSession.isPaused}
          eyesClosedEnabled={eyesClosedEnabled}
          useGlassBlur={adaptive.useGlassBlur}
          reducedMotion={adaptive.reducedMotion}
          onTap={() => advanceChant('manual')}
        />
        <p className="mt-3 text-[11px] text-[var(--ink-muted)] text-center">
          {eyesClosedEnabled
            ? 'Eyes-Closed Tap active · tap anywhere in this lower zone or press Space'
            : 'Tap the counter orb or press Space to count'}
        </p>
      </div>

      {/* End-of-Session Extension Popup (Vardhana) */}
      <VardhanaModal
        isOpen={vardhanaOpen}
        mantraName={mantra.name}
        completedCount={activeSession.completedCount}
        durationSeconds={elapsedSeconds}
        onExtend={handleExtendVardhana}
        onFinishAndSave={() => void finalizeAndSaveSession()}
      />

      {/* Close Active Session Confirmation */}
      <CloseSessionModal
        isOpen={closeModalOpen}
        completedCount={activeSession.completedCount}
        targetCount={activeSession.targetCount}
        onSaveAndClose={() => void finalizeAndSaveSession()}
        onDiscard={() => void discardActiveSession()}
        onCancel={() => {
          setCloseModalOpen(false);
          setActiveSession((prev) => (prev ? { ...prev, isPaused: false } : null));
        }}
      />
    </div>
  );
};
