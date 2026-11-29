import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  MANTRA_REGISTRY,
  createDefaultPreferences,
  type ActiveSessionState,
  type JapaSessionRecord,
  type MantraId,
  type UserPreferences,
} from './domain';
import {
  KrishnaThemeMotifs,
  LiquidGlassBackdrop,
  LiquidGlassFilter,
  Sidebar,
  SuryaMandalaWatermark,
  VayuMenuIcon,
  Wordmark,
  type AppView,
} from './components';
import {
  GayatriPreviewView,
  PracticeView,
  SettingsView,
  StatsView,
} from './features';
import { useAdaptiveGlass, useOnlineStatus, useParallaxTilt } from './hooks';
import {
  getAllSessionRecords,
  loadActiveSession,
  loadUserPreferences,
  saveSessionRecord,
  saveUserPreferences,
  softDeleteSessionRecord,
} from './storage';
import { isSupabaseConfigured, syncWithCloud } from './sync';

export const App: React.FC = () => {
  const isOnline = useOnlineStatus();
  const rootRef = useRef<HTMLDivElement>(null);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeView, setActiveView] = useState<AppView>('practice');
  const [activeMantraId, setActiveMantraId] = useState<MantraId>('krishna-klesha-nashaya');

  const [preferences, setPreferences] = useState<UserPreferences>(() =>
    createDefaultPreferences(),
  );
  const [sessions, setSessions] = useState<JapaSessionRecord[]>([]);
  const [recoverableSession, setRecoverableSession] = useState<ActiveSessionState | null>(null);
  const [isSessionActive, setIsSessionActive] = useState(false);

  const activeSessionControlRef = useRef<{
    isActive: boolean;
    requestClose: () => void;
    requestStart: () => void;
  }>({
    isActive: false,
    requestClose: () => undefined,
    requestStart: () => undefined,
  });

  const refreshSessions = useCallback(async () => {
    const all = await getAllSessionRecords();
    setSessions(all);
  }, []);

  // Hydrate preferences, sessions, and crash-safe recovery state from IndexedDB
  useEffect(() => {
    let mounted = true;
    void Promise.all([
      loadUserPreferences(),
      getAllSessionRecords(),
      loadActiveSession(),
    ]).then(([prefs, allSessions, active]) => {
      if (!mounted) return;
      setPreferences(prefs);
      setSessions(allSessions);
      setRecoverableSession(active);
    });

    return () => {
      mounted = false;
    };
  }, []);

  // Opportunistic background cloud sync when returning online (if configured & authenticated)
  useEffect(() => {
    if (!isOnline || !isSupabaseConfigured()) return;
    void syncWithCloud().then((res) => {
      if (res.status === 'synced' && res.pulled > 0) {
        void refreshSessions();
      }
    });
  }, [isOnline, refreshSessions]);

  const handleUpdatePreferences = useCallback((next: UserPreferences) => {
    setPreferences(next);
    void saveUserPreferences(next).catch(() => undefined);
  }, []);

  const handleSessionSaved = useCallback(
    async (record: JapaSessionRecord) => {
      await saveSessionRecord(record);
      await refreshSessions();
      if (isOnline && isSupabaseConfigured()) {
        void syncWithCloud();
      }
    },
    [isOnline, refreshSessions],
  );

  const handleDeleteSession = useCallback(
    async (id: string) => {
      await softDeleteSessionRecord(id);
      await refreshSessions();
      if (isOnline && isSupabaseConfigured()) {
        void syncWithCloud();
      }
    },
    [isOnline, refreshSessions],
  );

  const adaptive = useAdaptiveGlass(preferences.glassMode);
  useParallaxTilt(rootRef, adaptive.enhancedEffects);

  const activeTheme =
    activeView === 'practice' && activeMantraId === 'gayatri-mantra'
      ? MANTRA_REGISTRY['gayatri-mantra'].themeId
      : MANTRA_REGISTRY['krishna-klesha-nashaya'].themeId;

  const reducedEffectsActive = preferences.glassMode === 'lightweight';

  const showTopSessionAction =
    activeView === 'practice' && activeMantraId === 'krishna-klesha-nashaya';

  return (
    <div
      ref={rootRef}
      data-theme={activeTheme}
      data-reduced-effects={reducedEffectsActive ? 'true' : 'false'}
      data-enhanced-effects={adaptive.enhancedEffects ? 'true' : 'false'}
      className="relative min-h-dvh flex flex-col text-[var(--ink-primary)] transition-colors duration-300"
    >
      {/* Layer 1 & 2: Ambient Light Backdrop + Optical SVG Refraction Filter (High-End Mode Only) */}
      <LiquidGlassFilter enabled={adaptive.enhancedEffects} />
      <LiquidGlassBackdrop enabled={adaptive.enhancedEffects} />

      {/* Inline SVG Theme Motifs */}
      {activeTheme === 'gayatri' ? (
        <SuryaMandalaWatermark enhancedEffects={adaptive.enhancedEffects} />
      ) : (
        <KrishnaThemeMotifs enhancedEffects={adaptive.enhancedEffects} />
      )}

      {/* Top Header Bar */}
      <header className="liquid-header relative z-20 w-full border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/80">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="vayu-trigger -ml-2 p-2 rounded-xl text-[var(--ink-primary)] hover:bg-[var(--bg-surface-muted)] transition-colors cursor-pointer"
            >
              <VayuMenuIcon className="w-8 h-7" />
            </button>

            <button
              type="button"
              onClick={() => setActiveView('practice')}
              className="cursor-pointer rounded-lg px-1"
            >
              <Wordmark className="text-2xl" />
            </button>

            {!isOnline && (
              <span
                role="status"
                className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[10px] font-semibold text-[var(--ink-muted)]"
              >
                Offline
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {showTopSessionAction &&
              (isSessionActive ? (
                <button
                  type="button"
                  onClick={() => activeSessionControlRef.current.requestClose()}
                  className="liquid-btn rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)] hover:border-red-400 cursor-pointer"
                >
                  Close Session
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => activeSessionControlRef.current.requestStart()}
                  className="liquid-btn-primary rounded-xl bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-[#FCF9F2] hover:bg-[var(--accent-primary-deep)] cursor-pointer"
                >
                  Start New Session
                </button>
              ))}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 flex flex-col w-full max-w-4xl mx-auto px-4 pt-5 pb-3">
        {activeView === 'practice' && activeMantraId === 'gayatri-mantra' && (
          <GayatriPreviewView
            onReturnToKrishna={() => setActiveMantraId('krishna-klesha-nashaya')}
          />
        )}

        {activeView === 'practice' && activeMantraId === 'krishna-klesha-nashaya' && (
          <PracticeView
            preferences={preferences}
            recoverableSession={recoverableSession}
            onClearRecoverable={() => setRecoverableSession(null)}
            onInterruptActiveSession={(snapshot) => {
              setRecoverableSession(snapshot);
              setIsSessionActive(false);
            }}
            onSessionSaved={handleSessionSaved}
            activeSessionRef={activeSessionControlRef}
            onSessionActiveChange={setIsSessionActive}
          />
        )}

        {activeView === 'stats' && (
          <StatsView
            sessions={sessions}
            onDeleteSession={(id) => void handleDeleteSession(id)}
            onBackToPractice={() => setActiveView('practice')}
          />
        )}

        {activeView === 'settings' && (
          <SettingsView
            preferences={preferences}
            onUpdatePreferences={handleUpdatePreferences}
            onSessionsChanged={refreshSessions}
            onBackToPractice={() => setActiveView('practice')}
          />
        )}
      </main>

      {/* Subtle Bottom Footer Signature */}
      <footer className="relative z-10 py-3 px-4 text-center text-[11px] tracking-wide text-[var(--ink-muted)]/85">
        <a
          href="https://github.com/SuBhAm6G"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block rounded-md px-1.5 py-0.5 transition-colors hover:text-[var(--accent-primary)] hover:underline underline-offset-4"
        >
          made by SuBhAm Dhar
        </a>
      </footer>

      {/* Left Sidebar Drawer (Sidebar-Only Navigation) */}
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activeView={activeView}
        activeMantraId={activeMantraId}
        onSelectMantra={(id) => setActiveMantraId(id)}
        onNavigate={(view) => setActiveView(view)}
      />
    </div>
  );
};

export default App;
