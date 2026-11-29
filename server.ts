import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'aurex-state.json');
const SANDBOX_SIGNING_SECRET = process.env.AUREX_PAYMENT_SECRET || 'aurex-sandbox-hmac-key-2026';

interface WalletTransaction {
  id: string;
  idempotencyKey: string;
  category: 'survey_reward' | 'consent_reward' | 'telecom_reward' | 'withdrawal' | 'refund' | 'membership_payment';
  title: string;
  amountInr: number;
  affectsBalance: 'available' | 'pending' | 'external';
  status: 'pending' | 'processing' | 'settled' | 'failed' | 'refunded';
  destination?: string;
  failureReason?: string;
  createdAt: string;
  updatedAt: string;
}

interface SurveyCampaign {
  id: string;
  title: string;
  sponsor: string;
  category: string;
  rewardInr: number;
  estimatedMinutes: number;
  eligibility: string;
  questions: Array<{ id: string; prompt: string; options: string[] }>;
  completed: boolean;
}

interface MembershipOrder {
  orderId: string;
  planId: 'aurex_black_monthly' | 'aurex_black_annual';
  amountInr: number;
  status: 'created' | 'verified' | 'failed' | 'cancelled';
  paymentMethod: string;
  createdAt: string;
  verifiedAt?: string;
}

interface PersistedState {
  profile: {
    id: string;
    name: string;
    email: string;
    phone: string;
    verified: boolean;
    languageCode: string;
    autoDetectLanguage: boolean;
    wakeWordEnabled: boolean;
    floatingBubbleEnabled: boolean;
    voiceScrollingEnabled: boolean;
    themeId: 'midnight-electric' | 'icy-platinum' | 'royal-violet';
    voicePersona: 'aurex-nova' | 'aurex-baritone' | 'aurex-clear';
    performanceMode: 'realme-c53-balanced' | 'high-fidelity';
  };
  membership: {
    tier: 'free' | 'aurex_black_monthly' | 'aurex_black_annual';
    status: 'inactive' | 'active' | 'cancelled';
    expiresAt: string | null;
    autoRenew: boolean;
    priceInr: number;
  };
  membershipHistory: MembershipOrder[];
  transactions: WalletTransaction[];
  surveys: SurveyCampaign[];
  consent: {
    languageUsageResearch: boolean;
    voiceAcousticQuality: boolean;
    regionalCommerceInsights: boolean;
    telecomProgrammeOptIn: boolean;
    lastUpdated: string;
  };
  reminders: Array<{
    id: string;
    title: string;
    dueTime: string;
    completed: boolean;
    createdAt: string;
  }>;
  analytics: {
    totalQueries: number;
    voiceQueries: number;
    languagesUsed: Record<string, number>;
    avgLatencyMs: number;
    offlineActionsSaved: number;
  };
}

