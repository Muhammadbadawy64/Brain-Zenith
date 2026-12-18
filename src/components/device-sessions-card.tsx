"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Laptop,
  Smartphone,
  Tablet,
  LogOut,
  RefreshCw,
  ShieldAlert,
  Loader2,
  Monitor,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { GlassCard } from "@/components/ui-extras";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  detectCurrentDevice,
  DeviceSessionRecord,
  heartbeatDeviceSession,
  listDeviceSessions,
  revokeAllOtherDeviceSessions,
  revokeDeviceSession,
} from "@/lib/device-sessions";

function formatLastActive(iso: string): string {
  const diffMin = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (diffMin < 2) return "نشط الآن";
  if (diffMin < 60) return `منذ ${diffMin} دقيقة`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `منذ ${diffHr} ساعة`;
  const diffDay = Math.floor(diffHr / 24);
  return `منذ ${diffDay} ${diffDay === 1 ? "يوم" : "أيام"}`;
}

function DeviceIcon({ type }: { type: string }) {
  if (type === "mobile") return <Smartphone className="size-4 text-sky-300" />;
  if (type === "tablet") return <Tablet className="size-4 text-violet-300" />;
  return <Laptop className="size-4 text-emerald-300" />;
}

export function DeviceSessionsCard({ onSignOutClick }: { onSignOutClick: () => void }) {
  const { user, signOutOtherDevices } = useAuth();
  const [sessions, setSessions] = useState<DeviceSessionRecord[]>([]);
  const [tableReady, setTableReady] = useState<boolean>(true);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [revokingAll, setRevokingAll] = useState(false);

  const currentDevice = detectCurrentDevice();

  const refresh = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      await heartbeatDeviceSession(user.id);
      const res = await listDeviceSessions(user.id);
      setSessions(res.sessions);
      setTableReady(res.tableReady);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleRevokeOne = async (deviceId: string, label: string) => {
    if (!user) return;
    setBusyId(deviceId);
    try {
      const ok = await revokeDeviceSession(user.id, deviceId);
      if (ok) {
        setSessions((prev) => prev.filter((s) => s.device_id !== deviceId));
        toast.success(`تم إنهاء جلسة «${label}» — سيتم تسجيل خروجه تلقائياً.`);
      } else {
        toast.error("تعذر إنهاء الجلسة، حاول مرة أخرى.");
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleRevokeAllOthers = async () => {
    if (!user) return;
    setRevokingAll(true);
    try {
      if (tableReady) {
        await revokeAllOtherDeviceSessions(user.id);
      }
      const res = await signOutOtherDevices();
      if (res.ok) {
        setSessions((prev) => prev.filter((s) => s.device_id === currentDevice.device_id));
        toast.success("تم تسجيل الخروج من جميع الأجهزة الأخرى.");
      } else {
        toast.error(res.error?.message || "تعذر تسجيل الخروج من الأجهزة الأخرى.");
      }
    } finally {
      setRevokingAll(false);
    }
  };

  const otherSessionsCount = sessions.filter((s) => s.device_id !== currentDevice.device_id).length;

  return (
    <GlassCard className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-lg bg-sky-500/15 text-sky-300">
            <Monitor className="size-4" />
          </span>
          <div>
            <div className="font-black text-sm">الأجهزة والجلسات النشطة</div>
            <div className="text-[0.68rem] text-zinc-400">
              تابع الأجهزة المفتوحة واقفل أي جلسة عن بُعد.
            </div>
          </div>
        </div>
        {user && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => void refresh()}
            disabled={loading}
            title="تحديث قائمة الأجهزة"
            className="text-zinc-400 hover:text-white"
          >
            <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
          </Button>
        )}
      </div>

      {/* Current Device Fallback (if guest or table not yet created) */}
      {!user || !tableReady ? (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/5">
                <DeviceIcon type={currentDevice.device_type} />
              </span>
              <div className="min-w-0">
                <div className="font-bold text-zinc-200 text-xs truncate">
                  {currentDevice.device_name} (هذا الجهاز)
                </div>
                <div className="text-[0.68rem] text-zinc-500">
                  {currentDevice.browser} · نشط الآن
                </div>
              </div>
            </div>
            <Badge variant="outline" className="bg-emerald-500/10 text-emerald-300 border-emerald-500/25 text-[0.6rem] shrink-0">
              نشط
            </Badge>
          </div>
          {user && !tableReady && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-500/20 bg-amber-500/5 p-2.5 text-[0.68rem] text-amber-200 leading-relaxed">
              <ShieldAlert className="size-4 shrink-0 mt-0.5 text-amber-400" />
              <span>
                لتفعيل عرض كل جهاز (لاب/موبايل) وقفله بالاسم عن بُعد، شغّل ملف{" "}
                <code className="font-mono text-amber-300">supabase/user_sessions.sql</code> في SQL Editor.
                (زر &quot;تسجيل الخروج من الأجهزة الأخرى&quot; يعمل فوراً من الآن!).
              </span>
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {sessions.length === 0 ? (
            <div className="text-xs text-zinc-500 py-2 text-center">جاري تحميل الأجهزة...</div>
          ) : (
            sessions.map((sess) => {
              const isCurrent = sess.device_id === currentDevice.device_id;
              return (
                <div
                  key={sess.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-3 text-sm"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/5">
                      <DeviceIcon type={sess.device_type} />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-zinc-200 text-xs truncate">
                          {sess.device_name}
                        </span>
                        {isCurrent && (
                          <Badge variant="outline" className="bg-emerald-500/10 text-emerald-300 border-emerald-500/25 text-[0.58rem] px-1.5 py-0">
                            هذا الجهاز
                          </Badge>
                        )}
                      </div>
                      <div className="text-[0.68rem] text-zinc-500 truncate">
                        {sess.browser} · {isCurrent ? "نشط الآن" : formatLastActive(sess.last_active_at)}
                      </div>
                    </div>
                  </div>

                  {!isCurrent && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busyId === sess.device_id}
                      onClick={() => void handleRevokeOne(sess.device_id, sess.device_name)}
                      className="h-7 px-2.5 text-[0.68rem] border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 shrink-0"
                    >
                      {busyId === sess.device_id ? (
                        <Loader2 className="size-3 animate-spin" />
                      ) : (
                        "إغلاق الجلسة"
                      )}
                    </Button>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {user && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={revokingAll}
            onClick={() => void handleRevokeAllOthers()}
            className="gap-1.5 border-amber-500/30 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20 text-xs h-8"
          >
            {revokingAll ? <Loader2 className="size-3.5 animate-spin" /> : <ShieldAlert className="size-3.5" />}
            <span>
              إغلاق جميع الأجهزة الأخرى{otherSessionsCount > 0 ? ` (${otherSessionsCount})` : ""}
            </span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 border-dashed border-rose-400/30 text-rose-400 hover:bg-rose-500/10 text-xs h-8"
            onClick={onSignOutClick}
          >
            <LogOut className="size-3.5" />
            <span>خروج من هذا الجهاز</span>
          </Button>
        </div>
      )}
    </GlassCard>
  );
}
