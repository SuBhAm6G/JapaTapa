import React, { useRef } from 'react';
import { MANTRA_LIST, type MantraId } from '../domain';
import { useFocusTrap } from '../hooks';
import { Wordmark } from './Wordmark';

export type AppView = 'practice' | 'stats' | 'settings';

interface SidebarProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly activeView: AppView;
  readonly activeMantraId: MantraId;
  readonly onSelectMantra: (id: MantraId) => void;
  readonly onNavigate: (view: AppView) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onClose,
  activeView,
  activeMantraId,
  onSelectMantra,
  onNavigate,
}) => {
  const drawerRef = useRef<HTMLElement>(null);
  useFocusTrap(drawerRef, isOpen, onClose);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex" role="presentation">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#1B2529]/16 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer */}
      <aside
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="JapaTapa Navigation"
        className="celestial-drawer relative z-10 flex flex-col w-72 max-w-[84vw] h-full bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] shadow-2xl"
      >
        {/* Top Drawer Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-subtle)]">
          <Wordmark className="text-2xl" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="liquid-btn rounded-lg border border-transparent px-2.5 py-1.5 text-sm font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
          >
            Close
          </button>
        </div>

        {/* Scrollable Main Sections */}
        <nav className="flex-1 overflow-y-auto px-4 py-5 space-y-6" aria-label="Main navigation">
          {/* 1. Mantras Section */}
          <div>
            <h2 className="px-2 mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
              Mantras
            </h2>
            <ul className="space-y-1.5">
              {MANTRA_LIST.map((mantra) => {
                const isSelected = activeView === 'practice' && activeMantraId === mantra.id;
                return (
                  <li key={mantra.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectMantra(mantra.id);
                        onNavigate('practice');
                        onClose();
                      }}
                      className={`w-full text-left rounded-xl px-3.5 py-2.5 transition-colors cursor-pointer border ${
                        isSelected
                          ? 'liquid-btn--selected bg-[var(--accent-primary-soft)] border-[var(--accent-primary)]/30 text-[var(--ink-primary)]'
                          : 'liquid-btn border-transparent hover:bg-[var(--bg-surface-muted)] text-[var(--ink-secondary)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm">{mantra.name}</span>
                        {mantra.status === 'coming-soon' ? (
                          <span className="shrink-0 rounded-full bg-[var(--accent-gold-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent-primary-deep)]">
                            Soon
                          </span>
                        ) : (
                          isSelected && (
                            <span
                              className="h-2 w-2 rounded-full bg-[var(--accent-primary)]"
                              aria-hidden="true"
                            />
                          )
                        )}
                      </div>
                      <p className="text-xs text-[var(--ink-muted)] mt-0.5 line-clamp-1">
                        {mantra.sanskritTitle}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* 2. Practice Log (Sadhana Patra) */}
          <div>
            <h2 className="px-2 mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
              Journal
            </h2>
            <button
              type="button"
              onClick={() => {
                onNavigate('stats');
                onClose();
              }}
              className={`w-full text-left rounded-xl px-3.5 py-2.5 transition-colors cursor-pointer border flex items-center justify-between ${
                activeView === 'stats'
                  ? 'liquid-btn--selected bg-[var(--accent-primary-soft)] border-[var(--accent-primary)]/30 text-[var(--ink-primary)]'
                  : 'liquid-btn border-transparent hover:bg-[var(--bg-surface-muted)] text-[var(--ink-secondary)]'
              }`}
            >
              <div>
                <div className="font-semibold text-sm">
                  Practice Log <span className="font-normal text-[var(--ink-muted)]">(Sadhana Patra)</span>
                </div>
                <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                  Heatmap, streaks & session history
                </p>
              </div>
            </button>
          </div>
        </nav>

        {/* 3. Bottom-Anchored Settings */}
        <div className="border-t border-[var(--border-subtle)] p-4 bg-[var(--bg-surface-muted)]/75">
          <button
            type="button"
            onClick={() => {
              onNavigate('settings');
              onClose();
            }}
            className={`w-full text-left rounded-xl px-3.5 py-2.5 transition-colors cursor-pointer border flex items-center justify-between ${
              activeView === 'settings'
                ? 'liquid-btn-primary bg-[var(--accent-primary)] text-[#FCF9F2] border-transparent'
                : 'liquid-btn bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--ink-primary)] hover:border-[var(--accent-primary)]/40'
            }`}
          >
            <div>
              <div className="font-semibold text-sm">Settings</div>
              <div
                className={`text-xs mt-0.5 ${
                  activeView === 'settings' ? 'text-white/80' : 'text-[var(--ink-muted)]'
                }`}
              >
                Sound, haptics, backup & account sync
              </div>
            </div>
            <svg
              viewBox="0 0 20 20"
              className="w-4 h-4 shrink-0 opacity-80"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M7.5 5L12.5 10L7.5 15"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </aside>
    </div>
  );
};
