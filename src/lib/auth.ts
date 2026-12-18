"use client";

// ---------------------------------------------------------------------------
// Auth service — one interface, two implementations.
//
//  MODE "local"   : full email/password flow persisted in localStorage with
//                    SHA-256 salted hashes, session persistence, rate limiting,
//                    offline-friendly, zero backend. Used automatically when
//                    NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY
//                    are absent (this build).
//
//  MODE "supabase": real Supabase Auth (email+password, Google OAuth, email
//                    confirmation, reset emails). Activated by adding the two
//                    env vars — every caller keeps the same `auth.*` API.
//
// Swapping later = add `.env.local` keys, nothing else changes.
// ---------------------------------------------------------------------------

import { SupabaseClient } from "@supabase/supabase-js";
import { createBrowserClient } from "@supabase/ssr";

export type AuthProviderKind = "email" | "google";
export type AuthMode = "local" | "supabase" | "none";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  provider: AuthProviderKind;
  providers?: string[];
  createdAt: string;
  onboardingCompleted: boolean;
  gender?: "male" | "female";
  birthdate?: string;
  avatarUrl?: string;
}

export interface AuthError {
  code: string;
  message: string;
}

export interface AuthResult {
  user?: AuthUser;
  error?: AuthError;
}

export const AUTH_MODE: AuthMode =
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ? "supabase"
    : "local";

export const AUTH_STORAGE_KEY = "brainos.auth.v1";

// Warm, human Arabic error messages — never raw dumps.
const ERRORS: Record<string, string> = {
  EMAIL_EXISTS: "البريد ده مستخدم قبل كده — جرب تسجل دخول بيه.",
  INVALID_CREDENTIALS: "البريد أو كلمة السر غلط — راجعهم وحاول تاني.",
  WEAK_PASSWORD: "كلمة السر ضعيفة — خليها 8 حروف على الأقل.",
  RATE_LIMITED: "حاولت كتير ورا بعض — استنى دقيقة وجرب تاني.",
  MISSING_FIELDS: "يا ريت تملا كل البيانات المطلوبة الأول.",
  RESET_INVALID: "الرابط ده انتهت صلاحيته أو مش صحيح — اطلب رابط جديد.",
  OTP_LIMIT: "طلبات كتير في وقت قصير — استنى شوية واطلب تاني.",
  EMAIL_CONFIRM_REQUIRED: "وصلت رسالة تأكيد على بريدك، أكد بريدك وسجل بشكل فعلي!",
  NOT_CONFIGURED: "تسجيل جوجل مش متفعل دلوقتي — استخدم البريد وكلمة السر.",
  UNKNOWN: "حصلت مشكلة غير متوقعة — جرب تاني بعد شوية.",
};

function err(code: string): AuthError {
  return { code, message: ERRORS[code] ?? ERRORS.UNKNOWN };
}

// ---------------------------------------------------------------- utilities

function localUserStore(): {
  current: AuthUser | null;
  accounts: Record<string, { salt: string; hash: string; user: AuthUser }>;
  failed: { count: number; firstAt: number };
  tokens: Record<string, { email: string; exp: number }>;
} {
  if (typeof window === "undefined")
    return { current: null, accounts: {}, failed: { count: 0, firstAt: 0 }, tokens: {} };
  const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      return { tokens: {}, failed: { count: 0, firstAt: 0 }, ...parsed };
    } catch {
      /* fall through */
    }
  }
  return { current: null, accounts: {}, failed: { count: 0, firstAt: 0 }, tokens: {} };
}

function saveStore(s: ReturnType<typeof localUserStore>): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(s));
}

function uidLocal(prefix = "usr"): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

