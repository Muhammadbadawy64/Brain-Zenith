"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { heartbeatDeviceSession, rotateDeviceId } from "@/lib/device-sessions";

const HEARTBEAT_MS = 5 * 60 * 1000;

export function DeviceSessionWatcher() {
  const { user, signOut } = useAuth();
  const userId = user?.id;
  const signingOutRef = useRef(false);

  useEffect(() => {
    if (!userId) return;
    signingOutRef.current = false;

    const ping = async () => {
      if (signingOutRef.current) return;
      const status = await heartbeatDeviceSession(userId);
      if (status === "revoked" && !signingOutRef.current) {
        signingOutRef.current = true;
        // Rotate device_id so the next login on this device gets a brand-new active session!
        rotateDeviceId();
        toast.error("تم إنهاء هذه الجلسة من جهاز آخر — جاري تسجيل الخروج.");
        await signOut();
      }
    };

    const t = setTimeout(() => void ping(), 2500);
    const interval = setInterval(() => void ping(), HEARTBEAT_MS);
    const onFocus = () => {
      if (document.visibilityState === "visible") void ping();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);

    return () => {
      clearTimeout(t);
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [userId, signOut]);

  return null;
}
