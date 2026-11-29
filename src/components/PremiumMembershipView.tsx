import React, { useState } from 'react';
import { Check, Crown, Palette, ShieldCheck, Volume2, XCircle } from 'lucide-react';
import type { AppBootstrapState, LuxuryThemeId, VoicePersonaId } from '../types';

interface PremiumMembershipViewProps {
  data: AppBootstrapState;
  onRefreshState: (next: AppBootstrapState) => void;
}

export const PremiumMembershipView: React.FC<PremiumMembershipViewProps> = ({
  data,
  onRefreshState,
}) => {
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [pendingOrder, setPendingOrder] = useState<{
    orderId: string;
    planId: 'aurex_black_monthly' | 'aurex_black_annual';
    amountInr: number;
    sandboxPaymentId: string;
    sandboxSignature: string;
  } | null>(null);

  const handleStartOrder = async (planId: 'aurex_black_monthly' | 'aurex_black_annual') => {
    setBusy(true);
    setFeedback(null);
    try {
      const resp = await fetch('/api/membership/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId, paymentMethod: 'Sandbox UPI / Card Verification' }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Could not create order');
      setPendingOrder(json);
    } catch (err: unknown) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Order creation failed' });
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOrder = async (tamperSignature = false) => {
    if (!pendingOrder) return;
    setBusy(true);
    setFeedback(null);
    try {
      const resp = await fetch('/api/membership/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: pendingOrder.orderId,
          paymentId: pendingOrder.sandboxPaymentId,
          signature: tamperSignature ? 'unverified-client-tampered-sig' : pendingOrder.sandboxSignature,
        }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Payment verification failed');
      onRefreshState(json);
      setPendingOrder(null);
      setFeedback({
        type: 'ok',
        text: 'Payment signature verified on server. AUREX Black membership is now active.',
      });
    } catch (err: unknown) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Verification failed' });
    } finally {
      setBusy(false);
    }
  };

  const handleCancelMembership = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const resp = await fetch('/api/membership/cancel', { method: 'POST' });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Cancellation failed');
      onRefreshState(json);
      setFeedback({ type: 'ok', text: 'Auto-renewal cancelled. Membership status updated.' });
    } catch (err: unknown) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Cancellation failed' });
    } finally {
      setBusy(false);
    }
  };

  const updateCustomization = async (patch: { themeId?: LuxuryThemeId; voicePersona?: VoicePersonaId }) => {
    setBusy(true);
    try {
      const resp = await fetch('/api/profile/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const json = await resp.json();
      if (resp.ok) onRefreshState(json);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {feedback && (
        <div
          className={`rounded-2xl px-4 py-3 text-sm border ${
            feedback.type === 'ok'
              ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
              : 'bg-red-950/60 border-red-500/50 text-red-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Membership Status Card */}
      <div className="rounded-2xl bg-[#0B1226] border border-slate-700/60 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-amber-500/10 border border-amber-400/40 flex items-center justify-center shrink-0">
            <Crown className="w-5 h-5 text-amber-300" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">
              {data.membership.status === 'active'
                ? 'AUREX Black Membership Active'
                : data.membership.status === 'cancelled'
                ? 'AUREX Black (Auto-Renew Cancelled)'
                : 'AUREX Standard Tier'}
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {data.membership.expiresAt
                ? `Valid until ${new Date(data.membership.expiresAt).toLocaleDateString()} · Auto-renew: ${
                    data.membership.autoRenew ? 'On' : 'Off'
                  }`
                : 'Upgrade with verified sandbox checkout to unlock all luxury themes and neural voice styles.'}
            </p>
          </div>
        </div>

        {data.membership.status === 'active' && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleCancelMembership()}
            className="px-4 py-2.5 rounded-xl border border-red-500/50 text-red-300 hover:bg-red-500/10 text-xs font-semibold shrink-0 min-h-[44px]"
          >
            Cancel Renewal
          </button>
        )}
      </div>

      {/* Subscription Plans */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-[#0B1226] border border-slate-700/60 p-5 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <div className="flex items-baseline justify-between">
              <h3 className="text-base font-bold text-white">AUREX Black Monthly</h3>
              <p className="text-2xl font-bold text-sky-300 font-mono-num">₹199 / mo</p>
            </div>
            <ul className="space-y-2 text-xs text-slate-300">
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-sky-400 shrink-0" />
                <span>Priority Gemini 4 Hydrogen responses in 17 Indian languages</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-sky-400 shrink-0" />
                <span>All 3 Neural Core themes & custom voice personas</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-sky-400 shrink-0" />
                <span>Cancel renewal anytime with instant billing ledger</span>
              </li>
            </ul>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleStartOrder('aurex_black_monthly')}
            className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold min-h-[44px]"
          >
            Subscribe Monthly (Sandbox)
          </button>
        </div>

        <div className="rounded-2xl bg-[#0B1226] border border-sky-500/50 p-5 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <div className="flex items-baseline justify-between">
              <h3 className="text-base font-bold text-white">AUREX Black Annual</h3>
              <p className="text-2xl font-bold text-amber-300 font-mono-num">₹1,799 / yr</p>
            </div>
            <ul className="space-y-2 text-xs text-slate-300">
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-amber-300 shrink-0" />
                <span>Save 25% compared to monthly billing</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-amber-300 shrink-0" />
                <span>HMAC-verified server-side activation & billing receipt</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-amber-300 shrink-0" />
                <span>Full access to Royal Violet & Icy Platinum Neural Core themes</span>
              </li>
            </ul>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleStartOrder('aurex_black_annual')}
            className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold min-h-[44px]"
          >
            Subscribe Annual (Sandbox)
          </button>
        </div>
      </div>

      {/* Luxury Theme & Voice Persona Customization */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-[#0B1226] border border-slate-700/60 p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Palette className="w-4.5 h-4.5 text-sky-400" />
            <h3 className="text-base font-semibold text-white">Neural Core Theme</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {[
              { id: 'midnight-electric' as const, label: 'Midnight Electric' },
              { id: 'icy-platinum' as const, label: 'Icy Platinum' },
              { id: 'royal-violet' as const, label: 'Royal Violet' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => void updateCustomization({ themeId: t.id })}
                className={`py-3 px-3 rounded-xl border text-xs font-semibold min-h-[44px] ${
                  data.profile.themeId === t.id
                    ? 'bg-sky-600/25 border-sky-400 text-white'
                    : 'bg-[#0F1832] border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-[#0B1226] border border-slate-700/60 p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Volume2 className="w-4.5 h-4.5 text-sky-400" />
            <h3 className="text-base font-semibold text-white">Assistant Voice Persona</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {[
              { id: 'aurex-nova' as const, label: 'AUREX Nova' },
              { id: 'aurex-baritone' as const, label: 'AUREX Baritone' },
              { id: 'aurex-clear' as const, label: 'AUREX Clear' },
            ].map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => void updateCustomization({ voicePersona: v.id })}
                className={`py-3 px-3 rounded-xl border text-xs font-semibold min-h-[44px] ${
                  data.profile.voicePersona === v.id
                    ? 'bg-sky-600/25 border-sky-400 text-white'
                    : 'bg-[#0F1832] border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Membership Billing History */}
      <section className="rounded-2xl bg-[#0B1226] border border-slate-700/60 p-5 space-y-3">
        <h3 className="text-base font-semibold text-white">Membership Billing History</h3>
        {data.membershipHistory.length === 0 ? (
          <p className="text-xs text-slate-500 py-3">No membership orders created yet.</p>
        ) : (
          <div className="divide-y divide-slate-800">
            {data.membershipHistory.map((ord) => (
              <div key={ord.orderId} className="py-3 flex items-center justify-between gap-3 text-xs">
                <div>
                  <p className="text-white font-semibold">
                    {ord.orderId} · {ord.planId === 'aurex_black_annual' ? 'Annual' : 'Monthly'}
                  </p>
                  <p className="text-slate-400 mt-0.5">
                    {ord.paymentMethod} · {ord.status.toUpperCase()}
                  </p>
                </div>
                <span className="font-mono-num font-bold text-sky-300">₹{ord.amountInr}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Sandbox Checkout Verification Modal */}
      {pendingOrder && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#090F22] border border-slate-700 p-6 space-y-4">
            <div className="flex items-center gap-2 text-sky-300">
              <ShieldCheck className="w-5 h-5" />
              <h3 className="text-base font-bold text-white">Server-Side Payment Verification</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Order <span className="font-mono-num text-white">{pendingOrder.orderId}</span> created for{' '}
              <span className="font-mono-num text-sky-300">₹{pendingOrder.amountInr}</span> in Sandbox Mode. Premium unlocks only if the HMAC-SHA256 signature passes verification on the backend.
            </p>
            <div className="flex flex-col gap-2.5 pt-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleVerifyOrder(false)}
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold min-h-[44px]"
              >
                Complete Verified Sandbox Payment
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleVerifyOrder(true)}
                className="w-full py-3 rounded-xl border border-amber-500/60 text-amber-300 hover:bg-amber-500/10 text-xs font-semibold min-h-[44px]"
              >
                Test Tampered Signature Rejection
              </button>
              <button
                type="button"
                onClick={() => setPendingOrder(null)}
                className="w-full py-2.5 rounded-xl text-slate-400 hover:text-white text-xs font-medium inline-flex items-center justify-center gap-1"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
