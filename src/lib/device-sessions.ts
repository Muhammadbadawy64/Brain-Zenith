"use client";

import { createClient } from "@/lib/supabase/client";

export type DeviceKind = "desktop" | "mobile" | "tablet";

export interface DeviceSessionRecord {
  id: string;
  user_id: string;
  device_id: string;
  device_name: string;
  device_type: DeviceKind;
  browser: string;
  os: string;
  last_active_at: string;
  revoked_at: string | null;
  created_at: string;
}

const DEVICE_ID_STORAGE_KEY = "bz_device_id_v1";

export function rotateDeviceId(): string {
  if (typeof window === "undefined") return "server";
  const id =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  try {
    window.localStorage.setItem(DEVICE_ID_STORAGE_KEY, id);
  } catch {
    /* ignore */
  }
  return id;
}

export function getOrCreateDeviceId(): string {
  if (typeof window === "undefined") return "server";
  try {
    let id = window.localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (!id) {
      id = rotateDeviceId();
    }
    return id;
  } catch {
    return "unknown_device";
  }
}

export function detectCurrentDevice(): {
  device_id: string;
  device_name: string;
  device_type: DeviceKind;
  browser: string;
  os: string;
} {
  const device_id = getOrCreateDeviceId();
  if (typeof navigator === "undefined") {
    return {
      device_id,
      device_name: "جهاز غير معروف",
      device_type: "desktop",
      browser: "Web",
      os: "Unknown",
    };
  }
  const ua = navigator.userAgent || "";
  const isTablet = /iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua));
  const isMobile = !isTablet && /Mobi|Android|iPhone|iPod|IEMobile|BlackBerry|Opera Mini/i.test(ua);
  const device_type: DeviceKind = isTablet ? "tablet" : isMobile ? "mobile" : "desktop";

  let os = "جهاز";
  if (/Windows NT/i.test(ua)) os = "Windows";
  else if (/iPhone/i.test(ua)) os = "iPhone (iOS)";
  else if (/iPad/i.test(ua)) os = "iPadOS";
  else if (/Mac OS X/i.test(ua)) os = "macOS";
  else if (/Android/i.test(ua)) os = "Android";
  else if (/Linux/i.test(ua)) os = "Linux";

  const isStandalone =
    typeof window !== "undefined" &&
    (window.matchMedia?.("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true);

  let browser = "متصفح ويب";
  if (/Edg\//i.test(ua)) browser = "Edge";
  else if (/OPR\/|Opera/i.test(ua)) browser = "Opera";
  else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browser = "Chrome";
  else if (/Firefox\//i.test(ua)) browser = "Firefox";
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = "Safari";

  if (isStandalone) {
    browser = `${browser} · تطبيق PWA`;
  }

  const typeLabel =
    device_type === "mobile" ? "موبايل" : device_type === "tablet" ? "تابلت" : "كمبيوتر / لاب توب";
  const device_name = `${typeLabel} · ${os}`;

  return { device_id, device_name, device_type, browser, os };
}

/**
 * Deletes the current device's row from `user_sessions` (used on normal sign-out so no ghost row lingers).
 */
export async function deleteCurrentDeviceSession(userId: string): Promise<void> {
  const sb = createClient() as any;
  if (!sb || !userId || typeof window === "undefined") return;
  const deviceId = window.localStorage.getItem(DEVICE_ID_STORAGE_KEY);
  if (!deviceId) return;
  try {
    await sb
      .from("user_sessions")
      .delete()
      .eq("user_id", userId)
      .eq("device_id", deviceId);
  } catch {
    /* ignore */
  }
}

/**
 * Registers or heartbeats this device in Supabase `user_sessions`.
 * Returns `"revoked"` if another device remotely revoked this session!
 */
export async function heartbeatDeviceSession(userId: string): Promise<"ok" | "revoked" | "unavailable"> {
  const sb = createClient() as any;
  if (!sb || !userId) return "unavailable";
  const info = detectCurrentDevice();

  try {
    // Check if this device was remotely revoked before overwriting
    const { data: existing, error: selErr } = await sb
      .from("user_sessions")
      .select("id, revoked_at")
      .eq("user_id", userId)
      .eq("device_id", info.device_id)
      .maybeSingle();

    if (selErr) return "unavailable";

    if (existing?.revoked_at) {
      return "revoked";
    }

    const { error: upErr } = await sb.from("user_sessions").upsert(
      {
        user_id: userId,
        device_id: info.device_id,
        device_name: info.device_name,
        device_type: info.device_type,
        browser: info.browser,
        os: info.os,
        last_active_at: new Date().toISOString(),
        revoked_at: null,
      },
      { onConflict: "user_id,device_id" }
    );

    if (upErr) return "unavailable";
    return "ok";
  } catch {
    return "unavailable";
  }
}

export async function listDeviceSessions(userId: string): Promise<{
  sessions: DeviceSessionRecord[];
  tableReady: boolean;
}> {
  const sb = createClient() as any;
  if (!sb || !userId) return { sessions: [], tableReady: false };
  try {
    const cutoffIso = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
    const { data, error } = await sb
      .from("user_sessions")
      .select("*")
      .eq("user_id", userId)
      .is("revoked_at", null)
      .gte("last_active_at", cutoffIso)
      .order("last_active_at", { ascending: false });

    if (error) return { sessions: [], tableReady: false };

    // Deduplicate stale ghost entries sharing the exact same device_name + browser
    // while always keeping the current device row.
    const currentId = getOrCreateDeviceId();
    const raw = (data as DeviceSessionRecord[]) ?? [];
    const seen = new Set<string>();
    const deduped: DeviceSessionRecord[] = [];
    for (const s of raw) {
      const sig = `${s.device_name}::${s.browser}`;
      if (s.device_id === currentId || !seen.has(sig)) {
        seen.add(sig);
        deduped.push(s);
      }
    }
    return { sessions: deduped, tableReady: true };
  } catch {
    return { sessions: [], tableReady: false };
  }
}

export async function revokeDeviceSession(userId: string, deviceId: string): Promise<boolean> {
  const sb = createClient() as any;
  if (!sb || !userId || !deviceId) return false;
  try {
    const { error } = await sb
      .from("user_sessions")
      .update({ revoked_at: new Date().toISOString() })
      .eq("user_id", userId)
      .eq("device_id", deviceId);
    return !error;
  } catch {
    return false;
  }
}

export async function revokeAllOtherDeviceSessions(userId: string): Promise<boolean> {
  const sb = createClient() as any;
  if (!sb || !userId) return false;
  const currentId = getOrCreateDeviceId();
  try {
    const { error } = await sb
      .from("user_sessions")
      .update({ revoked_at: new Date().toISOString() })
      .eq("user_id", userId)
      .neq("device_id", currentId)
      .is("revoked_at", null);
    return !error;
  } catch {
    return false;
  }
}
