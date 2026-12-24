import { z } from "zod";

export const emailSchema = z.string().email().max(254).transform((s) => s.toLowerCase().trim());

// Audit L-1: previous policy was min(6) — below NIST 800-63B baseline (8)
// and well below OWASP recommendation (12). For a financial app that
// holds trader PnL, the bar should be higher than chat-app territory.
//
// Split into two schemas so existing users (who may have created
// 6–11 char passwords before this change) can still log in. New
// signups and password-reset confirmations require min(12).
//
//   • passwordSchema       — login. Min 6 for legacy compat.
//   • signupPasswordSchema — new account + reset confirm. Min 12.
export const passwordSchema = z.string().min(6).max(72);
export const signupPasswordSchema = z
  .string()
  .min(12, "Use at least 12 characters")
  .max(72);

export const loginSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});
export type LoginInput = z.infer<typeof loginSchema>;

export const signupSchema = z.object({
  email: emailSchema,
  password: signupPasswordSchema,
  name: z.string().min(1).max(80).transform((s) => s.trim()),
  website: z.string().optional(),
  // Optional Turnstile token (web-app signup form). Audit L-2.
  // Validated against Cloudflare server-side via verifyTurnstile in the
  // signup action; absent in local dev (verifyTurnstile fails open when
  // TURNSTILE_SECRET_KEY is unset outside production).
  turnstile_token: z.string().max(4096).optional(),
  // Optional referral code. The profile referral codes are 12-char base64
  // slices of a UUID, so any allowed code matches /^[A-Za-z0-9+/]{1,32}$/.
  // Empty string normalizes to undefined.
  referred_by: z
    .string()
    .trim()
    .max(32)
    .regex(/^[A-Za-z0-9+/]*$/, "Invalid referral code")
    .optional()
    .transform((s) => (s && s.length > 0 ? s : undefined)),
});
export type SignupInput = z.infer<typeof signupSchema>;

// Audit N-H7: reset request now carries a Turnstile token so the action
// can apply server-side bot check + abuse_log rate limit before queueing
// a Supabase reset email. Closes the password-reset bombing vector.
export const resetRequestSchema = z.object({
  email: emailSchema,
  turnstile_token: z.string().max(4096).optional(),
});

export const newPasswordSchema = z
  .object({
    // Reset-confirm uses the stricter signup floor — there's no legacy
    // compat reason to allow a sub-12 password on a fresh credential.
    password: signupPasswordSchema,
    confirm: signupPasswordSchema,
  })
  .refine((v) => v.password === v.confirm, { message: "Passwords do not match", path: ["confirm"] });

export const tradeVisibility = z.enum(["private", "public", "exclude", "followers_only"]);
export const profileVisibility = z.enum(["private", "community", "public"]);
export const journalMode = z.enum(["manual", "automated"]);

// One username rule for onboarding AND the profile form. They used to differ
// (onboarding: hyphens only, profile: underscores only), so anyone who signed
// up with a hyphen could never save their profile again.
export const usernameSchema = z
  .string()
  .transform((s) => s.toLowerCase().trim())
  .pipe(
    z
      .string()
      .min(3, "Username must be at least 3 characters")
      .max(30, "Username must be 30 characters or fewer")
      .regex(/^[a-z0-9_-]+$/, "Username can only use letters, numbers, hyphens and underscores"),
  );

export const onboardingDisplayNameSchema = z
  .string()
  .min(1)
  .max(80)
  .transform((s) => s.trim());

export const balanceResetSchema = z.object({
  new_balance: z.number().finite().positive().max(10_000_000),
  reason: z.string().max(200).nullable().optional(),
});
export type BalanceResetInput = z.infer<typeof balanceResetSchema>;

export const challengeSchema = z.object({
  goal_type: z.string().min(1).max(40).transform((s) => s.trim()),
  goal_target: z.number().finite().positive(),
  start_date: z.string().date(),
  end_date: z.string().date(),
}).refine((v) => v.end_date >= v.start_date, {
  message: "End date must be on or after start date",
  path: ["end_date"],
});
export type ChallengeInput = z.infer<typeof challengeSchema>;

export const challengeStatus = z.enum(["active", "completed", "failed", "abandoned"]);
export const exchangeEnvironment = z.enum(["mainnet", "testnet"]);

export const connectBybitSchema = z.object({
  label: z.string().min(1).max(80).transform((s) => s.trim()),
  environment: exchangeEnvironment,
  apiKey: z.string().min(8).max(128).transform((s) => s.trim()),
  apiSecret: z.string().min(8).max(128).transform((s) => s.trim()),
});
export type ConnectBybitInput = z.infer<typeof connectBybitSchema>;

export const accountType = z.enum(["live", "demo", "prop_firm"]);

export const brokerAccountSchema = z.object({
  label: z.string().min(1).max(50).transform((s) => s.trim()),
  broker_slug: z.string().min(1).max(50).transform((s) => s.trim()),
  account_type: accountType,
  journal_mode: journalMode,
  account_number: z.string().max(60).optional().transform((s) => (s ? s.trim() : "")),
  readonly_password: z.string().max(200).optional().transform((s) => (s ? s.trim() : "")),
});
export type BrokerAccountInput = z.infer<typeof brokerAccountSchema>;

export const tradeSchema = z.object({
  pair: z.string().min(1).max(20),
  direction: z.enum(["BUY", "SELL"]),
  result: z.enum(["WIN", "LOSS", "BE"]),
  pnl: z.number().finite(),
  rr_ratio: z.number().finite().nullable().optional(),
  entry_price: z.number().finite().nullable().optional(),
  exit_price: z.number().finite().nullable().optional(),
  stop_loss: z.number().finite().nullable().optional(),
  take_profit: z.number().finite().nullable().optional(),
  lot_size: z.number().finite().nullable().optional(),
  balance_at_open: z
    .number()
    .finite()
    .positive("Enter a balance above 0, or leave it blank")
    .nullable()
    .optional(),
  session: z.string().max(40).nullable().optional(),
  emotions: z.string().max(40).nullable().optional(),
  strategy: z.string().max(80).nullable().optional(),
  setup_grade: z.string().max(4).nullable().optional(),
  tags: z.string().max(400).nullable().optional(),
  notes: z.string().max(4000).nullable().optional(),
  // C4b: public-facing trade rationale. Shown on public surfaces when the
  // trade is public; distinct from private notes (owner-only). Rides the
  // trade's own visibility — no separate gating on the thesis itself.
  trade_thesis: z.string().max(2000).nullable().optional(),
  visibility: tradeVisibility.default("private"),
});
export type TradeInput = z.infer<typeof tradeSchema>;
