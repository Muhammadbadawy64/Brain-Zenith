"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { BellRing, Clock, Send, Loader2, CheckCircle2 } from "lucide-react";
import { useBrain } from "@/components/store";
import { useAuth } from "@/components/auth-provider";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  notificationsSupported,
  requestDevicePermission,
  showDeviceNotification,
} from "@/components/notification-engine";
import { DEFAULT_REMINDER_HOUR } from "@/lib/reminders";
import { detectCurrentDevice } from "@/lib/device-sessions";

const HOURS = [17, 18, 19, 20, 21, 22, 23];

function hourLabel(h: number) {
  const twelve = h % 12 === 0 ? 12 : h % 12;
  return `${twelve}:00 ${h < 12 ? "ص" : "م"}`;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

async function subscribeServerPush(): Promise<boolean> {
  const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  if (!vapidPublicKey || !("serviceWorker" in navigator) || !("PushManager" in window)) {
    return false;
  }
  try {
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey) as BufferSource,
      });
    }
    const dev = detectCurrentDevice();
    const res = await fetch("/api/push/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subscription: sub.toJSON(), deviceName: dev.device_name }),
    });
    return res.ok;
  } catch (err) {
    console.warn("Web Push subscribe failed:", err);
    return false;
  }
}

async function unsubscribeServerPush(): Promise<void> {
  if (!("serviceWorker" in navigator)) return;
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    if (sub) {
      const endpoint = sub.endpoint;
      await sub.unsubscribe();
      await fetch("/api/push/subscribe", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint }),
      });
    }
  } catch {
    /* ignore */
  }
}

export function DeviceNotificationSettings() {
  const { state, actions } = useBrain();
  const { user } = useAuth();
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState(false);

  const hasVapid = Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY);

  useEffect(() => {
    setPermission(notificationsSupported() ? Notification.permission : "unsupported");
    if ("serviceWorker" in navigator && "PushManager" in window) {
      navigator.serviceWorker
        .getRegistration()
        .then((reg) => reg?.pushManager.getSubscription())
        .then((sub) => setPushSubscribed(Boolean(sub)))
        .catch(() => {});
    }
  }, []);

  const enabled = !!state.settings?.enableDevicePush && permission === "granted";
  const reminderHour = state.settings?.reminderHour ?? DEFAULT_REMINDER_HOUR;

  const toggleDevice = async (on: boolean) => {
    if (!on) {
      setBusy(true);
      try {
        await unsubscribeServerPush();
        setPushSubscribed(false);
        actions.setSettings({ enableDevicePush: false });
      } finally {
        setBusy(false);
      }
      return;
    }

    setBusy(true);
    try {
      const res = await requestDevicePermission();
      setPermission(res);
      if (res === "granted") {
        actions.setSettings({ enableDevicePush: true, enableNotifications: true });
        if (user && hasVapid) {
          const ok = await subscribeServerPush();
          setPushSubscribed(ok);
          if (ok) {
            toast.success("تم تفعيل إشعارات الخلفية (PWA Push) على الجهاز!");
          } else {
            toast.success("اتفعّلت إشعارات الجهاز — تأكد من إعداد جدول push_subscriptions في Supabase.");
          }
        } else {
          toast.success("تمام! إشعارات الجهاز اتفعّلت.");
        }
      } else if (res === "denied") {
        toast.error("المتصفح رافض الإشعارات — فعّلها من إعدادات الموقع/التطبيق في الجهاز.");
      } else if (res === "unsupported") {
        toast.error("الجهاز ده مش بيدعم الإشعارات. على الآيفون لازم تضيف التطبيق للشاشة الرئيسية الأول.");
      }
    } finally {
      setBusy(false);
    }
  };

  const sendTest = async () => {
    setTesting(true);
    try {
      const r = {
        key: `test:${Date.now()}`,
        title: "تجربة إشعار Brain Zenith",
        message: "لو شايف الرسالة دي يبقى التذكيرات شغالة تمام.",
        actionUrl: "/app",
      };
      actions.addNotification({ type: "system", title: r.title, message: r.message, actionUrl: r.actionUrl });

      if (enabled && user && hasVapid && pushSubscribed) {
        const res = await fetch("/api/push/test", { method: "POST" });
        if (res.ok) {
          toast.success("اتبعت إشعار Push حقيقي من السيرفر للموبايل!");
          return;
        }
      }

      if (enabled) {
        await showDeviceNotification(r);
        toast("اتبعت إشعار محلي للجهاز — لو مظهرش راجع إعدادات الموبايل.");
      } else {
        toast("اتضاف إشعار تجريبي في الجرس فوق.");
      }
    } finally {
      setTesting(false);
    }
  };

  return (
    <>
      <div className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/5 text-zinc-400">
            <BellRing className="size-3.5" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-sm font-bold text-zinc-200">إشعارات الجهاز (PWA)</span>
              {pushSubscribed && (
                <Badge variant="outline" className="gap-1 border-emerald-500/30 bg-emerald-500/10 text-emerald-300 text-[0.55rem] px-1.5 py-0">
                  <CheckCircle2 className="size-2.5" />
                  Push متصل
                </Badge>
              )}
            </div>
            <div className="text-xs text-zinc-500">
              {permission === "unsupported"
                ? "غير مدعوم هنا — على الآيفون ضيف التطبيق للشاشة الرئيسية"
                : permission === "denied"
                  ? "مرفوضة من المتصفح — فعّلها من إعدادات الجهاز"
                  : pushSubscribed
                    ? "هتوصلك الإشعارات حتى لو التطبيق مقفول تماماً"
                    : "تذكيرات تظهر في شريط الإشعارات على الموبايل"}
            </div>
          </div>
        </div>
        {busy ? (
          <Loader2 className="size-4 animate-spin text-violet-300 shrink-0" />
        ) : (
          <Switch
            checked={enabled}
            disabled={permission === "unsupported"}
            onCheckedChange={(v) => void toggleDevice(!!v)}
          />
        )}
      </div>

      <div className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/5 text-zinc-400">
            <Clock className="size-3.5" />
          </span>
          <div className="min-w-0">
            <div className="text-sm font-bold text-zinc-200">ميعاد التذكير اليومي</div>
            <div className="text-xs text-zinc-500">بعد الساعة دي هفكرك باللي لسه معملتوش النهارده</div>
          </div>
        </div>
        <select
          value={reminderHour}
          onChange={(e) => actions.setSettings({ reminderHour: Number(e.target.value) })}
          className="rounded-lg border border-white/10 bg-[#17171f] px-2 py-1.5 text-xs font-bold text-zinc-200 outline-none focus:border-violet-400/40"
        >
          {HOURS.map((h) => (
            <option key={h} value={h}>
              {hourLabel(h)}
            </option>
          ))}
        </select>
      </div>

      <button
        type="button"
        disabled={testing}
        onClick={() => void sendTest()}
        className="flex items-center justify-center gap-2 rounded-xl border border-violet-400/20 bg-violet-500/10 px-3 py-2.5 text-xs font-bold text-violet-200 transition hover:border-violet-400/40 disabled:opacity-60 cursor-pointer"
      >
        {testing ? <Loader2 className="size-3.5 animate-spin" /> : <Send className="size-3.5" />}
        ابعت إشعار تجريبي
      </button>
    </>
  );
}