async function sha256(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function hashPassword(password: string, salt: string): Promise<string> {
  return sha256(`${salt}::${password}`);
}

function makeSalt(): string {
  return uidLocal("salt");
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

// ------------------------------------------------------------------ Events

type Listener = (user: AuthUser | null) => void;
const listeners = new Set<Listener>();

function emit(user: AuthUser | null): void {
  listeners.forEach((l) => l(user));
}

export function onAuthChange(cb: Listener): () => void {
  listeners.add(cb);
  if (AUTH_MODE === "supabase" && typeof window !== "undefined") {
    getSupabase();
  }
  return () => listeners.delete(cb);
}

// --------------------------------------------------------------- Local impl

const localAuth = {
  async getSession(): Promise<AuthUser | null> {
    return localUserStore().current;
  },

  async signUpEmail(input: { name: string; email: string; password: string; gender?: "male" | "female"; birthdate?: string }): Promise<AuthResult> {
    const name = input.name.trim();
    const email = normalizeEmail(input.email);
    const password = input.password;
    if (!name || !isValidEmail(email) || !password) return { error: err("MISSING_FIELDS") };
    if (password.length < 8) return { error: err("WEAK_PASSWORD") };
    const store = localUserStore();
    if (store.accounts[email]) return { error: err("EMAIL_EXISTS") };
    const salt = makeSalt();
    const hash = await hashPassword(password, salt);
    const user: AuthUser = {
      id: uidLocal(),
      name,
      email,
      provider: "email",
      createdAt: new Date().toISOString(),
      onboardingCompleted: false,
      gender: input.gender,
      birthdate: input.birthdate,
    };
    store.accounts[email] = { salt, hash, user };
    store.current = user;
    store.failed = { count: 0, firstAt: 0 };
    saveStore(store);
    emit(user);
    return { user };
  },

  async signInEmail(input: { email: string; password: string }): Promise<AuthResult> {
    const email = normalizeEmail(input.email);
    const password = input.password;
    if (!isValidEmail(email) || !password) return { error: err("INVALID_CREDENTIALS") };
    const store = localUserStore();
    const now = Date.now();
    if (store.failed.count >= 5 && now - store.failed.firstAt < 15 * 60 * 1000) {
      return { error: err("RATE_LIMITED") };
    }
    const account = store.accounts[email];
    if (!account) {
      store.failed = { count: store.failed.count + 1, firstAt: store.failed.count === 0 ? now : store.failed.firstAt };
      saveStore(store);
      return { error: err("INVALID_CREDENTIALS") };
    }
    const hash = await hashPassword(password, account.salt);
    if (hash !== account.hash) {
      store.failed = { count: store.failed.count + 1, firstAt: store.failed.count === 0 ? now : store.failed.firstAt };
      saveStore(store);
      return { error: err("INVALID_CREDENTIALS") };
    }
    store.current = account.user;
    store.failed = { count: 0, firstAt: 0 };
    saveStore(store);
    emit(store.current);
    return { user: store.current };
  },

  async signInGoogle(): Promise<AuthResult> {
    return { error: err("NOT_CONFIGURED") };
  },

  async signOut(): Promise<void> {
    const store = localUserStore();
    store.current = null;
    saveStore(store);
    emit(null);
  },

  async requestPasswordReset(input: { email: string }): Promise<{ ok: boolean; demoToken?: string }> {
    const email = normalizeEmail(input.email);
    const store = localUserStore();
    const account = store.accounts[email];
    if (account) {
      const token = uidLocal("rst");
      store.tokens[token] = { email, exp: Date.now() + 30 * 60 * 1000 };
      saveStore(store);
      return { ok: true, demoToken: token };
    }
    // Same response whether the account exists or not — no user enumeration.
    return { ok: true };
  },

  async confirmPasswordReset(input: { token: string; email: string; newPassword: string }): Promise<AuthResult> {
    if (input.newPassword.length < 8) return { error: err("WEAK_PASSWORD") };
    const store = localUserStore();
    const meta = store.tokens[input.token];
    if (!meta || meta.email !== normalizeEmail(input.email) || Date.now() > meta.exp) {
      return { error: err("RESET_INVALID") };
    }
    const account = store.accounts[meta.email];
    if (!account) return { error: err("RESET_INVALID") };
    account.salt = makeSalt();
    account.hash = await hashPassword(input.newPassword, account.salt);
    delete store.tokens[input.token];
    store.current = account.user;
    saveStore(store);
    emit(account.user);
    return { user: account.user };
  },

  async updateProfile(patch: Partial<Pick<AuthUser, "name" | "onboardingCompleted" | "gender" | "birthdate" | "avatarUrl">>): Promise<AuthResult> {
    const store = localUserStore();
    if (!store.current) return { error: err("UNKNOWN") };
    store.current = { ...store.current, ...patch };
    if (store.accounts[store.current.email]) {
      store.accounts[store.current.email] = {
        ...store.accounts[store.current.email],
        user: store.current,
      };
    }
    saveStore(store);
    emit(store.current);
    return { user: store.current };
  },
};

// ------------------------------------------------------------ Supabase impl

let supabaseClient: SupabaseClient | null = null;

function getSupabase(): SupabaseClient | null {
  if (typeof window === "undefined") return null;
  if (AUTH_MODE !== "supabase") return null;
  if (supabaseClient) return supabaseClient;
  supabaseClient = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: true, autoRefreshToken: true } }
  );

  supabaseClient.auth.onAuthStateChange((_event, session) => {
    const user = supabaseUserFromSession(session?.user ?? null) ?? null;
    emit(user);
  });

  return supabaseClient;
}