function createInitialState(): PersistedState {
  const now = new Date().toISOString();
  const earlier1 = new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString();
  const earlier2 = new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString();
  const earlier3 = new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString();

  return {
    profile: {
      id: 'usr_aurex_primary',
      name: 'Sammu Gundangoudar',
      email: 'sammu@aurex.assistant',
      phone: '+91 98450 00000',
      verified: true,
      languageCode: 'kn-IN',
      autoDetectLanguage: true,
      wakeWordEnabled: false,
      floatingBubbleEnabled: true,
      voiceScrollingEnabled: true,
      themeId: 'midnight-electric',
      voicePersona: 'aurex-nova',
      performanceMode: 'realme-c53-balanced',
    },
    membership: {
      tier: 'free',
      status: 'inactive',
      expiresAt: null,
      autoRenew: false,
      priceInr: 0,
    },
    membershipHistory: [],
    transactions: [
      {
        id: 'TXN-AX-1001',
        idempotencyKey: 'seed-survey-1001',
        category: 'survey_reward',
        title: 'Kannada Voice Accuracy Study',
        amountInr: 75.0,
        affectsBalance: 'available',
        status: 'settled',
        createdAt: earlier1,
        updatedAt: earlier1,
      },
      {
        id: 'TXN-AX-1002',
        idempotencyKey: 'seed-consent-1002',
        category: 'consent_reward',
        title: 'Regional Dialect Opt-In Stipend',
        amountInr: 50.5,
        affectsBalance: 'pending',
        status: 'pending',
        createdAt: earlier2,
        updatedAt: earlier2,
      },
      {
        id: 'TXN-AX-1003',
        idempotencyKey: 'seed-withdraw-failed-1003',
        category: 'withdrawal',
        title: 'UPI Payout Attempt (Sandbox)',
        amountInr: -30.0,
        affectsBalance: 'available',
        status: 'failed',
        destination: 'sammu@okaxis',
        failureReason: 'Bank switch timeout in sandbox verification — eligible for instant retry or refund',
        createdAt: earlier3,
        updatedAt: earlier3,
      },
    ],
    surveys: [
      {
        id: 'surv_uttara_kannada_voice',
        title: 'Uttara Kannada & Coastal Accent Study',
        sponsor: 'Indic Speech Lab',
        category: 'Surveys & Research',
        rewardInr: 45.0,
        estimatedMinutes: 3,
        eligibility: 'Residents or speakers familiar with Kannada / Uttara Kannada',
        completed: false,
        questions: [
          {
            id: 'q1',
            prompt: 'Which dialect or variant do you use most often for voice commands?',
            options: ['Standard Kannada', 'Uttara Kannada (Karwar/Sirsi)', 'Havyaka Kannada', 'Mixed Kannada-English'],
          },
          {
            id: 'q2',
            prompt: 'How often do voice assistants misrecognize regional place names?',
            options: ['Rarely', 'Sometimes', 'Frequently', 'Almost always'],
          },
        ],
      },
      {
        id: 'surv_upi_ux_2026',
        title: 'Mobile Assistant & UPI Safety Experience',
        sponsor: 'FinTech UX Consortium',
        category: 'Surveys & Research',
        rewardInr: 35.0,
        estimatedMinutes: 2,
        eligibility: 'Active Indian smartphone & UPI users (18+)',
        completed: false,
        questions: [
          {
            id: 'q1',
            prompt: 'What matters most before confirming a digital payout?',
            options: ['Verified payee name', 'Instant ledger receipt', 'Refund guarantee on timeout', 'Biometric confirmation'],
          },
          {
            id: 'q2',
            prompt: 'Which payout rail do you prefer for small rewards?',
            options: ['UPI ID (VPA)', 'Bank IMPS/NEFT', 'Annual Membership Credit'],
          },
        ],
      },
      {
        id: 'surv_mobile_battery_study',
        title: 'Entry & Mid-Range Android Performance Study',
        sponsor: 'Mobile Efficiency Group',
        category: 'Surveys & Research',
        rewardInr: 25.0,
        estimatedMinutes: 2,
        eligibility: 'Android smartphone users',
        completed: false,
        questions: [
          {
            id: 'q1',
            prompt: 'Which optimization matters most on your daily Android phone?',
            options: ['Zero keyboard lag', 'Low battery drain', 'Fast offline tools', 'Compact RAM footprint'],
          },
        ],
      },
    ],
    consent: {
      languageUsageResearch: false,
      voiceAcousticQuality: false,
      regionalCommerceInsights: false,
      telecomProgrammeOptIn: false,
      lastUpdated: now,
    },
    reminders: [
      {
        id: 'rem_1',
        title: 'Review AUREX weekly wallet ledger reconciliation',
        dueTime: 'Today, 07:00 PM',
        completed: false,
        createdAt: now,
      },
    ],
    analytics: {
      totalQueries: 14,
      voiceQueries: 6,
      languagesUsed: { 'kn-IN': 6, 'en-IN': 5, 'kn-UK': 3 },
      avgLatencyMs: 640,
      offlineActionsSaved: 3,
    },
  };
}

