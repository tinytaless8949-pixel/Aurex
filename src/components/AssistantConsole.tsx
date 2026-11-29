import React, { useEffect, useRef, useState } from 'react';
import {
  Calculator,
  Check,
  Clock,
  ExternalLink,
  Globe,
  Grid,
  Mic,
  MicOff,
  Phone,
  Plus,
  Send,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { detectScriptLanguage, INDIAN_LANGUAGES } from '../data/languages';
import type { AssistantMessage, NavTab, NeuralCoreState, ReminderItem, UserProfile, VoicePersonaId } from '../types';
import { evaluateMathExpression } from '../utils/calculator';
import { NeuralCore } from './NeuralCore';

interface AssistantConsoleProps {
  open: boolean;
  initialMode?: 'voice' | 'search' | 'calculator' | 'apps' | 'call';
  profile: UserProfile;
  reminders: ReminderItem[];
  coreState: NeuralCoreState;
  isOnline: boolean;
  onCoreStateChange: (state: NeuralCoreState) => void;
  onClose: () => void;
  onNavigate: (tab: NavTab) => void;
  onAddReminder: (title: string, dueTime: string) => Promise<void>;
  onToggleReminder: (id: string) => Promise<void>;
  onDeleteReminder: (id: string) => Promise<void>;
  onLanguageAutoDetected: (code: string) => void;
}

const APP_LAUNCHERS = [
  { name: 'WhatsApp', url: 'https://wa.me/', scheme: 'whatsapp://send', category: 'Messaging' },
  { name: 'YouTube', url: 'https://www.youtube.com', scheme: 'vnd.youtube://', category: 'Video' },
  { name: 'Google Maps', url: 'https://maps.google.com', scheme: 'geo:0,0', category: 'Navigation' },
  { name: 'Gmail', url: 'mailto:', scheme: 'mailto:', category: 'Email' },
  { name: 'Phone Dialer', url: 'tel:', scheme: 'tel:', category: 'Calls' },
  { name: 'Chrome Web', url: 'https://www.google.com', scheme: 'https://www.google.com', category: 'Browser' },
];

function speakWithPersona(text: string, voiceLocale: string, persona: VoicePersonaId, onEnd: () => void) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd();
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = voiceLocale;
  if (persona === 'aurex-baritone') {
    utterance.pitch = 0.84;
    utterance.rate = 0.96;
  } else if (persona === 'aurex-clear') {
    utterance.pitch = 1.04;
    utterance.rate = 1.05;
  } else {
    utterance.pitch = 1.0;
    utterance.rate = 1.0;
  }
  utterance.onend = onEnd;
  utterance.onerror = onEnd;
  window.speechSynthesis.speak(utterance);
}

