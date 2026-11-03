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
  Maximize2,
  Minimize2,
  GripVertical,
  Activity,
  BarChart3,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { useBrain } from "@/components/store";
import {
  WeeklyScheduleWeek,
  WeeklyScheduleSlot,
  WeeklyRoleGoal,
  SelfRolesGoals,
  ScheduleBlockType,
  RoutineRule,
} from "@/lib/types";
import {
  startOfWeek,
  addDays,
  today,
  toLocalDay,
  createDefaultScheduleWeek,
  DEFAULT_ROUTINE_RULES,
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

function formatTimeToArabic(timeStr: string): string {
  if (!timeStr) return "";
  const parts = timeStr.split(":");
  const h = parseInt(parts[0], 10);
  const m = parseInt(parts[1] || "0", 10);
  if (isNaN(h)) return timeStr;
  const period = h >= 12 ? "م" : "ص";
  const displayH = h % 12 === 0 ? 12 : h % 12;
  const displayM = String(m).padStart(2, "0");
  return `${displayH}:${displayM} ${period}`;
}

function parseTimeLabelTo24(timeLabel?: string, defaultHour?: number): { start: string; end: string } {
  if (!timeLabel) {
    const h = defaultHour !== undefined ? defaultHour : 12;
    return { start: `${String(h).padStart(2, "0")}:00`, end: "" };
  }
  const parts = timeLabel.split("-").map((p) => p.trim());
  const parseOne = (str: string): string => {
    const isPM = str.includes("م") || str.toLowerCase().includes("pm");
    const isAM = str.includes("ص") || str.toLowerCase().includes("am");
    const clean = str.replace(/[^\d:]/g, "").trim();
    if (!clean) return "";
    const [hPart, mPart] = clean.split(":");
    let h = parseInt(hPart || "0", 10);
    const m = parseInt(mPart || "0", 10);
    if (isPM && h < 12) h += 12;
    if (isAM && h === 12) h = 0;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  };

  const start = parseOne(parts[0]);
  const end = parts.length > 1 ? parseOne(parts[1]) : "";
  return {
    start: start || (defaultHour !== undefined ? `${String(defaultHour).padStart(2, "0")}:00` : ""),
    end,
  };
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

  // Fullscreen / Expanded Mode
  const [isExpanded, setIsExpanded] = useState(false);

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
  const [analyticsModalOpen, setAnalyticsModalOpen] = useState(false);
  const [smartImportOpen, setSmartImportOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState<{
    slotId?: string; // if editing existing
    date: string;
    hour: number;
    title: string;
    type: ScheduleBlockType;
    color: string;
    timeLabel: string;
    startTime?: string;
    endTime?: string;
    notes: string;
    repeatAllWeek: boolean;
  } | null>(null);

  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [routineModalOpen, setRoutineModalOpen] = useState(false);
  const [roleModalOpen, setRoleModalOpen] = useState<{
    category: "passion" | "other";
    roleName: string;
    goal: string;
  } | null>(null);

  // New Routine Rule Form State (inside Routine Modal)
  const [newRuleTitle, setNewRuleTitle] = useState("");
  const [newRuleType, setNewRuleType] = useState<ScheduleBlockType>("routine");
  const [newRuleHour, setNewRuleHour] = useState("12");
  const [newRuleEndHour, setNewRuleEndHour] = useState("none");
  const [newRuleExactTime, setNewRuleExactTime] = useState("");
  const [newRuleDays, setNewRuleDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);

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
  const openNewSlotDialog = (
    dateStr: string,
    hour: number,
    defaultTitle = "",
    defaultType?: ScheduleBlockType,
    defaultTimeLabel = ""
  ) => {
    const bType = defaultType || "work";
    const parsed = parseTimeLabelTo24(defaultTimeLabel, hour);
    setEditingSlot({
      date: dateStr,
      hour,
      title: defaultTitle,
      type: bType,
      color: BLOCK_TYPES[bType]?.defaultColor || "sky",
      timeLabel: defaultTimeLabel,
      startTime: parsed.start,
      endTime: parsed.end,
      notes: "",
      repeatAllWeek: false,
    });
    setSmartImportOpen(false);
    setSlotModalOpen(true);
  };

  // Open slot dialog for editing existing task
  const openEditSlotDialog = (dateStr: string, hour: number, slot: WeeklyScheduleSlot, e: React.MouseEvent) => {
    e.stopPropagation();
    const parsed = parseTimeLabelTo24(slot.timeLabel, hour);
    setEditingSlot({
      slotId: slot.id,
      date: dateStr,
      hour,
      title: slot.title,
      type: slot.type,
      color: slot.color || BLOCK_TYPES[slot.type]?.defaultColor || "violet",
      timeLabel: slot.timeLabel || "",
      startTime: parsed.start,
      endTime: parsed.end,
      notes: slot.notes || "",
      repeatAllWeek: false,
    });
    setSmartImportOpen(false);
    setSlotModalOpen(true);
  };

  // Save slot (add or update)
  const handleSaveSlot = () => {
    if (!editingSlot || !editingSlot.title.trim()) {
      toast.error("يرجى كتابة عنوان النشاط أو البلوك الزمني");
      return;
    }

    // Determine final hour and formatted timeLabel from time picker
    let finalHour = editingSlot.hour;
    let finalTimeLabel = "";

    if (editingSlot.startTime) {
      const parsedH = parseInt(editingSlot.startTime.split(":")[0], 10);
      if (!isNaN(parsedH)) {
        finalHour = parsedH;
      }
      const formattedStart = formatTimeToArabic(editingSlot.startTime);
      if (editingSlot.endTime && editingSlot.endTime !== editingSlot.startTime) {
        const formattedEnd = formatTimeToArabic(editingSlot.endTime);
        finalTimeLabel = `${formattedStart} - ${formattedEnd}`;
      } else {
        finalTimeLabel = formattedStart;
      }
    } else if (editingSlot.timeLabel?.trim()) {
      finalTimeLabel = editingSlot.timeLabel.trim();
    }

    if (editingSlot.repeatAllWeek) {
      weekDays.forEach((wd) => {
        actions.addScheduleSlot(currentWeekKey, wd.dateStr, finalHour, {
          title: editingSlot.title.trim(),
          type: editingSlot.type,
          color: editingSlot.color,
          notes: editingSlot.notes,
          timeLabel: finalTimeLabel || undefined,
        });
      });
      toast.success(`تم تثبيت "${editingSlot.title}" طوال الأسبوع في تمام ${finalTimeLabel || formatHourArabic(finalHour)}`);
    } else if (editingSlot.slotId) {
      // If hour changed via time picker, relocate slot
      if (finalHour !== editingSlot.hour) {
        actions.deleteScheduleSlot(currentWeekKey, editingSlot.date, editingSlot.hour, editingSlot.slotId);
        actions.addScheduleSlot(currentWeekKey, editingSlot.date, finalHour, {
          title: editingSlot.title.trim(),
          type: editingSlot.type,
          color: editingSlot.color,
          notes: editingSlot.notes,
          timeLabel: finalTimeLabel || undefined,
        });
      } else {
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
            timeLabel: finalTimeLabel || undefined,
          }
        );
      }
      toast.success("تم تحديث البلوك الزمني بنجاح");
    } else {
      actions.addScheduleSlot(currentWeekKey, editingSlot.date, finalHour, {
        title: editingSlot.title.trim(),
        type: editingSlot.type,
        color: editingSlot.color,
        notes: editingSlot.notes,
        timeLabel: finalTimeLabel || undefined,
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

  // Apply routine rules to week
  const handleApplyRoutineRules = () => {
    actions.applyRoutineRulesToWeek(currentWeekKey);
    celebrate("streak");
    toast.success("تم تعبئة الروتين والثوابت للأسبوع الحالي بنجاح! ⚡");
  };

  // Save current week as routine rules
  const handleSaveAsRoutine = () => {
    actions.saveWeekAsRoutineTemplate(currentWeekKey);
    toast.success("تم حفظ خريطة هذا الأسبوع كقالب روتين دائم! 💾");
  };

  // Add Role in Sidebar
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

  // Schedule a role or goal directly from sidebar: Opens modal with Day and Hour pickers!
  const handleScheduleRoleDirectly = (roleName: string, goal: string, type: ScheduleBlockType) => {
    const todayStr = today();
    const targetDate = weekDays.some((w) => w.dateStr === todayStr) ? todayStr : weekDays[0].dateStr;
    const title = goal?.trim() ? goal.trim() : roleName;
    // Defaults to 12pm or 10am depending on current hour
    const nowHour = new Date().getHours();
    const defaultH = nowHour >= 8 && nowHour <= 22 ? nowHour : 12;
    openNewSlotDialog(targetDate, defaultH, title, type);
  };

  // Drag and drop handler onto a cell
  const handleCellDrop = (dateStr: string, hour: number, e: React.DragEvent) => {
    e.preventDefault();
    try {
      const dataStr = e.dataTransfer.getData("application/json") || e.dataTransfer.getData("text/plain");
      if (!dataStr) return;
      const data = JSON.parse(dataStr);
      if (data && data.title) {
        actions.addScheduleSlot(currentWeekKey, dateStr, hour, {
          title: data.title,
          type: data.type || "custom",
          color: data.color || BLOCK_TYPES[data.type as ScheduleBlockType]?.defaultColor || "violet",
          timeLabel: data.timeLabel || undefined,
        });
        toast.success(`تمت جدولة "${data.title}" في تمام ${formatHourArabic(hour)}! 🎯`);
      }
    } catch (err) {}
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
  
  // Completed Tasks Stats across weeks and months
  const completedStats = useMemo(() => {
    let totalCompletedAllTime = 0;
    let totalCompletedThisMonth = 0;
    let totalCompletedThisWeek = 0;
    let totalSlotsThisWeek = 0;

    const currentMonthPrefix = currentWeekKey.slice(0, 7);
    const thisWeekDateSet = new Set(weekDays.map((d) => d.dateStr));

    const monthlyCompletedList: {
      id: string;
      title: string;
      date: string;
      hour: number;
      timeLabel?: string;
      type: ScheduleBlockType;
      color?: string;
    }[] = [];

    const allSchedules = state.weeklySchedules || {};

    Object.values(allSchedules).forEach((wk) => {
      if (!wk.slots) return;
      Object.entries(wk.slots).forEach(([dateStr, hourSlots]) => {
        const isThisMonth = dateStr.startsWith(currentMonthPrefix);
        const isThisWeek = thisWeekDateSet.has(dateStr);

        Object.entries(hourSlots).forEach(([hStr, slotVal]) => {
          const h = parseInt(hStr, 10);
          const slotsArr: WeeklyScheduleSlot[] = Array.isArray(slotVal)
            ? slotVal
            : slotVal
            ? [slotVal as any]
            : [];

          slotsArr.forEach((s) => {
            if (isThisWeek) totalSlotsThisWeek++;
            if (s.completed) {
              totalCompletedAllTime++;
              if (isThisWeek) totalCompletedThisWeek++;
              if (isThisMonth) {
                monthlyCompletedList.push({
                  id: s.id,
                  title: s.title,
                  date: dateStr,
                  hour: h,
                  timeLabel: s.timeLabel,
                  type: s.type,
                  color: s.color,
                });
              }
            }
          });
        });
      });
    });

    totalCompletedThisMonth = monthlyCompletedList.length;
    monthlyCompletedList.sort((a, b) => (a.date < b.date ? 1 : -1));

    const weekRate =
      totalSlotsThisWeek > 0
        ? Math.round((totalCompletedThisWeek / totalSlotsThisWeek) * 100)
        : 0;

    return {
      totalCompletedAllTime,
      totalCompletedThisMonth,
      totalCompletedThisWeek,
      totalSlotsThisWeek,
      weekRate,
      monthlyCompletedList,
    };
  }, [state.weeklySchedules, currentWeekKey, weekDays]);

  // Weekly Energy Level Analysis & Smart Rebalancing Advice
  const energyAnalysis = useMemo(() => {
    const levels = weekData.energyLevels || {};
    let sum = 0;
    let daysWithData = 0;
    let highestDay: { name: string; dateStr: string; val: number } | null = null;
    let lowestDay: { name: string; dateStr: string; val: number } | null = null;

    weekDays.forEach((wd) => {
      const val = levels[wd.dateStr] || 0;
      if (val > 0) {
        sum += val;
        daysWithData++;
        if (!highestDay || val > highestDay.val) {
          highestDay = { name: wd.name, dateStr: wd.dateStr, val };
        }
        if (!lowestDay || val < lowestDay.val) {
          lowestDay = { name: wd.name, dateStr: wd.dateStr, val };
        }
      }
    });

    const avg = daysWithData > 0 ? (sum / daysWithData).toFixed(1) : "0";
    const numAvg = parseFloat(avg);

    let statusLabel = "طاقة متوازنة ومستقرة";
    let statusColor = "text-emerald-400";
    if (numAvg >= 7.5) {
      statusLabel = "ضغط مرتفع جداً ومجهود استثنائي 🔥";
      statusColor = "text-rose-400";
    } else if (numAvg >= 5.5) {
      statusLabel = "نشاط متقدم ومجهود عالي ⚡";
      statusColor = "text-amber-400";
    }

    let recommendation = "";
    if (highestDay && (highestDay as any).val >= 8) {
      const highName = (highestDay as any).name;
      const highVal = (highestDay as any).val;
      if (lowestDay && (lowestDay as any).val <= 5 && (lowestDay as any).dateStr !== (highestDay as any).dateStr) {
        const lowName = (lowestDay as any).name;
        const lowVal = (lowestDay as any).val;
        recommendation = `يوم ${highName} كان الجهد (${highVal}/10) وضغط عالي جداً. يُنصح بنقل أو تخفيف مهام معينة ليوم ${lowName} (الجهد فيه ${lowVal}/10) لموازنة طاقتك وتجنب الاحتراق النفسي.`;
      } else {
        recommendation = `يوم ${highName} وصل الجهد إلى (${highVal}/10). هذا اليوم كان ضغطاً مكثفاً؛ حاول في الأسبوع القادم توزيع الالتزامات لتفادي الإرهاق.`;
      }
    }

    return {
      avg,
      numAvg,
      daysWithData,
      statusLabel,
      statusColor,
      highestDay,
      lowestDay,
      recommendation,
    };
  }, [weekData.energyLevels, weekDays]);

  const activePrioritiesGoals = useMemo(() => {
    return (state.priorities || [])
      .filter((p) => !p.archived)
      .flatMap((p) =>
        p.goals && p.goals.length > 0
          ? p.goals.map((g) => ({ title: `${p.title}: ${g.title}`, type: "prayer" as const }))
          : [{ title: p.title, type: "prayer" as const }]
      );
  }, [state.priorities]);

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

  // Routine rules list
  const routineRules = state.routineRules || DEFAULT_ROUTINE_RULES;

  // Add rule in routine modal
  const handleAddRule = () => {
    if (!newRuleTitle.trim()) {
      toast.error("يرجى كتابة عنوان النشاط");
      return;
    }
    const startH = parseInt(newRuleHour, 10);
    const endH = newRuleEndHour !== "none" ? parseInt(newRuleEndHour, 10) : undefined;
    actions.addRoutineRule({
      title: newRuleTitle.trim(),
      type: newRuleType,
      color: BLOCK_TYPES[newRuleType]?.defaultColor || "emerald",
      hour: startH,
      endHour: endH,
      exactTime: newRuleExactTime.trim() || undefined,
      days: newRuleDays,
    });
    setNewRuleTitle("");
    setNewRuleExactTime("");
    toast.success("تمت إضافة القاعدة الروتينية بنجاح");
  };

  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-7xl flex-col gap-5 p-3 sm:p-5 lg:p-6 transition-all",
        isExpanded && "fixed inset-0 z-50 max-w-none bg-[#0c0b12] p-4 sm:p-6 overflow-y-auto"
      )}
      dir="rtl"
    >
      {/* Landscape Print Stylesheet */}
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          @page {
            size: landscape;
            margin: 8mm;
          }
          body {
            background: #ffffff !important;
            color: #000000 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      ` }} />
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

          {/* Fullscreen / Expand Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsExpanded(!isExpanded)}
            title={isExpanded ? "الخروج من وضع ملء الشاشة" : "تكبير الجدول ملء الشاشة"}
            className={cn(
              "gap-1.5 text-xs font-bold transition",
              isExpanded
                ? "border-sky-500/40 text-sky-300 bg-sky-500/10 hover:bg-sky-500/20 shadow-md shadow-sky-950/40"
                : "border-sky-500/30 text-sky-300 bg-sky-500/5 hover:bg-sky-500/15"
            )}
          >
            {isExpanded ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
            <span>{isExpanded ? "خروج" : "تكبير الجدول"}</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleApplyRoutineRules}
            className="gap-1.5 border-purple-500/40 bg-[#6b21a8] text-white hover:bg-[#7e22ce] text-xs font-bold shadow-lg shadow-purple-900/30"
          >
            <Zap className="size-3.5 text-amber-300 fill-amber-300" />
            <span>تعبئة الروتين</span>
          </Button>

          
          <Button
            variant="outline"
            size="sm"
            onClick={() => setAnalyticsModalOpen(true)}
            className="gap-1.5 border-emerald-500/30 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20 text-xs font-bold"
          >
            <Activity className="size-3.5 text-emerald-300" />
            <span>ميزان الطاقة وسجل الإنجاز</span>
            {completedStats.totalCompletedThisMonth > 0 && (
              <span className="rounded-full bg-emerald-400/20 px-1.5 py-0.2 text-[0.6rem] font-bold font-mono text-emerald-300">
                {completedStats.totalCompletedThisMonth}
              </span>
            )}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setRoutineModalOpen(true)}
            title="تخصيص قواعد وتوقيتات الروتين"
            className="gap-1.5 border-purple-500/30 bg-purple-500/10 text-purple-200 hover:bg-purple-500/20 text-xs font-bold"
          >
            <Sliders className="size-3.5" />
            <span>تعديل الروتين ({routineRules.length})</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setExportModalOpen(true)}
            className="gap-1.5 border-white/15 bg-white/[0.04] text-xs font-bold text-zinc-200 hover:bg-white/[0.08]"
          >
            <Calendar className="size-3.5 text-zinc-300" />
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

      {/* Printable Header Banner (Only visible in Print Mode) */}
      <div className="hidden print:block border-b-2 border-black pb-2 mb-3 text-right">
        <div className="flex items-center justify-between">
          <span className="text-xs text-zinc-600">منظومة Brain Zenith لإدارة الحياة والشغف</span>
          <h1 className="text-xl font-black text-black">جدول الأسبوع ({weekRangeLabel})</h1>
        </div>
      </div>

      {/* 2. Main Schedule Layout: Table + Roles Sidebar */}
      <div
        className={cn(
          "grid grid-cols-1 gap-4 items-start",
          isExpanded ? "grid-cols-1 w-full" : "lg:grid-cols-12"
        )}
      >
        {/* Right Area: Roles & Weekly Goals Sidebar (Hidden in print and in expanded mode) */}
        <div
          className={cn(
            "lg:col-span-4 xl:col-span-3 flex flex-col gap-3.5 print:hidden",
            isExpanded && "hidden"
          )}
        >
          {/* Card: الأدوار والأهداف الأسبوعية */}
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d0d14]/90 shadow-2xl backdrop-blur-md">
            {/* Sidebar Header */}
            <div className="border-b border-white/10 bg-purple-950/40 p-3 text-center">
              <span className="text-xs font-black tracking-wide text-purple-200">
                الأدوار والأهداف الأسبوعية
              </span>
              <span className="block text-[0.6rem] text-purple-300/70 mt-0.5">
                (اسحب أي هدف وأفلته في الجدول مباشرة، أو اضغط جدول)
              </span>
            </div>

            {/* Subheader: مستوى الجهد/الطاقة المستهلكة (1-10) */}
            <div className="border-b border-white/10 bg-violet-950/20 py-1.5 px-3 text-center">
              <span className="text-[0.68rem] font-bold text-zinc-300">
                مستوى الجهد/الطاقة المستهلكة (1-10)
              </span>
            </div>

            <div className="flex flex-col divide-y divide-white/5 p-1">
              {/* SECTION 1: دورك تجاه نفسك */}
              <div className="flex flex-col">
                <div className="bg-[#2d1b3e] px-3 py-1.5 text-[0.72rem] font-black text-purple-300">
                  دورك تجاه نفسك
                </div>
                <div className="flex flex-col gap-1.5 p-2.5">
                  {[
                    { key: "spiritual", label: "روحانياً (Spiritual)", type: "prayer" as const },
                    { key: "physical", label: "جسدياً (Physical)", type: "personal" as const },
                    { key: "mental", label: "ذهنياً (Mental)", type: "study" as const },
                    { key: "psychological", label: "نفسياً (Psychological)", type: "personal" as const },
                    { key: "social", label: "اجتماعياً/عاطفياً (Social/Emotional)", type: "personal" as const },
                  ].map((item) => {
                    const goalVal = weekData.selfGoals?.[item.key as keyof SelfRolesGoals] || "";
                    const titleForDrag = goalVal?.trim() ? goalVal.trim() : item.label;

                    return (
                      <div
                        key={item.key}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData(
                            "application/json",
                            JSON.stringify({ title: titleForDrag, type: item.type, color: "fuchsia" })
                          );
                        }}
                        className="flex flex-col gap-1 rounded-lg p-1 hover:bg-white/[0.02] transition cursor-grab active:cursor-grabbing border border-transparent hover:border-white/5"
                      >
                        <div className="flex items-center justify-between text-[0.68rem] font-bold text-zinc-300">
                          <span className="flex items-center gap-1">
                            <GripVertical className="size-3 text-zinc-600" />
                            <span>:: {item.label}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleScheduleRoleDirectly(item.label, goalVal, item.type)
                            }
                            className="text-[0.62rem] text-purple-400 hover:text-purple-200 flex items-center gap-0.5"
                            title="جدولة وقت لهذا الدور في الجدول"
                          >
                            <CalendarClock className="size-2.5" />
                            <span>جدول</span>
                          </button>
                        </div>
                        <Input
                          placeholder="الهدف..."
                          value={goalVal}
                          onChange={(e) =>
                            actions.updateSelfGoal(
                              currentWeekKey,
                              item.key as keyof SelfRolesGoals,
                              e.target.value
                            )
                          }
                          className="h-7 text-xs bg-black/40 border-white/10 focus:border-purple-400/50"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

                {/* SECTION 2: أدوارك تجاه شغفك */}
                <div className="flex flex-col">
                  <div className="flex items-center justify-between bg-[#381a4d] px-3 py-1.5 print:bg-zinc-200 print:text-black">
                    <span className="text-[0.72rem] font-black text-fuchsia-300 print:text-black">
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
                      className="print:hidden text-[0.65rem] font-bold text-fuchsia-300 hover:text-white"
                    >
                      + إضافة دور
                    </button>
                  </div>
                  <div className="flex flex-col gap-2 p-2.5">
                    {weekData.passionRoles?.map((r) => {
                      const titleForDrag = r.goal?.trim() ? r.goal.trim() : r.roleName;
                      return (
                        <div
                          key={r.id}
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData(
                              "application/json",
                              JSON.stringify({ title: titleForDrag, type: "passion", color: "amber" })
                            );
                          }}
                          className="group relative flex flex-col gap-1 rounded-lg p-1 hover:bg-white/[0.02] transition cursor-grab active:cursor-grabbing"
                        >
                          <div className="flex items-center justify-between text-[0.68rem]">
                            <span className="font-bold text-amber-300 print:text-black truncate flex items-center gap-1">
                              <GripVertical className="size-3 text-zinc-600 print:hidden" />
                              <span>:: {r.roleName}</span>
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
                      );
                    })}
                  </div>
                </div>

                {/* SECTION 3: أدوارك الباقية */}
                <div className="flex flex-col">
                  <div className="flex items-center justify-between bg-[#162744] px-3 py-1.5 print:bg-zinc-200 print:text-black">
                    <span className="text-[0.72rem] font-black text-sky-300 print:text-black">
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
                      className="print:hidden text-[0.65rem] font-bold text-sky-300 hover:text-white"
                    >
                      + إضافة دور
                    </button>
                  </div>
                  <div className="flex flex-col gap-2 p-2.5">
                    {weekData.otherRoles?.map((r) => {
                      const titleForDrag = r.goal?.trim() ? r.goal.trim() : r.roleName;
                      const isCyan = r.roleName.includes("دان كو") || r.roleName.includes("اقتصاد");
                      return (
                        <div
                          key={r.id}
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData(
                              "application/json",
                              JSON.stringify({ title: titleForDrag, type: "work", color: "sky" })
                            );
                          }}
                          className="group relative flex flex-col gap-1 rounded-lg p-1 hover:bg-white/[0.02] transition cursor-grab active:cursor-grabbing"
                        >
                          <div className="flex items-center justify-between text-[0.68rem]">
                            <span
                              className={cn(
                                "font-bold truncate flex items-center gap-1 print:text-black",
                                isCyan ? "text-cyan-400 font-black" : "text-sky-300"
                              )}
                            >
                              <GripVertical className="size-3 text-zinc-600 print:hidden" />
                              <span>:: {r.roleName}</span>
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
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>

        {/* Left Area: The Calendar Grid */}
        <div
          className={cn(
            "flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0e0d15]/80 shadow-2xl backdrop-blur-md print:border-black print:bg-white print:shadow-none print:w-full",
            isExpanded ? "w-full col-span-12" : "lg:col-span-8 xl:col-span-9"
          )}
        >
          {/* Calendar Horizontal Scroll Container */}
          <div className="overflow-x-auto thin-scrollbar">
            <table className="w-full min-w-[700px] border-collapse text-right text-xs print:min-w-0 print:w-full">
              {/* Row 1: Days Header */}
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.02] print:border-black print:bg-zinc-100">
                  {/* Hours Label Column */}
                  <th className="w-16 p-2 text-center text-[0.72rem] font-black text-zinc-400 border-l border-white/10 bg-black/20 print:border-black print:text-black print:w-12">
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
                  <th className="p-1 text-center text-[0.62rem] font-bold text-zinc-400 border-l border-white/10 leading-tight print:border-black print:text-black">
                    الطاقة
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

                {/* Row 3: Banner row: المواعيد / الإلتزامات */}
                <tr className="border-b border-white/10 bg-[#161324] print:border-black print:bg-zinc-200">
                  <th
                    colSpan={8}
                    className="py-1 text-center text-xs font-bold text-zinc-300 tracking-wide print:text-black"
                  >
                    المواعيد / الإلتزامات
                  </th>
                </tr>
              </thead>

              {/* Hourly Grid Rows with Drag & Drop */}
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

                    {/* Day Cells (Supporting Drag-and-Drop and Multiple Tasks) */}
                    {weekDays.map((wd) => {
                      const slots = getSlotsAt(wd.dateStr, hour);

                      return (
                        <td
                          key={`${wd.dateStr}-${hour}`}
                          onClick={() => openNewSlotDialog(wd.dateStr, hour)}
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.dataTransfer.dropEffect = "copy";
                          }}
                          onDrop={(e) => handleCellDrop(wd.dateStr, hour, e)}
                          className={cn(
                            "group relative min-h-12 p-1 border-l border-white/5 align-top cursor-pointer transition print:border-zinc-300 print:min-h-8",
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
                                    "flex items-start justify-between gap-1 rounded-md border p-1 text-[0.7rem] transition shadow-sm print:border-black print:bg-white print:p-0.5 print:text-[0.6rem]",
                                    colorStyle.bg,
                                    colorStyle.border,
                                    slot.completed && "opacity-50 line-through bg-black/40 print:text-zinc-400"
                                  )}
                                  title={slot.notes ? `${slot.title} (${slot.notes})` : slot.title}
                                >
                                  <div className="flex flex-col min-w-0 flex-1 leading-tight">
                                    <span
                                      className={cn(
                                        "font-bold truncate print:text-black",
                                        slot.completed ? "text-zinc-400 line-through" : colorStyle.text
                                      )}
                                    >
                                      {slot.title}
                                    </span>
                                    {slot.timeLabel && (
                                      <span className="text-[0.58rem] font-mono text-zinc-300/90 truncate mt-0.5 print:text-zinc-600">
                                        🕒 {slot.timeLabel}
                                      </span>
                                    )}
                                  </div>

                                  <button
                                    type="button"
                                    onClick={(e) => handleToggleSlotCompleted(wd.dateStr, hour, slot.id, e)}
                                    className={cn(
                                      "size-3.5 shrink-0 rounded grid place-items-center border transition print:hidden mt-0.5",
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

                            {/* '+' button to add another task */}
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

                            {/* When empty */}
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

        
      </div>

      {/* 3. Slot Add / Edit Dialog (Compact, Sleek & Native Time Picker) */}
      <Dialog open={slotModalOpen} onOpenChange={setSlotModalOpen}>
        <DialogContent className="max-w-md bg-[#0f0e17] border-white/10 text-right p-4 sm:p-5" dir="rtl">
          <DialogHeader className="pb-1">
            <DialogTitle className="text-sm sm:text-base font-black text-white flex items-center justify-between">
              <span className="flex items-center gap-2">
                <CalendarClock className="size-4 text-violet-400" />
                <span>{editingSlot?.slotId ? "تعديل البلوك الزمني" : "إضافة مهمة للجدول"}</span>
              </span>
              {editingSlot && (
                <span className="text-[0.62rem] font-normal text-zinc-500 font-mono">
                  {editingSlot.date}
                </span>
              )}
            </DialogTitle>
          </DialogHeader>

          {editingSlot && (
            <div className="flex flex-col gap-2.5 pt-1">
              {/* Row 1: Title input */}
              <div className="space-y-1">
                <Label className="text-xs text-zinc-300 font-bold">اسم المهمة / النشاط</Label>
                <Input
                  value={editingSlot.title}
                  onChange={(e) => setEditingSlot({ ...editingSlot, title: e.target.value })}
                  placeholder="مثال: صلاة الظهر، مذاكرة كورس، دوام كاشير..."
                  className="h-8 bg-black/40 border-white/10 text-xs text-white placeholder:text-zinc-500"
                  autoFocus
                />
              </div>

              {/* Row 2: Unified Day & Time Panel */}
              <div className="rounded-xl border border-white/10 bg-white/[0.02] p-2.5 flex flex-col gap-2">
                {/* Day selector */}
                <div className="flex items-center justify-between gap-2">
                  <Label className="text-xs text-zinc-400 shrink-0 flex items-center gap-1">
                    <Calendar className="size-3 text-zinc-400" />
                    <span>اليوم:</span>
                  </Label>
                  <Select
                    value={editingSlot.date}
                    onValueChange={(val) => {
                      if (val) setEditingSlot({ ...editingSlot, date: val });
                    }}
                  >
                    <SelectTrigger className="h-7.5 bg-black/40 border-white/10 text-xs flex-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-[#12111d] border-white/10 text-right">
                      {weekDays.map((wd) => (
                        <SelectItem key={wd.dateStr} value={wd.dateStr} className="text-xs">
                          {wd.name} ({wd.dateStr}) {wd.isToday ? "· اليوم" : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Time Picker (From & To) */}
                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-white/5">
                  <div className="space-y-1">
                    <Label className="text-[0.68rem] text-zinc-300 font-bold flex items-center gap-1">
                      <Clock className="size-3 text-amber-400" />
                      <span>وقت البدء (من)</span>
                    </Label>
                    <Input
                      type="time"
                      value={editingSlot.startTime || ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        const h = val ? parseInt(val.split(":")[0], 10) : editingSlot.hour;
                        setEditingSlot({
                          ...editingSlot,
                          startTime: val,
                          hour: !isNaN(h) ? h : editingSlot.hour,
                        });
                      }}
                      className="h-8 bg-black/50 border-white/10 text-xs text-amber-300 font-mono font-bold"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <Label className="text-[0.68rem] text-zinc-400">وقت الانتهاء (إلى)</Label>
                      {editingSlot.endTime && (
                        <button
                          type="button"
                          onClick={() => setEditingSlot({ ...editingSlot, endTime: "" })}
                          className="text-[0.58rem] text-zinc-500 hover:text-rose-400"
                        >
                          إلغاء
                        </button>
                      )}
                    </div>
                    <Input
                      type="time"
                      value={editingSlot.endTime || ""}
                      onChange={(e) => setEditingSlot({ ...editingSlot, endTime: e.target.value })}
                      className="h-8 bg-black/50 border-white/10 text-xs text-zinc-300 font-mono"
                    />
                  </div>
                </div>

                {/* Live Preview of formatted time */}
                {editingSlot.startTime && (
                  <div className="flex items-center justify-between text-[0.62rem] text-amber-300 font-mono bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                    <span className="flex items-center gap-1">
                      <span>🕒 التوقيت المعتمد:</span>
                      <strong>
                        {formatTimeToArabic(editingSlot.startTime)}
                        {editingSlot.endTime && editingSlot.endTime !== editingSlot.startTime
                          ? ` - ${formatTimeToArabic(editingSlot.endTime)}`
                          : ""}
                      </strong>
                    </span>
                    <span className="text-zinc-500 text-[0.55rem]">
                      (ساعة {formatHour(editingSlot.hour)})
                    </span>
                  </div>
                )}
              </div>

              {/* Row 3: Type & Color (compact side-by-side) */}
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-[0.68rem] text-zinc-400">النوع</Label>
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
                    <SelectTrigger className="h-7.5 bg-black/40 border-white/10 text-xs">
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
                  <Label className="text-[0.68rem] text-zinc-400">اللون</Label>
                  <Select
                    value={editingSlot.color}
                    onValueChange={(val) => {
                      if (val) setEditingSlot({ ...editingSlot, color: val });
                    }}
                  >
                    <SelectTrigger className="h-7.5 bg-black/40 border-white/10 text-xs">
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

              {/* Row 4: Collapsible Quick Import from Lessons/Problems/Roles (Keeps modal super compact!) */}
              <div>
                <button
                  type="button"
                  onClick={() => setSmartImportOpen(!smartImportOpen)}
                  className="flex items-center justify-between w-full text-[0.68rem] text-zinc-400 hover:text-zinc-200 py-1 px-2 rounded border border-dashed border-white/10 hover:border-white/20 transition bg-white/[0.01]"
                >
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="size-3 text-purple-400" />
                    <span>سحب سريع من الدروس أو المشاكل أو الأدوار</span>
                  </span>
                  <span className="text-[0.6rem] text-purple-400 font-bold">
                    {smartImportOpen ? "إخفاء ▲" : "عرض الخيارات ▼"}
                  </span>
                </button>

                {smartImportOpen && (
                  <div className="mt-1.5 flex flex-col gap-2 p-2 rounded-xl border border-white/10 bg-black/40 max-h-36 overflow-y-auto thin-scrollbar">
                    {scheduledLessonsForActiveDate.length > 0 && (
                      <div className="space-y-1">
                        <span className="text-[0.6rem] font-bold text-violet-300 block">📚 دروس اليوم:</span>
                        <div className="flex flex-wrap gap-1">
                          {scheduledLessonsForActiveDate.map((l) => (
                            <button
                              key={l.id}
                              type="button"
                              onClick={() => setEditingSlot({ ...editingSlot, title: l.title, type: "study", color: "violet" })}
                              className="rounded border border-violet-400/30 bg-violet-500/15 px-1.5 py-0.5 text-[0.62rem] text-violet-200 hover:bg-violet-500/25"
                            >
                              ➕ {l.title}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {focusProblems.length > 0 && (
                      <div className="space-y-1">
                        <span className="text-[0.6rem] font-bold text-rose-300 block">🧩 مشاكل قيد الحل:</span>
                        <div className="flex flex-wrap gap-1">
                          {focusProblems.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => setEditingSlot({ ...editingSlot, title: p.title, type: "problem", color: "rose" })}
                              className="rounded border border-rose-400/30 bg-rose-500/15 px-1.5 py-0.5 text-[0.62rem] text-rose-200 hover:bg-rose-500/25"
                            >
                              ➕ {p.title}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="space-y-1">
                      <span className="text-[0.6rem] font-bold text-zinc-400 block">⭐ أدوار وأولويات:</span>
                      <div className="flex flex-wrap gap-1">
                        {activePrioritiesGoals.slice(0, 3).map((p, idx) => (
                          <button
                            key={`p-${idx}`}
                            type="button"
                            onClick={() => setEditingSlot({ ...editingSlot, title: p.title, type: "prayer", color: "emerald" })}
                            className="rounded border border-emerald-500/30 bg-emerald-500/15 px-1.5 py-0.5 text-[0.62rem] text-emerald-200 hover:bg-emerald-500/25"
                          >
                            ⭐ {p.title}
                          </button>
                        ))}
                        {weekData.passionRoles?.map((r) => (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => setEditingSlot({ ...editingSlot, title: r.goal?.trim() ? r.goal.trim() : r.roleName, type: "passion", color: "amber" })}
                            className="rounded border border-amber-500/30 bg-amber-500/15 px-1.5 py-0.5 text-[0.62rem] text-amber-200 hover:bg-amber-500/25"
                          >
                            🔥 {r.goal?.trim() ? r.goal.trim() : r.roleName}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Row 5: Repeat all week (only when adding new) */}
              {!editingSlot.slotId && (
                <label className="flex items-center gap-2 rounded-lg border border-white/5 bg-white/[0.02] px-2.5 py-1.5 cursor-pointer hover:bg-white/[0.04] transition">
                  <input
                    type="checkbox"
                    checked={editingSlot.repeatAllWeek}
                    onChange={(e) =>
                      setEditingSlot({ ...editingSlot, repeatAllWeek: e.target.checked })
                    }
                    className="rounded border-white/20 bg-black/40 size-3.5 text-violet-500"
                  />
                  <span className="text-[0.68rem] text-zinc-300 select-none">
                    تكرار هذا النشاط في كل أيام الأسبوع
                  </span>
                </label>
              )}

              {/* Row 6: Notes (Compact single line) */}
              <Input
                value={editingSlot.notes}
                onChange={(e) => setEditingSlot({ ...editingSlot, notes: e.target.value })}
                placeholder="ملاحظات إضافية (اختياري)..."
                className="h-7.5 bg-black/40 border-white/10 text-xs text-white placeholder:text-zinc-600"
              />
            </div>
          )}

          <DialogFooter className="flex items-center justify-between sm:justify-between gap-2 border-t border-white/10 pt-2.5 mt-1">
            {editingSlot?.slotId ? (
              <Button
                variant="destructive"
                size="sm"
                onClick={handleDeleteSlot}
                className="gap-1 bg-rose-500/10 text-rose-300 border border-rose-500/30 hover:bg-rose-500/20 text-xs h-8"
              >
                <Trash2 className="size-3" />
                <span>حذف</span>
              </Button>
            ) : <span />}

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSlotModalOpen(false)}
                className="text-xs h-8"
              >
                إلغاء
              </Button>
              <Button
                size="sm"
                onClick={handleSaveSlot}
                className="bg-brain-gradient text-white text-xs font-bold h-8"
              >
                {editingSlot?.slotId ? "حفظ التعديل" : "إضافة للجدول"}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 4. Routine Rules Manager Modal (Clean, Grouped by Habit) */}
      <Dialog open={routineModalOpen} onOpenChange={setRoutineModalOpen}>
        <DialogContent className="max-w-2xl bg-[#0f0e17] border-white/10 text-right max-h-[85vh] overflow-y-auto thin-scrollbar" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-white flex items-center gap-2">
              <Sliders className="size-5 text-purple-400" />
              <span>تخصيص قواعد وتوقيتات الروتين</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              قواعد منظمة بالأنشطة وتحديد ساعاتها وأيامها؛ تنزل في جدولك فوراً عند الضغط على "تعبئة الروتين".
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-4 py-2">
            {/* Form to add a new routine rule */}
            <div className="rounded-xl border border-purple-500/20 bg-purple-500/5 p-3 flex flex-col gap-3">
              <span className="text-xs font-black text-purple-200">
                إضافة قاعدة أو عادة روتينية جديدة:
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs text-zinc-300">اسم العادة / النشاط</Label>
                  <Input
                    value={newRuleTitle}
                    onChange={(e) => setNewRuleTitle(e.target.value)}
                    placeholder="مثال: صلاة الظهر، دوام كاشير، ورد القرآن..."
                    className="h-8 text-xs bg-black/40 border-white/10"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs text-zinc-300">الفئة</Label>
                  <Select
                    value={newRuleType}
                    onValueChange={(val) => {
                      if (val) setNewRuleType(val as ScheduleBlockType);
                    }}
                  >
                    <SelectTrigger className="h-8 text-xs bg-black/40 border-white/10">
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
              </div>

              {/* Time from / to */}
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs text-zinc-300">ساعة البداية</Label>
                  <Select value={newRuleHour} onValueChange={(val) => val && setNewRuleHour(val)}>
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
                </div>

                <div className="space-y-1">
                  <Label className="text-xs text-zinc-300">ساعة النهاية (اختياري للدوام)</Label>
                  <Select value={newRuleEndHour} onValueChange={(val) => val && setNewRuleEndHour(val)}>
                    <SelectTrigger className="h-8 text-xs bg-black/40 border-white/10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-[#12111d] border-white/10">
                      <SelectItem value="none" className="text-xs">ساعة واحدة فقط</SelectItem>
                      {HOURS.filter((h) => h > parseInt(newRuleHour, 10)).map((h) => (
                        <SelectItem key={h} value={String(h)} className="text-xs">
                          إلى {formatHourArabic(h)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Exact Time Input for Routine with Time Picker */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label className="text-xs text-zinc-300 flex items-center gap-1.5">
                    <Clock className="size-3 text-amber-400" />
                    <span>توقيت دقيق بالدقائق (Time Picker)</span>
                  </Label>
                  {newRuleExactTime && (
                    <button
                      type="button"
                      onClick={() => setNewRuleExactTime("")}
                      className="text-[0.6rem] text-zinc-500 hover:text-zinc-300"
                    >
                      مسح
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    type="time"
                    value={parseTimeLabelTo24(newRuleExactTime, parseInt(newRuleHour, 10)).start}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!val) {
                        setNewRuleExactTime("");
                        return;
                      }
                      const h = parseInt(val.split(":")[0], 10);
                      if (!isNaN(h)) setNewRuleHour(String(h));
                      setNewRuleExactTime(formatTimeToArabic(val));
                    }}
                    className="h-8 bg-black/40 border-white/10 text-xs text-amber-300 font-mono font-bold"
                  />
                  {newRuleExactTime && (
                    <Badge variant="outline" className="border-amber-400/30 text-amber-300 text-[0.68rem] font-mono shrink-0">
                      {newRuleExactTime}
                    </Badge>
                  )}
                </div>
              </div>

              {/* Days Chips Picker */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs text-zinc-300">أيام التكرار</Label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setNewRuleDays([0, 1, 2, 3, 4, 5, 6])}
                      className="text-[0.62rem] text-purple-300 hover:underline"
                    >
                      كل الأيام
                    </button>
                    <span className="text-zinc-600">·</span>
                    <button
                      type="button"
                      onClick={() => setNewRuleDays([1, 2, 3, 4, 5])}
                      className="text-[0.62rem] text-purple-300 hover:underline"
                    >
                      أيام العمل (أحد-خميس)
                    </button>
                    <span className="text-zinc-600">·</span>
                    <button
                      type="button"
                      onClick={() => setNewRuleDays([0, 6])}
                      className="text-[0.62rem] text-purple-300 hover:underline"
                    >
                      عطلة الأسبوع
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1">
                  {DAY_NAMES.map((name, idx) => {
                    const active = newRuleDays.includes(idx);
                    return (
                      <button
                        key={`day-btn-${idx}`}
                        type="button"
                        onClick={() => {
                          setNewRuleDays(
                            active ? newRuleDays.filter((d) => d !== idx) : [...newRuleDays, idx]
                          );
                        }}
                        className={cn(
                          "px-2 py-1 rounded text-[0.68rem] font-bold border transition",
                          active
                            ? "bg-purple-600 text-white border-purple-400"
                            : "bg-black/30 text-zinc-400 border-white/10 hover:text-white"
                        )}
                      >
                        {name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <Button
                size="sm"
                onClick={handleAddRule}
                className="self-end bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold gap-1 mt-1"
              >
                <Plus className="size-3.5" />
                <span>إضافة وتثبيت بالروتين</span>
              </Button>
            </div>

            {/* List of clean routine rules */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-zinc-200">
                  قواعد الروتين المعتمدة ({routineRules.length} قواعد واضحة):
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    actions.resetRoutineRules();
                    toast.success("تمت استعادة قواعد الروتين الافتراضية");
                  }}
                  className="text-[0.65rem] text-zinc-400 hover:text-white"
                >
                  <RotateCcw className="size-3 mr-1" />
                  <span>استعادة الافتراضي</span>
                </Button>
              </div>

              <div className="flex flex-col gap-2">
                {routineRules.map((rule) => {
                  const bMeta = BLOCK_TYPES[rule.type] || BLOCK_TYPES.routine;
                  const daysLabel =
                    rule.days.length === 7
                      ? "يومياً (كل الأيام)"
                      : rule.days.length === 5 && !rule.days.includes(0) && !rule.days.includes(6)
                      ? "أيام العمل (أحد-خميس)"
                      : rule.days.map((d) => DAY_NAMES[d]).join("، ");

                  const timeLabel = rule.exactTime
                    ? rule.exactTime
                    : rule.endHour && rule.endHour > rule.hour
                    ? `${formatHourArabic(rule.hour)} إلى ${formatHourArabic(rule.endHour)}`
                    : formatHourArabic(rule.hour);

                  return (
                    <div
                      key={rule.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-2.5 transition hover:border-purple-500/30"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg border", bMeta.bg, bMeta.border, bMeta.text)}>
                          <bMeta.icon className="size-4" />
                        </span>
                        <div className="flex flex-col min-w-0">
                          <span className="font-bold text-zinc-100 text-xs truncate">
                            {rule.title}
                          </span>
                          <div className="flex items-center gap-2 text-[0.65rem] text-zinc-400 font-feature-latin">
                            <span className="text-amber-300 font-bold">{timeLabel}</span>
                            <span>•</span>
                            <span className="truncate">{daysLabel}</span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          actions.deleteRoutineRule(rule.id);
                          toast.success(`تم حذف قاعدة "${rule.title}"`);
                        }}
                        className="text-zinc-500 hover:text-rose-400 p-1.5 rounded-lg hover:bg-rose-500/10 transition"
                        title="حذف هذه القاعدة"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <DialogFooter className="flex items-center justify-between sm:justify-between border-t border-white/10 pt-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                actions.applyRoutineRulesToWeek(currentWeekKey);
                setRoutineModalOpen(false);
                celebrate("streak");
                toast.success("تم تطبيق قواعد الروتين على هذا الأسبوع بنجاح! ⚡");
              }}
              className="gap-1.5 border-violet-500/30 bg-violet-500/10 text-violet-200 hover:bg-violet-500/20 text-xs font-bold"
            >
              <Zap className="size-3.5 text-amber-300" />
              <span>تطبيق الروتين على هذا الأسبوع الآن</span>
            </Button>

            <Button
              size="sm"
              onClick={() => setRoutineModalOpen(false)}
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
              تم تجهيز الجدول للطباعة الكاملة وحفظه كملف PDF بدون أي اقتطاع.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3 py-3">
            <div className="rounded-xl border border-amber-400/20 bg-amber-500/10 p-3 text-xs text-amber-200 leading-relaxed">
              💡 <strong>نصيحة هامة لأفضل طباعة:</strong> عند الضغط على طباعة الصفحة، اختر الاتجاه الأفقي <strong>(Landscape)</strong> في إعدادات الطباعة بالمتصفح ليظهر الجدول كاملاً بجميع ساعاته وأيامه السبعة بشكل منسق ومقروء.
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Button
                onClick={() => {
                  setExportModalOpen(false);
                  setTimeout(() => window.print(), 300);
                }}
                variant="outline"
                className="gap-2 border-amber-500/30 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20 text-xs font-bold py-3"
              >
                <Printer className="size-4 text-amber-300" />
                <span>طباعة الصفحة / حفظ كـ PDF</span>
              </Button>

              <Button
                onClick={handleCopyTextSchedule}
                variant="outline"
                className="gap-2 border-violet-500/30 bg-violet-500/10 text-violet-200 hover:bg-violet-500/20 text-xs font-bold py-3"
              >
                <Copy className="size-4 text-violet-300" />
                <span>نسخ ملخص الجدول نصياً</span>
              </Button>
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

      {/* 8. Energy & Monthly Completion Analytics Dialog */}
      <Dialog open={analyticsModalOpen} onOpenChange={setAnalyticsModalOpen}>
        <DialogContent className="max-w-2xl bg-[#0f0e17] border-white/10 text-right max-h-[88vh] overflow-y-auto thin-scrollbar" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-white flex items-center gap-2">
              <Activity className="size-5 text-emerald-400" />
              <span>ميزان الطاقة الأسبوعي وسجل الإنجاز الشهري</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              تحليل توزيع جهدك وطاقتك الأسبوعية لحمايتك من الاحتراق، مع إجمالي مهامك المنجزة.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-4 py-2">
            {/* 4 Summary Stats Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3 text-center">
                <span className="block text-[0.62rem] text-zinc-500 font-bold mb-1">إجمالي المهام المنجزة</span>
                <span className="text-xl font-black text-white font-mono">{completedStats.totalCompletedAllTime}</span>
                <span className="block text-[0.58rem] text-purple-400 mt-0.5">كل الأوقات 🔥</span>
              </div>

              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-center">
                <span className="block text-[0.62rem] text-zinc-400 font-bold mb-1">منجز هذا الشهر</span>
                <span className="text-xl font-black text-emerald-300 font-mono">{completedStats.totalCompletedThisMonth}</span>
                <span className="block text-[0.58rem] text-emerald-400 mt-0.5">مهمة مكتملة 🎯</span>
              </div>

              <div className="rounded-xl border border-purple-500/20 bg-purple-500/5 p-3 text-center">
                <span className="block text-[0.62rem] text-zinc-400 font-bold mb-1">إنجاز الأسبوع</span>
                <span className="text-xl font-black text-purple-300 font-mono">{completedStats.weekRate}%</span>
                <span className="block text-[0.58rem] text-purple-400 mt-0.5">{completedStats.totalCompletedThisWeek} من {completedStats.totalSlotsThisWeek} مهام</span>
              </div>

              <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-center">
                <span className="block text-[0.62rem] text-zinc-400 font-bold mb-1">متوسط طاقة الأسبوع</span>
                <span className="text-xl font-black text-amber-300 font-mono">{energyAnalysis.avg}/10</span>
                <span className="block text-[0.58rem] text-amber-400 mt-0.5 truncate">{energyAnalysis.statusLabel}</span>
              </div>
            </div>

            {/* Weekly Energy Rebalancing Advice Box */}
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-zinc-200 flex items-center gap-1.5">
                  <Flame className="size-4 text-amber-400" />
                  <span>ميزان وتوزيع الطاقة اليومية (1-10)</span>
                </span>
                <span className="text-[0.62rem] text-zinc-500">
                  (5+ ضغط متزايد · 9-10 إرهاق يحتاج ترحيل)
                </span>
              </div>

              {/* Energy Heatmap Bars for the 7 Days */}
              <div className="grid grid-cols-7 gap-1.5 pt-1">
                {weekDays.map((wd) => {
                  const energy = weekData.energyLevels?.[wd.dateStr] || 0;
                  const barPercent = Math.max(8, energy * 10);
                  const barColor =
                    energy >= 8
                      ? "bg-rose-500 shadow-rose-900/50"
                      : energy >= 5
                      ? "bg-amber-500 shadow-amber-900/50"
                      : energy > 0
                      ? "bg-emerald-500 shadow-emerald-900/50"
                      : "bg-zinc-800";

                  return (
                    <div key={`heatmap-${wd.dateStr}`} className="flex flex-col items-center gap-1.5 bg-black/40 p-2 rounded-lg border border-white/5">
                      <span className="text-[0.65rem] font-bold text-zinc-300">{wd.name}</span>
                      <div className="w-full h-16 bg-white/[0.04] rounded flex flex-col justify-end p-0.5">
                        <div
                          className={`w-full rounded transition-all duration-300 ${barColor}`}
                          style={{ height: `${barPercent}%` }}
                        />
                      </div>
                      <span className="text-[0.68rem] font-bold font-mono text-zinc-200">
                        {energy > 0 ? energy : "–"}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Smart Rebalancing Recommendation */}
              {energyAnalysis.recommendation && (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-200 leading-relaxed flex items-start gap-2">
                  <span className="text-base shrink-0">💡</span>
                  <div>
                    <strong className="block text-amber-300 font-bold mb-0.5">نصيحة إعادة موازنة الطاقة الذكية:</strong>
                    <span>{energyAnalysis.recommendation}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Monthly Completed Tasks Log */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-zinc-200 flex items-center gap-1.5">
                  <CheckCircle2 className="size-4 text-emerald-400" />
                  <span>سجل المهام المنجزة لهذا الشهر ({completedStats.totalCompletedThisMonth} مهمة)</span>
                </span>
              </div>

              <div className="max-h-56 overflow-y-auto thin-scrollbar rounded-xl border border-white/10 bg-black/30 p-2 space-y-1.5">
                {completedStats.monthlyCompletedList.length === 0 ? (
                  <div className="py-6 text-center text-xs text-zinc-500">
                    لم تسجل مهام منجزة بعد هذا الشهر، ابدأ بإنجاز أول مهمة لتسجيل أثرك! 🚀
                  </div>
                ) : (
                  completedStats.monthlyCompletedList.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 p-2 rounded-lg border border-white/5 bg-white/[0.02] hover:bg-white/[0.04] transition"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="size-5 rounded-md bg-emerald-500/20 text-emerald-300 grid place-items-center shrink-0">
                          <Check className="size-3 stroke-[3]" />
                        </span>
                        <div className="flex flex-col min-w-0">
                          <span className="text-xs font-bold text-zinc-200 truncate">{item.title}</span>
                          <span className="text-[0.62rem] text-zinc-400 font-mono">
                            {item.date} {item.timeLabel ? `· ${item.timeLabel}` : `· ساعة ${item.hour}:00`}
                          </span>
                        </div>
                      </div>
                      <Badge variant="outline" className="text-[0.6rem] border-white/10 text-zinc-400 shrink-0 font-normal">
                        منجز ✔️
                      </Badge>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              size="sm"
              onClick={() => setAnalyticsModalOpen(false)}
              className="text-xs font-bold"
            >
              إغلاق
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
}
