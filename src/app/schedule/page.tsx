"use client";

import { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Zap,
  Printer,
  Copy,
  Check,
  RotateCcw,
  Sparkles,
  Target,
  Flame,
  Clock,
  BookOpen,
  Puzzle,
  Briefcase,
  Layers,
  Heart,
  Edit3,
  X,
  CheckCircle2,
  Save,
  Download,
  AlertCircle,
  HelpCircle,
} from "lucide-react";
import { toast } from "sonner";
import { useBrain } from "@/components/store";
import {
  WeeklyScheduleWeek,
  WeeklyScheduleSlot,
  WeeklyRoleGoal,
  SelfRolesGoals,
  ScheduleBlockType,
  RoutineTemplateSlot,
} from "@/lib/types";
import {
  startOfWeek,
  addDays,
  today,
  toLocalDay,
  createDefaultScheduleWeek,
  DEFAULT_ROUTINE_TEMPLATE,
} from "@/lib/db";
import {
  GlassCard,
  PageHeader,
  GradientButton,
  celebrate,
  ARABIC_MONTHS,
} from "@/components/ui-extras";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ConfirmDialog } from "@/components/confirm";
import { cn } from "@/lib/utils";

const DAY_NAMES = ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];

const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23];

function formatHour(h: number): string {
  if (h === 12) return "12pm";
  if (h > 12) return `${h - 12}pm`;
  return `${h}am`;
}

function formatHourArabic(h: number): string {
  if (h === 12) return "12:00 ظهراً";
  if (h > 12) return `${h - 12}:00 مساءً`;
  return `${h}:00 صباحاً`;
}

const BLOCK_TYPES: Record<
  ScheduleBlockType,
  { label: string; icon: any; defaultColor: string; bg: string; text: string; border: string }
> = {
  prayer: {
    label: "صلاة / عبادة",
    icon: Sparkles,
    defaultColor: "emerald",
    bg: "bg-emerald-500/20",
    text: "text-emerald-300",
    border: "border-emerald-500/30",
  },
  work: {
    label: "دوام / عمل روتيني",
    icon: Briefcase,
    defaultColor: "sky",
    bg: "bg-sky-500/20",
    text: "text-sky-300",
    border: "border-sky-500/30",
  },
  study: {
    label: "دراسة ومذاكرة",
    icon: BookOpen,
    defaultColor: "violet",
    bg: "bg-violet-500/20",
    text: "text-violet-300",
    border: "border-violet-500/30",
  },
  problem: {
    label: "حل مشكلة",
    icon: Puzzle,
    defaultColor: "rose",
    bg: "bg-rose-500/20",
    text: "text-rose-300",
    border: "border-rose-500/30",
  },
  passion: {
    label: "شغف وتجربة",
    icon: Flame,
    defaultColor: "amber",
    bg: "bg-amber-500/20",
    text: "text-amber-300",
    border: "border-amber-500/30",
  },
  routine: {
    label: "روتين / عادات",
    icon: RotateCcw,
    defaultColor: "teal",
    bg: "bg-teal-500/20",
    text: "text-teal-300",
    border: "border-teal-500/30",
  },
  personal: {
    label: "شخصي / صحة",
    icon: Heart,
    defaultColor: "fuchsia",
    bg: "bg-fuchsia-500/20",
    text: "text-fuchsia-300",
    border: "border-fuchsia-500/30",
  },
  custom: {
    label: "مخصص",
    icon: Target,
    defaultColor: "indigo",
    bg: "bg-indigo-500/20",
    text: "text-indigo-300",
    border: "border-indigo-500/30",
  },
};

const COLOR_CLASSES: Record<string, { bg: string; text: string; border: string }> = {
  emerald: { bg: "bg-emerald-500/20", text: "text-emerald-300", border: "border-emerald-500/40" },
  sky: { bg: "bg-sky-500/20", text: "text-sky-300", border: "border-sky-500/40" },
  violet: { bg: "bg-violet-500/20", text: "text-violet-300", border: "border-violet-500/40" },
  amber: { bg: "bg-amber-500/20", text: "text-amber-300", border: "border-amber-500/40" },
  fuchsia: { bg: "bg-fuchsia-500/20", text: "text-fuchsia-300", border: "border-fuchsia-500/40" },
  rose: { bg: "bg-rose-500/20", text: "text-rose-300", border: "border-rose-500/40" },
  teal: { bg: "bg-teal-500/20", text: "text-teal-300", border: "border-teal-500/40" },
  indigo: { bg: "bg-indigo-500/20", text: "text-indigo-300", border: "border-indigo-500/40" },
};

