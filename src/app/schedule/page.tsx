"use client";

import { useMemo, useState } from "react";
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
  Settings,
  Calendar,
  Eye,
  Sliders,
  Sun,
  Moon,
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
import { celebrate, ARABIC_MONTHS } from "@/components/ui-extras";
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
    border: "border-emerald-500/40",
  },
  work: {
    label: "دوام / عمل روتيني",
    icon: Briefcase,
    defaultColor: "sky",
    bg: "bg-sky-500/20",
    text: "text-sky-300",
    border: "border-sky-500/40",
  },
  study: {
    label: "دراسة ومذاكرة",
    icon: BookOpen,
    defaultColor: "violet",
    bg: "bg-violet-500/20",
    text: "text-violet-300",
    border: "border-violet-500/40",
  },
  problem: {
    label: "حل مشكلة",
    icon: Puzzle,
    defaultColor: "rose",
    bg: "bg-rose-500/20",
    text: "text-rose-300",
    border: "border-rose-500/40",
  },
  passion: {
    label: "شغف وتجربة",
    icon: Flame,
    defaultColor: "amber",
    bg: "bg-amber-500/20",
    text: "text-amber-300",
    border: "border-amber-500/40",
  },
  routine: {
    label: "روتين / عادات",
    icon: RotateCcw,
    defaultColor: "teal",
    bg: "bg-teal-500/20",
    text: "text-teal-300",
    border: "border-teal-500/40",
  },
  personal: {
    label: "شخصي / صحة",
    icon: Heart,
    defaultColor: "fuchsia",
    bg: "bg-fuchsia-500/20",
    text: "text-fuchsia-300",
    border: "border-fuchsia-500/40",
  },
  custom: {
    label: "مخصص",
    icon: Target,
    defaultColor: "indigo",
    bg: "bg-indigo-500/20",
    text: "text-indigo-300",
    border: "border-indigo-500/40",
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

  // Safe helper to extract slots array at (date, hour)
  const getSlotsAt = (dateStr: string, hour: number): WeeklyScheduleSlot[] => {
    const raw = weekData.slots?.[dateStr]?.[hour];
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    return [raw as any];
  };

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
    slotId?: string; // if editing existing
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
  const [routineTemplateModalOpen, setRoutineTemplateModalOpen] = useState(false);
  const [roleModalOpen, setRoleModalOpen] = useState<{
    category: "passion" | "other";
    roleName: string;
    goal: string;
  } | null>(null);

  // Week Navigation
  const prevWeek = () => setCurrentWeekKey((prev) => addDays(prev, -7));
  const nextWeek = () => setCurrentWeekKey((prev) => addDays(prev, 7));
  const goToday = () => setCurrentWeekKey(startOfWeek());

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

  // Open slot dialog for adding new task in (date, hour)
  const openNewSlotDialog = (dateStr: string, hour: number, defaultTitle = "", defaultType?: ScheduleBlockType) => {
    const bType = defaultType || "work";
    setEditingSlot({
      date: dateStr,
      hour,
      title: defaultTitle,
      type: bType,
      color: BLOCK_TYPES[bType]?.defaultColor || "sky",
      notes: "",
      repeatAllWeek: false,
    });
    setSlotModalOpen(true);
  };

  // Open slot dialog for editing existing task
  const openEditSlotDialog = (dateStr: string, hour: number, slot: WeeklyScheduleSlot, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingSlot({
      slotId: slot.id,
      date: dateStr,
      hour,
      title: slot.title,
      type: slot.type,
      color: slot.color || BLOCK_TYPES[slot.type]?.defaultColor || "violet",
      notes: slot.notes || "",
      repeatAllWeek: false,
    });
    setSlotModalOpen(true);
  };

  // Save slot (add or update)
  const handleSaveSlot = () => {
    if (!editingSlot || !editingSlot.title.trim()) {
      toast.error("يرجى كتابة عنوان النشاط أو البلوك الزمني");
      return;
    }

    if (editingSlot.repeatAllWeek) {
      // Repeat for all 7 days of this week at this hour
      weekDays.forEach((wd) => {
        actions.addScheduleSlot(currentWeekKey, wd.dateStr, editingSlot.hour, {
          title: editingSlot.title.trim(),
          type: editingSlot.type,
          color: editingSlot.color,
          notes: editingSlot.notes,
        });
      });
      toast.success(`تم تثبيت "${editingSlot.title}" طوال الأسبوع في تمام ${formatHourArabic(editingSlot.hour)}`);
    } else if (editingSlot.slotId) {
      actions.updateScheduleSlot(
        currentWeekKey,
        editingSlot.date,
        editingSlot.hour,
        editingSlot.slotId,
        {
          title: editingSlot.title.trim(),
          type: editingSlot.type,
          color: editingSlot.color,
          notes: editingSlot.notes,
        }
      );
      toast.success("تم تحديث البلوك الزمني بنجاح");
    } else {
      actions.addScheduleSlot(currentWeekKey, editingSlot.date, editingSlot.hour, {
        title: editingSlot.title.trim(),
        type: editingSlot.type,
        color: editingSlot.color,
        notes: editingSlot.notes,
      });
      toast.success("تمت إضافة المهمة إلى الجدول بنجاح");
    }

    setSlotModalOpen(false);
    setEditingSlot(null);
  };

  // Delete slot
  const handleDeleteSlot = () => {
    if (!editingSlot || !editingSlot.slotId) return;
    actions.deleteScheduleSlot(
      currentWeekKey,
      editingSlot.date,
      editingSlot.hour,
      editingSlot.slotId
    );
    toast.success("تم حذف البلوك الزمني");
    setSlotModalOpen(false);
    setEditingSlot(null);
  };

  // Toggle slot completion
  const handleToggleSlotCompleted = (dateStr: string, hour: number, slotId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    actions.toggleScheduleSlotCompleted(currentWeekKey, dateStr, hour, slotId);
    const slots = getSlotsAt(dateStr, hour);
    const slot = slots.find((s) => s.id === slotId);
    if (slot && !slot.completed) {
      celebrate("streak");
      toast.success("تم إنجاز المهمة! 🔥");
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

  // Save current week as routine template
  const handleSaveAsRoutine = () => {
    actions.saveWeekAsRoutineTemplate(currentWeekKey);
    toast.success("تم حفظ خريطة هذا الأسبوع كقالب روتين دائم! 💾");
  };

  // Save new role from sidebar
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

  // Schedule a role or goal directly from sidebar
  const handleScheduleRoleDirectly = (roleName: string, goal: string, type: ScheduleBlockType) => {
    const defaultDate = today();
    const targetDate = weekDays.some((w) => w.dateStr === defaultDate) ? defaultDate : weekDays[0].dateStr;
    const title = goal ? `${roleName}: ${goal}` : roleName;
    openNewSlotDialog(targetDate, 10, title, type);
  };

  // 1. SMART INTEGRATION: Lessons scheduled for the active slot's date
  const scheduledLessonsForActiveDate = useMemo(() => {
    if (!editingSlot?.date) return [];
    return (state.lessons || []).filter(
      (l) => l.scheduledDate === editingSlot.date && !l.completed
    );
  }, [state.lessons, editingSlot?.date]);

  // 2. SMART INTEGRATION: Only Problems currently in "solving" focus!
  const focusProblems = useMemo(() => {
    return (state.problems || []).filter((p) => p.status === "solving");
  }, [state.problems]);

  // 3. Priorities & Goals
  const activePrioritiesGoals = useMemo(() => {
    return (state.priorities || [])
      .filter((p) => !p.archived)
      .flatMap((p) =>
        p.goals && p.goals.length > 0
          ? p.goals.map((g) => ({ title: `${p.title}: ${g.title}`, type: "prayer" as const }))
          : [{ title: p.title, type: "prayer" as const }]
      );
  }, [state.priorities]);

  // 4. Active Experiments
  const activeExperiments = useMemo(() => {
    return (state.experiments || [])
      .filter((e) => !e.verdict)
      .map((e) => ({ title: `تجربة: ${e.interestName}`, type: "passion" as const }));
  }, [state.experiments]);

  // Copy schedule as formatted text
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
      let hasTasks = false;
      HOURS.forEach((h) => {
        const slots = getSlotsAt(wd.dateStr, h);
        slots.forEach((s) => {
          hasTasks = true;
          text += `  • [${formatHourArabic(h)}] ${s.title}${s.completed ? " (منجز ✔️)" : ""}\n`;
        });
      });
      if (!hasTasks) text += `  (لا توجد مواعيد مسجلة)\n`;
    });

    navigator.clipboard.writeText(text);
    toast.success("تم نسخ ملخص الجدول إلى الحافظة!");
  };

  // Template items
  const routineTemplate = state.routineTemplate || DEFAULT_ROUTINE_TEMPLATE;

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 p-3 sm:p-5 lg:p-6" dir="rtl">
      {/* 1. Header & Week Controller (Hidden in Print) */}
      <div className="print:hidden flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#0d0d12]/90 p-4 sm:flex-row sm:items-center sm:justify-between shadow-2xl backdrop-blur-xl">
        {/* Left: Actions Buttons */}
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
            onClick={() => setRoutineTemplateModalOpen(true)}
            title="تعديل مواعيد الصلوات والدوام والأنشطة في قالب الروتين"
            className="gap-1.5 border-purple-500/30 bg-purple-500/10 text-purple-200 hover:bg-purple-500/20 text-xs font-bold"
          >
            <Sliders className="size-3.5" />
            <span>تعديل الروتين</span>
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
            <span>تصدير وطباعة</span>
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

      {/* Printable Header Banner (Only visible in Print Mode) */}
      <div className="hidden print:block border-b-2 border-black pb-3 mb-4 text-right">
        <h1 className="text-2xl font-black text-black">جدول الأسبوع · Brain Zenith</h1>
        <p className="text-sm text-zinc-600 font-bold">{weekRangeLabel}</p>
      </div>

      {/* 2. Main Schedule Layout: Table + Roles Sidebar */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
        {/* Left Area: The Calendar Grid (8 cols in LG) */}
        <div className="lg:col-span-8 xl:col-span-9 flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0e0d15]/80 shadow-2xl backdrop-blur-md print:border-black print:bg-white print:shadow-none">
          {/* Calendar Horizontal Scroll Container */}
          <div className="overflow-x-auto thin-scrollbar">
            <table className="w-full min-w-[720px] border-collapse text-right text-xs">
              {/* Row 1: Days Header */}
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.02] print:border-black print:bg-zinc-100">
                  {/* Hours Label Column */}
                  <th className="w-16 p-2 text-center text-[0.72rem] font-black text-zinc-400 border-l border-white/10 bg-black/20 print:border-black print:text-black">
                    الوقت
                  </th>
                  {weekDays.map((wd) => (
                    <th
                      key={wd.dateStr}
                      className={cn(
                        "p-2 text-center border-l border-white/5 transition print:border-black",
                        wd.isToday && "bg-violet-500/10"
                      )}
                    >
                      <div className="flex flex-col items-center gap-0.5">
                        <span
                          className={cn(
                            "text-xs font-black print:text-black",
                            wd.isToday ? "text-amber-300" : "text-zinc-100"
                          )}
                        >
                          {wd.name}
                        </span>
                        <span className="font-mono text-[0.65rem] text-zinc-400 font-feature-latin print:text-zinc-600">
                          {wd.dateStr}
                        </span>
                        {wd.isToday && (
                          <span className="print:hidden rounded-full bg-amber-400/20 px-1.5 py-0.2 text-[0.55rem] font-bold text-amber-300">
                            اليوم
                          </span>
                        )}
                      </div>
                    </th>
                  ))}
                </tr>

                {/* Row 2: Energy / Effort Level Stepper Row */}
                <tr className="border-b border-white/10 bg-violet-950/20 print:border-black print:bg-zinc-50">
                  <th className="p-1.5 text-center text-[0.65rem] font-bold text-zinc-400 border-l border-white/10 leading-tight print:border-black print:text-black">
                    مستوى الطاقة
                    <span className="block text-[0.55rem] text-zinc-500 font-mono print:text-zinc-600">(1-10)</span>
                  </th>
                  {weekDays.map((wd) => {
                    const energy = weekData.energyLevels?.[wd.dateStr] || 0;
                    const energyBadgeColor =
                      energy >= 8
                        ? "text-rose-300 border-rose-500/30 bg-rose-500/10 print:text-red-700 print:border-red-400"
                        : energy >= 5
                        ? "text-amber-300 border-amber-500/30 bg-amber-500/10 print:text-amber-700 print:border-amber-400"
                        : energy > 0
                        ? "text-emerald-300 border-emerald-500/30 bg-emerald-500/10 print:text-green-700 print:border-green-400"
                        : "text-zinc-500 border-white/5 bg-white/[0.02] print:text-zinc-400";

                    return (
                      <td key={`energy-${wd.dateStr}`} className="p-1 text-center border-l border-white/5 print:border-black">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleEnergyDelta(wd.dateStr, -1)}
                            className="print:hidden size-4 grid place-items-center rounded border border-white/10 bg-white/[0.04] text-zinc-400 hover:text-white text-xs"
                            title="تقليل مستوى الجهد"
                          >
                            -
                          </button>
                          <span
                            className={cn(
                              "min-w-6 rounded border px-1 py-0.2 text-[0.68rem] font-bold font-mono",
                              energyBadgeColor
                            )}
                          >
                            {energy > 0 ? energy : "–"}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleEnergyDelta(wd.dateStr, 1)}
                            className="print:hidden size-4 grid place-items-center rounded border border-white/10 bg-white/[0.04] text-zinc-400 hover:text-white text-xs"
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
                    className="border-b border-white/[0.04] hover:bg-white/[0.01] transition print:border-zinc-300"
                  >
                    {/* Hour Column */}
                    <td className="p-1.5 text-center font-mono text-[0.68rem] text-zinc-400 font-bold border-l border-white/10 bg-black/10 select-none print:border-black print:text-black">
                      {formatHour(hour)}
                    </td>

                    {/* Day Cells (Supporting Multiple Tasks per Cell) */}
                    {weekDays.map((wd) => {
                      const slots = getSlotsAt(wd.dateStr, hour);

                      return (
                        <td
                          key={`${wd.dateStr}-${hour}`}
                          onClick={() => openNewSlotDialog(wd.dateStr, hour)}
                          className={cn(
                            "group relative min-h-12 p-1 border-l border-white/5 align-top cursor-pointer transition print:border-zinc-300",
                            wd.isToday && "bg-violet-500/[0.03]",
                            slots.length === 0 && "hover:bg-white/[0.04]"
                          )}
                        >
                          <div className="flex flex-col gap-1 min-h-8">
                            {slots.map((slot) => {
                              const colorStyle = COLOR_CLASSES[slot.color || "violet"] || COLOR_CLASSES.violet;
                              return (
                                <div
                                  key={slot.id}
                                  onClick={(e) => openEditSlotDialog(wd.dateStr, hour, slot, e)}
                                  className={cn(
                                    "flex items-center justify-between gap-1 rounded-md border p-1 text-[0.7rem] transition shadow-sm print:border-black print:bg-white",
                                    colorStyle.bg,
                                    colorStyle.border,
                                    slot.completed && "opacity-50 line-through bg-black/40 print:text-zinc-400"
                                  )}
                                  title={slot.notes ? `${slot.title} (${slot.notes})` : slot.title}
                                >
                                  <span
                                    className={cn(
                                      "font-bold truncate leading-tight flex-1 print:text-black",
                                      slot.completed ? "text-zinc-400 line-through" : colorStyle.text
                                    )}
                                  >
                                    {slot.title}
                                  </span>

                                  <button
                                    type="button"
                                    onClick={(e) => handleToggleSlotCompleted(wd.dateStr, hour, slot.id, e)}
                                    className={cn(
                                      "size-3.5 shrink-0 rounded grid place-items-center border transition print:hidden",
                                      slot.completed
                                        ? "bg-emerald-500 border-emerald-400 text-white"
                                        : "border-white/20 text-transparent hover:border-white/50"
                                    )}
                                    title={slot.completed ? "إلغاء الإنجاز" : "تعليم كمنجز"}
                                  >
                                    <Check className="size-2.5 stroke-[3]" />
                                  </button>
                                </div>
                              );
                            })}

                            {/* Subtle '+' to add another task in same hour */}
                            {slots.length > 0 && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openNewSlotDialog(wd.dateStr, hour);
                                }}
                                className="print:hidden opacity-0 group-hover:opacity-80 hover:opacity-100 flex items-center justify-center py-0.5 rounded border border-dashed border-white/20 text-[0.6rem] text-zinc-400 hover:text-white hover:border-white/40 transition"
                                title="إضافة مهمة أخرى في نفس الساعة"
                              >
                                <Plus className="size-2.5 mr-0.5" />
                                <span>مهمة أخرى</span>
                              </button>
                            )}

                            {/* When completely empty */}
                            {slots.length === 0 && (
                              <div className="print:hidden grid h-8 w-full place-items-center opacity-0 group-hover:opacity-100 transition">
                                <span className="grid size-4 place-items-center rounded-full bg-white/10 text-zinc-300">
                                  <Plus className="size-2.5" />
                                </span>
                              </div>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Area: Roles & Weekly Goals Sidebar */}
        <div className="lg:col-span-4 xl:col-span-3 flex flex-col gap-3.5 print:mt-4 print:w-full">
          {/* Card: الأدوار والأهداف الأسبوعية */}
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d0d14]/90 shadow-2xl backdrop-blur-md print:border-black print:bg-white print:shadow-none">
            {/* Sidebar Header */}
            <div className="border-b border-white/10 bg-purple-950/40 p-3 text-center print:border-black print:bg-zinc-100">
              <span className="text-xs font-black tracking-wide text-purple-200 print:text-black">
                الأدوار والأهداف الأسبوعية
              </span>
            </div>

            <div className="flex flex-col divide-y divide-white/5 print:divide-zinc-300 p-1">
              {/* SECTION 1: دورك تجاه نفسك */}
              <div className="flex flex-col">
                <div className="bg-purple-900/30 px-3 py-1.5 text-[0.72rem] font-black text-purple-300 print:bg-zinc-200 print:text-black">
                  دورك تجاه نفسك
                </div>
                <div className="flex flex-col gap-1.5 p-2.5">
                  {[
                    { key: "spiritual", label: ":: روحانياً (Spiritual)", type: "prayer" as const },
                    { key: "physical", label: ":: جسدياً (Physical)", type: "personal" as const },
                    { key: "mental", label: ":: ذهنياً (Mental)", type: "study" as const },
                    { key: "psychological", label: ":: نفسياً (Psychological)", type: "personal" as const },
                    { key: "social", label: ":: اجتماعياً/عاطفياً (Social/Emotional)", type: "personal" as const },
                  ].map((item) => (
                    <div key={item.key} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[0.68rem] font-bold text-zinc-300 print:text-black">
                        <span>{item.label}</span>
                        <button
                          type="button"
                          onClick={() =>
                            handleScheduleRoleDirectly(
                              item.label.replace(":: ", ""),
                              weekData.selfGoals?.[item.key as keyof SelfRolesGoals] || "",
                              item.type
                            )
                          }
                          className="print:hidden text-[0.62rem] text-purple-400 hover:text-purple-200 flex items-center gap-0.5"
                          title="جدولة وقت لهذا الدور في الجدول"
                        >
                          <CalendarClock className="size-2.5" />
                          <span>جدول وقت</span>
                        </button>
                      </div>
                      <Input
                        placeholder="الهدف..."
                        value={weekData.selfGoals?.[item.key as keyof SelfRolesGoals] || ""}
                        onChange={(e) =>
                          actions.updateSelfGoal(
                            currentWeekKey,
                            item.key as keyof SelfRolesGoals,
                            e.target.value
                          )
                        }
                        className="h-7 text-xs bg-black/40 border-white/10 focus:border-purple-400/50 print:border-zinc-300 print:bg-white print:text-black"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* SECTION 2: أدوارك تجاه شغفك */}
              <div className="flex flex-col">
                <div className="flex items-center justify-between bg-violet-950/40 px-3 py-1.5 print:bg-zinc-200 print:text-black">
                  <span className="text-[0.72rem] font-black text-violet-300 print:text-black">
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
                    className="print:hidden text-[0.65rem] font-bold text-violet-400 hover:text-violet-200"
                  >
                    + إضافة دور
                  </button>
                </div>
                <div className="flex flex-col gap-2 p-2.5">
                  {weekData.passionRoles?.map((r) => (
                    <div key={r.id} className="group relative flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[0.68rem]">
                        <span className="font-bold text-amber-300 print:text-black truncate">
                          :: {r.roleName}
                        </span>
                        <div className="flex items-center gap-1.5 print:hidden">
                          <button
                            type="button"
                            onClick={() => handleScheduleRoleDirectly(r.roleName, r.goal, "passion")}
                            className="text-[0.62rem] text-amber-400 hover:text-amber-200 flex items-center gap-0.5"
                            title="جدولة وقت لهذا الشغف"
                          >
                            <CalendarClock className="size-2.5" />
                            <span>جدول</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => actions.deleteWeeklyRole(currentWeekKey, "passion", r.id)}
                            className="opacity-0 group-hover:opacity-100 text-zinc-500 hover:text-rose-400 transition"
                            title="حذف هذا الدور"
                          >
                            <X className="size-3" />
                          </button>
                        </div>
                      </div>
                      <Input
                        placeholder="الهدف..."
                        value={r.goal}
                        onChange={(e) =>
                          actions.updateWeeklyRole(currentWeekKey, "passion", r.id, {
                            goal: e.target.value,
                          })
                        }
                        className="h-7 text-xs bg-black/40 border-white/10 focus:border-amber-400/50 print:border-zinc-300 print:bg-white print:text-black"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* SECTION 3: أدوارك الباقية */}
              <div className="flex flex-col">
                <div className="flex items-center justify-between bg-blue-950/40 px-3 py-1.5 print:bg-zinc-200 print:text-black">
                  <span className="text-[0.72rem] font-black text-blue-300 print:text-black">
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
                    className="print:hidden text-[0.65rem] font-bold text-blue-400 hover:text-blue-200"
                  >
                    + إضافة دور
                  </button>
                </div>
                <div className="flex flex-col gap-2 p-2.5">
                  {weekData.otherRoles?.map((r) => (
                    <div key={r.id} className="group relative flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[0.68rem]">
                        <span className="font-bold text-sky-300 print:text-black truncate">
                          :: {r.roleName}
                        </span>
                        <div className="flex items-center gap-1.5 print:hidden">
                          <button
                            type="button"
                            onClick={() => handleScheduleRoleDirectly(r.roleName, r.goal, "work")}
                            className="text-[0.62rem] text-sky-400 hover:text-sky-200 flex items-center gap-0.5"
                            title="جدولة وقت لهذا العمل"
                          >
                            <CalendarClock className="size-2.5" />
                            <span>جدول</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => actions.deleteWeeklyRole(currentWeekKey, "other", r.id)}
                            className="opacity-0 group-hover:opacity-100 text-zinc-500 hover:text-rose-400 transition"
                            title="حذف هذا الدور"
                          >
                            <X className="size-3" />
                          </button>
                        </div>
                      </div>
                      <Input
                        placeholder="الهدف..."
                        value={r.goal}
                        onChange={(e) =>
                          actions.updateWeeklyRole(currentWeekKey, "other", r.id, {
                            goal: e.target.value,
                          })
                        }
                        className="h-7 text-xs bg-black/40 border-white/10 focus:border-sky-400/50 print:border-zinc-300 print:bg-white print:text-black"
                      />
                    </div>
                  ))}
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
              <span>{editingSlot?.slotId ? "تعديل البلوك الزمني" : "إضافة مهمة / بلوك زمني"} ({editingSlot ? formatHourArabic(editingSlot.hour) : ""})</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              اختر يدوياً أو اختر بضغطة واحدة من دروس اليوم المجدولة، المشاكل تحت التركيز، أو أولوياتك.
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
                  placeholder="مثال: صلاة الظهر، مذاكرة كورس البرمجة، حل مشكلة..."
                  className="bg-black/40 border-white/10 text-xs text-white"
                  autoFocus
                />
              </div>

              {/* SMART SELECTION PILLS */}
              <div className="space-y-2">
                {/* 1. LESSONS SCHEDULED FOR THIS DATE */}
                {scheduledLessonsForActiveDate.length > 0 && (
                  <div className="rounded-lg border border-violet-500/30 bg-violet-500/10 p-2">
                    <span className="block text-[0.68rem] font-bold text-violet-300 mb-1">
                      📚 دروس مجدولة في مخطط الدراسة لهذا اليوم ({editingSlot.date}):
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {scheduledLessonsForActiveDate.map((lesson) => {
                        const course = (state.courses || []).find((c) => c.id === lesson.courseId);
                        return (
                          <button
                            key={lesson.id}
                            type="button"
                            onClick={() =>
                              setEditingSlot({
                                ...editingSlot,
                                title: `مذاكرة: ${lesson.title}${course ? ` (${course.title})` : ""}`,
                                type: "study",
                                color: "violet",
                              })
                            }
                            className="rounded border border-violet-400/40 bg-violet-500/20 px-2 py-1 text-[0.68rem] font-bold text-violet-200 hover:bg-violet-500/30 transition text-right"
                          >
                            ➕ {lesson.title} {course && `· ${course.title}`}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 2. PROBLEMS UNDER ACTIVE FOCUS (solving only!) */}
                {focusProblems.length > 0 && (
                  <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2">
                    <span className="block text-[0.68rem] font-bold text-rose-300 mb-1">
                      🧩 مشاكل تحت التركيز حالياً (قيد الحل):
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {focusProblems.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() =>
                            setEditingSlot({
                              ...editingSlot,
                              title: `حل مشكلة: ${p.title}`,
                              type: "problem",
                              color: "rose",
                            })
                          }
                          className="rounded border border-rose-400/40 bg-rose-500/20 px-2 py-0.5 text-[0.65rem] font-bold text-rose-200 hover:bg-rose-500/30 transition text-right"
                        >
                          ➕ {p.title}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* 3. ROLES FROM SIDEBAR */}
                <div className="space-y-1">
                  <Label className="text-[0.68rem] text-zinc-400">سحب من أدوارك وأولوياتك:</Label>
                  <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto thin-scrollbar p-1.5 rounded-lg border border-white/5 bg-black/20">
                    {/* Prayers / Priorities */}
                    {activePrioritiesGoals.slice(0, 4).map((p, idx) => (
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

                    {/* Passion Roles */}
                    {weekData.passionRoles?.map((r) => (
                      <button
                        key={`rpassion-${r.id}`}
                        type="button"
                        onClick={() =>
                          setEditingSlot({
                            ...editingSlot,
                            title: r.goal ? `${r.roleName}: ${r.goal}` : r.roleName,
                            type: "passion",
                            color: "amber",
                          })
                        }
                        className="rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[0.65rem] text-amber-300 hover:bg-amber-500/20"
                      >
                        🔥 {r.roleName}
                      </button>
                    ))}

                    {/* Other Life/Work Roles */}
                    {weekData.otherRoles?.map((r) => (
                      <button
                        key={`rother-${r.id}`}
                        type="button"
                        onClick={() =>
                          setEditingSlot({
                            ...editingSlot,
                            title: r.goal ? `${r.roleName}: ${r.goal}` : r.roleName,
                            type: "work",
                            color: "sky",
                          })
                        }
                        className="rounded border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[0.65rem] text-sky-300 hover:bg-sky-500/20"
                      >
                        💼 {r.roleName}
                      </button>
                    ))}
                  </div>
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
                      <SelectItem value="indigo" className="text-indigo-300 text-xs">نيلي (داكن)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Repeat throughout the week checkbox (Only when adding new) */}
              {!editingSlot.slotId && (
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
              )}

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
            {editingSlot?.slotId ? (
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
                {editingSlot?.slotId ? "حفظ التعديل" : "إضافة للجدول"}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 4. Routine Template Manager Modal */}
      <Dialog open={routineTemplateModalOpen} onOpenChange={setRoutineTemplateModalOpen}>
        <DialogContent className="max-w-2xl bg-[#0f0e17] border-white/10 text-right max-h-[85vh] overflow-y-auto thin-scrollbar" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-white flex items-center gap-2">
              <Sliders className="size-5 text-purple-400" />
              <span>تخصيص قالب تعبئة الروتين والثوابت</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              حدد المواعيد الثابتة للصلوات، وساعات عملك اليومي، أو أي عادات متكررة لتنزل تلقائياً عند الضغط على "تعبئة الروتين".
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-4 py-2">
            {/* Quick Presets Adjusters */}
            <div className="rounded-xl border border-purple-500/20 bg-purple-500/5 p-3 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-purple-200">
                  إضافة عنصر سريع إلى قالب الروتين:
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    actions.resetRoutineTemplateToDefault();
                    toast.success("تمت استعادة قالب الروتين الافتراضي");
                  }}
                  className="text-[0.65rem] text-zinc-400 hover:text-white"
                >
                  <RotateCcw className="size-3 mr-1" />
                  <span>استعادة الافتراضي</span>
                </Button>
              </div>

              {/* Form to add to routine template */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-1">
                <Input
                  id="new-tmpl-title"
                  placeholder="عنوان النشاط (صلاة، دوام...)"
                  className="sm:col-span-2 h-8 text-xs bg-black/40 border-white/10"
                />
                <Select defaultValue="12" id="new-tmpl-hour">
                  <SelectTrigger className="h-8 text-xs bg-black/40 border-white/10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#12111d] border-white/10">
                    {HOURS.map((h) => (
                      <SelectItem key={h} value={String(h)} className="text-xs">
                        {formatHourArabic(h)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  size="sm"
                  onClick={() => {
                    const inputEl = document.getElementById("new-tmpl-title") as HTMLInputElement;
                    if (!inputEl || !inputEl.value.trim()) {
                      toast.error("يرجى كتابة عنوان النشاط");
                      return;
                    }
                    actions.addRoutineTemplateSlot({
                      dayOffset: -1, // all days
                      hour: 12,
                      title: inputEl.value.trim(),
                      type: "routine",
                      color: "emerald",
                    });
                    inputEl.value = "";
                    toast.success("تمت إضافة النشاط لقالب الروتين طوال الأسبوع");
                  }}
                  className="h-8 bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold"
                >
                  <Plus className="size-3.5 mr-1" />
                  <span>تثبيت بالروتين</span>
                </Button>
              </div>
            </div>

            {/* List of current routine template items */}
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-zinc-300">
                العناصر المعتمدة حالياً في قالب الروتين ({routineTemplate.length} عنصر):
              </span>
              <div className="flex flex-col gap-1.5 max-h-60 overflow-y-auto thin-scrollbar p-1">
                {routineTemplate.map((item, idx) => (
                  <div
                    key={`tmpl-item-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-lg border border-white/5 bg-white/[0.02] px-3 py-1.5 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[0.68rem] text-zinc-400">
                        {DAY_NAMES[item.dayOffset]}
                      </span>
                      <span className="font-mono text-[0.68rem] text-purple-300">
                        {formatHourArabic(item.hour)}
                      </span>
                      <span className="font-bold text-zinc-100">{item.title}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        actions.deleteRoutineTemplateSlot(idx);
                        toast.success("تم حذف العنصر من القالب");
                      }}
                      className="text-zinc-500 hover:text-rose-400 transition"
                      title="حذف من القالب"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <DialogFooter className="flex items-center justify-between sm:justify-between border-t border-white/10 pt-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                actions.applyRoutineTemplate(currentWeekKey);
                setRoutineTemplateModalOpen(false);
                celebrate("streak");
                toast.success("تم تطبيق الروتين على هذا الأسبوع الآن! ⚡");
              }}
              className="gap-1.5 border-violet-500/30 bg-violet-500/10 text-violet-200 hover:bg-violet-500/20 text-xs font-bold"
            >
              <Zap className="size-3.5 text-amber-300" />
              <span>تطبيق القالب على هذا الأسبوع الآن</span>
            </Button>

            <Button
              size="sm"
              onClick={() => setRoutineTemplateModalOpen(false)}
              className="text-xs font-bold"
            >
              تم الانتهاء
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 5. Add Role Modal (Sidebar) */}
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

      {/* 6. Clear Confirmation Dialog */}
      <ConfirmDialog
        open={clearConfirmOpen}
        onOpenChange={setClearConfirmOpen}
        title="مسح جميع أوقات الأسبوع؟"
        description="هل أنت متأكد من رغبتك في تفريغ ومسح جميع البلوكات والمواعيد المسجلة في هذا الأسبوع؟ لا يمكن التراجع عن هذا الإجراء."
        confirmLabel="نعم، امسح الأوقات"
        tone="destructive"
        onConfirm={handleConfirmClearWeek}
      />

      {/* 7. Export & Print Dialog */}
      <Dialog open={exportModalOpen} onOpenChange={setExportModalOpen}>
        <DialogContent className="max-w-lg bg-[#0f0e17] border-white/10 text-right" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-white flex items-center gap-2">
              <Printer className="size-5 text-violet-400" />
              <span>تصدير وطباعة الجدول الأسبوعي</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              تم تجهيز الصفحة بتنسيق طباعة أنيق مخصص (A4 Landscape / Portrait) لإخفاء الأزرار الجانبية وإبراز الجدول كاملاً بوضوح عالٍ.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3 py-3">
            <div className="flex flex-col gap-2.5 rounded-xl border border-white/10 bg-black/40 p-3.5">
              <span className="text-xs font-bold text-zinc-200">اختر طريقة المشاركة أو الحفظ:</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Button
                  onClick={() => {
                    setExportModalOpen(false);
                    setTimeout(() => window.print(), 300);
                  }}
                  variant="outline"
                  className="gap-2 border-amber-500/30 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20 text-xs font-bold"
                >
                  <Printer className="size-4 text-amber-300" />
                  <span>طباعة الصفحة / حفظ كـ PDF</span>
                </Button>

                <Button
                  onClick={handleCopyTextSchedule}
                  variant="outline"
                  className="gap-2 border-violet-500/30 bg-violet-500/10 text-violet-200 hover:bg-violet-500/20 text-xs font-bold"
                >
                  <Copy className="size-4 text-violet-300" />
                  <span>نسخ ملخص الجدول نصياً</span>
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
