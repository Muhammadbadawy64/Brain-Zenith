"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useBrain } from "@/components/store";
import { computeDueNotifications, BRIEF_ACTION, Reminder } from "@/lib/reminders";

const CHECK_EVERY_MS = 10 * 60 * 1000; // 10 min
const MAX_DEVICE_PER_RUN = 3;

export function notificationsSupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

/** Ask the browser for permission. Returns the resulting permission. */
export async function requestDevicePermission(): Promise<NotificationPermission | "unsupported"> {
  if (!notificationsSupported()) return "unsupported";
  if (Notification.permission === "granted") return "granted";
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

/** Show a real OS notification (via the service worker when possible — required on Android/iOS PWAs). */
export async function showDeviceNotification(r: { title: string; message: string; actionUrl?: string; key?: string }) {
  if (!notificationsSupported() || Notification.permission !== "granted") return;
  const options: NotificationOptions = {
    body: r.message,
    icon: "/icon-192",
    badge: "/icon-192",
    tag: r.key,
    data: { url: r.actionUrl ?? "/app" },
    dir: "rtl",
    lang: "ar",
  };
  try {
    const reg = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
    if (reg) {
      await reg.showNotification(r.title, options);
      return;
    }
  } catch {
    /* fall through to the page-level API */
  }
  try {
    const n = new Notification(r.title, options);
    n.onclick = () => {
      window.focus();
      if (r.actionUrl) window.location.href = r.actionUrl;
    };
  } catch {
    /* some mobile browsers only allow SW notifications */
  }
}

/**
 * Invisible component mounted inside the app shell. Every few minutes (and whenever
 * the app comes back to the foreground) it computes due reminders, stores the new
 * ones in the bell, and mirrors them as device notifications if enabled.
 */
export function NotificationEngine() {
  const { state, ready, actions } = useBrain();
  const router = useRouter();
  const stateRef = useRef(state);
  stateRef.current = state;
  const sessionDeliveredRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!ready) return;

    const run = () => {
      const s = stateRef.current;
      if (!s || s.settings?.enableNotifications === false) return;
      const delivered = new Set([
        ...(s.notifications ?? []).map((n) => n.key).filter(Boolean),
        ...sessionDeliveredRef.current,
      ]);
      const fresh: Reminder[] = computeDueNotifications(s).filter((r) => !delivered.has(r.key));
      if (fresh.length === 0) return;

      // Immediately mark as delivered in session so concurrent browser events (focus, visibility, timeout)
      // cannot trigger duplicate toasts before React state re-renders:
      fresh.forEach((r) => sessionDeliveredRef.current.add(r.key));

      actions.syncReminders(fresh);

      const wantsDevice = s.settings?.enableDevicePush && notificationsSupported() && Notification.permission === "granted";
      const appVisible = document.visibilityState === "visible";

      fresh.slice(0, MAX_DEVICE_PER_RUN).forEach((r) => {
        const isBrief = r.actionUrl === BRIEF_ACTION;
        if (wantsDevice && !appVisible) {
          void showDeviceNotification({ ...r, actionUrl: isBrief ? "/app?brief=1" : r.actionUrl });
        } else if (appVisible) {
          toast(r.title, {
            id: r.key, // Pass stable id to Sonner to strictly guarantee no duplicate/stacked toasts
            description: r.message,
            action: r.actionUrl
              ? {
                  label: "افتح",
                  onClick: () => {
                    if (isBrief) window.dispatchEvent(new Event("brain:open-brief"));
                    else router.push(r.actionUrl!);
                  },
                }
              : undefined,
          });
        }
      });
    };

    // Small delay so it doesn't fight with the initial page render / cloud sync.
    const first = setTimeout(run, 4000);
    const interval = setInterval(run, CHECK_EVERY_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") run();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);

    return () => {
      clearTimeout(first);
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [ready, actions, router]);

  return null;
}