export default function SchedulePage() {
  const { state, actions } = useBrain();

  // Current active weekKey (defaults to this week's Saturday)
  const [currentWeekKey, setCurrentWeekKey] = useState<string>(() => startOfWeek());

  // Week days array [Saturday ... Friday]
  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const dateStr = addDays(currentWeekKey, i);
      const d = new Date(dateStr + "T00:00:00");
      return {
        offset: i,
        name: DAY_NAMES[i],
        dateStr,
        dayNum: d.getDate(),
        monthNum: d.getMonth() + 1,
        isToday: dateStr === today(),
      };
    });
  }, [currentWeekKey]);

  // Current week data (guaranteed fallback)
  const weekData: WeeklyScheduleWeek = useMemo(() => {
    const existing = state.weeklySchedules?.[currentWeekKey];
    if (existing) return existing;
    return createDefaultScheduleWeek(currentWeekKey);
  }, [state.weeklySchedules, currentWeekKey]);

  // Date range label: e.g. "31 أكتوبر - 6 نوفمبر"
  const weekRangeLabel = useMemo(() => {
    if (weekDays.length < 7) return "";
    const start = weekDays[0];
    const end = weekDays[6];
    const startMonth = ARABIC_MONTHS[start.monthNum - 1];
    const endMonth = ARABIC_MONTHS[end.monthNum - 1];
    if (start.monthNum === end.monthNum) {
      return `${start.dayNum} - ${end.dayNum} ${startMonth}`;
    }
    return `${start.dayNum} ${startMonth} - ${end.dayNum} ${endMonth}`;
  }, [weekDays]);

  // Modals state
  const [slotModalOpen, setSlotModalOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState<{
    date: string;
    hour: number;
    title: string;
    type: ScheduleBlockType;
    color: string;
    notes: string;
    repeatAllWeek: boolean;
  } | null>(null);

  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [roleModalOpen, setRoleModalOpen] = useState<{
    category: "passion" | "other";
    roleName: string;
    goal: string;
  } | null>(null);

  // Week Navigation
  const prevWeek = () => {
    setCurrentWeekKey((prev) => addDays(prev, -7));
  };
  const nextWeek = () => {
    setCurrentWeekKey((prev) => addDays(prev, 7));
  };
  const goToday = () => {
    setCurrentWeekKey(startOfWeek());
  };

  // Energy Stepper (+ / -)
  const handleEnergyDelta = (dateStr: string, delta: number) => {
    const current = weekData.energyLevels?.[dateStr] || 0;
    const next = current + delta;
    if (next <= 0) {
      actions.setWeeklyEnergyLevel(currentWeekKey, dateStr, 0);
    } else {
      actions.setWeeklyEnergyLevel(currentWeekKey, dateStr, Math.min(10, next));
    }
  };

  // Open slot dialog
  const openNewSlotDialog = (dateStr: string, hour: number) => {
    const existing = weekData.slots?.[dateStr]?.[hour];
    setEditingSlot({
      date: dateStr,
      hour,
      title: existing?.title || "",
      type: existing?.type || "work",
      color: existing?.color || BLOCK_TYPES[existing?.type || "work"]?.defaultColor || "sky",
      notes: existing?.notes || "",
      repeatAllWeek: false,
    });
    setSlotModalOpen(true);
  };

  // Save slot
  const handleSaveSlot = () => {
    if (!editingSlot || !editingSlot.title.trim()) {
      toast.error("يرجى كتابة عنوان النشاط أو البلوك الزمني");
      return;
    }

    if (editingSlot.repeatAllWeek) {
      // Repeat for all 7 days of this week at this hour
      weekDays.forEach((wd) => {
        actions.setScheduleSlot(currentWeekKey, wd.dateStr, editingSlot.hour, {
          title: editingSlot.title.trim(),
          type: editingSlot.type,
          color: editingSlot.color,
          notes: editingSlot.notes,
        });
      });
      toast.success(`تم تثبيت "${editingSlot.title}" طوال الأسبوع في تمام ${formatHourArabic(editingSlot.hour)}`);
    } else {
      actions.setScheduleSlot(currentWeekKey, editingSlot.date, editingSlot.hour, {
        title: editingSlot.title.trim(),
        type: editingSlot.type,
        color: editingSlot.color,
        notes: editingSlot.notes,
      });
      toast.success("تم حفظ البلوك الزمني بنجاح");
    }

    setSlotModalOpen(false);
    setEditingSlot(null);
  };

  // Delete single slot
  const handleDeleteSlot = () => {
    if (!editingSlot) return;
    actions.clearScheduleSlot(currentWeekKey, editingSlot.date, editingSlot.hour);
    toast.success("تم مسح البلوك الزمني");
    setSlotModalOpen(false);
    setEditingSlot(null);
  };

  // Toggle slot completion
  const handleToggleSlotCompleted = (dateStr: string, hour: number, e: React.MouseEvent) => {
    e.stopPropagation();
    actions.toggleScheduleSlotCompleted(currentWeekKey, dateStr, hour);
    const slot = weekData.slots?.[dateStr]?.[hour];
    if (slot && !slot.completed) {
      celebrate("streak");
      toast.success("تم إنجاز البلوك الزمني! 🔥");
    }
  };

  // Clear all times
  const handleConfirmClearWeek = () => {
    actions.clearWeekScheduleSlots(currentWeekKey);
    toast.success("تم مسح جميع أوقات الأسبوع الحالي");
    setClearConfirmOpen(false);
  };

  // Fill routine
  const handleFillRoutine = () => {
    actions.applyRoutineTemplate(currentWeekKey);
    celebrate("streak");
    toast.success("تم تعبئة الروتين والثوابت للأسبوع الحالي بنجاح! ⚡");
  };

  // Save as routine
  const handleSaveAsRoutine = () => {
    actions.saveWeekAsRoutineTemplate(currentWeekKey);
    toast.success("تم حفظ خريطة هذا الأسبوع كقالب روتين دائم! 💾");
  };

  // Add Role
  const handleSaveRole = () => {
    if (!roleModalOpen || !roleModalOpen.roleName.trim()) {
      toast.error("يرجى كتابة اسم الدور");
      return;
    }
    actions.addWeeklyRole(
      currentWeekKey,
      roleModalOpen.category,
      roleModalOpen.roleName.trim(),
      roleModalOpen.goal.trim()
    );
    toast.success("تمت إضافة الدور بنجاح");
    setRoleModalOpen(null);
  };

  // Quick import sources
  const quickPriorities = useMemo(() => {
    return (state.priorities || [])
      .filter((p) => !p.archived)
      .flatMap((p) => (p.goals && p.goals.length > 0 ? p.goals.map((g) => ({ title: `${p.title}: ${g.title}`, type: "prayer" as const })) : [{ title: p.title, type: "prayer" as const }]));
  }, [state.priorities]);

  const quickCourses = useMemo(() => {
    return (state.courses || []).map((c) => ({ title: `دراسة: ${c.title}`, type: "study" as const }));
  }, [state.courses]);

  const quickProblems = useMemo(() => {
    return (state.problems || []).filter((p) => p.status !== "solved").map((p) => ({ title: `حل مشكلة: ${p.title}`, type: "problem" as const }));
  }, [state.problems]);

  const quickExperiments = useMemo(() => {
    return (state.experiments || [])
      .filter((e) => !e.verdict)
      .map((e) => ({ title: `تجربة شغف: ${e.interestName}`, type: "passion" as const }));
  }, [state.experiments]);

  // Copy schedule as text
  const handleCopyTextSchedule = () => {
    let text = `📅 جدول أسبوع (${weekRangeLabel})\n\n`;
    text += `🎯 أدواري تجاه نفسي:\n`;
    text += `• روحانياً: ${weekData.selfGoals?.spiritual || "–"}\n`;
    text += `• جسدياً: ${weekData.selfGoals?.physical || "–"}\n`;
    text += `• ذهنياً: ${weekData.selfGoals?.mental || "–"}\n`;
    text += `• نفسياً: ${weekData.selfGoals?.psychological || "–"}\n`;
    text += `• اجتماعياً: ${weekData.selfGoals?.social || "–"}\n\n`;

    weekDays.forEach((wd) => {
      text += `━━━━━━━━━━━━━━━━━━━━\n📌 ${wd.name} (${wd.dateStr}) [طاقة: ${weekData.energyLevels?.[wd.dateStr] || "-"}/10]:\n`;
      const daySlots = weekData.slots?.[wd.dateStr] || {};
      const hours = Object.keys(daySlots).map(Number).sort((a, b) => a - b);
      if (hours.length === 0) {
        text += `  (لا توجد مواعيد مسجلة)\n`;
      } else {
        hours.forEach((h) => {
          const s = daySlots[h];
          text += `  • ${formatHourArabic(h)}: ${s.title}${s.completed ? " (منجز ✔️)" : ""}\n`;
        });
      }
    });

    navigator.clipboard.writeText(text);
    toast.success("تم نسخ ملخص الجدول إلى الحافظة!");
  };

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 p-3 sm:p-5 lg:p-6" dir="rtl">
      {/* 1. Header & Week Controller */}
      <div className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#0d0d12]/90 p-4 sm:flex-row sm:items-center sm:justify-between shadow-2xl backdrop-blur-xl">
        {/* Left: Actions Buttons matching user screenshots */}
        <div className="flex flex-wrap items-center gap-2 order-2 sm:order-1">
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setClearConfirmOpen(true)}
            className="gap-1.5 bg-rose-500/10 text-rose-300 border border-rose-500/30 hover:bg-rose-500/20 text-xs font-bold"
          >
            <Trash2 className="size-3.5" />
            <span>مسح الأوقات</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={goToday}
            className="gap-1.5 border-white/10 text-xs text-zinc-300 hover:text-white"
          >
            <RotateCcw className="size-3.5" />
            <span>الأسبوع الحالي</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleFillRoutine}
            className="gap-1.5 border-violet-500/30 bg-violet-500/10 text-violet-200 hover:bg-violet-500/20 text-xs font-bold"
          >
            <Zap className="size-3.5 text-amber-300" />
            <span>تعبئة الروتين</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleSaveAsRoutine}
            title="حفظ كل أوقات هذا الأسبوع كقالب روتين دائم"
            className="gap-1.5 border-amber-500/30 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20 text-xs font-bold"
          >
            <Save className="size-3.5" />
            <span>حفظ كروتين</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setExportModalOpen(true)}
            className="gap-1.5 border-white/15 bg-white/[0.04] text-xs font-bold text-zinc-200 hover:bg-white/[0.08]"
          >
            <Printer className="size-3.5" />
            <span>تصدير الجدول</span>
          </Button>
        </div>

        {/* Right: Date Range Navigator with < > */}
        <div className="flex items-center justify-between sm:justify-end gap-3 order-1 sm:order-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={nextWeek}
            className="size-8 rounded-lg border border-white/10 hover:bg-white/10"
            title="الأسبوع التالي"
          >
            <ChevronRight className="size-4 text-zinc-200" />
          </Button>

          <div className="text-center sm:text-right">
            <span className="text-base sm:text-lg font-black tracking-wide text-zinc-50 font-feature-latin">
              {weekRangeLabel}
            </span>
          </div>

          <Button
            variant="ghost"
            size="icon"
            onClick={prevWeek}
            className="size-8 rounded-lg border border-white/10 hover:bg-white/10"
            title="الأسبوع السابق"
          >
            <ChevronLeft className="size-4 text-zinc-200" />
          </Button>
        </div>
      </div>

      {/* 2. Main Schedule Layout: Table + Roles Sidebar */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
        {/* Left Area (in RTL): The Calendar Grid (8 cols in LG) */}
        <div className="lg:col-span-8 xl:col-span-9 flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0e0d15]/80 shadow-2xl backdrop-blur-md">
          {/* Calendar Horizontal Scroll Container */}
          <div className="overflow-x-auto thin-scrollbar">
            <table className="w-full min-w-[700px] border-collapse text-right text-xs">
              {/* Row 1: Days Header */}
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.02]">
                  {/* Hours Label Column */}
                  <th className="w-16 p-2.5 text-center text-[0.72rem] font-black text-zinc-400 border-l border-white/10 bg-black/20">
                    الوقت
                  </th>
                  {weekDays.map((wd) => (
                    <th
                      key={wd.dateStr}
                      className={cn(
                        "p-2.5 text-center border-l border-white/5 transition",
                        wd.isToday && "bg-violet-500/10"
                      )}
                    >
                      <div className="flex flex-col items-center gap-0.5">
                        <span
                          className={cn(
                            "text-xs font-black",
                            wd.isToday ? "text-amber-300" : "text-zinc-100"
                          )}
                        >
                          {wd.name}
                        </span>
                        <span className="font-mono text-[0.65rem] text-zinc-400 font-feature-latin">
                          {wd.dateStr}
                        </span>
                        {wd.isToday && (
                          <span className="rounded-full bg-amber-400/20 px-1.5 py-0.2 text-[0.55rem] font-bold text-amber-300">
                            اليوم
                          </span>
                        )}
                      </div>
                    </th>
                  ))}
                </tr>

                {/* Row 2: Energy / Effort Level Stepper Row */}
                <tr className="border-b border-white/10 bg-violet-950/20">
                  <th className="p-2 text-center text-[0.65rem] font-bold text-zinc-400 border-l border-white/10 leading-tight">
                    مستوى الطاقة
                    <span className="block text-[0.55rem] text-zinc-500 font-mono">(1-10)</span>
                  </th>
                  {weekDays.map((wd) => {
                    const energy = weekData.energyLevels?.[wd.dateStr] || 0;
                    const energyBadgeColor =
                      energy >= 8
                        ? "text-rose-300 border-rose-500/30 bg-rose-500/10"
                        : energy >= 5
                        ? "text-amber-300 border-amber-500/30 bg-amber-500/10"
                        : energy > 0
                        ? "text-emerald-300 border-emerald-500/30 bg-emerald-500/10"
                        : "text-zinc-500 border-white/5 bg-white/[0.02]";

                    return (
                      <td key={`energy-${wd.dateStr}`} className="p-1.5 text-center border-l border-white/5">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleEnergyDelta(wd.dateStr, -1)}
                            className="size-5 grid place-items-center rounded border border-white/10 bg-white/[0.04] text-zinc-400 hover:text-white hover:bg-white/10 active:scale-95 text-xs"
                            title="تقليل مستوى الجهد"
                          >
                            -
                          </button>
                          <span
                            className={cn(
                              "min-w-6 rounded border px-1 py-0.5 text-[0.68rem] font-bold font-mono",
                              energyBadgeColor
                            )}
                          >
                            {energy > 0 ? energy : "–"}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleEnergyDelta(wd.dateStr, 1)}
                            className="size-5 grid place-items-center rounded border border-white/10 bg-white/[0.04] text-zinc-400 hover:text-white hover:bg-white/10 active:scale-95 text-xs"
                            title="زيادة مستوى الجهد"
                          >
                            +
                          </button>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              </thead>

              {/* Hourly Grid Rows */}
              <tbody>
                {HOURS.map((hour) => (
                  <tr
                    key={`hour-${hour}`}
                    className="border-b border-white/[0.04] hover:bg-white/[0.01] transition"
                  >
                    {/* Hour Column */}
                    <td className="p-1.5 text-center font-mono text-[0.7rem] text-zinc-400 font-bold border-l border-white/10 bg-black/10 select-none">
                      {formatHour(hour)}
                    </td>

                    {/* Day Cells */}
                    {weekDays.map((wd) => {
                      const slot = weekData.slots?.[wd.dateStr]?.[hour];
                      const slotType = slot ? BLOCK_TYPES[slot.type] : null;
                      const colorStyle = slot ? COLOR_CLASSES[slot.color || "violet"] || COLOR_CLASSES.violet : null;

                      return (
                        <td
                          key={`${wd.dateStr}-${hour}`}
                          onClick={() => openNewSlotDialog(wd.dateStr, hour)}
                          className={cn(
                            "group relative h-12 p-1 border-l border-white/5 align-top cursor-pointer transition",
                            wd.isToday && "bg-violet-500/[0.03]",
                            !slot && "hover:bg-white/[0.04]"
                          )}
                        >
                          {slot ? (
                            <div
                              className={cn(
                                "flex h-full w-full flex-col justify-between rounded-lg border p-1.5 transition select-none shadow-sm",
                                colorStyle?.bg,
                                colorStyle?.border,
                                slot.completed && "opacity-50 line-through bg-black/40"
                              )}
                            >
                              <div className="flex items-start justify-between gap-1">
                                <span
                                  className={cn(
                                    "font-bold text-[0.72rem] leading-tight truncate",
                                    slot.completed ? "text-zinc-400 line-through" : colorStyle?.text
                                  )}
                                  title={slot.title}
                                >
                                  {slot.title}
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => handleToggleSlotCompleted(wd.dateStr, hour, e)}
                                  className={cn(
                                    "size-3.5 shrink-0 rounded grid place-items-center border transition",
                                    slot.completed
                                      ? "bg-emerald-500 border-emerald-400 text-white"
                                      : "border-white/20 text-transparent hover:border-white/50"
                                  )}
                                  title={slot.completed ? "إلغاء الإنجاز" : "تعليم كمنجز"}
                                >
                                  <Check className="size-2.5 stroke-[3]" />
                                </button>
                              </div>

                              {slot.notes && (
                                <span className="text-[0.58rem] text-zinc-400 truncate mt-0.5">
                                  {slot.notes}
                                </span>
                              )}
                            </div>
                          ) : (
                            <div className="grid h-full w-full place-items-center opacity-0 group-hover:opacity-100 transition">
                              <span className="grid size-5 place-items-center rounded-full bg-white/10 text-zinc-300">
                                <Plus className="size-3" />
                              </span>
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Area (in RTL): Roles & Weekly Goals Sidebar (4 cols in LG) */}
        <div className="lg:col-span-4 xl:col-span-3 flex flex-col gap-3.5">
          {/* Card: الأدوار والأهداف الأسبوعية */}
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d0d14]/90 shadow-2xl backdrop-blur-md">
            {/* Sidebar Header */}
            <div className="border-b border-white/10 bg-purple-950/40 p-3 text-center">
              <span className="text-xs font-black tracking-wide text-purple-200">
                الأدوار والأهداف الأسبوعية
              </span>
            </div>

            <div className="flex flex-col divide-y divide-white/5 p-1">
              {/* SECTION 1: دورك تجاه نفسك */}
              <div className="flex flex-col">
                <div className="bg-purple-900/30 px-3 py-1.5 text-[0.72rem] font-black text-purple-300">
                  دورك تجاه نفسك
                </div>
                <div className="flex flex-col gap-1.5 p-2.5">
                  {/* روحانياً */}
                  <div className="flex flex-col gap-1">
                    <span className="text-[0.68rem] font-bold text-zinc-300">
                      :: روحانياً (Spiritual)
                    </span>
                    <Input
                      placeholder="الهدف..."
                      value={weekData.selfGoals?.spiritual || ""}
                      onChange={(e) =>
                        actions.updateSelfGoal(currentWeekKey, "spiritual", e.target.value)
                      }
                      className="h-7 text-xs bg-black/40 border-white/10 focus:border-purple-400/50"
                    />
                  </div>

                  {/* جسدياً */}
                  <div className="flex flex-col gap-1">
                    <span className="text-[0.68rem] font-bold text-zinc-300">
                      :: جسدياً (Physical)
                    </span>
                    <Input
                      placeholder="الهدف..."
                      value={weekData.selfGoals?.physical || ""}
                      onChange={(e) =>
                        actions.updateSelfGoal(currentWeekKey, "physical", e.target.value)
                      }
                      className="h-7 text-xs bg-black/40 border-white/10 focus:border-purple-400/50"
                    />
                  </div>

                  {/* ذهنياً */}
                  <div className="flex flex-col gap-1">
                    <span className="text-[0.68rem] font-bold text-zinc-300">
                      :: ذهنياً (Mental)
                    </span>
                    <Input
                      placeholder="الهدف..."
                      value={weekData.selfGoals?.mental || ""}
                      onChange={(e) =>
                        actions.updateSelfGoal(currentWeekKey, "mental", e.target.value)
                      }
                      className="h-7 text-xs bg-black/40 border-white/10 focus:border-purple-400/50"
                    />
                  </div>

                  {/* نفسياً */}
                  <div className="flex flex-col gap-1">
                    <span className="text-[0.68rem] font-bold text-zinc-300">
                      :: نفسياً (Psychological)
                    </span>
                    <Input
                      placeholder="الهدف..."
                      value={weekData.selfGoals?.psychological || ""}
                      onChange={(e) =>
                        actions.updateSelfGoal(currentWeekKey, "psychological", e.target.value)
                      }
                      className="h-7 text-xs bg-black/40 border-white/10 focus:border-purple-400/50"
                    />
                  </div>

                  {/* اجتماعياً/عاطفياً */}
                  <div className="flex flex-col gap-1">
                    <span className="text-[0.68rem] font-bold text-zinc-300">
                      :: اجتماعياً/عاطفياً (Social/Emotional)
                    </span>
                    <Input
                      placeholder="الهدف..."
                      value={weekData.selfGoals?.social || ""}
                      onChange={(e) =>
                        actions.updateSelfGoal(currentWeekKey, "social", e.target.value)
                      }
                      className="h-7 text-xs bg-black/40 border-white/10 focus:border-purple-400/50"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 2: أدوارك تجاه شغفك */}
              <div className="flex flex-col">
                <div className="flex items-center justify-between bg-violet-950/40 px-3 py-1.5">
                  <span className="text-[0.72rem] font-black text-violet-300">
                    أدوارك تجاه شغفك
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setRoleModalOpen({
                        category: "passion",
                        roleName: "",
                        goal: "",
                      })
                    }
                    className="text-[0.65rem] font-bold text-violet-400 hover:text-violet-200"
                  >
                    + إضافة دور
                  </button>
                </div>
                <div className="flex flex-col gap-2 p-2.5">
                  {weekData.passionRoles?.map((r) => (
                    <div key={r.id} className="group relative flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[0.68rem]">
                        <span className="font-bold text-amber-300 truncate">
                          :: {r.roleName}
                        </span>
                        <button
                          type="button"
                          onClick={() => actions.deleteWeeklyRole(currentWeekKey, "passion", r.id)}
                          className="opacity-0 group-hover:opacity-100 text-zinc-500 hover:text-rose-400 transition"
                          title="حذف هذا الدور"
                        >
                          <X className="size-3" />
                        </button>
                      </div>
                      <Input
                        placeholder="الهدف..."
                        value={r.goal}
                        onChange={(e) =>
                          actions.updateWeeklyRole(currentWeekKey, "passion", r.id, {
                            goal: e.target.value,
                          })
                        }
                        className="h-7 text-xs bg-black/40 border-white/10 focus:border-amber-400/50"
                      />
                    </div>
                  ))}
                  {(!weekData.passionRoles || weekData.passionRoles.length === 0) && (
                    <p className="text-[0.68rem] text-zinc-500 text-center py-1">
                      لا توجد أدوار شغف مسجلة بعد.
                    </p>
                  )}
                </div>
              </div>

              {/* SECTION 3: أدوارك الباقية */}
              <div className="flex flex-col">
                <div className="flex items-center justify-between bg-blue-950/40 px-3 py-1.5">
                  <span className="text-[0.72rem] font-black text-blue-300">
                    أدوارك الباقية
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setRoleModalOpen({
                        category: "other",
                        roleName: "",
                        goal: "",
                      })
                    }
                    className="text-[0.65rem] font-bold text-blue-400 hover:text-blue-200"
                  >
                    + إضافة دور
                  </button>
                </div>
                <div className="flex flex-col gap-2 p-2.5">
                  {weekData.otherRoles?.map((r) => (
                    <div key={r.id} className="group relative flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[0.68rem]">
                        <span className="font-bold text-sky-300 truncate">
                          :: {r.roleName}
                        </span>
                        <button
                          type="button"
                          onClick={() => actions.deleteWeeklyRole(currentWeekKey, "other", r.id)}
                          className="opacity-0 group-hover:opacity-100 text-zinc-500 hover:text-rose-400 transition"
                          title="حذف هذا الدور"
                        >
                          <X className="size-3" />
                        </button>
                      </div>
                      <Input
                        placeholder="الهدف..."
                        value={r.goal}
                        onChange={(e) =>
                          actions.updateWeeklyRole(currentWeekKey, "other", r.id, {
                            goal: e.target.value,
                          })
                        }
                        className="h-7 text-xs bg-black/40 border-white/10 focus:border-sky-400/50"
                      />
                    </div>
                  ))}
                  {(!weekData.otherRoles || weekData.otherRoles.length === 0) && (
                    <p className="text-[0.68rem] text-zinc-500 text-center py-1">
                      لا توجد أدوار عمل أو حياة مسجلة بعد.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Slot Add / Edit Dialog */}
      <Dialog open={slotModalOpen} onOpenChange={setSlotModalOpen}>
        <DialogContent className="max-w-md bg-[#0f0e17] border-white/10 text-right" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-white flex items-center gap-2">
              <CalendarClock className="size-5 text-violet-400" />
              <span>تخصيص البلوك الزمني ({editingSlot ? formatHourArabic(editingSlot.hour) : ""})</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              حدد النشاط أو الأولوية التي ستركز عليها في هذا الوقت، أو اختر من أهدافك وكورساتك الحالية.
            </DialogDescription>
          </DialogHeader>

          {editingSlot && (
            <div className="flex flex-col gap-3 py-2">
              {/* Title input */}
              <div className="space-y-1">
                <Label className="text-xs text-zinc-300">عنوان البلوك / النشاط</Label>
                <Input
                  value={editingSlot.title}
                  onChange={(e) => setEditingSlot({ ...editingSlot, title: e.target.value })}
                  placeholder="مثال: صلاة العصر، مذاكرة كورس البرمجة، حل مشكلة..."
                  className="bg-black/40 border-white/10 text-xs text-white"
                  autoFocus
                />
              </div>

              {/* Quick Selectors Pills */}
              <div className="space-y-1.5">
                <Label className="text-[0.68rem] text-zinc-400">اختيار سريع من المنصة:</Label>
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto thin-scrollbar p-1 rounded-lg border border-white/5 bg-black/20">
                  {quickPriorities.slice(0, 4).map((p, idx) => (
                    <button
                      key={`qp-${idx}`}
                      type="button"
                      onClick={() =>
                        setEditingSlot({
                          ...editingSlot,
                          title: p.title,
                          type: "prayer",
                          color: "emerald",
                        })
                      }
                      className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[0.65rem] text-emerald-300 hover:bg-emerald-500/20"
                    >
                      ⭐ {p.title}
                    </button>
                  ))}
                  {quickCourses.slice(0, 3).map((c, idx) => (
                    <button
                      key={`qc-${idx}`}
                      type="button"
                      onClick={() =>
                        setEditingSlot({
                          ...editingSlot,
                          title: c.title,
                          type: "study",
                          color: "violet",
                        })
                      }
                      className="rounded border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 text-[0.65rem] text-violet-300 hover:bg-violet-500/20"
                    >
                      📚 {c.title}
                    </button>
                  ))}
                  {quickProblems.slice(0, 3).map((pr, idx) => (
                    <button
                      key={`qpr-${idx}`}
                      type="button"
                      onClick={() =>
                        setEditingSlot({
                          ...editingSlot,
                          title: pr.title,
                          type: "problem",
                          color: "rose",
                        })
                      }
                      className="rounded border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[0.65rem] text-rose-300 hover:bg-rose-500/20"
                    >
                      🧩 {pr.title}
                    </button>
                  ))}
                  {quickExperiments.slice(0, 3).map((ex, idx) => (
                    <button
                      key={`qex-${idx}`}
                      type="button"
                      onClick={() =>
                        setEditingSlot({
                          ...editingSlot,
                          title: ex.title,
                          type: "passion",
                          color: "amber",
                        })
                      }
                      className="rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[0.65rem] text-amber-300 hover:bg-amber-500/20"
                    >
                      🔬 {ex.title}
                    </button>
                  ))}
                </div>
              </div>

              {/* Type and Color Grid */}
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs text-zinc-300">نوع البلوك</Label>
                  <Select
                    value={editingSlot.type}
                    onValueChange={(val) => {
                      if (!val) return;
                      const blockType = val as ScheduleBlockType;
                      setEditingSlot({
                        ...editingSlot,
                        type: blockType,
                        color: BLOCK_TYPES[blockType]?.defaultColor || "violet",
                      });
                    }}
                  >
                    <SelectTrigger className="bg-black/40 border-white/10 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-[#12111d] border-white/10 text-right">
                      {Object.entries(BLOCK_TYPES).map(([k, meta]) => (
                        <SelectItem key={k} value={k} className="text-xs">
                          {meta.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs text-zinc-300">اللون المميز</Label>
                  <Select
                    value={editingSlot.color}
                    onValueChange={(val) => {
                      if (val) setEditingSlot({ ...editingSlot, color: val });
                    }}
                  >
                    <SelectTrigger className="bg-black/40 border-white/10 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-[#12111d] border-white/10 text-right">
                      <SelectItem value="emerald" className="text-emerald-300 text-xs">زمردي (أخضر)</SelectItem>
                      <SelectItem value="sky" className="text-sky-300 text-xs">سماوي (أزرق)</SelectItem>
                      <SelectItem value="violet" className="text-violet-300 text-xs">بنفسجي</SelectItem>
                      <SelectItem value="amber" className="text-amber-300 text-xs">عسلي (برتقالي)</SelectItem>
                      <SelectItem value="fuchsia" className="text-fuchsia-300 text-xs">فوشيا</SelectItem>
                      <SelectItem value="rose" className="text-rose-300 text-xs">وردي / أحمر</SelectItem>
                      <SelectItem value="teal" className="text-teal-300 text-xs">تيل (مائي)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Repeat throughout the week checkbox */}
              <label className="flex items-center gap-2 rounded-xl border border-white/5 bg-white/[0.02] p-2.5 cursor-pointer hover:bg-white/[0.04] transition">
                <input
                  type="checkbox"
                  checked={editingSlot.repeatAllWeek}
                  onChange={(e) =>
                    setEditingSlot({ ...editingSlot, repeatAllWeek: e.target.checked })
                  }
                  className="rounded border-white/20 bg-black/40 size-4 text-violet-500"
                />
                <span className="text-xs text-zinc-300 font-bold select-none">
                  تكرار هذا النشاط طوال كل أيام الأسبوع في تمام {formatHourArabic(editingSlot.hour)}
                </span>
              </label>

              {/* Notes */}
              <div className="space-y-1">
                <Label className="text-xs text-zinc-400">ملاحظات أو تفاصيل إضافية (اختياري)</Label>
                <Input
                  value={editingSlot.notes}
                  onChange={(e) => setEditingSlot({ ...editingSlot, notes: e.target.value })}
                  placeholder="ملاحظات..."
                  className="bg-black/40 border-white/10 text-xs text-white"
                />
              </div>
            </div>
          )}

          <DialogFooter className="flex items-center justify-between sm:justify-between gap-2 border-t border-white/10 pt-3">
            {weekData.slots?.[editingSlot?.date || ""]?.[editingSlot?.hour || 0] ? (
              <Button
                variant="destructive"
                size="sm"
                onClick={handleDeleteSlot}
                className="gap-1.5 bg-rose-500/10 text-rose-300 border border-rose-500/30 hover:bg-rose-500/20 text-xs"
              >
                <Trash2 className="size-3.5" />
                <span>حذف</span>
              </Button>
            ) : <span />}

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSlotModalOpen(false)}
                className="text-xs"
              >
                إلغاء
              </Button>
              <Button
                size="sm"
                onClick={handleSaveSlot}
                className="bg-brain-gradient text-white text-xs font-bold"
              >
                حفظ البلوك
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 4. Add Role Modal */}
      <Dialog open={!!roleModalOpen} onOpenChange={() => setRoleModalOpen(null)}>
        <DialogContent className="max-w-md bg-[#0f0e17] border-white/10 text-right" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-white">
              {roleModalOpen?.category === "passion"
                ? "إضافة دور تجاه شغفك"
                : "إضافة دور من أدوارك الحياتية / المهنية"}
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              أدخل اسم الدور والهدف الأسبوعي المرتبط به ليظهر بوضوح في قائمتك.
            </DialogDescription>
          </DialogHeader>

          {roleModalOpen && (
            <div className="flex flex-col gap-3 py-2">
              <div className="space-y-1">
                <Label className="text-xs text-zinc-300">اسم الدور</Label>
                <Input
                  value={roleModalOpen.roleName}
                  onChange={(e) =>
                    setRoleModalOpen({ ...roleModalOpen, roleName: e.target.value })
                  }
                  placeholder="مثال: مبرمج Front-end، منشئ محتوى، كاشير، كاتب..."
                  className="bg-black/40 border-white/10 text-xs text-white"
                  autoFocus
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs text-zinc-300">الهدف الأسبوعي لهذا الدور (اختياري)</Label>
                <Input
                  value={roleModalOpen.goal}
                  onChange={(e) =>
                    setRoleModalOpen({ ...roleModalOpen, goal: e.target.value })
                  }
                  placeholder="الهدف المطلوب إنجازه خلال الأسبوع..."
                  className="bg-black/40 border-white/10 text-xs text-white"
                />
              </div>
            </div>
          )}

          <DialogFooter className="flex items-center justify-end gap-2 border-t border-white/10 pt-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setRoleModalOpen(null)}
              className="text-xs"
            >
              إلغاء
            </Button>
            <Button
              size="sm"
              onClick={handleSaveRole}
              className="bg-brain-gradient text-white text-xs font-bold"
            >
              إضافة الدور
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 5. Clear Confirmation Dialog */}
      <ConfirmDialog
        open={clearConfirmOpen}
        onOpenChange={setClearConfirmOpen}
        title="مسح جميع أوقات الأسبوع؟"
        description="هل أنت متأكد من رغبتك في تفريغ ومسح جميع البلوكات والمواعيد المسجلة في هذا الأسبوع؟ لا يمكن التراجع عن هذا الإجراء."
        confirmLabel="نعم، امسح الأوقات"
        tone="destructive"
        onConfirm={handleConfirmClearWeek}
      />

      {/* 6. Export Dialog */}
      <Dialog open={exportModalOpen} onOpenChange={setExportModalOpen}>
        <DialogContent className="max-w-lg bg-[#0f0e17] border-white/10 text-right" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-white flex items-center gap-2">
              <Printer className="size-5 text-violet-400" />
              <span>تصدير ومشاركة الجدول الأسبوعي</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              يمكنك طباعة الجدول بتنسيق أنيق أو نسخ ملخص نصي مرتب لنشره أو حفظه.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3 py-3">
            <div className="flex flex-col gap-2 rounded-xl border border-white/10 bg-black/40 p-3">
              <span className="text-xs font-bold text-zinc-200">الأدوات المتاحة:</span>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  onClick={handleCopyTextSchedule}
                  variant="outline"
                  className="gap-2 border-white/10 text-xs font-bold"
                >
                  <Copy className="size-4 text-violet-400" />
                  <span>نسخ ملخص الجدول نصياً</span>
                </Button>
                <Button
                  onClick={() => window.print()}
                  variant="outline"
                  className="gap-2 border-white/10 text-xs font-bold"
                >
                  <Printer className="size-4 text-amber-400" />
                  <span>طباعة الصفحة (Print)</span>
                </Button>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setExportModalOpen(false)}
              className="text-xs"
            >
              إغلاق
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