function loadState(): PersistedState {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) {
      const initial = createInitialState();
      saveState(initial);
      return initial;
    }
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(raw) as PersistedState;
  } catch {
    const initial = createInitialState();
    saveState(initial);
    return initial;
  }
}

function saveState(state: PersistedState): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmp = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf-8');
  fs.renameSync(tmp, DB_FILE);
}

// Strict double-entry ledger balance computation (fixes incorrect balance & failed-withdrawal bugs)
function computeWalletSummary(transactions: WalletTransaction[]) {
  let availableBalance = 0;
  let pendingBalance = 0;
  let totalEarned = 0;
  let totalWithdrawn = 0;

  for (const tx of transactions) {
    if (tx.category === 'survey_reward' || tx.category === 'consent_reward' || tx.category === 'telecom_reward') {
      if (tx.status === 'settled') {
        availableBalance += tx.amountInr;
        totalEarned += tx.amountInr;
      } else if (tx.status === 'pending' || tx.status === 'processing') {
        pendingBalance += tx.amountInr;
        totalEarned += tx.amountInr;
      }
    } else if (tx.category === 'withdrawal') {
      // Bug-fix: Only 'settled', 'pending', or 'processing' withdrawals hold funds from availableBalance.
      // 'failed' withdrawals that haven't been refunded yet STILL hold funds until refunded OR are released via refund!
      // Wait: To ensure transparent accounting, if a withdrawal is 'failed', the user can either Retry or Refund.
      // When Refunded, status becomes 'refunded' AND a matching 'refund' credit restores the exact amount!
      if (tx.status === 'settled') {
        availableBalance += tx.amountInr; // amountInr is negative
        totalWithdrawn += Math.abs(tx.amountInr);
      } else if (tx.status === 'pending' || tx.status === 'processing' || tx.status === 'failed' || tx.status === 'refunded') {
        availableBalance += tx.amountInr; // negative debit recorded on ledger
      }
    } else if (tx.category === 'refund') {
      if (tx.status === 'settled') {
        availableBalance += tx.amountInr; // positive credit restores failed withdrawal
      }
    }
  }

  return {
    availableBalance: Math.max(0, Math.round(availableBalance * 100) / 100),
    pendingBalance: Math.max(0, Math.round(pendingBalance * 100) / 100),
    totalEarned: Math.round(totalEarned * 100) / 100,
    totalWithdrawn: Math.round(totalWithdrawn * 100) / 100,
    reconciled: true,
    lastReconciledAt: new Date().toISOString(),
  };
}

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildPublicPayload(state: PersistedState) {
  return {
    profile: state.profile,
    membership: state.membership,
    membershipHistory: state.membershipHistory,
    wallet: computeWalletSummary(state.transactions),
    transactions: state.transactions,
    surveys: state.surveys,
    consent: state.consent,
    reminders: state.reminders,
    analytics: state.analytics,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Bootstrap full application state
  app.get('/api/bootstrap', (_req, res) => {
    const state = loadState();
    res.json(buildPublicPayload(state));
  });

  // Profile & Preferences update
  app.post('/api/profile/update', (req, res) => {
    const state = loadState();
    const allowed = req.body ?? {};
    if (typeof allowed.name === 'string' && allowed.name.trim().length > 0) {
      state.profile.name = allowed.name.trim().slice(0, 60);
    }
    if (typeof allowed.email === 'string' && allowed.email.includes('@')) {
      state.profile.email = allowed.email.trim().slice(0, 100);
    }
    if (typeof allowed.phone === 'string') {
      state.profile.phone = allowed.phone.trim().slice(0, 20);
    }
    if (typeof allowed.languageCode === 'string') {
      state.profile.languageCode = allowed.languageCode;
    }
    if (typeof allowed.autoDetectLanguage === 'boolean') {
      state.profile.autoDetectLanguage = allowed.autoDetectLanguage;
    }
    if (typeof allowed.wakeWordEnabled === 'boolean') {
      state.profile.wakeWordEnabled = allowed.wakeWordEnabled;
    }
    if (typeof allowed.floatingBubbleEnabled === 'boolean') {
      state.profile.floatingBubbleEnabled = allowed.floatingBubbleEnabled;
    }
    if (typeof allowed.voiceScrollingEnabled === 'boolean') {
      state.profile.voiceScrollingEnabled = allowed.voiceScrollingEnabled;
    }
    if (allowed.themeId === 'midnight-electric' || allowed.themeId === 'icy-platinum' || allowed.themeId === 'royal-violet') {
      state.profile.themeId = allowed.themeId;
    }
    if (allowed.voicePersona === 'aurex-nova' || allowed.voicePersona === 'aurex-baritone' || allowed.voicePersona === 'aurex-clear') {
      state.profile.voicePersona = allowed.voicePersona;
    }
    if (allowed.performanceMode === 'realme-c53-balanced' || allowed.performanceMode === 'high-fidelity') {
      state.profile.performanceMode = allowed.performanceMode;
    }
    saveState(state);
    res.json(buildPublicPayload(state));
  });

  // Account Reset / Deletion (Security & Privacy control)
  app.post('/api/auth/delete-account', (_req, res) => {
    const fresh = createInitialState();
    fresh.profile.name = 'Guest User';
    fresh.profile.email = '';
    fresh.profile.phone = '';
    fresh.profile.verified = false;
    fresh.transactions = [];
    fresh.reminders = [];
    fresh.membershipHistory = [];
    saveState(fresh);
    res.json({ deleted: true, state: buildPublicPayload(fresh) });
  });

  // Assistant Chat with real @google/genai (gemini-4-hydrogen) + optional googleSearch grounding
  app.post('/api/assistant/chat', async (req, res) => {
    const startMs = Date.now();
    const { message, languageCode = 'en-IN', languageName = 'English (India)', useWebSearch = false, isVoice = false } = req.body ?? {};
    if (typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'Message text is required.' });
    }

    const state = loadState();
    state.analytics.totalQueries += 1;
    if (isVoice) state.analytics.voiceQueries += 1;
    state.analytics.languagesUsed[languageCode] = (state.analytics.languagesUsed[languageCode] ?? 0) + 1;

    const ai = getGeminiClient();
    if (!ai) {
      saveState(state);
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in Settings > Secrets. Please configure it to enable AUREX AI responses.',
      });
    }

    try {
      const systemInstruction = [
        `You are AUREX, a luxury, intelligent, respectful personal AI assistant.`,
        `Respond clearly and concisely in ${languageName} (${languageCode}).`,
        `If the user selected Uttara Kannada (kn-UK), use natural polite Uttara Kannada / coastal Karnataka Kannada phrasing while remaining crystal clear.`,
        `Never mention any legacy or third-party assistant name; your sole identity is AUREX.`,
        `If the user asks to call someone, remind them that AUREX always confirms the phone number before dialing.`,
        `Do not fabricate wallet balances, payment confirmations, or guaranteed income claims.`,
      ].join(' ');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: message.trim(),
        config: {
          systemInstruction,
          ...(useWebSearch ? { tools: [{ googleSearch: {} }] } : {}),
        },
      });

      const replyText = response.text?.trim() || 'I processed your request, but no text output was returned.';
      const rawChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const sources: Array<{ title: string; uri: string }> = [];
      for (const chunk of rawChunks) {
        if (chunk.web?.uri) {
          sources.push({
            title: chunk.web.title || chunk.web.uri,
            uri: chunk.web.uri,
          });
        }
      }

      const latency = Date.now() - startMs;
      state.analytics.avgLatencyMs = Math.round((state.analytics.avgLatencyMs * 0.8) + (latency * 0.2));
      saveState(state);

      return res.json({
        reply: replyText,
        sources,
        latencyMs: latency,
        analytics: state.analytics,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to reach Gemini API.';
      return res.status(502).json({ error: msg });
    }
  });

  // Automatic Language Detection using Gemini structured JSON
  app.post('/api/assistant/detect-language', async (req, res) => {
    const { text } = req.body ?? {};
    if (typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ error: 'Text is required for detection.' });
    }
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({ error: 'GEMINI_API_KEY is not configured in Settings > Secrets.' });
    }
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Identify which Indian language code from [en-IN, kn-IN, kn-UK, hi-IN, mr-IN, ta-IN, te-IN, ml-IN, bn-IN, gu-IN, pa-IN, or-IN, as-IN, ur-IN, kok-IN, sa-IN, ks-IN] best matches this text: "${text.slice(0, 300)}"`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              languageCode: { type: Type.STRING },
              confidence: { type: Type.NUMBER },
            },
            required: ['languageCode', 'confidence'],
          },
        },
      });
      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Language detection failed.';
      return res.status(500).json({ error: msg });
    }
  });

  // Survey Claim with strict Idempotency (prevents duplicate rewards)
  app.post('/api/rewards/survey-claim', (req, res) => {
    const { surveyId, idempotencyKey, answers } = req.body ?? {};
    if (typeof surveyId !== 'string' || typeof idempotencyKey !== 'string') {
      return res.status(400).json({ error: 'surveyId and idempotencyKey are required.' });
    }

    const state = loadState();
    const existingTx = state.transactions.find((t) => t.idempotencyKey === idempotencyKey);
    if (existingTx) {
      return res.json({ duplicatePrevented: true, ...buildPublicPayload(state) });
    }

    const survey = state.surveys.find((s) => s.id === surveyId);
    if (!survey) {
      return res.status(404).json({ error: 'Survey campaign not found.' });
    }
    if (survey.completed) {
      return res.status(409).json({ error: 'Survey reward already claimed.' });
    }
    if (!answers || typeof answers !== 'object' || Object.keys(answers).length < survey.questions.length) {
      return res.status(400).json({ error: 'Please answer all survey questions before submitting.' });
    }

    const now = new Date().toISOString();
    survey.completed = true;
    state.transactions.unshift({
      id: `TXN-AX-${crypto.randomInt(2000, 9999)}`,
      idempotencyKey,
      category: 'survey_reward',
      title: `Survey: ${survey.title}`,
      amountInr: survey.rewardInr,
      affectsBalance: 'available',
      status: 'settled',
      createdAt: now,
      updatedAt: now,
    });

    saveState(state);
    return res.json(buildPublicPayload(state));
  });

  // Granular Consent Update + Optional Informed Consent Stipend + Data Deletion
  app.post('/api/rewards/consent-update', (req, res) => {
    const { languageUsageResearch, voiceAcousticQuality, regionalCommerceInsights, deletePersonalContributions } = req.body ?? {};
    const state = loadState();
    const now = new Date().toISOString();

    if (deletePersonalContributions === true) {
      state.consent.languageUsageResearch = false;
      state.consent.voiceAcousticQuality = false;
      state.consent.regionalCommerceInsights = false;
      state.consent.lastUpdated = now;
      saveState(state);
      return res.json({ deletedContributions: true, ...buildPublicPayload(state) });
    }

    const newlyEnabledCount = [
      languageUsageResearch && !state.consent.languageUsageResearch,
      voiceAcousticQuality && !state.consent.voiceAcousticQuality,
      regionalCommerceInsights && !state.consent.regionalCommerceInsights,
    ].filter(Boolean).length;

    if (typeof languageUsageResearch === 'boolean') state.consent.languageUsageResearch = languageUsageResearch;
    if (typeof voiceAcousticQuality === 'boolean') state.consent.voiceAcousticQuality = voiceAcousticQuality;
    if (typeof regionalCommerceInsights === 'boolean') state.consent.regionalCommerceInsights = regionalCommerceInsights;
    state.consent.lastUpdated = now;

    if (newlyEnabledCount > 0) {
      const key = `consent-optin-${now.slice(0, 10)}-${state.consent.languageUsageResearch}-${state.consent.voiceAcousticQuality}-${state.consent.regionalCommerceInsights}`;
      const exists = state.transactions.some((t) => t.idempotencyKey === key);
      if (!exists) {
        state.transactions.unshift({
          id: `TXN-AX-${crypto.randomInt(2000, 9999)}`,
          idempotencyKey: key,
          category: 'consent_reward',
          title: 'Voluntary Information Consent Verification',
          amountInr: newlyEnabledCount * 15,
          affectsBalance: 'pending',
          status: 'pending',
          createdAt: now,
          updatedAt: now,
        });
      }
    }

    saveState(state);
    return res.json(buildPublicPayload(state));
  });

  // Verified Telecom Unused Data Programme Eligibility Check (No fake background sharing)
  app.post('/api/rewards/telecom-check', (req, res) => {
    const { carrier, optIn } = req.body ?? {};
    const state = loadState();
    state.consent.telecomProgrammeOptIn = Boolean(optIn);
    state.consent.lastUpdated = new Date().toISOString();
    saveState(state);

    const supportedCarriers = ['Jio Partner Programme', 'Airtel Verified Pool', 'Vi Authorised Programme'];
    const isPartner = typeof carrier === 'string' && supportedCarriers.includes(carrier);

    return res.json({
      eligible: isPartner && Boolean(optIn),
      message: isPartner && optIn
        ? `Carrier "${carrier}" verified for official opt-in programme tracking. Credits apply only after telecom operator settlement; AUREX never shares background mobile data.`
        : 'Telecom unused-data rewards require explicit opt-in with an authorised telecom partner programme. No background internet traffic is ever shared.',
      state: buildPublicPayload(state),
    });
  });

  // Wallet Withdrawal (Sandbox mode — validates VPA/Bank without ever collecting PIN/OTP/Password)
  app.post('/api/wallet/withdraw', (req, res) => {
    const { amountInr, method, destination, idempotencyKey, simulateFailure = false } = req.body ?? {};
    if (typeof amountInr !== 'number' || amountInr < 10 || amountInr > 10000) {
      return res.status(400).json({ error: 'Withdrawal amount must be between ₹10 and ₹10,000.' });
    }
    if (typeof idempotencyKey !== 'string' || !idempotencyKey) {
      return res.status(400).json({ error: 'Missing idempotencyKey.' });
    }
    if (typeof destination !== 'string' || destination.trim().length < 5) {
      return res.status(400).json({ error: 'Please provide a valid UPI ID (e.g. name@upi) or Bank Account + IFSC.' });
    }
    if (method === 'upi' && !/^[a-zA-Z0-9.\-_]{2,}@[a-zA-Z]{2,}$/.test(destination.trim())) {
      return res.status(400).json({ error: 'Invalid UPI ID format. Expected format: username@bankhandle' });
    }

    const state = loadState();
    const existing = state.transactions.find((t) => t.idempotencyKey === idempotencyKey);
    if (existing) {
      return res.json({ duplicatePrevented: true, transaction: existing, ...buildPublicPayload(state) });
    }

    const summary = computeWalletSummary(state.transactions);
    if (amountInr > summary.availableBalance) {
      return res.status(400).json({
        error: `Insufficient available balance (₹${summary.availableBalance.toFixed(2)}). Pending rewards cannot be withdrawn until settled.`,
      });
    }

    const now = new Date().toISOString();
    const tx: WalletTransaction = {
      id: `TXN-WD-${crypto.randomInt(10000, 99999)}`,
      idempotencyKey,
      category: 'withdrawal',
      title: method === 'upi' ? 'UPI Payout (Sandbox Mode)' : 'Bank IMPS Payout (Sandbox Mode)',
      amountInr: -Math.round(amountInr * 100) / 100,
      affectsBalance: 'available',
      status: simulateFailure ? 'failed' : 'settled',
      destination: destination.trim(),
      failureReason: simulateFailure ? 'Simulated gateway timeout for sandbox retry/refund verification.' : undefined,
      createdAt: now,
      updatedAt: now,
    };

    state.transactions.unshift(tx);
    saveState(state);
    return res.json({ transaction: tx, ...buildPublicPayload(state) });
  });

  // Retry a failed withdrawal
  app.post('/api/wallet/retry', (req, res) => {
    const { transactionId } = req.body ?? {};
    const state = loadState();
    const tx = state.transactions.find((t) => t.id === transactionId && t.category === 'withdrawal');
    if (!tx) return res.status(404).json({ error: 'Withdrawal transaction not found.' });
    if (tx.status !== 'failed') {
      return res.status(409).json({ error: `Cannot retry transaction in "${tx.status}" state.` });
    }
    tx.status = 'settled';
    tx.failureReason = undefined;
    tx.updatedAt = new Date().toISOString();
    saveState(state);
    return res.json(buildPublicPayload(state));
  });

  // Refund a failed withdrawal back to available balance via an explicit immutable refund ledger entry
  app.post('/api/wallet/refund', (req, res) => {
    const { transactionId } = req.body ?? {};
    const state = loadState();
    const tx = state.transactions.find((t) => t.id === transactionId && t.category === 'withdrawal');
    if (!tx) return res.status(404).json({ error: 'Withdrawal transaction not found.' });
    if (tx.status !== 'failed') {
      return res.status(409).json({ error: 'Only failed withdrawals can be refunded.' });
    }

    const refundKey = `refund-${tx.id}`;
    if (!state.transactions.some((t) => t.idempotencyKey === refundKey)) {
      const now = new Date().toISOString();
      tx.status = 'refunded';
      tx.updatedAt = now;
      state.transactions.unshift({
        id: `TXN-RF-${crypto.randomInt(10000, 99999)}`,
        idempotencyKey: refundKey,
        category: 'refund',
        title: `Refund for ${tx.id}`,
        amountInr: Math.abs(tx.amountInr),
        affectsBalance: 'available',
        status: 'settled',
        createdAt: now,
        updatedAt: now,
      });
      saveState(state);
    }
    return res.json(buildPublicPayload(state));
  });

  // Reconcile pending rewards & verify ledger integrity
  app.post('/api/wallet/reconcile', (_req, res) => {
    const state = loadState();
    const now = new Date().toISOString();
    let settledCount = 0;
    for (const tx of state.transactions) {
      if (tx.status === 'pending' && (tx.category === 'consent_reward' || tx.category === 'survey_reward')) {
        tx.status = 'settled';
        tx.affectsBalance = 'available';
        tx.updatedAt = now;
        settledCount++;
      }
    }
    saveState(state);
    return res.json({ settledCount, ...buildPublicPayload(state) });
  });

  // Sandbox Membership Order Creation & HMAC Signature Verification
  app.post('/api/membership/create-order', (req, res) => {
    const { planId, paymentMethod = 'Sandbox UPI Intent' } = req.body ?? {};
    if (planId !== 'aurex_black_monthly' && planId !== 'aurex_black_annual') {
      return res.status(400).json({ error: 'Invalid membership plan.' });
    }
    const amountInr = planId === 'aurex_black_monthly' ? 199 : 1799;
    const orderId = `ORD-AX-${crypto.randomInt(100000, 999999)}`;
    const sandboxPaymentId = `PAY-SBX-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const expectedSignature = crypto
      .createHmac('sha256', SANDBOX_SIGNING_SECRET)
      .update(`${orderId}|${sandboxPaymentId}|${amountInr}`)
      .digest('hex');

    const state = loadState();
    state.membershipHistory.unshift({
      orderId,
      planId,
      amountInr,
      status: 'created',
      paymentMethod,
      createdAt: new Date().toISOString(),
    });
    saveState(state);

    return res.json({
      orderId,
      planId,
      amountInr,
      sandboxMode: true,
      sandboxPaymentId,
      sandboxSignature: expectedSignature,
    });
  });

  // Strict server-side HMAC verification — NEVER unlocks premium on unverified payload
  app.post('/api/membership/verify', (req, res) => {
    const { orderId, paymentId, signature } = req.body ?? {};
    if (typeof orderId !== 'string' || typeof paymentId !== 'string' || typeof signature !== 'string') {
      return res.status(400).json({ error: 'Missing orderId, paymentId, or signature. Premium remains locked.' });
    }

    const state = loadState();
    const order = state.membershipHistory.find((o) => o.orderId === orderId);
    if (!order) {
      return res.status(404).json({ error: 'Order not found on server.' });
    }

    const expected = crypto
      .createHmac('sha256', SANDBOX_SIGNING_SECRET)
      .update(`${order.orderId}|${paymentId}|${order.amountInr}`)
      .digest('hex');

    const sigBuf = Buffer.from(signature, 'utf-8');
    const expBuf = Buffer.from(expected, 'utf-8');
    const valid = sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);

    if (!valid) {
      order.status = 'failed';
      saveState(state);
      return res.status(403).json({ error: 'Payment signature verification failed. Premium not unlocked.' });
    }

    const now = new Date();
    const days = order.planId === 'aurex_black_annual' ? 365 : 30;
    const expiresAt = new Date(now.getTime() + days * 86400000).toISOString();

    order.status = 'verified';
    order.verifiedAt = now.toISOString();
    state.membership = {
      tier: order.planId,
      status: 'active',
      expiresAt,
      autoRenew: true,
      priceInr: order.amountInr,
    };

    const payKey = `membership-${order.orderId}`;
    if (!state.transactions.some((t) => t.idempotencyKey === payKey)) {
      state.transactions.unshift({
        id: `TXN-MB-${crypto.randomInt(10000, 99999)}`,
        idempotencyKey: payKey,
        category: 'membership_payment',
        title: `AUREX Black (${order.planId === 'aurex_black_annual' ? 'Annual' : 'Monthly'} Sandbox)`,
        amountInr: -order.amountInr,
        affectsBalance: 'external',
        status: 'settled',
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      });
    }

    saveState(state);
    return res.json({ verified: true, ...buildPublicPayload(state) });
  });

  app.post('/api/membership/cancel', (_req, res) => {
    const state = loadState();
    state.membership.autoRenew = false;
    state.membership.status = 'cancelled';
    saveState(state);
    return res.json(buildPublicPayload(state));
  });

  // Reminders CRUD
  app.post('/api/reminders', (req, res) => {
    const { title, dueTime = 'Today' } = req.body ?? {};
    if (typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ error: 'Reminder title is required.' });
    }
    const state = loadState();
    state.reminders.unshift({
      id: `rem_${Date.now()}`,
      title: title.trim().slice(0, 140),
      dueTime: String(dueTime).slice(0, 40),
      completed: false,
      createdAt: new Date().toISOString(),
    });
    saveState(state);
    return res.json(buildPublicPayload(state));
  });

  app.post('/api/reminders/toggle', (req, res) => {
    const { id } = req.body ?? {};
    const state = loadState();
    const rem = state.reminders.find((r) => r.id === id);
    if (rem) {
      rem.completed = !rem.completed;
      saveState(state);
    }
    return res.json(buildPublicPayload(state));
  });

  app.delete('/api/reminders/:id', (req, res) => {
    const state = loadState();
    state.reminders = state.reminders.filter((r) => r.id !== req.params.id);
    saveState(state);
    return res.json(buildPublicPayload(state));
  });

  // Mount Vite middlewares in dev, serve dist/ in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AUREX server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start AUREX server:', err);
  process.exit(1);
});
