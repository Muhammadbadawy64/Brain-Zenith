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
  scanAllStorageSnapshots,
  StorageSnapshot,
  diagnoseLocalStorage,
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
  recoverData: () => RecoverResult;
  restoreFromSnapshot: (snapshot: StorageSnapshot) => boolean;
  restoreFromJSON: (jsonStr: string) => boolean;
  getSnapshots: () => StorageSnapshot[];
}

const BrainContext = createContext<BrainContextValue | null>(null);

// Cloud sync is optional. If Supabase rejects us (no RLS policy, missing table,
// anonymous session…) we fall back to local-only storage and stop retrying —
// one quiet warning, no console error flood.
let cloudDisabled = false;
let cloudWarned = false;

function isRlsError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const msg = (error.message ?? "").toLowerCase();
  return (
    error.code === "42501" ||
    msg.includes("row-level security") ||
    msg.includes("permission denied")
  );
}

function disableCloud(reason: string) {
  cloudDisabled = true;
  if (cloudWarned) return;
  cloudWarned = true;
  console.warn(`Brain Zenith: ${reason} — شغال بوضع محلي بس (local-only).`);
}

export function BrainProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [state, setState] = useState<BrainState | null>(null);
  const stateRef = useRef<BrainState | null>(null);

  useEffect(() => {
    let active = true;
    async function init() {
      const localState = loadBrain(user?.id);
      if (user && !cloudDisabled) {
        const sb = createClient();
        if (sb) {
          try {
            const { data, error } = await sb.from("user_states").select("state_json").eq("user_id", user.id).maybeSingle();
            if (error) {
              if (isRlsError(error)) disableCloud("ممنوع الوصول للبيانات السحابية (RLS)");
              else console.warn("Supabase load error:", error);
            }
            if (data && data.state_json && active) {
              const remoteState = migrate(data.state_json);
              const localTime = localState.lastUpdated || 0;
              const remoteTime = remoteState.lastUpdated || 0;
              const remoteHasData = hasMeaningfulData(remoteState);
              const localHasData = hasMeaningfulData(localState);
              // Only adopt remote state if it has real data, or if local is completely empty
              if (remoteHasData && (!localHasData || remoteTime >= localTime)) {
                setState(remoteState);
                return;
              }
            }
          } catch (err) {
            console.warn("Supabase init exception:", err);
          }
        }
      }
      if (active) {
    if (user && localState.user.id !== user.id) {
      localState.user.id = user.id;
      localState.user.name = user.name;
    }
    setState(localState);
  }
    }
    init();
    return () => { active = false; };
  }, [user]);

  useEffect(() => {
    if (!state) return;
    stateRef.current = state;
    saveBrain(state, user?.id); // local backup

    if (user && !cloudDisabled) {
      const sb = createClient();
      if (!sb) return;
      const t = setTimeout(async () => {
        try {
          const { error } = await sb.from("user_states").upsert(
            { user_id: user.id, state_json: state, updated_at: new Date().toISOString() },
            { onConflict: "user_id" }
          );
          if (error) {
            if (isRlsError(error)) disableCloud("ممنوع حفظ البيانات سحابيًا (RLS)");
            else console.warn("Supabase save error:", JSON.stringify(error));
          }
        } catch (err) {
          console.warn("Supabase save exception:", err);
        }
      }, 1000);
      return () => clearTimeout(t);
    }
  }, [state, user]);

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

  const recoverData = useCallback((): RecoverResult => {
    const snapshots = scanAllStorageSnapshots();
    if (!snapshots.length) {
      return {
        success: false,
        message: "لم يتم العثور على أي نسخ بيانات في التخزين المحلي لهذا المتصفح.",
        recoveredCount: 0,
      };
    }
    const best = snapshots[0];
    if (best.score === 0 || best.totalItems === 0) {
      return {
        success: false,
        message: "تم فحص التخزين المحلي ولكن لم نجد مشاكل أو مهارات سابقة في هذا المتصفح.",
        recoveredCount: 0,
      };
    }

    const adopted = { ...best.state };
    if (user?.id) {
      adopted.user.id = user.id;
      if (user.name) adopted.user.name = user.name;
    }
    adopted.lastUpdated = Date.now();
    saveBrain(adopted, user?.id);
    stateRef.current = adopted;
    setState(adopted);

    return {
      success: true,
      message: `تم بنجاح استرداد ${best.problemsCount} مشكلة و ${best.skillsCount} مهارة و ${best.goalsCount} هدف! 🎉`,
      recoveredCount: best.totalItems,
      sourceKey: best.key,
    };
  }, [user]);

  const restoreFromSnapshot = useCallback(
    (snapshot: StorageSnapshot): boolean => {
      try {
        const adopted = { ...snapshot.state };
        if (user?.id) {
          adopted.user.id = user.id;
          if (user.name) adopted.user.name = user.name;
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
          if (user.name) parsed.user.name = user.name;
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
    return scanAllStorageSnapshots();
  }, []);

  // Expose on window for easy developer/console access
  useEffect(() => {
    if (typeof window !== "undefined") {
      (window as unknown as { brainZenith: unknown }).brainZenith = {
        recoverData,
        restoreFromSnapshot,
        restoreFromJSON,
        getSnapshots,
        diagnose: diagnoseLocalStorage,
      };
    }
  }, [recoverData, restoreFromSnapshot, restoreFromJSON, getSnapshots]);

  const value = useMemo<BrainContextValue>(
    () => ({
      state: state ?? (null as unknown as BrainState),
      ready: state !== null,
      actions,
      recoverData,
      restoreFromSnapshot,
      restoreFromJSON,
      getSnapshots,
    }),
    [state, actions, recoverData, restoreFromSnapshot, restoreFromJSON, getSnapshots]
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
