"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { BellRing, Clock, Send } from "lucide-react";
import { useBrain } from "@/components/store";
import { Switch } from "@/components/ui/switch";
import {
  notificationsSupported,
  requestDevicePermission,
  showDeviceNotification,
} from "@/components/notification-engine";
import { DEFAULT_REMINDER_HOUR } from "@/lib/reminders";

const HOURS = [17, 18, 19, 20, 21, 22, 23];

function hourLabel(h: number) {
  const twelve = h % 12 === 0 ? 12 : h % 12;
  return `${twelve}:00 ${h < 12 ? "ص" : "م"}`;
}

export function DeviceNotificationSettings() {
  const { state, actions } = useBrain();
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");

  useEffect(() => {
    setPermission(notificationsSupported() ? Notification.permission : "unsupported");
  }, []);

  const enabled = !!state.settings?.enableDevicePush && permission === "granted";
  const reminderHour = state.settings?.reminderHour ?? DEFAULT_REMINDER_HOUR;

  const toggleDevice = async (on: boolean) => {
    if (!on) {
      actions.setSettings({ enableDevicePush: false });
      return;
    }
    const res = await requestDevicePermission();
    setPermission(res);
    if (res === "granted") {
      actions.setSettings({ enableDevicePush: true, enableNotifications: true });
      toast.success("تمام! إشعارات الجهاز اتفعّلت 🔔");
    } else if (res === "denied") {
      toast.error("المتصفح رافض الإشعارات — فعّلها من إعدادات الموقع/التطبيق في الجهاز.");
    } else if (res === "unsupported") {
      toast.error("الجهاز ده مش بيدعم الإشعارات. على الآيفون لازم تضيف التطبيق للشاشة الرئيسية الأول.");
    }
  };

  const sendTest = async () => {
    const r = {
      key: `test:${Date.now()}`,
      title: "🔔 تجربة إشعار",
      message: "لو شايف الرسالة دي يبقى التذكيرات شغالة تمام.",
      actionUrl: "/app",
    };
    actions.addNotification({ type: "system", title: r.title, message: r.message, actionUrl: r.actionUrl });
    if (enabled) {
      await showDeviceNotification(r);
      toast("اتبعت إشعار للجهاز — لو مظهرش، راجع إعدادات الإشعارات في الموبايل.");
    } else {
      toast("اتضاف إشعار تجريبي في الجرس 🔔 فوق.");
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
            <div className="text-sm font-bold text-zinc-200">إشعارات الجهاز</div>
            <div className="text-xs text-zinc-500">
              {permission === "unsupported"
                ? "غير مدعوم هنا — على الآيفون ضيف التطبيق للشاشة الرئيسية"
                : permission === "denied"
                  ? "مرفوضة من المتصفح — فعّلها من إعدادات الجهاز"
                  : "تذكيرات تظهر في شريط الإشعارات حتى لو التطبيق في الخلفية"}
            </div>
          </div>
        </div>
        <Switch
          checked={enabled}
          disabled={permission === "unsupported"}
          onCheckedChange={(v) => void toggleDevice(!!v)}
        />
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
        onClick={() => void sendTest()}
        className="flex items-center justify-center gap-2 rounded-xl border border-violet-400/20 bg-violet-500/10 px-3 py-2.5 text-xs font-bold text-violet-200 transition hover:border-violet-400/40"
      >
        <Send className="size-3.5" />
        ابعت إشعار تجريبي
      </button>
    </>
  );
}