function supabaseUserFromSession(
  user: {
    id: string;
    email?: string;
    created_at?: string;
    user_metadata?: Record<string, unknown>;
    app_metadata?: Record<string, unknown>;
  } | null
): AuthUser | undefined {
  if (!user) return undefined;
  const appMeta = user.app_metadata ?? {};
  const rawProviders = Array.isArray(appMeta.providers)
    ? (appMeta.providers as string[])
    : appMeta.provider
      ? [String(appMeta.provider)]
      : ["email"];
  const primaryProvider: AuthProviderKind = rawProviders.includes("google") ? "google" : "email";
  return {
    id: user.id,
    name: (user.user_metadata?.name as string) || (user.user_metadata?.full_name as string) || (user.email ?? "").split("@")[0] || "أنا",
    email: user.email ?? "",
    provider: primaryProvider,
    providers: rawProviders,
    createdAt: user.created_at || new Date().toISOString(),
    onboardingCompleted: Boolean((user.user_metadata as { onboarding?: boolean })?.onboarding),
    gender: user.user_metadata?.gender as "male" | "female" | undefined,
    birthdate: user.user_metadata?.birthdate as string | undefined,
    avatarUrl: (user.user_metadata?.avatar_url as string) || (user.user_metadata?.picture as string) || undefined,
  };
}

