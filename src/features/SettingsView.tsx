import React, { useEffect, useState } from 'react';
import {
  SCRIPT_LABELS,
  type GlassMode,
  type ScriptId,
  type SoundStyle,
  type UserPreferences,
} from '../domain';
import { SOUND_STYLE_LABELS, soundEngine } from '../audio';
import { useAdaptiveGlass } from '../hooks';
import { buildBackupPayload, importBackupFromJson, triggerBackupDownload } from '../storage';
import {
  getCurrentAuthUser,
  isSupabaseConfigured,
  sendMagicLink,
  signInWithPassword,
  signOutCloud,
  signUpWithPassword,
  syncWithCloud,
  type AuthUserSummary,
} from '../sync';

interface SettingsViewProps {
  readonly preferences: UserPreferences;
  readonly onUpdatePreferences: (next: UserPreferences) => void;
  readonly onSessionsChanged: () => Promise<void>;
  readonly onBackToPractice: () => void;
}

const SOUND_STYLES: readonly SoundStyle[] = [
  'wooden-bead',
  'brass-chime',
  'temple-bell',
  'mute',
];

const SCRIPT_IDS: readonly ScriptId[] = ['iast', 'devanagari', 'bangla'];

export const SettingsView: React.FC<SettingsViewProps> = ({
  preferences,
  onUpdatePreferences,
  onSessionsChanged,
  onBackToPractice,
}) => {
  const adaptive = useAdaptiveGlass(preferences.glassMode);
  const supabaseReady = isSupabaseConfigured();

  const [backupNotice, setBackupNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null,
  );
  const [importStrategy, setImportStrategy] = useState<'merge' | 'replace'>('merge');

  // Optional Supabase Auth & Sync state
  const [authUser, setAuthUser] = useState<AuthUserSummary | null>(null);
  const [authMode, setAuthMode] = useState<'signin' | 'signup' | 'magic'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!supabaseReady) return;
    let active = true;
    void getCurrentAuthUser().then((user) => {
      if (active) setAuthUser(user);
    });
    return () => {
      active = false;
    };
  }, [supabaseReady]);

  const updatePref = <K extends keyof UserPreferences>(key: K, value: UserPreferences[K]) => {
    onUpdatePreferences({
      ...preferences,
      [key]: value,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleExport = async () => {
    try {
      const payload = await buildBackupPayload();
      triggerBackupDownload(payload);
      setBackupNotice({
        type: 'ok',
        text: `Exported ${payload.sessions.length} session(s) cleanly.`,
      });
    } catch (err) {
      setBackupNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Export failed.',
      });
    }
  };

  const handleImportFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const summary = await importBackupFromJson(text, importStrategy);
      onUpdatePreferences(summary.preferences);
      await onSessionsChanged();
      setBackupNotice({
        type: 'ok',
        text: `Imported ${summary.sessionsImported} session(s). Total saved: ${summary.totalSessionsAfter}.`,
      });
    } catch (err) {
      setBackupNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Invalid backup file.',
      });
    }
  };

  const handleCloudAuth = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setAuthBusy(true);
    setSyncNotice(null);
    try {
      if (authMode === 'magic') {
        await sendMagicLink(email);
        setSyncNotice('Magic link sent. Check your inbox to sign in.');
      } else if (authMode === 'signup') {
        const res = await signUpWithPassword(email, password);
        if (res.user && !res.needsEmailVerification) {
          setAuthUser(res.user);
          const syncRes = await syncWithCloud();
          await onSessionsChanged();
          setSyncNotice(
            syncRes.status === 'synced'
              ? `Account created & synced (${syncRes.pushed} pushed, ${syncRes.pulled} pulled).`
              : 'Account created.',
          );
        } else {
          setSyncNotice('Verification email sent. Confirm your email before signing in.');
        }
      } else {
        const user = await signInWithPassword(email, password);
        setAuthUser(user);
        const syncRes = await syncWithCloud();
        await onSessionsChanged();
        setSyncNotice(
          syncRes.status === 'synced'
            ? `Signed in & synced (${syncRes.pushed} pushed, ${syncRes.pulled} pulled).`
            : 'Signed in.',
        );
      }
    } catch (err) {
      setSyncNotice(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleManualSync = async () => {
    setAuthBusy(true);
    setSyncNotice(null);
    try {
      const res = await syncWithCloud();
      await onSessionsChanged();
      if (res.status === 'synced') {
        setSyncNotice(`Synced cleanly (${res.pushed} pushed, ${res.pulled} pulled).`);
      } else if (res.status === 'skipped') {
        setSyncNotice(`Sync skipped (${res.reason}).`);
      } else {
        setSyncNotice(res.message);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      await signOutCloud();
      setAuthUser(null);
      setSyncNotice('Signed out. Local Guest Mode remains active.');
    } finally {
      setAuthBusy(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto space-y-5 pb-8">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display-serif text-2xl sm:text-3xl font-bold text-[var(--ink-primary)]">
            Settings
          </h1>
          <p className="text-xs sm:text-sm text-[var(--ink-secondary)] mt-0.5">
            Audio, haptics, display performance, backup, and optional cloud sync
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToPractice}
          className="liquid-btn rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-primary)] cursor-pointer"
        >
          Back to Practice
        </button>
      </div>

      {/* Audio & Haptics */}
      <section className="celestial-glass rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4 shadow-xs">
        <h2 className="font-display-serif text-xl font-bold text-[var(--ink-primary)]">
          Audio &amp; Haptics
        </h2>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="tap-sound-select"
              className="block text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)] mb-1.5"
            >
              Bead Tap Sound
            </label>
            <div className="flex gap-2">
              <select
                id="tap-sound-select"
                value={preferences.tapSound}
                onChange={(e) => updatePref('tapSound', e.target.value as SoundStyle)}
                className="liquid-input flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--ink-primary)]"
              >
                {SOUND_STYLES.map((style) => (
                  <option key={style} value={style}>
                    {SOUND_STYLE_LABELS[style]}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.play(preferences.tapSound);
                }}
                className="liquid-btn rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-primary-soft)] cursor-pointer"
              >
                Preview
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="completion-sound-select"
              className="block text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)] mb-1.5"
            >
              Completion Bell
            </label>
            <div className="flex gap-2">
              <select
                id="completion-sound-select"
                value={preferences.completionSound}
                onChange={(e) => updatePref('completionSound', e.target.value as SoundStyle)}
                className="liquid-input flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--ink-primary)]"
              >
                {SOUND_STYLES.map((style) => (
                  <option key={style} value={style}>
                    {SOUND_STYLE_LABELS[style]}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.play(preferences.completionSound);
                }}
                className="liquid-btn rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-primary-soft)] cursor-pointer"
              >
                Preview
              </button>
            </div>
          </div>
        </div>

        <label className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)] cursor-pointer">
          <div>
            <div className="text-sm font-semibold text-[var(--ink-primary)]">Haptic Feedback</div>
            <div className="text-xs text-[var(--ink-muted)]">
              Gentle 15ms vibration per bead and distinct pulse at Mala completion (supported devices)
            </div>
          </div>
          <input
            type="checkbox"
            checked={preferences.hapticsEnabled}
            onChange={(e) => updatePref('hapticsEnabled', e.target.checked)}
            className="h-5 w-5 accent-[var(--accent-primary)]"
          />
        </label>
      </section>

      {/* Practice & Performance */}
      <section className="celestial-glass rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4 shadow-xs">
        <h2 className="font-display-serif text-xl font-bold text-[var(--ink-primary)]">
          Practice &amp; Performance
        </h2>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="default-script-select"
              className="block text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)] mb-1.5"
            >
              Default Script
            </label>
            <select
              id="default-script-select"
              value={preferences.defaultScript}
              onChange={(e) => updatePref('defaultScript', e.target.value as ScriptId)}
              className="liquid-input w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--ink-primary)]"
            >
              {SCRIPT_IDS.map((id) => (
                <option key={id} value={id}>
                  {SCRIPT_LABELS[id].label} ({SCRIPT_LABELS[id].nativeLabel})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="glass-mode-select"
              className="block text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)] mb-1.5"
            >
              Glass Quality &amp; Performance Mode
            </label>
            <select
              id="glass-mode-select"
              value={preferences.glassMode}
              onChange={(e) => updatePref('glassMode', e.target.value as GlassMode)}
              className="liquid-input w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--ink-primary)]"
            >
              <option value="auto">
                Auto ({adaptive.useGlassBlur ? 'Standard Glass + Motion' : 'Crisp Light (Battery Saver)'})
              </option>
              <option value="glass">Standard (Frosted Glass + Motion)</option>
              <option value="enhanced">Liquid Glass (High-End Devices)</option>
              <option value="lightweight">Crisp Light (Battery Saver · Paused Mandalas)</option>
            </select>
            <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
              Auto picks between Standard and Crisp Light only. Select Liquid Glass manually for
              optical bevel refraction, Fresnel rims, pointer sheen, morphing lenses, and ambient petals.
            </p>
          </div>
        </div>

        <label className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)] cursor-pointer">
          <div>
            <div className="text-sm font-semibold text-[var(--ink-primary)]">
              Eyes-Closed Tap Mode (Dhyana Touch)
            </div>
            <div className="text-xs text-[var(--ink-muted)]">
              Allow tapping anywhere on the lower canvas during practice to advance chants
            </div>
          </div>
          <input
            type="checkbox"
            checked={preferences.eyesClosedMode}
            onChange={(e) => updatePref('eyesClosedMode', e.target.checked)}
            className="h-5 w-5 accent-[var(--accent-primary)]"
          />
        </label>
      </section>

      {/* Local JSON Export / Import */}
      <section className="celestial-glass rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4 shadow-xs">
        <div>
          <h2 className="font-display-serif text-xl font-bold text-[var(--ink-primary)]">
            Local Backup (JSON)
          </h2>
          <p className="text-xs text-[var(--ink-muted)] mt-0.5">
            All data lives locally in IndexedDB by default. Export or restore a validated JSON backup anytime.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void handleExport()}
            className="liquid-btn-primary rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[#FCF9F2] hover:bg-[var(--accent-primary-deep)] cursor-pointer"
          >
            Export Backup (.json)
          </button>

          <select
            aria-label="Import merge strategy"
            value={importStrategy}
            onChange={(e) => setImportStrategy(e.target.value as 'merge' | 'replace')}
            className="liquid-input rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--ink-primary)]"
          >
            <option value="merge">Merge with existing</option>
            <option value="replace">Replace local history</option>
          </select>

          <label className="liquid-btn rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-primary)] cursor-pointer">
            Import Backup
            <input
              type="file"
              accept="application/json,.json"
              onChange={(e) => void handleImportFile(e)}
              className="sr-only"
            />
          </label>
        </div>

        {backupNotice && (
          <p
            role="status"
            className={`text-xs font-medium ${
              backupNotice.type === 'ok' ? 'text-[var(--accent-primary)]' : 'text-red-700'
            }`}
          >
            {backupNotice.text}
          </p>
        )}
      </section>

      {/* Optional Account Sync (Supabase) */}
      <section className="celestial-glass rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display-serif text-xl font-bold text-[var(--ink-primary)]">
            Account Sync <span className="text-sm font-normal text-[var(--ink-muted)]">(Optional)</span>
          </h2>
          <span className="rounded-full bg-[var(--bg-surface-muted)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]">
            {authUser ? 'Cloud Connected' : 'Guest Mode'}
          </span>
        </div>

        {!supabaseReady ? (
          <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
            Cloud sign-in is disabled because <code>VITE_SUPABASE_URL</code> and{' '}
            <code>VITE_SUPABASE_ANON_KEY</code> are not configured. Guest Mode and Local JSON Backup
            remain 100% active offline.
          </p>
        ) : authUser ? (
          <div className="space-y-3">
            <p className="text-xs text-[var(--ink-secondary)]">
              Signed in as <strong className="text-[var(--ink-primary)]">{authUser.email ?? authUser.id}</strong>.
              Sessions commit locally first and sync idempotently when online.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={authBusy}
                onClick={() => void handleManualSync()}
                className="rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[#FCF9F2] disabled:opacity-60 cursor-pointer"
              >
                {authBusy ? 'Syncing...' : 'Sync Now'}
              </button>
              <button
                type="button"
                disabled={authBusy}
                onClick={() => void handleSignOut()}
                className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold text-[var(--ink-secondary)] cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => void handleCloudAuth(e)} className="space-y-3">
            <div className="flex gap-2 text-xs">
              {(['signin', 'signup', 'magic'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setAuthMode(m)}
                  className={`rounded-full px-3 py-1 font-medium cursor-pointer ${
                    authMode === m
                      ? 'bg-[var(--accent-primary)] text-[#FCF9F2]'
                      : 'bg-[var(--bg-surface-muted)] text-[var(--ink-secondary)]'
                  }`}
                >
                  {m === 'signin' ? 'Sign In' : m === 'signup' ? 'Create Account' : 'Magic Link'}
                </button>
              ))}
            </div>

            <div className="grid sm:grid-cols-2 gap-2.5">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--ink-primary)]"
              />
              {authMode !== 'magic' && (
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (min 6 chars)"
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--ink-primary)]"
                />
              )}
            </div>

            <button
              type="submit"
              disabled={authBusy}
              className="rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[#FCF9F2] disabled:opacity-60 cursor-pointer"
            >
              {authBusy
                ? 'Please wait...'
                : authMode === 'signin'
                  ? 'Sign In & Sync'
                  : authMode === 'signup'
                    ? 'Create Account'
                    : 'Send Magic Link'}
            </button>
          </form>
        )}

        {syncNotice && (
          <p role="status" className="text-xs font-medium text-[var(--accent-primary)]">
            {syncNotice}
          </p>
        )}
      </section>
    </div>
  );
};
