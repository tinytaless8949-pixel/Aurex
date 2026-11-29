import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Globe,
  Lock,
  Search,
  Smartphone,
  Trash2,
  User,
} from 'lucide-react';
import { INDIAN_LANGUAGES } from '../data/languages';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { AppBootstrapState } from '../types';

interface ProfileSettingsViewProps {
  data: AppBootstrapState;
  onRefreshState: (next: AppBootstrapState) => void;
}

export const ProfileSettingsView: React.FC<ProfileSettingsViewProps> = ({
  data,
  onRefreshState,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [langSearch, setLangSearch] = useState('');
  const [nameInput, setNameInput] = useState(data.profile.name);
  const [emailInput, setEmailInput] = useState(data.profile.email);
  const [phoneInput, setPhoneInput] = useState(data.profile.phone);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const updateProfile = async (patch: Record<string, unknown>, message?: string) => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const resp = await fetch('/api/profile/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const json = await resp.json();
      if (resp.ok) {
        onRefreshState(json);
        if (message) setStatusMsg(message);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAccount = async () => {
    setBusy(true);
    try {
      const resp = await fetch('/api/auth/delete-account', { method: 'POST' });
      const json = await resp.json();
      if (resp.ok && json.state) {
        onRefreshState(json.state);
        setNameInput(json.state.profile.name);
        setEmailInput(json.state.profile.email);
        setPhoneInput(json.state.profile.phone);
        setConfirmDelete(false);
        setStatusMsg('Account data and transaction logs cleared.');
      }
    } finally {
      setBusy(false);
    }
  };

  const filteredLanguages = INDIAN_LANGUAGES.filter((l) => {
    const q = langSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      l.name.toLowerCase().includes(q) ||
      l.nativeName.toLowerCase().includes(q) ||
      l.regionNote.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6 pb-8">
      {statusMsg && (
        <div className="rounded-2xl bg-emerald-950/60 border border-emerald-500/50 px-4 py-3 text-sm text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* PWA Install Card for Realme C53 / Android */}
      <section className="rounded-2xl bg-[#0B1226] border border-sky-500/40 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-400/40 flex items-center justify-center shrink-0">
            <Smartphone className="w-5 h-5 text-sky-300" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">Install AUREX on Your Device</h2>
            <p className="text-xs text-slate-300 mt-1">
              {isInstalled
                ? 'AUREX is running as an installed standalone app.'
                : 'Add AUREX directly to your Android home screen for full-screen launch and offline calculator/reminders.'}
            </p>
          </div>
        </div>

        {!isInstalled && isInstallable && (
          <button
            type="button"
            onClick={() => void install()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shrink-0 min-h-[44px]"
          >
            <Download className="w-4 h-4" />
            <span>Install AUREX App</span>
          </button>
        )}

        {!isInstalled && !isInstallable && isIOS && (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="px-4 py-2.5 rounded-xl border border-sky-400/50 text-sky-200 text-xs font-semibold shrink-0 min-h-[44px]"
          >
            Install on iPhone
          </button>
        )}
      </section>

      {/* All 17 Indian Languages Selector */}
      <section className="rounded-2xl bg-[#0B1226] border border-slate-700/60 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Globe className="w-4.5 h-4.5 text-sky-400" />
              <h3 className="text-base font-bold text-white">
                All 17 Indian Languages (Instant Switch)
              </h3>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Includes Kannada and Uttara Kannada. Changes interface, voice locale, and Gemini responses without restarting.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              void updateProfile(
                { autoDetectLanguage: !data.profile.autoDetectLanguage },
                'Auto language detection updated.'
              )
            }
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border shrink-0 min-h-[40px] ${
              data.profile.autoDetectLanguage
                ? 'bg-sky-600/20 border-sky-400 text-sky-200'
                : 'border-slate-700 text-slate-400'
            }`}
          >
            Auto-Detect: {data.profile.autoDetectLanguage ? 'On' : 'Off'}
          </button>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={langSearch}
            onChange={(e) => setLangSearch(e.target.value)}
            placeholder="Search any of the 17 languages (e.g. Kannada, Uttara Kannada, Hindi)..."
            className="w-full rounded-xl bg-[#0F1832] border border-slate-700 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400 min-h-[44px]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {filteredLanguages.map((lang) => {
            const selected = data.profile.languageCode === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                disabled={busy}
                onClick={() =>
                  void updateProfile(
                    { languageCode: lang.code },
                    `Switched active language to ${lang.name} (${lang.nativeName}).`
                  )
                }
                className={`rounded-xl p-3 text-left border transition-colors min-h-[68px] flex flex-col justify-between ${
                  selected
                    ? 'bg-sky-600/20 border-sky-400 text-white'
                    : 'bg-[#0F1832] border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{lang.nativeName}</span>
                  {selected && <CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0" />}
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  {lang.name} · {lang.regionNote}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Profile, Assistant Controls & Privacy */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Account Identity */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void updateProfile(
              { name: nameInput, email: emailInput, phone: phoneInput },
              'Profile details saved.'
            );
          }}
          className="rounded-2xl bg-[#0B1226] border border-slate-700/60 p-5 space-y-4"
        >
          <div className="flex items-center gap-2">
            <User className="w-4.5 h-4.5 text-sky-400" />
            <h3 className="text-base font-semibold text-white">Profile & Account Session</h3>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-xs text-slate-400 block mb-1">Full Name</label>
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="w-full rounded-xl bg-[#0F1832] border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-sky-400 min-h-[44px]"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Email Address</label>
              <input
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="w-full rounded-xl bg-[#0F1832] border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-sky-400 min-h-[44px]"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Phone Number</label>
              <input
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                className="w-full rounded-xl bg-[#0F1832] border border-slate-700 px-3.5 py-2.5 text-sm text-white font-mono-num focus:outline-none focus:border-sky-400 min-h-[44px]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold min-h-[44px]"
            >
              Save Profile
            </button>

            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-red-500/50 text-red-300 hover:bg-red-500/10 text-xs font-semibold min-h-[44px]"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Account</span>
            </button>
          </div>
        </form>

        {/* Neural Core, Accessibility & Privacy Controls */}
        <div className="rounded-2xl bg-[#0B1226] border border-slate-700/60 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Lock className="w-4.5 h-4.5 text-sky-400" />
            <h3 className="text-base font-semibold text-white">Assistant, Permissions & Security</h3>
          </div>

          <div className="space-y-2.5">
            {[
              {
                key: 'floatingBubbleEnabled' as const,
                label: 'Floating AUREX Neural Core Bubble',
                desc: 'Draggable quick-access core with tap & long-press actions.',
              },
              {
                key: 'wakeWordEnabled' as const,
                label: '"Hey AUREX" Wake-Phrase Listener',
                desc: 'Hands-free voice trigger when microphone permission is active.',
              },
              {
                key: 'voiceScrollingEnabled' as const,
                label: 'Voice Scrolling Commands',
                desc: 'Say "scroll down" or "scroll up" inside AUREX (cross-app scrolling requires Android Accessibility permission).',
              },
            ].map((toggle) => {
              const active = data.profile[toggle.key];
              return (
                <div
                  key={toggle.key}
                  className="rounded-xl bg-[#0F1832] border border-slate-800 p-3.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-medium text-white">{toggle.label}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{toggle.desc}</p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void updateProfile({ [toggle.key]: !active })}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0 min-h-[40px] min-w-[70px] ${
                      active
                        ? 'bg-sky-600 text-white'
                        : 'border border-slate-600 text-slate-400'
                    }`}
                  >
                    {active ? 'On' : 'Off'}
                  </button>
                </div>
              );
            })}

            <div className="rounded-xl bg-[#0F1832] border border-slate-800 p-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-white">Realme C53 Lag-Free Optimization</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  GPU-only transforms and capped animation layers for smooth 60fps mobile UI.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  void updateProfile({
                    performanceMode:
                      data.profile.performanceMode === 'realme-c53-balanced'
                        ? 'high-fidelity'
                        : 'realme-c53-balanced',
                  })
                }
                className="px-3 py-2 rounded-xl border border-sky-500/50 text-sky-300 text-xs font-semibold shrink-0 min-h-[40px]"
              >
                {data.profile.performanceMode === 'realme-c53-balanced' ? 'Balanced' : 'High-Fi'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Account Confirmation Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#090F22] border border-red-500/50 p-6 space-y-4">
            <h3 className="text-lg font-bold text-white">Confirm Account & Data Deletion</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              This clears your profile, voluntary consent records, reminders, and local ledger history from the AUREX server.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-700 text-slate-300 text-xs font-semibold min-h-[44px]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleDeleteAccount()}
                className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold min-h-[44px]"
              >
                Permanently Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-[#090F22] border border-slate-700 p-6 space-y-3">
            <h3 className="text-base font-bold text-white">Install AUREX on iPhone / iPad</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              1. Tap the Share button in Safari.<br />
              2. Scroll down and select Add to Home Screen.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full py-2.5 rounded-xl bg-blue-600 text-white text-xs font-semibold min-h-[44px]"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