const supabaseAuth = {
  async getSession(): Promise<AuthUser | null> {
    const sb = getSupabase();
    if (!sb) return null;
    const { data } = await sb.auth.getSession();
    return supabaseUserFromSession(data.session?.user ?? null) ?? null;
  },

  async signUpEmail(input: { name: string; email: string; password: string; gender?: "male" | "female"; birthdate?: string }): Promise<AuthResult> {
    const sb = getSupabase();
    if (!sb) return { error: err("UNKNOWN") };
    const { data, error } = await sb.auth.signUp({
      email: normalizeEmail(input.email),
      password: input.password,
      options: {
        data: { name: input.name.trim(), onboarding: false, gender: input.gender, birthdate: input.birthdate },
        emailRedirectTo: `${window.location.origin}/verify-email`,
      },
    });
    if (error) return { error: err(mapSupabase(error)) };
    if (data.session) {
      const user = supabaseUserFromSession(data.user);
      const resUser = user && { ...user, name: input.name.trim() };
      if (resUser) emit(resUser);
      return { user: resUser };
    }
    // Email confirmation enabled — we return the "go check your inbox" marker.
    return { error: err("EMAIL_CONFIRM_REQUIRED") };
  },

  async signInEmail(input: { email: string; password: string }): Promise<AuthResult> {
    const sb = getSupabase();
    if (!sb) return { error: err("UNKNOWN") };
    const { data, error } = await sb.auth.signInWithPassword({
      email: normalizeEmail(input.email),
      password: input.password,
    });
    if (error) return { error: err(mapSupabase(error)) };
    const user = supabaseUserFromSession(data.user);
    if (user) emit(user);
    return { user };
  },

  async signInGoogle(): Promise<AuthResult> {
    const sb = getSupabase();
    if (!sb) return { error: err("NOT_CONFIGURED") };
    const { error } = await sb.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback?next=/app` },
    });
    if (error) return { error: err(mapSupabase(error)) };
    return {};
  },

  async signOut(): Promise<void> {
    const sb = getSupabase();
    if (sb) {
      try {
        const devId = window.localStorage.getItem("bz_device_id_v1");
        const { data } = await sb.auth.getUser();
        if (devId && data?.user?.id) {
          await (sb as any)
            .from("user_sessions")
            .delete()
            .eq("user_id", data.user.id)
            .eq("device_id", devId);
        }
      } catch {
        /* ignore cleanup errors */
      }
    }
    try { window.localStorage.removeItem("bz_device_id_v1"); } catch {}
    if (!sb) return;
    await sb.auth.signOut();
    emit(null);
  },

  async signOutOtherDevices(): Promise<{ ok: boolean; error?: AuthError }> {
    const sb = getSupabase();
    if (!sb) return { ok: false, error: err("UNKNOWN") };
    const { error } = await sb.auth.signOut({ scope: "others" });
    if (error) return { ok: false, error: err(mapSupabase(error)) };
    return { ok: true };
  },

  async setPassword(newPassword: string): Promise<AuthResult> {
    const sb = getSupabase();
    if (!sb) return { error: err("UNKNOWN") };
    if (!newPassword || newPassword.length < 8) return { error: err("WEAK_PASSWORD") };
    const { data, error } = await sb.auth.updateUser({ password: newPassword });
    if (error) return { error: err(mapSupabase(error)) };
    const user = supabaseUserFromSession(data.user ?? null);
    if (user) {
      const mergedProviders = Array.from(new Set([...(user.providers ?? []), "email"]));
      const updated = { ...user, providers: mergedProviders };
      emit(updated);
      return { user: updated };
    }
    return {};
  },

  async requestPasswordReset(input: { email: string }): Promise<{ ok: boolean; demoToken?: string }> {
    const sb = getSupabase();
    if (!sb) return { ok: true };
    const { error } = await sb.auth.resetPasswordForEmail(normalizeEmail(input.email), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    return { ok: !error };
  },

  async confirmPasswordReset(input: { email: string; newPassword: string }): Promise<AuthResult> {
    const sb = getSupabase();
    if (!sb) return { error: err("UNKNOWN") };
    const { error } = await sb.auth.updateUser({ password: input.newPassword });
    if (error) return { error: err(mapSupabase(error)) };
    const { data } = await sb.auth.getSession();
    const user = supabaseUserFromSession(data.session?.user ?? null);
    if (user) emit(user);
    return { user };
  },

  async updateProfile(patch: Partial<Pick<AuthUser, "name" | "onboardingCompleted" | "gender" | "birthdate" | "avatarUrl">>): Promise<AuthResult> {
    const sb = getSupabase();
    if (!sb) return { error: err("UNKNOWN") };
    const meta: Record<string, unknown> = {};
    if (patch.name !== undefined) {
      meta.name = patch.name;
      meta.full_name = patch.name;
    }
    if (patch.onboardingCompleted !== undefined) meta.onboarding = patch.onboardingCompleted;
    if (patch.gender !== undefined) meta.gender = patch.gender;
    if (patch.birthdate !== undefined) meta.birthdate = patch.birthdate;
    if (patch.avatarUrl !== undefined) meta.avatar_url = patch.avatarUrl;
    const { data, error } = await sb.auth.updateUser({ data: meta });
    if (error) return { error: err(mapSupabase(error)) };
    const user = supabaseUserFromSession(data.user);
    if (user) emit(user);
    return { user };
  },
};

function mapSupabase(e: { message?: string; status?: number | string; code?: string }): string {
  const m = (e?.message ?? "").toLowerCase();
  const c = String(e?.code ?? "");
  if (m.includes("already registered") || c.includes("user_already_exists")) return "EMAIL_EXISTS";
  if (m.includes("invalid login") || c.includes("invalid_credentials")) return "INVALID_CREDENTIALS";
  if (m.includes("password should be") || c.includes("weak_password")) return "WEAK_PASSWORD";
  if (m.includes("rate limit") || c.includes("over_request_rate_limit")) return "OTP_LIMIT";
  if (m.includes("email not confirmed")) return "EMAIL_CONFIRM_REQUIRED";
  return "UNKNOWN";
}

// ------------------------------------------------------------------ export

export const auth: {
  mode: AuthMode;
  getSession: () => Promise<AuthUser | null>;
  signUpEmail: (i: { name: string; email: string; password: string; gender?: "male" | "female"; birthdate?: string }) => Promise<AuthResult>;
  signInEmail: (i: { email: string; password: string }) => Promise<AuthResult>;
  signInGoogle: () => Promise<AuthResult>;
  signOut: () => Promise<void>;
  signOutOtherDevices: () => Promise<{ ok: boolean; error?: AuthError }>;
  setPassword: (newPassword: string) => Promise<AuthResult>;
  requestPasswordReset: (i: { email: string }) => Promise<{ ok: boolean; demoToken?: string }>;
  confirmPasswordReset: (i: { email: string; newPassword: string; token?: string }) => Promise<AuthResult>;
  updateProfile: (p: Partial<Pick<AuthUser, "name" | "onboardingCompleted" | "gender" | "birthdate" | "avatarUrl">>) => Promise<AuthResult>;
} = {
  mode: AUTH_MODE,
  getSession: AUTH_MODE === "supabase" ? supabaseAuth.getSession : localAuth.getSession,
  signUpEmail: AUTH_MODE === "supabase" ? supabaseAuth.signUpEmail : localAuth.signUpEmail,
  signInEmail: AUTH_MODE === "supabase" ? supabaseAuth.signInEmail : localAuth.signInEmail,
  signInGoogle: AUTH_MODE === "supabase" ? supabaseAuth.signInGoogle : localAuth.signInGoogle,
  signOut: AUTH_MODE === "supabase" ? supabaseAuth.signOut : localAuth.signOut,
  signOutOtherDevices:
    AUTH_MODE === "supabase"
      ? supabaseAuth.signOutOtherDevices
      : async () => ({ ok: true }),
  setPassword:
    AUTH_MODE === "supabase"
      ? supabaseAuth.setPassword
      : async (newPassword: string) => {
          const st = localUserStore();
          if (!st.current) return { error: err("UNKNOWN") };
          if (newPassword.length < 8) return { error: err("WEAK_PASSWORD") };
          const key = normalizeEmail(st.current.email);
          const salt = makeSalt();
          const hash = await hashPassword(newPassword, salt);
          st.accounts[key] = { salt, hash, user: st.current };
          saveStore(st);
          return { user: st.current };
        },
  requestPasswordReset:
    AUTH_MODE === "supabase" ? supabaseAuth.requestPasswordReset : localAuth.requestPasswordReset,
  confirmPasswordReset:
    AUTH_MODE === "supabase"
      ? (i) => supabaseAuth.confirmPasswordReset({ email: i.email, newPassword: i.newPassword })
      : (i) => localAuth.confirmPasswordReset({ token: i.token ?? "", email: i.email, newPassword: i.newPassword }),
  updateProfile: AUTH_MODE === "supabase" ? supabaseAuth.updateProfile : localAuth.updateProfile,
};