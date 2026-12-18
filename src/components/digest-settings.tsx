"use client";

import { BellRing, CalendarClock, Layers, ListChecks, Moon, Sun, Sparkles } from "lucide-react";
import { useBrain } from "@/components/store";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type { AppSettings } from "@/lib/types";

const MORNING_HOURS = [5, 6, 7, 8, 9, 10, 11];
const EVENING_HOURS = [17, 18, 19, 20, 21, 22, 23];

function hourLabel(h: number) {
  const twelve = h % 12 === 0 ? 12 : h % 12;
  return `${twelve}:00 ${h < 12 ? "ص" : "م"}`;
}

const CATEGORIES: { key: keyof AppSettings; emoji: string; label: string; desc: string }[] = [
  { key: "notifySchedule", emoji: "📅", label: "الجدول الأسبوعي", desc: "مهامك اليومية (بدون تكرار دروس مخطط الدراسة)" },
  { key: "notifyGoals", emoji: "🎯", label: "الأهداف والعادات اليومية", desc: "تسجيل حالة أهدافك وإيقاع الأسبوع" },
  { key: "notifyStudy", emoji: "📚", label: "مخطط الدراسة والكورسات", desc: "الدروس المجدولة النهارده" },
  { key: "notifyProblems", emoji: "🧠", label: "بنك المشاكل (مشكلة التركيز)", desc: "المشاكل اللي قيد الحل" },
  { key: "notifyCompass", emoji: "🧭", label: "البوصلة والرسالة", desc: "مهام جلسات البوصلة المفتوحة" },
  { key: "notifyIncubator", emoji: "🧪", label: "الحاضنة والمختبر", desc: "طقس الحضانة وتجاربك الجارية" },
  { key: "notifyStudio", emoji: "🎬", label: "الاستوديو والإنتاج", desc: "المنشورات المجدولة" },
  { key: "notifyReview", emoji: "📊", label: "المراجعة الأسبوعية", desc: "تذكير آخر الأسبوع بالمراجعة" },
  { key: "notifyJournal", emoji: "📝", label: "اليوميات", desc: "تذكير كتابة وقفة اليوم" },
];

export function DigestSettings() {
  const { state, actions } = useBrain();
  const s = state.settings;
  const digestMode = s?.digestMode !== false;
  const morningHour = s?.morningDigestHour ?? 8;
  const eveningHour = s?.eveningDigestHour ?? 21;

  const set = (patch: Partial<AppSettings>) => actions.setSettings(patch);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <span className="grid size-8 place-items-center rounded-lg bg-fuchsia-500/15 text-fuchsia-300">
          <Sparkles className="size-4" />
        </span>
        <div>
          <div className="font-black">الموجز الذكي</div>
          <div className="text-[0.65rem] text-zinc-400">
            بدل ما تزعّجك طول اليوم، هجمعلك اللي محتاج تركيز في نشرة واحدة صباح ومساء.
          </div>
        </div>
      </div>

      {/* Mode selector */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {[
          {
            on: digestMode,
            onSelect: () => set({ digestMode: true }),
            icon: Layers,
            title: "الموجز المجمع الذكي",
            badge: "موصى به",
            desc: "نشرة صباح + إغلاق مساء",
          },
          {
            on: !digestMode,
            onSelect: () => set({ digestMode: false }),
            icon: ListChecks,
            title: "إشعارات منفصلة",
            desc: "تنبيه مستقل لكل قسم طول اليوم",
          },
        ].map((m) => (
          <button
            key={m.title}
            type="button"
            onClick={m.onSelect}
            className={cn(
              "flex items-start gap-3 rounded-xl border p-3 text-start transition",
              m.on
                ? "border-fuchsia-400/50 bg-fuchsia-500/10"
                : "border-white/10 bg-white/[0.02] hover:border-white/20"
            )}
          >
            <span
              className={cn(
                "grid size-8 shrink-0 place-items-center rounded-lg",
                m.on ? "bg-brain-gradient text-white" : "bg-white/5 text-zinc-400"
              )}
            >
              <m.icon className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5">
                <span className="text-[0.8rem] font-black text-zinc-100">{m.title}</span>
                {m.badge && (
                  <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[0.55rem] font-bold text-emerald-300">
                    {m.badge}
                  </span>
                )}
              </span>
              <span className="mt-0.5 block text-[0.65rem] text-zinc-500">{m.desc}</span>
            </span>
          </button>
        ))}
      </div>

      {/* Timing */}
      {digestMode && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <TimeRow
            icon={<Sun className="size-3.5" />}
            title="توقيت نشرة الصباح"
            value={morningHour}
            hours={MORNING_HOURS}
            onChange={(h) => set({ morningDigestHour: h })}
          />
          <TimeRow
            icon={<Moon className="size-3.5" />}
            title="توقيت نشرة المساء"
            value={eveningHour}
            hours={EVENING_HOURS}
            onChange={(h) => set({ eveningDigestHour: h })}
          />
        </div>
      )}

      {/* Category matrix */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-1.5 text-[0.65rem] font-black text-zinc-500">
          <BellRing className="size-3" />
          الأقسام اللي توصلك إشعارات عنها
        </div>
        {CATEGORIES.map((c) => {
          const on = s?.[c.key] !== false;
          return (
            <div
              key={c.key}
              className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2.5"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-white/5 text-sm">
                  {c.emoji}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-[0.78rem] font-bold text-zinc-200">{c.label}</div>
                  <div className="truncate text-[0.62rem] text-zinc-500">{c.desc}</div>
                </div>
              </div>
              <Switch checked={on} onCheckedChange={(v) => set({ [c.key]: !!v } as Partial<AppSettings>)} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TimeRow({
  icon,
  title,
  value,
  hours,
  onChange,
}: {
  icon: React.ReactNode;
  title: string;
  value: number;
  hours: number[];
  onChange: (h: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/5 text-zinc-400">
          {icon}
        </span>
        <div className="min-w-0 flex items-center gap-1.5">
          <CalendarClock className="size-3 text-zinc-500" />
          <span className="text-[0.78rem] font-bold text-zinc-200">{title}</span>
        </div>
      </div>
      <select
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="rounded-lg border border-white/10 bg-[#17171f] px-2 py-1.5 text-xs font-bold text-zinc-200 outline-none focus:border-fuchsia-400/40"
      >
        {hours.map((h) => (
          <option key={h} value={h}>
            {hourLabel(h)}
          </option>
        ))}
      </select>
    </div>
  );
}
