import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  ClipboardList,
  Download,
  Radio,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Wallet,
} from 'lucide-react';
import type { AppBootstrapState, SurveyCampaign, WalletTransaction } from '../types';

interface RewardsWalletViewProps {
  data: AppBootstrapState;
  onRefreshState: (next: AppBootstrapState) => void;
}

export const RewardsWalletView: React.FC<RewardsWalletViewProps> = ({ data, onRefreshState }) => {
  const [categoryTab, setCategoryTab] = useState<'surveys' | 'consent' | 'telecom'>('surveys');
  const [activeSurvey, setActiveSurvey] = useState<SurveyCampaign | null>(null);
  const [surveyAnswers, setSurveyAnswers] = useState<Record<string, string>>({});
  const [txFilter, setTxFilter] = useState<'all' | 'credits' | 'withdrawals' | 'failed'>('all');

  // Withdrawal state
  const [withdrawMethod, setWithdrawMethod] = useState<'upi' | 'bank'>('upi');
  const [withdrawAmount, setWithdrawAmount] = useState('40');
  const [withdrawDest, setWithdrawDest] = useState('sammu@okaxis');
  const [simulateFail, setSimulateFail] = useState(false);

  // Telecom state
  const [carrier, setCarrier] = useState('Jio Partner Programme');
  const [telecomResult, setTelecomResult] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleSubmitSurvey = async () => {
    if (!activeSurvey) return;
    setBusy(true);
    setFeedback(null);
    try {
      const resp = await fetch('/api/rewards/survey-claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          surveyId: activeSurvey.id,
          idempotencyKey: `survey-${activeSurvey.id}-${data.profile.id}`,
          answers: surveyAnswers,
        }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Could not claim survey reward.');
      onRefreshState(json);
      setActiveSurvey(null);
      setSurveyAnswers({});
      setFeedback({ type: 'ok', text: `Survey verified. ₹${activeSurvey.rewardInr.toFixed(2)} credited to your available balance.` });
    } catch (err: unknown) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Survey error' });
    } finally {
      setBusy(false);
    }
  };

  const handleConsentToggle = async (field: 'languageUsageResearch' | 'voiceAcousticQuality' | 'regionalCommerceInsights') => {
    setBusy(true);
    setFeedback(null);
    try {
      const resp = await fetch('/api/rewards/consent-update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [field]: !data.consent[field] }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Consent update failed.');
      onRefreshState(json);
      setFeedback({ type: 'ok', text: 'Consent preference updated on server.' });
    } catch (err: unknown) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Error updating consent' });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteContributions = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const resp = await fetch('/api/rewards/consent-update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deletePersonalContributions: true }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Deletion failed.');
      onRefreshState(json);
      setFeedback({ type: 'ok', text: 'All voluntary data consent flags cleared and contributions deleted.' });
    } catch (err: unknown) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Deletion error' });
    } finally {
      setBusy(false);
    }
  };

  const handleExportConsentData = () => {
    const exportObj = {
      exportedAt: new Date().toISOString(),
      user: { name: data.profile.name, language: data.profile.languageCode },
      consent: data.consent,
      wallet: data.wallet,
    };
    const blob = new Blob([JSON.stringify(exportObj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'aurex-consent-export.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleTelecomCheck = async (optIn: boolean) => {
    setBusy(true);
    setTelecomResult(null);
    try {
      const resp = await fetch('/api/rewards/telecom-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ carrier, optIn }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Check failed');
      onRefreshState(json.state);
      setTelecomResult(json.message);
    } catch (err: unknown) {
      setTelecomResult(err instanceof Error ? err.message : 'Eligibility check error');
    } finally {
      setBusy(false);
    }
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const amt = Number(withdrawAmount);
      const resp = await fetch('/api/wallet/withdraw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amountInr: amt,
          method: withdrawMethod,
          destination: withdrawDest,
          idempotencyKey: `wd-${Date.now()}-${amt}-${withdrawDest}`,
          simulateFailure: simulateFail,
        }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Withdrawal failed.');
      onRefreshState(json);
      setFeedback({
        type: json.transaction?.status === 'failed' ? 'err' : 'ok',
        text:
          json.transaction?.status === 'failed'
            ? 'Sandbox timeout triggered. You can now test Retry or Refund below.'
            : `Sandbox payout of ₹${amt.toFixed(2)} settled to ${withdrawDest}.`,
      });
    } catch (err: unknown) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Withdrawal error' });
    } finally {
      setBusy(false);
    }
  };

  const handleRetryTx = async (transactionId: string) => {
    setBusy(true);
    setFeedback(null);
    try {
      const resp = await fetch('/api/wallet/retry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transactionId }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Retry failed');
      onRefreshState(json);
      setFeedback({ type: 'ok', text: `Transaction ${transactionId} retried and settled.` });
    } catch (err: unknown) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Retry failed' });
    } finally {
      setBusy(false);
    }
  };

  const handleRefundTx = async (transactionId: string) => {
    setBusy(true);
    setFeedback(null);
    try {
      const resp = await fetch('/api/wallet/refund', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transactionId }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Refund failed');
      onRefreshState(json);
      setFeedback({ type: 'ok', text: `Failed withdrawal ${transactionId} refunded to Available Wallet.` });
    } catch (err: unknown) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Refund failed' });
    } finally {
      setBusy(false);
    }
  };

  const handleReconcile = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const resp = await fetch('/api/wallet/reconcile', { method: 'POST' });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Reconciliation error');
      onRefreshState(json);
      setFeedback({
        type: 'ok',
        text: `Ledger reconciled. ${json.settledCount} pending item(s) settled to Available Wallet.`,
      });
    } catch (err: unknown) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Reconciliation error' });
    } finally {
      setBusy(false);
    }
  };

  const filteredTx = data.transactions.filter((tx: WalletTransaction) => {
    if (txFilter === 'credits') return tx.amountInr > 0 && tx.category !== 'refund';
    if (txFilter === 'withdrawals') return tx.category === 'withdrawal' || tx.category === 'membership_payment';
    if (txFilter === 'failed') return tx.status === 'failed' || tx.status === 'refunded' || tx.category === 'refund';
    return true;
  });

  return (
    <div className="space-y-6 pb-8">
      {feedback && (
        <div
          className={`rounded-2xl px-4 py-3 text-sm border flex items-center gap-2.5 ${
            feedback.type === 'ok'
              ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
              : 'bg-red-950/60 border-red-500/50 text-red-200'
          }`}
        >
          {feedback.type === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Wallet Overview Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-[#0B1226] border border-slate-700/60 p-4">
          <p className="text-xs text-slate-400">Available Wallet</p>
          <p className="text-2xl font-bold text-sky-300 font-mono-num mt-1">
            ₹{data.wallet.availableBalance.toFixed(2)}
          </p>
          <p className="text-xs text-slate-500 mt-1">Ready for payout</p>
        </div>
        <div className="rounded-2xl bg-[#0B1226] border border-slate-700/60 p-4">
          <p className="text-xs text-slate-400">Pending Verification</p>
          <p className="text-2xl font-bold text-amber-300 font-mono-num mt-1">
            ₹{data.wallet.pendingBalance.toFixed(2)}
          </p>
          <p className="text-xs text-slate-500 mt-1">Awaiting settlement</p>
        </div>
        <div className="rounded-2xl bg-[#0B1226] border border-slate-700/60 p-4">
          <p className="text-xs text-slate-400">Total Earned</p>
          <p className="text-2xl font-bold text-white font-mono-num mt-1">
            ₹{data.wallet.totalEarned.toFixed(2)}
          </p>
          <p className="text-xs text-slate-500 mt-1">Verified rewards</p>
        </div>
        <div className="rounded-2xl bg-[#0B1226] border border-slate-700/60 p-4">
          <p className="text-xs text-slate-400">Total Withdrawn</p>
          <p className="text-2xl font-bold text-emerald-300 font-mono-num mt-1">
            ₹{data.wallet.totalWithdrawn.toFixed(2)}
          </p>
          <p className="text-xs text-slate-500 mt-1">Settled payouts</p>
        </div>
      </div>

      {/* Main Two-Column Grid: 3 Reward Categories (Left) + Payout & Ledger (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: 3 Separate Categories */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-[#0B1226] border border-slate-700/60 overflow-x-auto">
            <button
              type="button"
              onClick={() => setCategoryTab('surveys')}
              className={`flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors min-h-[44px] ${
                categoryTab === 'surveys' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <ClipboardList className="w-4 h-4 shrink-0" />
              <span>01. Surveys & Research</span>
            </button>
            <button
              type="button"
              onClick={() => setCategoryTab('consent')}
              className={`flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors min-h-[44px] ${
                categoryTab === 'consent' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>02. Your Information</span>
            </button>
            <button
              type="button"
              onClick={() => setCategoryTab('telecom')}
              className={`flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors min-h-[44px] ${
                categoryTab === 'telecom' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Radio className="w-4 h-4 shrink-0" />
              <span>03. Unused Data</span>
            </button>
          </div>

          {categoryTab === 'surveys' && (
            <div className="space-y-3">
              {data.surveys.map((survey) => (
                <div
                  key={survey.id}
                  className="rounded-2xl bg-[#0B1226] border border-slate-700/60 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-sky-300">
                        {survey.sponsor} · {survey.estimatedMinutes} min
                      </p>
                      <h3 className="text-base font-semibold text-white mt-0.5">{survey.title}</h3>
                      <p className="text-xs text-slate-400 mt-1">Eligibility: {survey.eligibility}</p>
                    </div>
                    <span className="text-base font-bold text-emerald-300 font-mono-num shrink-0">
                      ₹{survey.rewardInr.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                    <span className="text-xs text-slate-400">
                      {survey.completed ? 'Completed & Credited' : `${survey.questions.length} questions`}
                    </span>
                    <button
                      type="button"
                      disabled={survey.completed || busy}
                      onClick={() => {
                        setActiveSurvey(survey);
                        setSurveyAnswers({});
                      }}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold min-h-[44px]"
                    >
                      {survey.completed ? 'Claimed' : 'Start Survey'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {categoryTab === 'consent' && (
            <div className="rounded-2xl bg-[#0B1226] border border-slate-700/60 p-5 space-y-4">
              <div>
                <h3 className="text-base font-semibold text-white">Voluntary Information & Consent Controls</h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  You decide what anonymized research signals to contribute. No guaranteed earnings are promised; verified opt-ins qualify for periodic research stipends. You can export or delete your contributions anytime.
                </p>
              </div>

              <div className="space-y-3">
                {[
                  {
                    key: 'languageUsageResearch' as const,
                    title: 'Indic Language & Script Accuracy',
                    desc: 'Helps improve Kannada, Uttara Kannada, and 15 other Indian script responses.',
                  },
                  {
                    key: 'voiceAcousticQuality' as const,
                    title: 'Voice Acoustic Clarity Snippets',
                    desc: 'Anonymized voice command clarity evaluation with zero personal contact data.',
                  },
                  {
                    key: 'regionalCommerceInsights' as const,
                    title: 'Regional Service Preferences',
                    desc: 'Voluntary preference survey insights for local Indian utility features.',
                  },
                ].map((item) => {
                  const enabled = data.consent[item.key];
                  return (
                    <div
                      key={item.key}
                      className="rounded-xl bg-[#0F1832] border border-slate-800 p-3.5 flex items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-sm font-semibold text-white">{item.title}</p>
                        <p className="text-xs text-slate-400 mt-0.5">{item.desc}</p>
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleConsentToggle(item.key)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0 min-h-[44px] min-w-[84px] transition-colors ${
                          enabled
                            ? 'bg-emerald-600 text-white'
                            : 'border border-slate-600 text-slate-300 hover:border-sky-400'
                        }`}
                      >
                        {enabled ? 'Enabled' : 'Opt In'}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={handleExportConsentData}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-600 text-slate-200 hover:border-sky-400 text-xs font-semibold min-h-[44px]"
                >
                  <Download className="w-4 h-4" />
                  <span>Export My Data</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleDeleteContributions()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-red-500/50 text-red-300 hover:bg-red-500/10 text-xs font-semibold min-h-[44px]"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete Contributions</span>
                </button>
              </div>
            </div>
          )}

          {categoryTab === 'telecom' && (
            <div className="rounded-2xl bg-[#0B1226] border border-slate-700/60 p-5 space-y-4">
              <div>
                <h3 className="text-base font-semibold text-white">Verified Telecom Unused Data Programmes</h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  AUREX never shares your internet traffic in the background and never runs unauthorized proxy nodes. Unused mobile data credits are available strictly when you opt into an officially authorised telecom partner programme.
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-300 block">
                  Select Telecom Partner Programme
                </label>
                <select
                  value={carrier}
                  onChange={(e) => setCarrier(e.target.value)}
                  className="w-full rounded-xl bg-[#0F1832] border border-slate-700 px-3.5 py-3 text-sm text-white focus:outline-none focus:border-sky-400 min-h-[44px]"
                >
                  <option value="Jio Partner Programme">Jio Partner Programme</option>
                  <option value="Airtel Verified Pool">Airtel Verified Pool</option>
                  <option value="Vi Authorised Programme">Vi Authorised Programme</option>
                  <option value="Unverified Third-Party">Unverified Third-Party (Blocked)</option>
                </select>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleTelecomCheck(true)}
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold min-h-[44px]"
                >
                  Verify & Opt In
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleTelecomCheck(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-600 text-slate-300 text-xs font-semibold min-h-[44px]"
                >
                  Withdraw Opt-In
                </button>
              </div>

              {telecomResult && (
                <div className="rounded-xl bg-[#0F1832] border border-slate-700 p-3.5 text-xs text-slate-200 leading-relaxed">
                  {telecomResult}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Sandbox Payout + Ledger Reconciliation */}
        <div className="lg:col-span-5 space-y-4">
          <form
            onSubmit={handleWithdraw}
            className="rounded-2xl bg-[#0B1226] border border-slate-700/60 p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Wallet className="w-4.5 h-4.5 text-sky-400" />
                <h3 className="text-base font-semibold text-white">Sandbox Payout</h3>
              </div>
              <span className="text-xs text-amber-300">Sandbox Mode</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setWithdrawMethod('upi');
                  setWithdrawDest('sammu@okaxis');
                }}
                className={`py-2.5 rounded-xl text-xs font-semibold min-h-[44px] ${
                  withdrawMethod === 'upi'
                    ? 'bg-sky-600 text-white'
                    : 'bg-[#0F1832] text-slate-300 border border-slate-700'
                }`}
              >
                UPI ID (VPA)
              </button>
              <button
                type="button"
                onClick={() => {
                  setWithdrawMethod('bank');
                  setWithdrawDest('ACCT-XXXX4821 · SBIN0001234');
                }}
                className={`py-2.5 rounded-xl text-xs font-semibold min-h-[44px] ${
                  withdrawMethod === 'bank'
                    ? 'bg-sky-600 text-white'
                    : 'bg-[#0F1832] text-slate-300 border border-slate-700'
                }`}
              >
                Bank IMPS
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Amount (INR)</label>
                <input
                  type="number"
                  min={10}
                  max={10000}
                  step="0.5"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  className="w-full rounded-xl bg-[#0F1832] border border-slate-700 px-3.5 py-2.5 text-sm text-white font-mono-num focus:outline-none focus:border-sky-400 min-h-[44px]"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">
                  {withdrawMethod === 'upi' ? 'Destination UPI ID' : 'Bank Account & IFSC'}
                </label>
                <input
                  type="text"
                  value={withdrawDest}
                  onChange={(e) => setWithdrawDest(e.target.value)}
                  placeholder={withdrawMethod === 'upi' ? 'username@okaxis' : 'Account No · IFSC'}
                  className="w-full rounded-xl bg-[#0F1832] border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-sky-400 min-h-[44px]"
                />
              </div>
              <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer py-1">
                <input
                  type="checkbox"
                  checked={simulateFail}
                  onChange={(e) => setSimulateFail(e.target.checked)}
                  className="w-4 h-4 accent-sky-500"
                />
                <span>Simulate gateway timeout (test Retry & Refund flow)</span>
              </label>
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed">
              Security note: AUREX never collects UPI PINs, bank passwords, or payment OTPs.
            </p>

            <button
              type="submit"
              disabled={busy || Number(withdrawAmount) > data.wallet.availableBalance}
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-sm font-semibold min-h-[44px]"
            >
              Initiate Sandbox Withdrawal
            </button>
          </form>

          {/* Ledger Reconciliation Card */}
          <div className="rounded-2xl bg-[#0B1226] border border-slate-700/60 p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-white">Backend Ledger Reconciliation</p>
              <p className="text-xs text-slate-400 mt-0.5">
                Settle verified pending rewards & audit balance math
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleReconcile()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-sky-500/60 text-sky-300 hover:bg-sky-500/15 text-xs font-semibold shrink-0 min-h-[44px]"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reconcile</span>
            </button>
          </div>
        </div>
      </div>

      {/* Transaction History */}
      <section className="rounded-2xl bg-[#0B1226] border border-slate-700/60 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-white">Transaction & Reconciliation Ledger</h3>
          <div className="flex items-center gap-1.5">
            {[
              { id: 'all', label: 'All' },
              { id: 'credits', label: 'Credits' },
              { id: 'withdrawals', label: 'Payouts' },
              { id: 'failed', label: 'Failed / Refunds' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setTxFilter(f.id as typeof txFilter)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium min-h-[36px] ${
                  txFilter === f.id ? 'bg-sky-600 text-white' : 'bg-[#0F1832] text-slate-400 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {filteredTx.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">No transactions match this filter.</p>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {filteredTx.map((tx) => {
              const isCredit = tx.amountInr > 0;
              return (
                <div key={tx.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#0F1832] border border-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                      {isCredit ? (
                        <ArrowDownLeft className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4 text-sky-400" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">{tx.title}</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {tx.id} · {tx.status.toUpperCase()}
                        {tx.destination ? ` · ${tx.destination}` : ''}
                      </p>
                      {tx.failureReason && (
                        <p className="text-xs text-amber-300 mt-1">{tx.failureReason}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <span
                      className={`text-sm font-bold font-mono-num ${
                        isCredit ? 'text-emerald-300' : 'text-slate-200'
                      }`}
                    >
                      {isCredit ? '+' : '-'}₹{Math.abs(tx.amountInr).toFixed(2)}
                    </span>

                    {tx.status === 'failed' && tx.category === 'withdrawal' && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleRetryTx(tx.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold min-h-[36px]"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>Retry</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleRefundTx(tx.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-amber-500/60 text-amber-300 hover:bg-amber-500/15 text-xs font-semibold min-h-[36px]"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Refund</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Active Survey Modal */}
      {activeSurvey && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl bg-[#090F22] border border-slate-700 p-5 sm:p-6 space-y-5">
            <div>
              <p className="text-xs text-sky-300">{activeSurvey.sponsor}</p>
              <h3 className="text-lg font-bold text-white mt-0.5">{activeSurvey.title}</h3>
              <p className="text-xs text-emerald-300 font-mono-num mt-1">
                Verified Reward: ₹{activeSurvey.rewardInr.toFixed(2)}
              </p>
            </div>

            <div className="space-y-4 max-h-[55vh] overflow-y-auto pr-1">
              {activeSurvey.questions.map((q) => (
                <div key={q.id} className="space-y-2">
                  <p className="text-sm font-medium text-slate-100">{q.prompt}</p>
                  <div className="grid grid-cols-1 gap-2">
                    {q.options.map((opt) => {
                      const selected = surveyAnswers[q.id] === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setSurveyAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                          className={`text-left px-3.5 py-2.5 rounded-xl border text-xs font-medium min-h-[44px] ${
                            selected
                              ? 'bg-sky-600/25 border-sky-400 text-white'
                              : 'bg-[#0F1832] border-slate-800 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setActiveSurvey(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-700 text-slate-300 text-xs font-semibold min-h-[44px]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy || Object.keys(surveyAnswers).length < activeSurvey.questions.length}
                onClick={() => void handleSubmitSurvey()}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-xs font-semibold min-h-[44px]"
              >
                Submit & Claim ₹{activeSurvey.rewardInr.toFixed(2)}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
