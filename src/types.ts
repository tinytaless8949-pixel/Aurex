export type NeuralCoreState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'error';

export type NavTab = 'home' | 'rewards' | 'analytics' | 'premium' | 'profile';

export type LuxuryThemeId = 'midnight-electric' | 'icy-platinum' | 'royal-violet';

export type VoicePersonaId = 'aurex-nova' | 'aurex-baritone' | 'aurex-clear';

export interface LanguageOption {
  code: string;
  voiceLocale: string;
  name: string;
  nativeName: string;
  regionNote: string;
  sampleGreeting: string;
  scriptFamily: string;
}

export interface UserProfile {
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
  themeId: LuxuryThemeId;
  voicePersona: VoicePersonaId;
  performanceMode: 'realme-c53-balanced' | 'high-fidelity';
}

export interface MembershipState {
  tier: 'free' | 'aurex_black_monthly' | 'aurex_black_annual';
  status: 'inactive' | 'active' | 'cancelled';
  expiresAt: string | null;
  autoRenew: boolean;
  priceInr: number;
}

export interface MembershipOrder {
  orderId: string;
  planId: 'aurex_black_monthly' | 'aurex_black_annual';
  amountInr: number;
  status: 'created' | 'verified' | 'failed' | 'cancelled';
  paymentMethod: string;
  createdAt: string;
  verifiedAt?: string;
}

export interface SurveyCampaign {
  id: string;
  title: string;
  sponsor: string;
  category: string;
  rewardInr: number;
  estimatedMinutes: number;
  eligibility: string;
  questions: Array<{
    id: string;
    prompt: string;
    options: string[];
  }>;
  completed: boolean;
}

export interface ConsentSettings {
  languageUsageResearch: boolean;
  voiceAcousticQuality: boolean;
  regionalCommerceInsights: boolean;
  telecomProgrammeOptIn: boolean;
  lastUpdated: string;
}

export type TransactionCategory =
  | 'survey_reward'
  | 'consent_reward'
  | 'telecom_reward'
  | 'withdrawal'
  | 'refund'
  | 'membership_payment';

export type TransactionStatus = 'pending' | 'processing' | 'settled' | 'failed' | 'refunded';

export interface WalletTransaction {
  id: string;
  idempotencyKey: string;
  category: TransactionCategory;
  title: string;
  amountInr: number; // positive credit, negative debit
  affectsBalance: 'available' | 'pending' | 'external';
  status: TransactionStatus;
  destination?: string;
  failureReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WalletSummary {
  availableBalance: number;
  pendingBalance: number;
  totalEarned: number;
  totalWithdrawn: number;
  reconciled: boolean;
  lastReconciledAt: string;
}

export interface ReminderItem {
  id: string;
  title: string;
  dueTime: string;
  completed: boolean;
  createdAt: string;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  languageCode: string;
  timestamp: string;
  sources?: Array<{ title: string; uri: string }>;
  action?: {
    type: 'open_app' | 'make_call' | 'set_reminder' | 'calculate' | 'scroll';
    label: string;
    target: string;
    confirmed?: boolean;
  };
}

export interface AppBootstrapState {
  profile: UserProfile;
  membership: MembershipState;
  membershipHistory: MembershipOrder[];
  wallet: WalletSummary;
  transactions: WalletTransaction[];
  surveys: SurveyCampaign[];
  consent: ConsentSettings;
  reminders: ReminderItem[];
  analytics: {
    totalQueries: number;
    voiceQueries: number;
    languagesUsed: Record<string, number>;
    avgLatencyMs: number;
    offlineActionsSaved: number;
  };
}
