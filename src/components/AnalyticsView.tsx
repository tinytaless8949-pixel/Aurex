import React from 'react';
import { BarChart3, Cpu, Globe, Mic, ShieldCheck } from 'lucide-react';
import { INDIAN_LANGUAGES } from '../data/languages';
import type { AppBootstrapState } from '../types';

interface AnalyticsViewProps {
  data: AppBootstrapState;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ data }) => {
  const langEntries = Object.entries(data.analytics.languagesUsed).sort((a, b) => b[1] - a[1]);
  const maxLangCount = Math.max(1, ...langEntries.map((e) => e[1]));

  return (
    <div className="space-y-6 pb-8">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-[#0B1226] border border-slate-700/60 p-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <BarChart3 className="w-4 h-4 text-sky-400" />
            <span>Assistant Queries</span>
          </div>
          <p className="text-2xl font-bold text-white font-mono-num mt-2">
            {data.analytics.totalQueries}
          </p>
        </div>

        <div className="rounded-2xl bg-[#0B1226] border border-slate-700/60 p-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Mic className="w-4 h-4 text-sky-400" />
            <span>Voice Interactions</span>
          </div>
          <p className="text-2xl font-bold text-sky-300 font-mono-num mt-2">
            {data.analytics.voiceQueries}
          </p>
        </div>

        <div className="rounded-2xl bg-[#0B1226] border border-slate-700/60 p-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Cpu className="w-4 h-4 text-violet-400" />
            <span>Avg Response Time</span>
          </div>
          <p className="text-2xl font-bold text-white font-mono-num mt-2">
            {data.analytics.avgLatencyMs} ms
          </p>
        </div>

        <div className="rounded-2xl bg-[#0B1226] border border-slate-700/60 p-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Ledger Integrity</span>
          </div>
          <p className="text-2xl font-bold text-emerald-300 font-mono-num mt-2">
            {data.wallet.reconciled ? 'Verified' : 'Pending'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Language Breakdown */}
        <section className="rounded-2xl bg-[#0B1226] border border-slate-700/60 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Globe className="w-4.5 h-4.5 text-sky-400" />
            <h3 className="text-base font-semibold text-white">17-Language Activity Breakdown</h3>
          </div>

          <div className="space-y-3">
            {langEntries.map(([code, count]) => {
              const lang = INDIAN_LANGUAGES.find((l) => l.code === code);
              const pct = Math.round((count / maxLangCount) * 100);
              return (
                <div key={code} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-200 font-medium">
                      {lang ? `${lang.name} (${lang.nativeName})` : code}
                    </span>
                    <span className="text-sky-300 font-mono-num">{count} queries</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#0F1832] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-600 to-sky-400"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Device & Battery Profile */}
        <section className="rounded-2xl bg-[#0B1226] border border-slate-700/60 p-5 space-y-4">
          <h3 className="text-base font-semibold text-white">Device & Memory Optimization</h3>
          <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
            <div className="rounded-xl bg-[#0F1832] border border-slate-800 p-3.5 flex items-center justify-between">
              <span>Target Device Profile</span>
              <span className="font-semibold text-sky-300">
                {data.profile.performanceMode === 'realme-c53-balanced'
                  ? 'Realme C53 Balanced'
                  : 'High-Fidelity Desktop'}
              </span>
            </div>
            <div className="rounded-xl bg-[#0F1832] border border-slate-800 p-3.5 flex items-center justify-between">
              <span>Neural Core Rendering</span>
              <span className="font-semibold text-emerald-300">GPU Compositor-Only</span>
            </div>
            <div className="rounded-xl bg-[#0F1832] border border-slate-800 p-3.5 flex items-center justify-between">
              <span>Offline Tools Available</span>
              <span className="font-mono-num font-semibold text-white">
                Calculator · Reminders ({data.reminders.length}) · Cached Ledger
              </span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
