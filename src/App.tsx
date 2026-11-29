import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Award, BarChart3, Crown, Home, User, WifiOff } from 'lucide-react';
import { AnalyticsView } from './components/AnalyticsView';
import { AssistantConsole } from './components/AssistantConsole';
import { FloatingNeuralBubble } from './components/FloatingNeuralBubble';
import { HomeDashboard } from './components/HomeDashboard';
import { PremiumMembershipView } from './components/PremiumMembershipView';
import { ProfileSettingsView } from './components/ProfileSettingsView';
import { RewardsWalletView } from './components/RewardsWalletView';
import { getLocalizedStrings, INDIAN_LANGUAGES } from './data/languages';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import type { AppBootstrapState, NavTab, NeuralCoreState } from './types';

export default function App() {
  const [data, setData] = useState<AppBootstrapState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [coreState, setCoreState] = useState<NeuralCoreState>('idle');
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantMode, setAssistantMode] = useState<
    'voice' | 'search' | 'calculator' | 'apps' | 'call' | undefined
  >(undefined);

  const isOnline = useOnlineStatus();
  const wakeRecRef = useRef<{ stop: () => void } | null>(null);

  const loadBootstrap = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch('/api/bootstrap');
      if (!resp.ok) throw new Error('Unable to load AUREX workspace.');
      const json = (await resp.json()) as AppBootstrapState;
      setData(json);
      localStorage.setItem('aurex_cached_state', JSON.stringify(json));
    } catch (err: unknown) {
      const cached = localStorage.getItem('aurex_cached_state');
      if (cached) {
        setData(JSON.parse(cached) as AppBootstrapState);
      } else {
        setError(err instanceof Error ? err.message : 'Network error loading AUREX.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBootstrap();
  }, [loadBootstrap]);

  // Persist cached state for offline continuity
  const handleRefreshState = useCallback((next: AppBootstrapState) => {
    setData(next);
    try {
      localStorage.setItem('aurex_cached_state', JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  // Optional "Hey AUREX" wake-phrase listener when user explicitly turns it on
  useEffect(() => {
    if (!data?.profile.wakeWordEnabled || assistantOpen) {
      wakeRecRef.current?.stop();
      wakeRecRef.current = null;
      return;
    }

    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) return;

    interface WakeRecInstance {
      continuous: boolean;
      interimResults: boolean;
      lang: string;
      onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      start: () => void;
      stop: () => void;
    }

    const rec = new (SpeechRec as new () => WakeRecInstance)();
    const langObj =
      INDIAN_LANGUAGES.find((l) => l.code === data.profile.languageCode) ?? INDIAN_LANGUAGES[0];
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = langObj.voiceLocale;
    wakeRecRef.current = rec;

    rec.onresult = (event) => {
      const last = event.results[event.results.length - 1]?.[0]?.transcript?.toLowerCase() ?? '';
      if (last.includes('aurex') || last.includes('ಆರೆಕ್ಸ್') || last.includes('ऑरेक्स')) {
        setAssistantMode('voice');
        setAssistantOpen(true);
      }
    };
    rec.onerror = () => {
      // Fail gracefully without crashing or spamming
    };

    try {
      rec.start();
    } catch {
      // Microphone permission may not yet be granted
    }

    return () => {
      rec.stop();
    };
  }, [data?.profile.wakeWordEnabled, data?.profile.languageCode, assistantOpen]);

  const openAssistant = (mode?: 'voice' | 'search' | 'calculator' | 'apps' | 'call') => {
    setAssistantMode(mode);
    setAssistantOpen(true);
  };

  const handleToggleCoreListening = () => {
    setAssistantMode('voice');
    setAssistantOpen(true);
  };

  const handleAddReminder = async (title: string, dueTime: string) => {
    const resp = await fetch('/api/reminders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, dueTime }),
    });
    if (resp.ok) {
      handleRefreshState(await resp.json());
    }
  };

  const handleToggleReminder = async (id: string) => {
    const resp = await fetch('/api/reminders/toggle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    if (resp.ok) {
      handleRefreshState(await resp.json());
    }
  };

  const handleDeleteReminder = async (id: string) => {
    const resp = await fetch(`/api/reminders/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (resp.ok) {
      handleRefreshState(await resp.json());
    }
  };

  const handleLanguageAutoDetected = async (code: string) => {
    if (!data || data.profile.languageCode === code) return;
    const resp = await fetch('/api/profile/update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ languageCode: code }),
    });
    if (resp.ok) {
      handleRefreshState(await resp.json());
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050814] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <p className="font-display text-2xl font-bold tracking-widest text-sky-300">AUREX</p>
          <p className="text-xs text-slate-400">Initializing Neural Core...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-[#050814] flex items-center justify-center p-6">
        <div className="max-w-sm w-full rounded-2xl bg-[#0B1226] border border-red-500/40 p-6 text-center space-y-4">
          <p className="text-base font-semibold text-white">Unable to Start AUREX</p>
          <p className="text-xs text-slate-400">{error || 'Unexpected initialization error.'}</p>
          <button
            type="button"
            onClick={() => void loadBootstrap()}
            className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-semibold min-h-[44px]"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  const strings = getLocalizedStrings(data.profile.languageCode);

  const navItems: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'home', label: strings.navHome, icon: Home },
    { id: 'rewards', label: strings.navRewards, icon: Award },
    { id: 'analytics', label: strings.navAnalytics, icon: BarChart3 },
    { id: 'premium', label: strings.navPremium, icon: Crown },
    { id: 'profile', label: strings.navProfile, icon: User },
  ];

  return (
    <div className="min-h-screen bg-[#050814] text-slate-100 flex flex-col">
      {/* Three-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 h-14 bg-[#050814]/90 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="font-display text-lg sm:text-xl font-bold tracking-[0.18em] text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            AUREX
          </button>

          {/* Zone 2: Single-line Text Nav Links (Desktop) */}
          <nav className="hidden md:flex items-center gap-6" aria-label="Primary Navigation">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
                    active
                      ? 'text-sky-300 border-sky-400'
                      : 'text-slate-400 border-transparent hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => openAssistant('voice')}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors min-h-[40px]"
            >
              Ask AUREX
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-10">
        {!isOnline && (
          <div className="mb-4 rounded-xl bg-amber-950/70 border border-amber-500/40 px-4 py-2.5 text-xs text-amber-200 flex items-center gap-2">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>Offline Mode — Offline Calculator, Reminders, and Cached Wallet remain available.</span>
          </div>
        )}

        {activeTab === 'home' && (
          <HomeDashboard
            data={data}
            coreState={coreState}
            isOnline={isOnline}
            onNavigate={setActiveTab}
            onOpenAssistant={openAssistant}
            onToggleCoreListening={handleToggleCoreListening}
          />
        )}

        {activeTab === 'rewards' && (
          <RewardsWalletView data={data} onRefreshState={handleRefreshState} />
        )}

        {activeTab === 'analytics' && <AnalyticsView data={data} />}

        {activeTab === 'premium' && (
          <PremiumMembershipView data={data} onRefreshState={handleRefreshState} />
        )}

        {activeTab === 'profile' && (
          <ProfileSettingsView data={data} onRefreshState={handleRefreshState} />
        )}
      </main>

      {/* Mobile Bottom Tab Navigation (<= 15% height cap) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#070D1F]/95 backdrop-blur-md border-t border-slate-800/90 pb-safe"
      >
        <div className="grid grid-cols-5 h-15 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 min-h-[44px] ${
                  active ? 'text-sky-400' : 'text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium tracking-tight truncate max-w-[64px]">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Singleton Draggable Floating AUREX Neural Core */}
      <FloatingNeuralBubble
        enabled={data.profile.floatingBubbleEnabled && !assistantOpen}
        coreState={coreState}
        themeId={data.profile.themeId}
        onOpenAssistant={(mode) => openAssistant(mode)}
        onHideBubble={async () => {
          const resp = await fetch('/api/profile/update', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ floatingBubbleEnabled: false }),
          });
          if (resp.ok) handleRefreshState(await resp.json());
        }}
      />

      {/* Interactive Assistant Console Modal */}
      <AssistantConsole
        open={assistantOpen}
        initialMode={assistantMode}
        profile={data.profile}
        reminders={data.reminders}
        coreState={coreState}
        isOnline={isOnline}
        onCoreStateChange={setCoreState}
        onClose={() => setAssistantOpen(false)}
        onNavigate={setActiveTab}
        onAddReminder={handleAddReminder}
        onToggleReminder={handleToggleReminder}
        onDeleteReminder={handleDeleteReminder}
        onLanguageAutoDetected={handleLanguageAutoDetected}
      />
    </div>
  );
}
