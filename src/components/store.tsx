"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import { BrainState } from "@/lib/types";
import {
  emptyBrain,
  migrate,
  StorageSnapshot,
} from "@/lib/db";
import * as actionsLib from "@/lib/actions";

import { useAuth } from "@/components/auth-provider";
import { createClient } from "@/lib/supabase/client";

type NormalizeReturn<R> = R extends { state: BrainState; id?: string }
  ? string | undefined
  : undefined;

type WrappedActions = {
  [K in keyof typeof actionsLib]: typeof actionsLib[K] extends (
    s: BrainState,
    ...args: infer A
  ) => infer R
    ? (...args: A) => NormalizeReturn<R>
    : never;
};

export type SyncStatus = "synced" | "syncing" | "error" | "offline";

export interface RecoverResult {
  success: boolean;
  message: string;
  recoveredCount: number;
  sourceKey?: string;
}

export interface BrainContextValue {
  state: BrainState;
  ready: boolean;
  actions: WrappedActions;
  syncStatus: SyncStatus;
  syncNow: () => Promise<void>;
  // Backward compatibility methods
  recoverData: () => RecoverResult;
  restoreFromSnapshot: (snapshot: StorageSnapshot) => boolean;
  restoreFromJSON: (jsonStr: string) => boolean;
  getSnapshots: () => StorageSnapshot[];
}

const BrainContext = createContext<BrainContextValue | null>(null);

