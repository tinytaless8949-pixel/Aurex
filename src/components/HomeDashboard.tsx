import React from 'react';
import {
  Award,
  CheckCircle2,
  ChevronRight,
  Crown,
  Globe,
  Grid,
  Mic,
  Phone,
  Radio,
  Settings,
  ShieldCheck,
  ClipboardList,
  Wallet,
} from 'lucide-react';
import { getLocalizedStrings, INDIAN_LANGUAGES } from '../data/languages';
import type { AppBootstrapState, NavTab, NeuralCoreState } from '../types';
import { NeuralCore } from './NeuralCore';

interface HomeDashboardProps {
  data: AppBootstrapState;
  coreState: NeuralCoreState;
  isOnline: boolean;
  onNavigate: (tab: NavTab) => void;
  onOpenAssistant: (mode?: 'voice' | 'search' | 'calculator' | 'apps' | 'call') => void;
  onToggleCoreListening: () => void;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  data,
  coreState,
  isOnline,
  onNavigate,
  onOpenAssistant,
  onToggleCoreListening,
}) => {
  const strings = getLocalizedStrings(data.profile.languageCode);
  const currentLang =
    INDIAN_LANGUAGES.find((l) => l.code === data.profile.languageCode) ?? INDIAN_LANGUAGES[0];

  const coreStatusText =
    coreState === 'listening'
      ? strings.coreListening
      : coreState === 'thinking'
      ? strings.coreThinking
      : coreState === 'speaking'
      ? strings.coreSpeaking
      : coreState === 'error'
      ? strings.coreError
      : strings.coreIdle;

  const quickActions = [
    {
      id: 'open-apps',
      label: strings.openApps,
      sub: 'Android & Web Intents',
      icon: Grid,
      onClick: () => onOpenAssistant('apps'),
    },
    {
      id: 'make-call',
      label: strings.makeCall,
      sub: 'With Confirmation',
      icon: Phone,
      onClick: () => onOpenAssistant('call'),
    },
    {
      id: 'web-search',
      label: strings.webSearch,
      sub: 'Grounded Answers',
      icon: Globe,
      onClick: () => onOpenAssistant('search'),
    },
    {
      id: 'ai-rewards',
      label: strings.aiRewards,
      sub: '3 Verified Categories',
      icon: Award,
      onClick: () => onNavigate('rewards'),
    },
    {
      id: 'premium',
      label: strings.premium,
      sub: data.membership.status === 'active' ? 'AUREX Black Active' : 'Luxury Themes & Voices',
      icon: Crown,
      onClick: () => onNavigate('premium'),
    },
    {
      id: 'settings',
      label: strings.settings,
      sub: '17 Languages & Privacy',
      icon: Settings,
      onClick: () => onNavigate('profile'),
    },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Top Hero Grid: Profile + Neural Core Centerpiece */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left Column on Desktop: User Profile Card + Rewards & Wallet Overview */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Welcome User Card */}
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="w-full text-left rounded-2xl bg-[#0B1226] border border-slate-700/60 p-4 hover:border-sky-500/50 transition-colors flex items-center justify-between gap-4 min-h-[76px]"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <img
                src="/src/assets/images/aurex_profile_avatar_1795971992019.jpg"
                alt={data.profile.name}
                referrerPolicy="no-referrer"
                className="w-13 h-13 rounded-full object-cover border border-sky-400/50 shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs text-sky-300 font-medium">{strings.welcomeBack}</p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-base font-semibold text-white truncate">
                    {data.profile.name}
                  </span>
                  {data.profile.verified && (
                    <CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0" aria-label="Verified" />
                  )}
                </div>
                <p className="text-xs text-slate-400 mt-0.5 truncate">{strings.tagline}</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
          </button>

          {/* Rewards & Wallet Summary Card */}
          <div className="rounded-2xl bg-[#0B1226] border border-slate-700/60 p-5 flex-1 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <img
                  src="/src/assets/images/aurex_rewards_crest_1795971992774.jpg"
                  alt="AUREX Rewards Crest"
                  referrerPolicy="no-referrer"
                  className="w-16 h-12 rounded-xl object-cover border border-slate-700/80 shrink-0"
                />
                <div>
                  <p className="text-xs text-slate-400">{strings.yourRewards}</p>
                  <p className="text-2xl font-bold text-white font-mono-num mt-0.5">
                    ₹{data.wallet.totalEarned.toFixed(2)}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5 font-mono-num">
                    Pending ₹{data.wallet.pendingBalance.toFixed(2)}
                  </p>
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="flex items-center justify-end gap-1.5 text-xs text-slate-400">
                  <Wallet className="w-3.5 h-3.5 text-sky-400" />
                  <span>{strings.walletBalance}</span>
                </div>
                <p className="text-xl font-bold text-sky-300 font-mono-num mt-0.5">
                  ₹{data.wallet.availableBalance.toFixed(2)}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-800/90">
              <span className="text-xs text-slate-400">
                Ledger verified · {data.transactions.length} records
              </span>
              <button
                type="button"
                onClick={() => onNavigate('rewards')}
                className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
              >
                {strings.withdraw}
              </button>
            </div>
          </div>
        </div>

        {/* Right Column on Desktop: AUREX Neural Core Stage */}
        <div className="lg:col-span-7 rounded-2xl bg-[#0B1226] border border-slate-700/60 p-5 sm:p-6 flex flex-col items-center justify-center gap-5">
          <div className="w-full flex items-center justify-between gap-3 text-xs text-slate-400">
            <span>AUREX Neural Core</span>
            <span>
              {currentLang.nativeName} · {isOnline ? 'Gemini Connected' : 'Offline Vault'}
            </span>
          </div>

          <div className="w-full grid grid-cols-1 sm:grid-cols-3 items-center gap-4">
            {/* Left Trigger: Wake Phrase / Voice */}
            <button
              type="button"
              onClick={onToggleCoreListening}
              className="order-2 sm:order-1 rounded-xl bg-[#0F1832] border border-slate-700/70 hover:border-sky-400/60 p-3.5 text-left transition-colors min-h-[68px]"
            >
              <div className="flex items-center gap-2 text-sky-400 text-xs font-semibold">
                <Mic className="w-4 h-4 shrink-0" />
                <span>Voice Trigger</span>
              </div>
              <p className="text-xs text-slate-200 mt-1.5 font-medium">{strings.sayWakePhrase}</p>
            </button>

            {/* Center: Signature Circular Neural Core (no external glow) */}
            <div className="order-1 sm:order-2 flex flex-col items-center justify-center gap-2.5">
              <NeuralCore
                state={coreState}
                size="lg"
                themeId={data.profile.themeId}
                onClick={() => onOpenAssistant('voice')}
                ariaLabel="Tap to speak with AUREX"
              />
              <p className="text-sm font-semibold text-sky-200 tracking-wide">{coreStatusText}</p>
            </div>

            {/* Right Trigger: Language & Intelligence */}
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="order-3 rounded-xl bg-[#0F1832] border border-slate-700/70 hover:border-sky-400/60 p-3.5 text-left transition-colors min-h-[68px]"
            >
              <div className="flex items-center gap-2 text-slate-300 text-xs font-semibold">
                <Globe className="w-4 h-4 text-sky-400 shrink-0" />
                <span>Language</span>
              </div>
              <p className="text-xs text-slate-200 mt-1.5 font-medium truncate">
                {currentLang.nativeName}
              </p>
            </button>
          </div>

          <div className="w-full flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => onOpenAssistant('voice')}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors min-h-[44px]"
            >
              Ask AUREX
            </button>
            <button
              type="button"
              onClick={() => onOpenAssistant('calculator')}
              className="px-4 py-2.5 rounded-xl border border-slate-600/80 hover:border-sky-400/60 text-slate-200 text-sm font-medium transition-colors min-h-[44px]"
            >
              Offline Tools
            </button>
          </div>
        </div>
      </div>

      {/* 6 Quick Action Grid */}
      <section aria-label="Quick Actions">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {quickActions.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                className="rounded-2xl bg-[#0B1226] border border-slate-700/60 hover:border-sky-400/60 p-4 text-left transition-all duration-150 active:scale-[0.98] flex flex-col justify-between gap-3 min-h-[104px]"
              >
                <div className="w-9 h-9 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center">
                  <Icon className="w-4.5 h-4.5 text-sky-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white truncate">{item.label}</p>
                  <p className="text-xs text-slate-400 mt-0.5 truncate">{item.sub}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3-Category AUREX Rewards Showcase */}
      <section aria-label={strings.dataRewardsTitle} className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-sm sm:text-base font-bold text-white tracking-wide">
            {strings.dataRewardsTitle}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('rewards')}
            className="text-xs font-semibold text-sky-400 hover:text-sky-300 whitespace-nowrap min-h-[40px] px-2"
          >
            View All
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-[#0B1226] border border-slate-700/60 p-4 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sky-300 text-xs font-semibold">
                <ClipboardList className="w-4 h-4 shrink-0" />
                <span>Category 01</span>
              </div>
              <h3 className="text-base font-semibold text-white">{strings.surveysTitle}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Funded research campaigns with clear eligibility rules and verified payouts.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('rewards')}
              className="w-full py-2.5 px-4 rounded-xl border border-sky-500/50 text-sky-200 hover:bg-sky-500/15 text-xs font-semibold transition-colors min-h-[44px]"
            >
              Start Now ({data.surveys.filter((s) => !s.completed).length} available)
            </button>
          </div>

          <div className="rounded-2xl bg-[#0B1226] border border-slate-700/60 p-4 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-violet-300 text-xs font-semibold">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Category 02</span>
              </div>
              <h3 className="text-base font-semibold text-white">{strings.infoTitle}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Voluntary insights with granular consent toggles and one-tap deletion anytime.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('rewards')}
              className="w-full py-2.5 px-4 rounded-xl border border-violet-500/50 text-violet-200 hover:bg-violet-500/15 text-xs font-semibold transition-colors min-h-[44px]"
            >
              Manage Consent
            </button>
          </div>

          <div className="rounded-2xl bg-[#0B1226] border border-slate-700/60 p-4 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-emerald-300 text-xs font-semibold">
                <Radio className="w-4 h-4 shrink-0" />
                <span>Category 03</span>
              </div>
              <h3 className="text-base font-semibold text-white">{strings.unusedDataTitle}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Strictly via verified telecom partner programmes. Never shares traffic covertly.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('rewards')}
              className="w-full py-2.5 px-4 rounded-xl border border-emerald-500/50 text-emerald-200 hover:bg-emerald-500/15 text-xs font-semibold transition-colors min-h-[44px]"
            >
              Check Eligibility
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