export const AssistantConsole: React.FC<AssistantConsoleProps> = ({
  open,
  initialMode,
  profile,
  reminders,
  coreState,
  isOnline,
  onCoreStateChange,
  onClose,
  onNavigate,
  onAddReminder,
  onToggleReminder,
  onDeleteReminder,
  onLanguageAutoDetected,
}) => {
  const [activeTab, setActiveTab] = useState<'chat' | 'apps' | 'call' | 'calc' | 'reminders'>('chat');
  const [input, setInput] = useState('');
  const [useWebSearch, setUseWebSearch] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [messages, setMessages] = useState<AssistantMessage[]>([
    {
      id: 'welcome-msg',
      role: 'assistant',
      text: 'AUREX Neural Core is ready. Ask a question, search the web, set reminders, calculate offline, or use voice commands in any of the 17 Indian languages.',
      languageCode: profile.languageCode,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  // Call confirmation state (never dials without explicit user confirmation)
  const [callInput, setCallInput] = useState('');
  const [callNameInput, setCallNameInput] = useState('');
  const [pendingCallConfirm, setPendingCallConfirm] = useState<{ name: string; phone: string } | null>(null);

  // Offline Calculator state
  const [calcInput, setCalcInput] = useState('1250 * 0.18 + 75');
  const [calcOutput, setCalcOutput] = useState<string>('300');

  // Reminder form state
  const [remTitle, setRemTitle] = useState('');
  const [remDue, setRemDue] = useState('Today, 06:00 PM');

  // Speech Recognition ref
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    if (initialMode === 'search') {
      setActiveTab('chat');
      setUseWebSearch(true);
    } else if (initialMode === 'calculator') {
      setActiveTab('calc');
    } else if (initialMode === 'apps') {
      setActiveTab('apps');
    } else if (initialMode === 'call') {
      setActiveTab('call');
    } else {
      setActiveTab('chat');
    }
  }, [open, initialMode]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (open && initialMode === 'voice') {
      startVoiceListening();
    }
    return () => {
      recognitionRef.current?.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialMode]);

  const currentLang =
    INDIAN_LANGUAGES.find((l) => l.code === profile.languageCode) ?? INDIAN_LANGUAGES[0];

  const handleVoiceCommandRouting = (transcript: string): boolean => {
    const lower = transcript.toLowerCase();
    if (lower.includes('scroll down') || lower.includes('ಕೆಳಗೆ ಸ್ಕ್ರಾಲ್')) {
      window.scrollBy({ top: 360, behavior: 'smooth' });
      return true;
    }
    if (lower.includes('scroll up') || lower.includes('ಮೇಲೆ ಸ್ಕ್ರಾಲ್')) {
      window.scrollBy({ top: -360, behavior: 'smooth' });
      return true;
    }
    if (lower.includes('open rewards') || lower.includes('open wallet')) {
      onNavigate('rewards');
      onClose();
      return true;
    }
    if (lower.includes('open settings') || lower.includes('open profile')) {
      onNavigate('profile');
      onClose();
      return true;
    }
    if (lower.startsWith('calculate ')) {
      try {
        const expr = transcript.slice(10);
        const res = evaluateMathExpression(expr);
        setMessages((prev) => [
          ...prev,
          {
            id: `u-${Date.now()}`,
            role: 'user',
            text: transcript,
            languageCode: profile.languageCode,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
          {
            id: `a-${Date.now() + 1}`,
            role: 'assistant',
            text: `Offline calculation result: ${expr} = ${res}`,
            languageCode: profile.languageCode,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
        return true;
      } catch {
        // fall through to Gemini if expression wasn't pure math
      }
    }
    return false;
  };

  const sendMessage = async (rawText: string, isVoice = false) => {
    const trimmed = rawText.trim();
    if (!trimmed) return;

    if (handleVoiceCommandRouting(trimmed)) {
      setInput('');
      return;
    }

    let activeLangCode = profile.languageCode;
    if (profile.autoDetectLanguage) {
      const detected = detectScriptLanguage(trimmed, profile.languageCode);
      if (detected !== profile.languageCode) {
        activeLangCode = detected;
        onLanguageAutoDetected(detected);
      }
    }
    const langObj = INDIAN_LANGUAGES.find((l) => l.code === activeLangCode) ?? currentLang;

    const userMsg: AssistantMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      languageCode: activeLangCode,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');

    // Offline fallback check for math or local reminder
    if (!isOnline) {
      try {
        const val = evaluateMathExpression(trimmed);
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: `Offline Calculator: ${trimmed} = ${val}`,
            languageCode: activeLangCode,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
        return;
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: 'You are currently offline. You can use the Offline Calculator, view saved Reminders, or check your cached Wallet ledger.',
            languageCode: activeLangCode,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
        return;
      }
    }

    onCoreStateChange('thinking');
    try {
      const resp = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          languageCode: langObj.code,
          languageName: `${langObj.name} (${langObj.nativeName})`,
          useWebSearch,
          isVoice,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Assistant service unavailable');
      }

      const replyMsg: AssistantMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: data.reply,
        languageCode: langObj.code,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        sources: Array.isArray(data.sources) ? data.sources : [],
      };
      setMessages((prev) => [...prev, replyMsg]);

      if (ttsEnabled) {
        onCoreStateChange('speaking');
        speakWithPersona(data.reply, langObj.voiceLocale, profile.voicePersona, () => {
          onCoreStateChange('idle');
        });
      } else {
        onCoreStateChange('idle');
      }
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Unable to reach Gemini service.';
      onCoreStateChange('error');
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: errMsg,
          languageCode: activeLangCode,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      window.setTimeout(() => onCoreStateChange('idle'), 2600);
    }
  };

  const startVoiceListening = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-mic-${Date.now()}`,
          role: 'assistant',
          text: 'Speech recognition is not supported in this browser. Please type your command below or open AUREX in Android Chrome.',
          languageCode: profile.languageCode,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      return;
    }

    if (coreState === 'listening') {
      recognitionRef.current?.stop();
      onCoreStateChange('idle');
      return;
    }

    interface SpeechRecInstance {
      lang: string;
      interimResults: boolean;
      maxAlternatives: number;
      onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
      stop: () => void;
    }

    const rec = new (SpeechRec as new () => SpeechRecInstance)();
    rec.lang = currentLang.voiceLocale;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    recognitionRef.current = rec;
    onCoreStateChange('listening');

    let handled = false;
    rec.onresult = (event) => {
      handled = true;
      const transcript = event.results[0]?.[0]?.transcript ?? '';
      if (transcript.trim()) {
        void sendMessage(transcript, true);
      } else {
        onCoreStateChange('idle');
      }
    };
    rec.onerror = () => {
      handled = true;
      onCoreStateChange('error');
      window.setTimeout(() => onCoreStateChange('idle'), 1500);
    };
    rec.onend = () => {
      if (!handled) onCoreStateChange('idle');
    };
    rec.start();
  };

  const handleCalculate = () => {
    try {
      const res = evaluateMathExpression(calcInput);
      setCalcOutput(String(res));
    } catch (err: unknown) {
      setCalcOutput(err instanceof Error ? err.message : 'Invalid expression');
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="AUREX Assistant Console"
    >
      <div className="w-full sm:max-w-2xl max-h-[92vh] rounded-t-3xl sm:rounded-3xl bg-[#090F22] border border-slate-700/80 flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <NeuralCore state={coreState} size="sm" themeId={profile.themeId} />
            <div>
              <h2 className="text-sm font-bold text-white tracking-wider">AUREX ASSISTANT</h2>
              <p className="text-xs text-slate-400">
                {currentLang.nativeName} · {isOnline ? 'Gemini AI' : 'Offline Mode'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setTtsEnabled((v) => !v);
                if (ttsEnabled && 'speechSynthesis' in window) window.speechSynthesis.cancel();
              }}
              aria-label={ttsEnabled ? 'Mute voice output' : 'Enable voice output'}
              className="min-w-[44px] min-h-[44px] rounded-xl border border-slate-700 flex items-center justify-center text-slate-300 hover:border-sky-400"
            >
              {ttsEnabled ? <Volume2 className="w-4 h-4 text-sky-400" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Assistant"
              className="min-w-[44px] min-h-[44px] rounded-xl border border-slate-700 flex items-center justify-center text-slate-300 hover:border-slate-500"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tool Tabs */}
        <div className="flex items-center gap-1.5 px-4 py-2.5 border-b border-slate-800/80 overflow-x-auto">
          {[
            { id: 'chat', label: 'AI Chat', icon: Mic },
            { id: 'apps', label: 'Open Apps', icon: Grid },
            { id: 'call', label: 'Make Call', icon: Phone },
            { id: 'calc', label: 'Calculator', icon: Calculator },
            { id: 'reminders', label: `Reminders (${reminders.length})`, icon: Clock },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors min-h-[40px] ${
                  active
                    ? 'bg-sky-600 text-white'
                    : 'bg-[#0F1832] text-slate-300 hover:text-white border border-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {activeTab === 'chat' && (
            <>
              <div className="flex items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setUseWebSearch((v) => !v)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border transition-colors min-h-[40px] ${
                    useWebSearch
                      ? 'border-sky-400 bg-sky-500/15 text-sky-200'
                      : 'border-slate-700 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Web Search Grounding: {useWebSearch ? 'On' : 'Off'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInput(currentLang.sampleGreeting)}
                  className="text-sky-400 hover:text-sky-300 font-medium px-2 py-1"
                >
                  Use {currentLang.name} prompt
                </button>
              </div>

              <div className="space-y-3">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        m.role === 'user'
                          ? 'bg-blue-600 text-white'
                          : 'bg-[#101A36] border border-slate-700/70 text-slate-100'
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{m.text}</p>
                      {m.sources && m.sources.length > 0 && (
                        <div className="mt-3 pt-2 border-t border-slate-700/70 space-y-1">
                          <p className="text-[11px] text-sky-300 font-semibold">Verified Web Sources</p>
                          {m.sources.slice(0, 4).map((src, i) => (
                            <a
                              key={i}
                              href={src.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-1.5 text-xs text-sky-400 hover:underline truncate"
                            >
                              <ExternalLink className="w-3 h-3 shrink-0" />
                              <span className="truncate">{src.title}</span>
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-500 mt-1 px-1">{m.timestamp}</span>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>
            </>
          )}

          {activeTab === 'apps' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-400">
                Launch supported Android intents and web applications directly. On Android phones, your browser routes compatible links to installed apps.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {APP_LAUNCHERS.map((appItem) => (
                  <a
                    key={appItem.name}
                    href={appItem.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-2xl bg-[#101A36] border border-slate-700/70 hover:border-sky-400/60 p-4 flex flex-col gap-1.5 transition-colors min-h-[84px]"
                  >
                    <span className="text-sm font-semibold text-white">{appItem.name}</span>
                    <span className="text-xs text-slate-400">{appItem.category}</span>
                  </a>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'call' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-400">
                Safety rule: AUREX never places a phone call automatically. Enter details and confirm before opening your phone dialer.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={callNameInput}
                  onChange={(e) => setCallNameInput(e.target.value)}
                  placeholder="Contact name (optional)"
                  className="w-full rounded-xl bg-[#101A36] border border-slate-700 px-3.5 py-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                />
                <input
                  type="tel"
                  value={callInput}
                  onChange={(e) => setCallInput(e.target.value)}
                  placeholder="+91 98450 00000"
                  className="w-full rounded-xl bg-[#101A36] border border-slate-700 px-3.5 py-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400 font-mono-num"
                />
              </div>
              <button
                type="button"
                disabled={callInput.replace(/[^0-9+]/g, '').length < 6}
                onClick={() =>
                  setPendingCallConfirm({
                    name: callNameInput.trim() || 'Selected Number',
                    phone: callInput.replace(/[^0-9+]/g, ''),
                  })
                }
                className="w-full sm:w-auto px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-sm font-semibold min-h-[44px]"
              >
                Prepare Call Confirmation
              </button>

              {pendingCallConfirm && (
                <div className="rounded-2xl bg-[#101A36] border border-sky-400/60 p-4 space-y-3">
                  <p className="text-sm font-semibold text-white">
                    Confirm Call to {pendingCallConfirm.name}?
                  </p>
                  <p className="text-sm text-sky-300 font-mono-num">{pendingCallConfirm.phone}</p>
                  <div className="flex items-center gap-3">
                    <a
                      href={`tel:${pendingCallConfirm.phone}`}
                      onClick={() => setPendingCallConfirm(null)}
                      className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold min-h-[44px] inline-flex items-center gap-2"
                    >
                      <Phone className="w-4 h-4" />
                      <span>Confirm & Open Dialer</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setPendingCallConfirm(null)}
                      className="px-4 py-2.5 rounded-xl border border-slate-600 text-slate-300 text-xs font-semibold min-h-[44px]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'calc' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-400">
                100% Offline Arithmetic Engine — works with zero internet connection.
              </p>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={calcInput}
                  onChange={(e) => setCalcInput(e.target.value)}
                  placeholder="e.g. (1500 + 250) * 1.18"
                  className="flex-1 rounded-xl bg-[#101A36] border border-slate-700 px-3.5 py-3 text-sm text-white font-mono-num focus:outline-none focus:border-sky-400"
                />
                <button
                  type="button"
                  onClick={handleCalculate}
                  className="px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold min-h-[44px]"
                >
                  Calculate
                </button>
              </div>
              <div className="rounded-2xl bg-[#101A36] border border-slate-700/70 p-4">
                <span className="text-xs text-slate-400">Result</span>
                <p className="text-2xl font-bold text-sky-300 font-mono-num mt-1">{calcOutput}</p>
              </div>
            </div>
          )}

          {activeTab === 'reminders' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  value={remTitle}
                  onChange={(e) => setRemTitle(e.target.value)}
                  placeholder="Reminder note..."
                  className="sm:col-span-2 rounded-xl bg-[#101A36] border border-slate-700 px-3.5 py-3 text-sm text-white focus:outline-none focus:border-sky-400"
                />
                <input
                  type="text"
                  value={remDue}
                  onChange={(e) => setRemDue(e.target.value)}
                  placeholder="When (e.g. 7:00 PM)"
                  className="rounded-xl bg-[#101A36] border border-slate-700 px-3.5 py-3 text-sm text-white focus:outline-none focus:border-sky-400"
                />
              </div>
              <button
                type="button"
                disabled={!remTitle.trim()}
                onClick={async () => {
                  await onAddReminder(remTitle.trim(), remDue.trim() || 'Today');
                  setRemTitle('');
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-xs font-semibold min-h-[44px]"
              >
                <Plus className="w-4 h-4" />
                <span>Add Reminder</span>
              </button>

              <div className="space-y-2">
                {reminders.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4">No reminders saved.</p>
                ) : (
                  reminders.map((rem) => (
                    <div
                      key={rem.id}
                      className="rounded-xl bg-[#101A36] border border-slate-800 px-3.5 py-3 flex items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => void onToggleReminder(rem.id)}
                        className="flex items-center gap-3 text-left flex-1 min-w-0 min-h-[36px]"
                      >
                        <span
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                            rem.completed
                              ? 'bg-emerald-600 border-emerald-500 text-white'
                              : 'border-slate-600'
                          }`}
                        >
                          {rem.completed && <Check className="w-3.5 h-3.5" />}
                        </span>
                        <div className="min-w-0">
                          <p
                            className={`text-sm truncate ${
                              rem.completed ? 'line-through text-slate-500' : 'text-slate-100'
                            }`}
                          >
                            {rem.title}
                          </p>
                          <p className="text-xs text-slate-400">{rem.dueTime}</p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDeleteReminder(rem.id)}
                        aria-label="Delete reminder"
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-400 hover:text-red-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Input for Chat Tab */}
        {activeTab === 'chat' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input, false);
            }}
            className="p-3.5 sm:p-4 border-t border-slate-800 bg-[#070C1C] flex items-center gap-2.5"
          >
            <button
              type="button"
              onClick={startVoiceListening}
              aria-label="Toggle Voice Input"
              className={`min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center transition-colors shrink-0 ${
                coreState === 'listening'
                  ? 'bg-sky-500 text-white'
                  : 'bg-[#101A36] border border-slate-700 text-sky-400 hover:border-sky-400'
              }`}
            >
              {coreState === 'listening' ? <MicOff className="w-4.5 h-4.5" /> : <Mic className="w-4.5 h-4.5" />}
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Message AUREX in ${currentLang.name}...`}
              className="flex-1 rounded-xl bg-[#101A36] border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400 min-h-[44px]"
            />

            <button
              type="submit"
              disabled={!input.trim() || coreState === 'thinking'}
              aria-label="Send message"
              className="min-w-[44px] min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white flex items-center justify-center shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