export function BrainProvider({ children }: { children: React.ReactNode }) {
  const { user, pending: authPending } = useAuth();
  const [state, setState] = useState<BrainState | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("synced");
  const [cloudInitError, setCloudInitError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  const stateRef = useRef<BrainState | null>(null);
  const isSyncingRef = useRef(false);
  // Tracks which user has completed authoritative cloud hydration ("__guest__" when signed out)
  const hydratedKeyRef = useRef<string | null>(null);
  // Only push to cloud after an actual user mutation in this session
  const hasDirtyMutationRef = useRef(false);
  const pendingCloudPushRef = useRef(false);
  const lastErrorToastAtRef = useRef(0);

  const pushStateToCloud = useCallback(async (userId: string, snapshot: BrainState): Promise<boolean> => {
    const sb = createClient();
    if (!sb) return false;
    try {
      setSyncStatus("syncing");
      const { error } = await sb.from("user_states").upsert(
        {
          user_id: userId,
          state_json: snapshot,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" }
      );
      if (error) {
        console.warn("Supabase auto-save error:", error.message);
        setSyncStatus("error");
        const now = Date.now();
        if (now - lastErrorToastAtRef.current > 15000) {
          lastErrorToastAtRef.current = now;
          toast.error("تعذر حفظ التعديلات في السحابة! تأكد من الاتصال بالإنترنت ولا تغلق الصفحة.");
        }
        return false;
      }
      hasDirtyMutationRef.current = false;
      pendingCloudPushRef.current = false;
      setSyncStatus("synced");
      return true;
    } catch (err) {
      console.warn("Cloud save error:", err);
      setSyncStatus("error");
      const now = Date.now();
      if (now - lastErrorToastAtRef.current > 15000) {
        lastErrorToastAtRef.current = now;
        toast.error("انقطع الاتصال بالسحابة أثناء الحفظ — جاري الاحتفاظ بالتعديلات لإعادة المحاولة.");
      }
      return false;
    }
  }, []);

  // 1. Authoritative Cloud-Only Load (zero localStorage BrainState persistence for signed-in users)
  useEffect(() => {
    if (authPending) return;
    let active = true;
    const targetKey = user?.id ?? "__guest__";
    hydratedKeyRef.current = null;
    hasDirtyMutationRef.current = false;
    pendingCloudPushRef.current = false;
    setCloudInitError(null);

    async function init() {
      // Unauthenticated visitor (landing/login/signup)
      if (!user) {
        const guest = emptyBrain();
        if (active) {
          stateRef.current = guest;
          setState(guest);
          hydratedKeyRef.current = targetKey;
          setSyncStatus("synced");
        }
        return;
      }

      const sb = createClient();
      if (!sb) {
        // Supabase not configured in environment — fallback to clean in-memory state
        const fallback = emptyBrain();
        fallback.user.id = user.id;
        if (user.name) fallback.user.name = user.name;
        if (user.avatarUrl) fallback.user.avatarUrl = user.avatarUrl;
        if (active) {
          stateRef.current = fallback;
          setState(fallback);
          hydratedKeyRef.current = targetKey;
        }
        return;
      }

      try {
        setSyncStatus("syncing");
        const { data, error } = await sb
          .from("user_states")
          .select("state_json, updated_at")
          .eq("user_id", user.id)
          .maybeSingle();

        if (!active) return;

        if (error) {
          console.warn("Supabase cloud fetch error:", error.message);
          setSyncStatus("offline");
          setCloudInitError(error.message || "تعذر الاتصال بالسحابة");
          return;
        }

        if (data && data.state_json) {
          const remote = migrate(data.state_json);
          remote.user.id = user.id;
          if (!remote.user.name && user.name) remote.user.name = user.name;
          if (!remote.user.avatarUrl && user.avatarUrl) remote.user.avatarUrl = user.avatarUrl;
          if (!remote.lastUpdated && data.updated_at) {
            remote.lastUpdated = new Date(data.updated_at).getTime() || Date.now();
          }

          stateRef.current = remote;
          setState(remote);
          hydratedKeyRef.current = targetKey;
          setSyncStatus("synced");
        } else {
          // Brand new cloud account with no row yet
          const fresh = emptyBrain();
          fresh.user.id = user.id;
          if (user.name) fresh.user.name = user.name;
          if (user.avatarUrl) fresh.user.avatarUrl = user.avatarUrl;
          fresh.lastUpdated = Date.now();

          stateRef.current = fresh;
          setState(fresh);
          hydratedKeyRef.current = targetKey;
          await pushStateToCloud(user.id, fresh);
        }
      } catch (err) {
        console.warn("Cloud init error:", err);
        if (active) {
          setSyncStatus("offline");
          setCloudInitError("تعذر تحميل بياناتك من السحابة — تحقق من اتصال الإنترنت أو شهادة الأمان.");
        }
      }
    }

    init();
    return () => {
      active = false;
    };
  }, [user, authPending, retryToken, pushStateToCloud]);

  // 2. Cloud-Only Auto-Save: Only saves after user actually modifies state in this session
  useEffect(() => {
    if (!state || authPending || !user) return;
    stateRef.current = state;

    if (hydratedKeyRef.current !== user.id) return;
    if (!hasDirtyMutationRef.current && !pendingCloudPushRef.current) return;

    const timer = setTimeout(() => {
      if (stateRef.current) {
        void pushStateToCloud(user.id, stateRef.current);
      }
    }, 500);

    const flushOnHide = () => {
      if ((hasDirtyMutationRef.current || pendingCloudPushRef.current) && stateRef.current) {
        void pushStateToCloud(user.id, stateRef.current);
      }
    };
    const onVisibilityHide = () => {
      if (document.visibilityState === "hidden") flushOnHide();
    };
    window.addEventListener("pagehide", flushOnHide);
    document.addEventListener("visibilitychange", onVisibilityHide);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("pagehide", flushOnHide);
      document.removeEventListener("visibilitychange", onVisibilityHide);
    };
  }, [state, user, authPending, pushStateToCloud]);

  // 3. Multi-device / Multi-tab Cloud Sync: Push pending edits first, else pull newer cloud state
  useEffect(() => {
    if (authPending || !user) return;

    const syncOnResume = async () => {
      if (document.visibilityState !== "visible" || isSyncingRef.current) return;
      if (hydratedKeyRef.current !== user.id) return;

      if ((hasDirtyMutationRef.current || pendingCloudPushRef.current) && stateRef.current) {
        isSyncingRef.current = true;
        try {
          await pushStateToCloud(user.id, stateRef.current);
        } finally {
          isSyncingRef.current = false;
        }
        return;
      }

      const sb = createClient();
      if (!sb) return;

      try {
        isSyncingRef.current = true;
        const { data, error } = await sb
          .from("user_states")
          .select("state_json, updated_at")
          .eq("user_id", user.id)
          .maybeSingle();

        if (!error && data && data.state_json) {
          const remote = migrate(data.state_json);
          const currentLocalTime = stateRef.current?.lastUpdated || 0;
          const remoteTime =
            remote.lastUpdated || (data.updated_at ? new Date(data.updated_at).getTime() : 0);

          if (remoteTime > currentLocalTime) {
            remote.user.id = user.id;
            if (!remote.user.name && user.name) remote.user.name = user.name;
            if (!remote.user.avatarUrl && user.avatarUrl) remote.user.avatarUrl = user.avatarUrl;
            if (!remote.lastUpdated && remoteTime) remote.lastUpdated = remoteTime;
            stateRef.current = remote;
            setState(remote);
            setSyncStatus("synced");
          }
        }
      } catch {
        /* ignore background sync errors */
      } finally {
        isSyncingRef.current = false;
      }
    };

    window.addEventListener("focus", syncOnResume);
    document.addEventListener("visibilitychange", syncOnResume);
    window.addEventListener("online", syncOnResume);

    return () => {
      window.removeEventListener("focus", syncOnResume);
      document.removeEventListener("visibilitychange", syncOnResume);
      window.removeEventListener("online", syncOnResume);
    };
  }, [user, authPending, pushStateToCloud]);

  const apply = useCallback((fn: (s: BrainState) => unknown, id?: string) => {
    hasDirtyMutationRef.current = true;
    pendingCloudPushRef.current = true;
    setState((current) => {
      const base = stateRef.current ?? current;
      if (!base) return current;
      const result = fn(base);
      const next =
        result && typeof result === "object" && "state" in result
          ? (result as { state: BrainState }).state
          : (result as BrainState);

      next.lastUpdated = Date.now();
      stateRef.current = next;
      return next;
    });
    return id;
  }, []);

  const actions = useMemo(() => {
    const wrapped: Partial<WrappedActions> = {};
    for (const [name, fn] of Object.entries(actionsLib)) {
      (wrapped as Record<string, unknown>)[name] = (...args: unknown[]) => {
        const result = reflect(stateRef.current, fn, args);
        if (!result) return undefined;
        apply(result.apply);
        return result.id;
      };
    }
    return wrapped as WrappedActions;
  }, [apply]);

  // Manual Instant Sync
  const syncNow = useCallback(async () => {
    if (!user || !stateRef.current) return;
    const ok = await pushStateToCloud(user.id, stateRef.current);
    if (!ok) {
      throw new Error("Cloud sync failed");
    }
  }, [user, pushStateToCloud]);

  const recoverData = useCallback((): RecoverResult => {
    return {
      success: true,
      message: "البيانات متصلة ومحفوظة سحابياً بالكامل.",
      recoveredCount: 0,
    };
  }, []);

  const restoreFromSnapshot = useCallback((): boolean => false, []);
  const restoreFromJSON = useCallback((): boolean => false, []);
  const getSnapshots = useCallback((): StorageSnapshot[] => [], []);

  const value = useMemo<BrainContextValue>(
    () => ({
      state: state ?? (null as unknown as BrainState),
      ready: state !== null,
      actions,
      syncStatus,
      syncNow,
      recoverData,
      restoreFromSnapshot,
      restoreFromJSON,
      getSnapshots,
    }),
    [state, actions, syncStatus, syncNow, recoverData, restoreFromSnapshot, restoreFromJSON, getSnapshots]
  );

  if (cloudInitError && !state) {
    return (
      <div
        className="min-h-screen bg-[#0d0d12] text-zinc-100 flex items-center justify-center p-6 text-center"
        dir="rtl"
      >
        <div className="max-w-md w-full rounded-2xl border border-rose-500/30 bg-rose-950/20 p-6 space-y-4">
          <h2 className="text-lg font-black text-rose-300">تعذر الاتصال بالسحابة</h2>
          <p className="text-xs text-zinc-300 leading-relaxed">
            لم نتمكن من تحميل بياناتك من قاعدة البيانات السحابية لضمان عدم فقدان أو تضارب أي بيانات. تأكد من اتصالك بالإنترنت ثم أعد المحاولة.
          </p>
          <button
            type="button"
            onClick={() => setRetryToken((t) => t + 1)}
            className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition cursor-pointer"
          >
            إعادة المحاولة الآن
          </button>
        </div>
      </div>
    );
  }

  if (!state) {
    return null;
  }

  return <BrainContext.Provider value={value}>{children}</BrainContext.Provider>;
}

function reflect(
  current: BrainState | null,
  fn: CallableFunction,
  args: unknown[]
): { apply: (s: BrainState) => unknown; id?: string } | null {
  if (!current) return null;
  const result = fn(current, ...args);
  if (result && typeof result === "object" && "state" in result) {
    const r = result as { state: BrainState; id?: string };
    return { apply: () => r.state, id: r.id };
  }
  return { apply: () => result as BrainState };
}

export function useBrain(): BrainContextValue {
  const ctx = useContext(BrainContext);
  if (!ctx) {
    throw new Error("useBrain must be used inside <BrainProvider>");
  }
  return ctx;
}

export function useReady(): boolean {
  const ctx = useContext(BrainContext);
  return ctx?.ready ?? false;
}
