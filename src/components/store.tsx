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
import { BrainState } from "@/lib/types";
import {
  DB_KEY,
  loadBrain,
  saveBrain,
  migrate,
  getDbKey,
  hasMeaningfulData,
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
  const { user } = useAuth();
  const [state, setState] = useState<BrainState | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("synced");
  const stateRef = useRef<BrainState | null>(null);
  const isSyncingRef = useRef(false);

  // 1. Initial Load: Instant local cache + Immediate authoritative Cloud fetch
  useEffect(() => {
    let active = true;

    async function init() {
      // Step A: Load local mirror for instant UI without blank flash
      const local = loadBrain(user?.id);
      if (user && local.user.id !== user.id) {
        local.user.id = user.id;
        if (!local.user.name && user.name) local.user.name = user.name;
        if (!local.user.avatarUrl && user.avatarUrl) local.user.avatarUrl = user.avatarUrl;
      }
      if (active) {
        stateRef.current = local;
        setState(local);
      }

      // Step B: Authoritative Cloud Fetch for authenticated user
      if (user) {
        const sb = createClient();
        if (sb) {
          try {
            setSyncStatus("syncing");
            const { data, error } = await sb
              .from("user_states")
              .select("state_json, updated_at")
              .eq("user_id", user.id)
              .maybeSingle();

            if (!active) return;

            if (error) {
              console.warn("Supabase cloud fetch warning:", error.message);
              setSyncStatus("offline");
              return;
            }

            if (data && data.state_json) {
              // Remote state is the authoritative truth!
              const remote = migrate(data.state_json);
              remote.user.id = user.id;
              if (!remote.user.name && user.name) remote.user.name = user.name;
              if (!remote.user.avatarUrl && user.avatarUrl) remote.user.avatarUrl = user.avatarUrl;

              stateRef.current = remote;
              setState(remote);
              saveBrain(remote, user.id);
              setSyncStatus("synced");
            } else {
              // No remote state yet (brand new cloud record) — seed cloud with current state
              await sb.from("user_states").upsert(
                {
                  user_id: user.id,
                  state_json: local,
                  updated_at: new Date().toISOString(),
                },
                { onConflict: "user_id" }
              );
              setSyncStatus("synced");
            }
          } catch (err) {
            console.warn("Cloud init error:", err);
            if (active) setSyncStatus("offline");
          }
        }
      }
    }

    init();
    return () => {
      active = false;
    };
  }, [user]);

  // 2. Auto-Save: Always update local cache instantly + Debounced Cloud Upsert
  useEffect(() => {
    if (!state) return;
    stateRef.current = state;
    saveBrain(state, user?.id);

    if (user) {
      const sb = createClient();
      if (!sb) return;

      const saveToCloud = async () => {
        try {
          setSyncStatus("syncing");
          const { error } = await sb.from("user_states").upsert(
            {
              user_id: user.id,
              state_json: state,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "user_id" }
          );

          if (error) {
            console.warn("Supabase auto-save warning:", error.message);
            setSyncStatus("error");
          } else {
            setSyncStatus("synced");
          }
        } catch (err) {
          console.warn("Cloud save error:", err);
          setSyncStatus("error");
        }
      };

      const timer = setTimeout(saveToCloud, 700);

      const onPageHide = () => {
        saveToCloud();
      };
      window.addEventListener("pagehide", onPageHide);

      return () => {
        clearTimeout(timer);
        window.removeEventListener("pagehide", onPageHide);
      };
    }
  }, [state, user]);

  // 3. Multi-device / Multi-tab sync: Sync when user switches back to tab or PWA
  useEffect(() => {
    if (!user) return;

    const pullLatestCloud = async () => {
      if (document.visibilityState !== "visible" || isSyncingRef.current) return;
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
          const remoteTime = remote.lastUpdated || 0;

          // If remote has a newer timestamp, update seamlessly
          if (remoteTime > currentLocalTime) {
            remote.user.id = user.id;
            if (!remote.user.name && user.name) remote.user.name = user.name;
            if (!remote.user.avatarUrl && user.avatarUrl) remote.user.avatarUrl = user.avatarUrl;
            stateRef.current = remote;
            setState(remote);
            saveBrain(remote, user.id);
          }
        }
      } catch {
        /* ignore background sync errors */
      } finally {
        isSyncingRef.current = false;
      }
    };

    window.addEventListener("focus", pullLatestCloud);
    document.addEventListener("visibilitychange", pullLatestCloud);
    window.addEventListener("online", pullLatestCloud);

    return () => {
      window.removeEventListener("focus", pullLatestCloud);
      document.removeEventListener("visibilitychange", pullLatestCloud);
      window.removeEventListener("online", pullLatestCloud);
    };
  }, [user]);

  // 4. Storage event sync across same-browser tabs
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === getDbKey(user?.id)) {
        setState(loadBrain(user?.id));
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [user?.id]);

  const apply = useCallback((fn: (s: BrainState) => unknown, id?: string) => {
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
    const sb = createClient();
    if (!sb) return;

    setSyncStatus("syncing");
    try {
      const { error } = await sb.from("user_states").upsert(
        {
          user_id: user.id,
          state_json: stateRef.current,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" }
      );
      if (error) throw error;
      setSyncStatus("synced");
    } catch (err) {
      console.warn("Manual sync error:", err);
      setSyncStatus("error");
      throw err;
    }
  }, [user]);

  // Backward compatibility handlers
  const recoverData = useCallback((): RecoverResult => {
    return {
      success: true,
      message: "البيانات متصلة ومحفوظة سحابياً بنجاح.",
      recoveredCount: 0,
    };
  }, []);

  const restoreFromSnapshot = useCallback(
    (snapshot: StorageSnapshot): boolean => {
      try {
        const adopted = { ...snapshot.state };
        if (user?.id) {
          adopted.user.id = user.id;
          if (!adopted.user.name && user.name) adopted.user.name = user.name;
          if (!adopted.user.avatarUrl && user.avatarUrl) adopted.user.avatarUrl = user.avatarUrl;
        }
        adopted.lastUpdated = Date.now();
        saveBrain(adopted, user?.id);
        stateRef.current = adopted;
        setState(adopted);
        return true;
      } catch {
        return false;
      }
    },
    [user]
  );

  const restoreFromJSON = useCallback(
    (jsonStr: string): boolean => {
      try {
        const parsed = migrate(JSON.parse(jsonStr));
        if (!parsed) return false;
        if (user?.id) {
          parsed.user.id = user.id;
          if (!parsed.user.name && user.name) parsed.user.name = user.name;
          if (!parsed.user.avatarUrl && user.avatarUrl) parsed.user.avatarUrl = user.avatarUrl;
        }
        parsed.lastUpdated = Date.now();
        saveBrain(parsed, user?.id);
        stateRef.current = parsed;
        setState(parsed);
        return true;
      } catch {
        return false;
      }
    },
    [user]
  );

  const getSnapshots = useCallback((): StorageSnapshot[] => {
    return [];
  }, []);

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
