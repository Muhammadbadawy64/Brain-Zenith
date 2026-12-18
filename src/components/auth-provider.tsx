"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { auth, AuthError, AuthUser, onAuthChange } from "@/lib/auth";

interface AuthContextValue {
  user: AuthUser | null;
  pending: boolean;
  signUpEmail: (i: { name: string; email: string; password: string; gender?: "male" | "female"; birthdate?: string }) => ReturnType<typeof auth.signUpEmail>;
  signInEmail: (i: { email: string; password: string }) => ReturnType<typeof auth.signInEmail>;
  signInGoogle: () => ReturnType<typeof auth.signInGoogle>;
  signOut: () => Promise<void>;
  signOutOtherDevices: () => Promise<{ ok: boolean; error?: AuthError }>;
  setPassword: (newPassword: string) => ReturnType<typeof auth.setPassword>;
  requestPasswordReset: (i: { email: string }) => ReturnType<typeof auth.requestPasswordReset>;
  confirmPasswordReset: (i: { email: string; newPassword: string; token?: string }) => ReturnType<typeof auth.confirmPasswordReset>;
  updateProfile: (p: { name?: string; onboardingCompleted?: boolean; gender?: "male" | "female"; birthdate?: string; avatarUrl?: string }) => ReturnType<typeof auth.updateProfile>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [pending, setPending] = useState(true);

  useEffect(() => {
    let alive = true;
    auth.getSession().then((u) => {
      if (!alive) return;
      setUser(u);
      setPending(false);
    });
    const off = onAuthChange((u) => {
      if (!alive) return;
      setUser(u);
      setPending(false);
    });
    return () => {
      alive = false;
      off();
    };
  }, []);

  const signUpEmail = useCallback(async (i: { name: string; email: string; password: string; gender?: "male" | "female"; birthdate?: string }) => { const res = await auth.signUpEmail(i); if (res.user) { setUser(res.user); } return res; }, []);
  const signInEmail = useCallback(async (i: { email: string; password: string }) => { const res = await auth.signInEmail(i); if (res.user) { setUser(res.user); } return res; }, []);
  const signInGoogle = useCallback(() => auth.signInGoogle(), []);
  const signOut = useCallback(async () => {
    await auth.signOut();
  }, []);
  const signOutOtherDevices = useCallback(() => auth.signOutOtherDevices(), []);
  const setPassword = useCallback(async (newPassword: string) => {
    const res = await auth.setPassword(newPassword);
    if (res.user) setUser(res.user);
    return res;
  }, []);
  const requestPasswordReset = useCallback((i: { email: string }) => auth.requestPasswordReset(i), []);
  const confirmPasswordReset = useCallback(
    (i: { email: string; newPassword: string; token?: string }) => auth.confirmPasswordReset(i),
    []
  );
  const updateProfile = useCallback(
    async (p: { name?: string; onboardingCompleted?: boolean; gender?: "male" | "female"; birthdate?: string; avatarUrl?: string }) => {
      const res = await auth.updateProfile(p);
      if (res.user) {
        setUser(res.user);
      }
      return res;
    },
    []
  );

  const value = useMemo<AuthContextValue>(() => {
    const out: AuthContextValue = {
      user,
      pending,
      signUpEmail,
      signInEmail,
      signInGoogle,
      signOut,
      signOutOtherDevices,
      setPassword,
      requestPasswordReset,
      confirmPasswordReset,
      updateProfile,
    };
    return out;
  }, [
    user,
    pending,
    signUpEmail,
    signInEmail,
    signInGoogle,
    signOut,
    signOutOtherDevices,
    setPassword,
    requestPasswordReset,
    confirmPasswordReset,
    updateProfile,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

// Shared small helper for the landing navbar / app shell.
export function authInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase() || "؟";
}
