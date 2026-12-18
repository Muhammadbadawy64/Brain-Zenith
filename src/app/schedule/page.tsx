"use client";

import { useMemo, useState, useCallback } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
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
  GraduationCap,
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
  EyeOff,
  Sliders,
  Sun,
  Moon,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  GripVertical,
  Activity,
  BarChart3,
  TrendingUp,
  Search,
  TrendingDown,
  AlertCircle,
  AlertTriangle,
  Lightbulb,
  Repeat,
} from "lucide-react";
import { toast } from "sonner";
import { BrainMark } from "@/components/logo";
import { useBrain } from "@/components/store";
import {
  WeeklyScheduleWeek,
  WeeklyScheduleSlot,
  WeeklyRoleGoal,
  WeeklySubRole,
  RoleGoalSourceType,
  Lesson,
  Course,
  SelfRolesGoals,
  SelfGoalCategory,
  ScheduleBlockType,
  RoutineRule,
  AutoScheduleOptions,
  OverdueReason,
} from "@/lib/types";
import {
  startOfWeek,
  addDays,
  today,
  toLocalDay,
  createDefaultScheduleWeek,
  DEFAULT_ROUTINE_RULES,
  uid,
} from "@/lib/db";
import { isFixedScheduleSlot } from "@/lib/actions";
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
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ConfirmDialog } from "@/components/confirm";
import { RoutineBuilder } from "@/components/routine-builder";
import { celebrate, ARABIC_MONTHS } from "@/components/ui-extras";
import { cn } from "@/lib/utils";

const DAY_NAMES = ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];
const currentMonth = () => today().slice(0, 7);

const getDayRange = (start: number, end: number): number[] => {
  if (start <= end) {
    const res: number[] = [];
    for (let i = start; i <= end; i++) res.push(i);
    return res;
  } else {
    const res: number[] = [];
    for (let i = start; i <= 6; i++) res.push(i);
    for (let i = 0; i <= end; i++) res.push(i);
    return res;
  }
};

const addMinutesToTime = (timeStr: string, minutesToAdd: number): string => {
  if (!timeStr) return "";
  const parts = timeStr.split(":");
  let h = parseInt(parts[0], 10);
  let m = parseInt(parts[1] || "0", 10);
  if (isNaN(h)) h = 0;
  if (isNaN(m)) m = 0;
  const totalM = (h * 60 + m + minutesToAdd) % (24 * 60);
  const newH = Math.floor(totalM / 60);
  const newM = totalM % 60;
  return `${String(newH).padStart(2, "0")}:${String(newM).padStart(2, "0")}`;
};

const getDurationMinutes = (start?: string, end?: string): number | null => {
  if (!start || !end || start === end) return null;
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  if (isNaN(sh) || isNaN(sm) || isNaN(eh) || isNaN(em)) return null;
  let diff = eh * 60 + em - (sh * 60 + sm);
  if (diff < 0) diff += 24 * 60;
  return diff;
};

const formatMinutesArabic = (totalM: number): string => {
  if (totalM < 60) return `${totalM} دقيقة`;
  const h = Math.floor(totalM / 60);
  const m = totalM % 60;
  if (m === 0) return `${h} ${h === 1 ? "ساعة" : h === 2 ? "ساعتان" : h <= 10 ? "ساعات" : "ساعة"}`;
  return `${h}س و ${m}د`;
};

const parseTimeToParts = (timeStr?: string, defaultHour = 9) => {
  if (!timeStr) {
    const period: "AM" | "PM" = defaultHour >= 12 ? "PM" : "AM";
    const h12 = defaultHour % 12 === 0 ? 12 : defaultHour % 12;
    return { h12, minute: 0, period };
  }
  const parts = timeStr.split(":");
  let h = parseInt(parts[0], 10);
  let m = parseInt(parts[1] || "0", 10);
  if (isNaN(h)) h = defaultHour;
  if (isNaN(m)) m = 0;
  const period: "AM" | "PM" = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return { h12, minute: m, period };
};

const formatPartsTo24 = (h12: number, minute: number, period: "AM" | "PM"): string => {
  let h24 = h12;
  if (period === "AM") {
    h24 = h12 === 12 ? 0 : h12;
  } else {
    h24 = h12 === 12 ? 12 : h12 + 12;
  }
  return `${String(h24).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
};
const ROLE_COLOR_PALETTE = [
  { key: "fuchsia", label: "فوشيا", bg: "bg-fuchsia-500", text: "text-fuchsia-300", border: "border-fuchsia-500/50", lightBg: "bg-fuchsia-500/15" },
  { key: "sky", label: "سماوي", bg: "bg-sky-500", text: "text-sky-300", border: "border-sky-500/50", lightBg: "bg-sky-500/15" },
  { key: "emerald", label: "زمردي", bg: "bg-emerald-500", text: "text-emerald-300", border: "border-emerald-500/50", lightBg: "bg-emerald-500/15" },
  { key: "amber", label: "كهرماني", bg: "bg-amber-500", text: "text-amber-300", border: "border-amber-500/50", lightBg: "bg-amber-500/15" },
  { key: "violet", label: "بنفسجي", bg: "bg-violet-500", text: "text-violet-300", border: "border-violet-500/50", lightBg: "bg-violet-500/15" },
  { key: "rose", label: "وردي/أحمر", bg: "bg-rose-500", text: "text-rose-300", border: "border-rose-500/50", lightBg: "bg-rose-500/15" },
  { key: "teal", label: "تيل مائي", bg: "bg-teal-500", text: "text-teal-300", border: "border-teal-500/50", lightBg: "bg-teal-500/15" },
  { key: "indigo", label: "نيلي داكن", bg: "bg-indigo-500", text: "text-indigo-300", border: "border-indigo-500/50", lightBg: "bg-indigo-500/15" },
];


const EARLY_HOURS = [0, 1, 2, 3, 4, 5, 6, 7];
const DAY_HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23];
const ALL_HOURS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23];
// Maintain backward compatibility for any direct references
const HOURS = DAY_HOURS;

function formatHour(h: number): string {
  if (h === 0) return "12am";
  if (h === 12) return "12pm";
  if (h > 12) return `${h - 12}pm`;
  return `${h}am`;
}

function formatHourArabic(h: number): string {
  if (h === 0) return "12:00 منتصف الليل";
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

function cleanLessonTitle(rawTitle: string): string {
  if (!rawTitle) return "";
  return rawTitle.replace(/\.(mp4|mkv|avi|mov|webm|mp3|wav|pdf)$/i, "").trim();
}

function formatMinutesRangeToArabic(startMin: number, endMin: number): string {
  const formatMin = (totalMin: number): string => {
    const isNextDay = totalMin > 1440;
    const normalized = totalMin % 1440;
    const h = Math.floor(normalized / 60);
    const m = normalized % 60;
    const period = h >= 12 && h < 24 ? "م" : "ص";
    let displayH = h % 12;
    if (displayH === 0) displayH = 12;
    const displayM = String(m).padStart(2, "0");
    const base = `${displayH}:${displayM} ${period}`;
    return isNextDay ? `${base} (اليوم التالي)` : base;
  };

  return `${formatMin(startMin)} - ${formatMin(endMin)}`;
}

interface RoleScheduledSession {
  dateStr: string;
  dayName: string;
  startMin: number;
  endMin: number;
  timeLabel: string;
  hours: number;
  items: Array<{
    id: string;
    title: string;
    cleanTitle: string;
    timeLabel?: string;
    hours: number;
  }>;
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

// Safely compute precise minute interval and duration for any slot without accidental 24h wrap-around
function computeSlotInterval(s: WeeklyScheduleSlot): { startMin: number; endMin: number; slotHours: number } {
  const defaultHour = typeof s.hour === "number" && !isNaN(s.hour) ? s.hour : 12;
  let startMin = defaultHour * 60;
  let slotHours = s.durationHours && s.durationHours > 0 ? s.durationHours : 1;
  let endMin = startMin + Math.round(slotHours * 60);

  // 1. Determine start minute
  if (s.startTime && s.startTime.includes(":")) {
    const [sh, sm] = s.startTime.split(":").map(Number);
    if (!isNaN(sh)) {
      startMin = sh * 60 + (isNaN(sm) ? 0 : sm);
    }
  } else if (s.timeLabel) {
    const parsed = parseTimeLabelTo24(s.timeLabel, defaultHour);
    if (parsed.start && parsed.start.includes(":")) {
      const [sh, sm] = parsed.start.split(":").map(Number);
      if (!isNaN(sh)) {
        startMin = sh * 60 + (isNaN(sm) ? 0 : sm);
      }
    }
  }

  // 2. Check if an explicit end time exists (must be non-empty and strictly DIFFERENT from start time)
  let explicitEndStr = "";
  if (s.endTime && s.endTime.includes(":") && s.endTime !== s.startTime) {
    explicitEndStr = s.endTime;
  } else if (s.timeLabel && s.timeLabel.includes("-")) {
    const parsed = parseTimeLabelTo24(s.timeLabel, defaultHour);
    if (parsed.end && parsed.end.includes(":") && parsed.end !== parsed.start) {
      explicitEndStr = parsed.end;
    }
  }

  if (explicitEndStr) {
    const [eh, em] = explicitEndStr.split(":").map(Number);
    if (!isNaN(eh)) {
      let endTotal = eh * 60 + (isNaN(em) ? 0 : em);
      // Only wrap past midnight if end time is strictly earlier than start time (e.g. 21:00 to 00:00 or 01:00)
      if (endTotal < startMin) {
        endTotal += 24 * 60;
      }
      const diff = endTotal - startMin;
      // Valid session bounds: between 10 minutes and 16 hours
      if (diff >= 10 && diff <= 16 * 60) {
        endMin = endTotal;
        slotHours = Math.round((diff / 60) * 10) / 10;
        return { startMin, endMin, slotHours };
      }
    }
  }

  // 3. Fallback to endHour if provided and strictly greater than start hour
  if (s.endHour !== undefined && s.endHour > defaultHour) {
    endMin = s.endHour * 60;
    const diff = endMin - startMin;
    if (diff > 0 && diff <= 16 * 60) {
      slotHours = Math.round((diff / 60) * 10) / 10;
      return { startMin, endMin, slotHours };
    }
  }

  // 4. Default: exactly slotHours (or 1h) from startMin
  endMin = startMin + Math.round(slotHours * 60);
  return { startMin, endMin, slotHours };
}

// Calculate shifted timeLabel and endHour when dragging an existing slot to a new targetHour
function calculateShiftedTimeData(
  targetHour: number,
  timeLabel?: string,
  durationHours?: number,
  originalHour?: number
): {
  newTimeLabel: string | undefined;
  newEndHour: number | undefined;
  newDurationHours: number | undefined;
} {
  const parsed = parseTimeLabelTo24(timeLabel, originalHour ?? targetHour);
  const startM = parsed.start ? parseInt(parsed.start.split(":")[1] || "0", 10) : 0;

  let dur = durationHours;
  if (!dur || dur <= 0) {
    if (parsed.end) {
      const origH = parsed.start ? parseInt(parsed.start.split(":")[0], 10) : (originalHour ?? targetHour);
      const endH = parseInt(parsed.end.split(":")[0], 10);
      const endM = parseInt(parsed.end.split(":")[1] || "0", 10);
      const diffMin = endH * 60 + endM - (origH * 60 + startM);
      if (diffMin > 30) {
        dur = Math.max(1, Math.round(diffMin / 60));
      }
    }
  }

  const effectiveDur = dur && dur > 1 ? dur : (parsed.end ? 1 : undefined);

  // New start time in 24h format
  const safeStartH = Math.min(23, Math.max(0, targetHour));
  const newStartStr = `${String(safeStartH).padStart(2, "0")}:${String(isNaN(startM) ? 0 : startM).padStart(2, "0")}`;
  const formattedStart = formatTimeToArabic(newStartStr);

  if (effectiveDur) {
    const endM = parsed.end ? parseInt(parsed.end.split(":")[1] || "0", 10) : startM;
    const computedEndHour = Math.min(24, safeStartH + effectiveDur);
    const newEndStr = `${String(computedEndHour % 24).padStart(2, "0")}:${String(isNaN(endM) ? 0 : endM).padStart(2, "0")}`;
    const formattedEnd = computedEndHour === 24 ? "12:00 ص" : formatTimeToArabic(newEndStr);

    return {
      newTimeLabel: `${formattedStart} - ${formattedEnd}`,
      newEndHour: computedEndHour,
      newDurationHours: effectiveDur,
    };
  } else if (timeLabel) {
    return {
      newTimeLabel: formattedStart,
      newEndHour: undefined,
      newDurationHours: undefined,
    };
  }

  return {
    newTimeLabel: undefined,
    newEndHour: undefined,
    newDurationHours: undefined,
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
    label: "مهمة عامة / مخصصة",
    icon: Target,
    defaultColor: "violet",
    bg: "bg-violet-500/20",
    text: "text-violet-300",
    border: "border-violet-500/40",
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

export const OVERDUE_REASONS: Record<
  OverdueReason,
  { label: string; shortLabel: string; icon: string; tip: string; color: string }
> = {
  time_underestimated: {
    label: "الوقت المقدر لم يكن كافياً",
    shortLabel: "ضيق وقت",
    icon: "🕒",
    tip: "💡 جرب تقسيم المهمة إلى جزأين كل جزء 25 دقيقة (تقنية بومودورو) لحساب وقت أكثر دقة.",
    color: "amber",
  },
  low_energy: {
    label: "انخفاض الطاقة والإرهاق",
    shortLabel: "طاقة منخفضة",
    icon: "⚡",
    tip: "💡 جدولة المهام التي تتطلب تركيزاً ذهنياً عالياً في ساعات ذروة طاقتك الصباحية يرفع إنجازها بنسبة 60%.",
    color: "sky",
  },
  emergency: {
    label: "طوارئ ومقاطعات غير متوقعة",
    shortLabel: "طوارئ",
    icon: "🚨",
    tip: "💡 الطوارئ جزء طبيعي من الحياة. تخصيص ساعة فراغ يومياً كـ (Buffer) يمتص الصدمات بدون تعطيل جدولك.",
    color: "rose",
  },
  procrastination: {
    label: "تسويف أو غموض في المهمة",
    shortLabel: "تسويف / غموض",
    icon: "🎯",
    tip: "💡 حدد أول خطوة مصغرة جداً (مثل: فتح الملف أو كتابة أول سطر) لكسر حاجز البداية فوراً.",
    color: "violet",
  },
  other: {
    label: "تغير خطط أو أسباب أخرى",
    shortLabel: "أسباب أخرى",
    icon: "💭",
    tip: "💡 المرونة في إعادة التخطيط هي سر الاستمرارية، لا تقسُ على نفسك واستمر في التقدم.",
    color: "teal",
  },
};

export const isSlotOverdue = (dateStr: string, hour: number, slot: WeeklyScheduleSlot): boolean => {
  if (isFixedScheduleSlot(slot)) return false;
  if (slot.completed || slot.dropped) return false;

  const todayStr = today();
  if (dateStr < todayStr) return true;

  if (dateStr === todayStr) {
    const currentHour = new Date().getHours();
    if (hour < currentHour) return true;
  }

  return false;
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

  // Current week data (guaranteed fallback inheriting from previous planned weeks)
  const weekData: WeeklyScheduleWeek = useMemo(() => {
    const existing = state.weeklySchedules?.[currentWeekKey];
    if (existing) return existing;
    return createDefaultScheduleWeek(currentWeekKey, state);
  }, [state.weeklySchedules, currentWeekKey, state]);

  // Find the most recent planned week before currentWeekKey (for inherit/copy actions)
  const previousPlannedWeekKey = useMemo(() => {
    const schedules = state.weeklySchedules;
    if (!schedules) return null;
    const keys = Object.keys(schedules)
      .filter((k) => k < currentWeekKey && schedules[k])
      .sort()
      .reverse();
    return keys[0] || null;
  }, [state.weeklySchedules, currentWeekKey]);

  // Check if current week has legacy demo placeholders ("كاشير" / "دان كو")
  const hasLegacyDummyRoles = useMemo(() => {
    return (
      weekData.otherRoles?.some((r) => r.roleName.includes("كاشير") || r.roleName.includes("دان كو")) ||
      weekData.passionRoles?.some((r) => r.roleName.includes("CreatoPreneure") && !r.goal)
    );
  }, [weekData.otherRoles, weekData.passionRoles]);

  // Safe helper to extract slots array at (date, hour)
  const getSlotsAt = (dateStr: string, hour: number, checkAllWeeks: boolean = false): WeeklyScheduleSlot[] => {
    let raw = weekData.slots?.[dateStr]?.[hour];
    if (!raw && checkAllWeeks && state.weeklySchedules) {
      const wkKey = startOfWeek(new Date(dateStr + "T00:00:00"));
      raw = state.weeklySchedules[wkKey]?.slots?.[dateStr]?.[hour];
    }
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    return [raw as any];
  };

  // Helper to find slots that started at an earlier hour or previous day and span into the given hour
  const getSpannedSlotContinuation = (dateStr: string, hour: number): WeeklyScheduleSlot[] => {
    const continuations: WeeklyScheduleSlot[] = [];

    const getSlotMinuteRange = (s: WeeklyScheduleSlot) => {
      let startMin = s.hour * 60;
      let endMin = (s.hour + 1) * 60;
      let hasExplicitEnd = false;

      const parsed = parseTimeLabelTo24(s.timeLabel, s.hour);
      const startStr = s.startTime || parsed.start;
      const endStr = s.endTime || parsed.end;

      if (startStr && startStr.includes(":")) {
        const [h, m] = startStr.split(":").map(Number);
        if (!isNaN(h)) startMin = h * 60 + (isNaN(m) ? 0 : m);
      }
      if (endStr && endStr.includes(":")) {
        const [h, m] = endStr.split(":").map(Number);
        if (!isNaN(h)) {
          endMin = h * 60 + (isNaN(m) ? 0 : m);
          hasExplicitEnd = true;
        }
      } else if (s.endHour !== undefined && s.endHour !== s.hour) {
        endMin = s.endHour * 60;
        hasExplicitEnd = true;
      } else if (s.durationHours && s.durationHours > 1) {
        endMin = startMin + s.durationHours * 60;
        hasExplicitEnd = true;
      }

      return { startMin, endMin, hasExplicitEnd, endStr };
    };

    // 1. Same-Day earlier slots spanning into this hour
    for (let h = 0; h < hour; h++) {
      const earlierSlots = getSlotsAt(dateStr, h);
      for (const s of earlierSlots) {
        const { startMin, endMin, hasExplicitEnd } = getSlotMinuteRange(s);
        if (!hasExplicitEnd) continue;

        const isCrossMidnight = endMin < startMin;
        if (isCrossMidnight) {
          // Started earlier today and crosses past midnight -> active for all remaining hours today
          continuations.push({ ...s, _isFromYesterday: false, _sourceDate: dateStr } as any);
        } else {
          // Ends today at endMin. Current hour starts at `hour * 60`.
          // If task ends after the start of this hour cell, it spans into it!
          if (endMin > hour * 60) {
            continuations.push({ ...s, _isFromYesterday: false, _sourceDate: dateStr } as any);
          }
        }
      }
    }

    // 2. Previous-Day slots spanning past midnight into today (e.g. 11 PM to 2 AM)
    const prevDateStr = addDays(dateStr, -1);
    for (let h = 0; h < 24; h++) {
      const prevSlots = getSlotsAt(prevDateStr, h, true);
      for (const s of prevSlots) {
        const { startMin, endMin, hasExplicitEnd } = getSlotMinuteRange(s);
        if (!hasExplicitEnd) continue;

        let isCrossMidnight = false;
        let spillEndMin = 0;

        if (endMin < startMin) {
          isCrossMidnight = true;
          spillEndMin = endMin;
        } else if (s.durationHours && s.hour + s.durationHours > 24) {
          isCrossMidnight = true;
          spillEndMin = (s.hour + s.durationHours - 24) * 60;
        }

        if (isCrossMidnight) {
          // Spans into today's `hour` only if hour begins before spillEndMin
          if (spillEndMin > hour * 60) {
            continuations.push({ ...s, _isFromYesterday: true, _sourceDate: prevDateStr } as any);
          }
        }
      }
    }

    return continuations;
  };

  // Date range label in clear Arabic RTL: e.g. "من 28 نوفمبر إلى 4 ديسمبر"
  const formatWeekRangeArabic = useCallback(
    (days: { dayNum: number; monthNum: number }[]) => {
      if (days.length < 7) return "";
      const start = days[0];
      const end = days[6];
      const startMonth = ARABIC_MONTHS[start.monthNum - 1];
      const endMonth = ARABIC_MONTHS[end.monthNum - 1];
      if (start.monthNum === end.monthNum) {
        return `من ${start.dayNum} إلى ${end.dayNum} ${startMonth}`;
      }
      return `من ${start.dayNum} ${startMonth} إلى ${end.dayNum} ${endMonth}`;
    },
    []
  );

  const weekRangeLabel = useMemo(() => formatWeekRangeArabic(weekDays), [weekDays, formatWeekRangeArabic]);

  // Current hour (for live highlighting of the active hour)
  const currentHour = new Date().getHours();

  // Mobile Day Selection & View Mode (defaults to Today)
  const [mobileActiveDayIdx, setMobileActiveDayIdx] = useState<number>(() => {
    const todayStr = today();
    const currSat = startOfWeek();
    const d = new Date(todayStr + "T00:00:00");
    const diff = Math.round((d.getTime() - new Date(currSat + "T00:00:00").getTime()) / (1000 * 60 * 60 * 24));
    return diff >= 0 && diff < 7 ? diff : 0;
  });
  const [mobileViewMode, setMobileViewMode] = useState<"agenda" | "grid">("agenda");

  // AI Auto-Scheduler Modal State
  const [autoScheduleModalOpen, setAutoScheduleModalOpen] = useState(false);
  const [autoScheduleOpts, setAutoScheduleOpts] = useState<AutoScheduleOptions>({
    includeRoutine: true,
    includePriorities: true,
    includeLessons: true,
    includePassions: true,
    includeSelfRoles: true,
    includeOtherRoles: true,
    balanceEnergy: true,
    sleepStartHour: 23,
    sleepEndHour: 6,
    sessionDurationMinutes: 60,
    lessonDurationMinutes: 20,
    prayerDurationMinutes: 15,
    allowTasksInPrayerHour: true,
    maxPassionsPerDay: 2,
  });

  const openAutoScheduleModal = () => {
    if (state.smartSchedulePrefs) {
      setAutoScheduleOpts((prev) => ({ ...prev, ...state.smartSchedulePrefs }));
    }
    setAutoScheduleModalOpen(true);
  };

  const handleRunAutoScheduler = () => {
    actions.autoScheduleWeek(currentWeekKey, autoScheduleOpts);
    celebrate("streak");
    toast.success("تم توليد واعتماد الجدولة الذكية للأسبوع بنجاح! 🚀⚡");
    setAutoScheduleModalOpen(false);
  };

  // Modals state
  const [slotModalOpen, setSlotModalOpen] = useState(false);
  const [overdueReviewModalOpen, setOverdueReviewModalOpen] = useState(false);
  const [analyticsModalOpen, setAnalyticsModalOpen] = useState(false);
  const [analyticsTab, setAnalyticsTab] = useState<"energy" | "tasks" | "reflection">("energy");
  const [analyticsWeekOffset, setAnalyticsWeekOffset] = useState<number>(0);
  const [selectedMonthPrefix, setSelectedMonthPrefix] = useState<string>(() => currentMonth());
  const [tasksSearchQuery, setTasksSearchQuery] = useState<string>("");
  const [tasksCategoryFilter, setTasksCategoryFilter] = useState<string>("all");
  const [monthlyVisibleLimit, setMonthlyVisibleLimit] = useState<number>(30);
  const [editingSlot, setEditingSlot] = useState<{
    slotId?: string; // if editing existing
    originalDate?: string;
    originalHour?: number;
    originalTitle?: string;
    completed?: boolean;
    linkedId?: string;
    dropped?: boolean;
    missedReason?: OverdueReason;
    missedNote?: string;
    date: string;
    hour: number;
    title: string;
    type: ScheduleBlockType;
    color: string;
    timeLabel: string;
    startTime?: string;
    endTime?: string;
    notes: string;
    repeatEnabled: boolean;
    repeatDays: number[];
    multiDayEnabled?: boolean;
    multiDayCount?: number;
  } | null>(null);

  const [batchRenameConfirm, setBatchRenameConfirm] = useState<{
    open: boolean;
    oldTitle: string;
    newTitle: string;
    matchCount: number;
    pendingSlot: {
      origDate: string;
      origHour: number;
      targetDate: string;
      finalHour: number;
      isMoved: boolean;
      patch: Partial<WeeklyScheduleSlot>;
    };
  } | null>(null);

  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [showRolesSidebar, setShowRolesSidebar] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("bz_schedule_roles_sidebar");
      if (saved !== null) return saved === "true";
    }
    return true;
  });

  const toggleRolesSidebar = () => {
    setShowRolesSidebar((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem("bz_schedule_roles_sidebar", String(next));
        } catch {
          // Ignore storage errors
        }
      }
      return next;
    });
  };
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [routineModalOpen, setRoutineModalOpen] = useState(false);
  const [routineModalTab, setRoutineModalTab] = useState<"rules" | "builder">("rules");
  const [roleModalOpen, setRoleModalOpen] = useState<{
    roleId?: string;
    category: "passion" | "other";
    roleName: string;
    goal: string;
    color?: string;
    hasSubRoles?: boolean;
    subRoles?: WeeklySubRole[];
    linkedType?: RoleGoalSourceType;
    linkedId?: string;
    linkedTitle?: string;
    targetHours?: number;
    weeklyCount?: number;
  } | null>(null);

  // New & inline-edit sub-role temporary form fields inside roleModal
  const [newSubRoleTitle, setNewSubRoleTitle] = useState("");
  const [newSubRoleGoal, setNewSubRoleGoal] = useState("");
  const [newSubRoleType, setNewSubRoleType] = useState<RoleGoalSourceType>("custom");
  const [newSubRoleId, setNewSubRoleId] = useState("");
  const [editingSubRoleIdx, setEditingSubRoleIdx] = useState<number | null>(null);

  // Course lessons explorer modal
  const [courseLessonsModal, setCourseLessonsModal] = useState<{
    courseId: string;
    courseTitle: string;
    color?: string;
  } | null>(null);
  const [courseLessonTargetDay, setCourseLessonTargetDay] = useState<string>(today());
  const [courseLessonTargetHour, setCourseLessonTargetHour] = useState<string>("10");

  // Unslotted Study Lessons Modal & Drawer
  const [studySchedulerDay, setStudySchedulerDay] = useState<string | null>(null);
  const [weeklyStudyDrawerOpen, setWeeklyStudyDrawerOpen] = useState(false);

  // Slot Modal: Expanded Passion Role for inline course lessons
  const [expandedSlotPassionRoleId, setExpandedSlotPassionRoleId] = useState<string | null>(null);

  // Role Scheduled Sessions Breakdown Modal
  const [roleSessionsModal, setRoleSessionsModal] = useState<{
    roleId: string;
    roleName: string;
    targetHours?: number;
    scheduledHours: number;
    isComplete: boolean;
    sessions: RoleScheduledSession[];
    totalItemsCount: number;
  } | null>(null);

  // Repeat Days Range Selection state
  const [repeatRangeStart, setRepeatRangeStart] = useState<number>(0);
  const [repeatRangeEnd, setRepeatRangeEnd] = useState<number>(5);
  const [repeatSelectMode, setRepeatSelectMode] = useState<"range" | "individual">("range");
  const [repeatRangeStep, setRepeatRangeStep] = useState<"start" | "end">("end");

  // Linked Resource Picker Modal (Life Goals, Passion Courses, Problems)
  const [resourcePickerOpen, setResourcePickerOpen] = useState(false);
  const [resourcePickerTab, setResourcePickerTab] = useState<"self" | "passion" | "problems">("self");
  const [resourceSearch, setResourceSearch] = useState("");
  const [selectedPassionRoleId, setSelectedPassionRoleId] = useState<string | null>(null);
  const [passionLessonsView, setPassionLessonsView] = useState<"available" | "scheduled">("available");

  // Sub-Modal for Repeat Configuration
  const [repeatModalOpen, setRepeatModalOpen] = useState(false);

  // Active Cyber Time Picker ("start" | "end" | null)
  const [activeTimePicker, setActiveTimePicker] = useState<"start" | "end" | null>(null);

  // Map of lessonId / title -> details of where it is slotted in the current week's schedule
  const slottedLessonsData = useMemo(() => {
    const byId = new Map<
      string,
      {
        dateStr: string;
        hour: number;
        dayName: string;
        timeLabel?: string;
        slotId: string;
        title: string;
      }
    >();
    const allSlots: {
      dateStr: string;
      hour: number;
      dayName: string;
      timeLabel?: string;
      slotId: string;
      title: string;
    }[] = [];

    if (!weekData.slots) return { byId, allSlots };

    Object.entries(weekData.slots).forEach(([dateStr, daySlots]) => {
      const dayObj = weekDays.find((d) => d.dateStr === dateStr);
      const dayName = dayObj?.name || dateStr;
      Object.entries(daySlots || {}).forEach(([hourStr, slotsVal]) => {
        const h = parseInt(hourStr, 10);
        const arr = Array.isArray(slotsVal) ? slotsVal : slotsVal ? [slotsVal] : [];
        arr.forEach((s) => {
          const detail = {
            dateStr,
            hour: h,
            dayName,
            timeLabel: s.timeLabel,
            slotId: s.id,
            title: s.title || "",
          };
          allSlots.push(detail);
          if (s.linkedId) {
            byId.set(s.linkedId, detail);
          }
        });
      });
    });
    return { byId, allSlots };
  }, [weekData.slots, weekDays]);

  const getLessonSlotDetail = useCallback(
    (l: { id: string; title: string }) => {
      if (slottedLessonsData.byId.has(l.id)) {
        return slottedLessonsData.byId.get(l.id)!;
      }
      const cleanL = l.title.trim().toLowerCase();
      const found = slottedLessonsData.allSlots.find((s) => {
        const cleanS = s.title.trim().toLowerCase();
        return (cleanS && cleanL && (cleanS.includes(cleanL) || cleanL.includes(cleanS)));
      });
      return found || null;
    },
    [slottedLessonsData]
  );

  // Collapsible 24-Hour Schedule (TickTick style: 12 AM - 7 AM sleep / early hours)
  const [showEarlyHours, setShowEarlyHours] = useState<boolean>(() => {
    try {
      return localStorage.getItem("bz_schedule_show_early_hours") === "true";
    } catch {
      return false;
    }
  });

  const toggleEarlyHours = () => {
    setShowEarlyHours((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("bz_schedule_show_early_hours", String(next));
      } catch {}
      return next;
    });
  };

  // Set of all lesson IDs already slotted anywhere in this week's schedule (prevent duplicates)
  const slottedLessonIdsInWeek = useMemo(() => {
    const set = new Set<string>();
    Object.values(weekData.slots || {}).forEach((daySlots) => {
      Object.values(daySlots || {}).forEach((slotsVal) => {
        const arr = Array.isArray(slotsVal) ? slotsVal : (slotsVal ? [slotsVal] : []);
        arr.forEach((s) => {
          if (s.linkedId) set.add(s.linkedId);
        });
      });
    });
    return set;
  }, [weekData.slots]);

  // Count of scheduled tasks in early morning / sleep hours (0..7)
  const earlyHoursSlotCount = useMemo(() => {
    let count = 0;
    weekDays.forEach((wd) => {
      EARLY_HOURS.forEach((h) => {
        const slots = getSlotsAt(wd.dateStr, h);
        count += slots.length;
      });
    });
    return count;
  }, [weekDays, weekData.slots]);

  const visibleHours = showEarlyHours ? ALL_HOURS : DAY_HOURS;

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
    defaultTimeLabel = "",
    defaultColor?: string
  ) => {
    const bType = defaultType || "custom";
    const parsed = parseTimeLabelTo24(defaultTimeLabel, hour);
    setRepeatRangeStart(0);
    setRepeatRangeEnd(5);
    setRepeatSelectMode("range");
    setRepeatRangeStep("end");
    setActiveTimePicker(null);
    setEditingSlot({
      date: dateStr,
      hour,
      title: defaultTitle,
      type: bType,
      color: defaultColor || BLOCK_TYPES[bType]?.defaultColor || "violet",
      timeLabel: defaultTimeLabel,
      startTime: parsed.start,
      endTime: parsed.end,
      notes: "",
      repeatEnabled: false,
      repeatDays: [0, 1, 2, 3, 4, 5, 6],
      multiDayEnabled: false,
      multiDayCount: 2,
    });
    setSlotModalOpen(true);
  };

  // Open slot dialog for editing existing task
  const openEditSlotDialog = (dateStr: string, hour: number, slot: WeeklyScheduleSlot, e: React.MouseEvent) => {
    e.stopPropagation();
    const parsed = parseTimeLabelTo24(slot.timeLabel, hour);
    let endStr = parsed.end;
    if (!endStr && slot.endHour !== undefined) {
      endStr = `${String(slot.endHour).padStart(2, "0")}:00`;
    }
    setEditingSlot({
      slotId: slot.id,
      originalDate: dateStr,
      originalHour: hour,
      originalTitle: slot.title.trim(),
      completed: slot.completed,
      linkedId: slot.linkedId,
      dropped: slot.dropped,
      missedReason: slot.missedReason,
      missedNote: slot.missedNote,
      date: dateStr,
      hour,
      title: slot.title,
      type: slot.type,
      color: slot.color || BLOCK_TYPES[slot.type]?.defaultColor || "violet",
      timeLabel: slot.timeLabel || "",
      startTime: parsed.start,
      endTime: endStr,
      notes: slot.notes || "",
      repeatEnabled: false,
      repeatDays: [0, 1, 2, 3, 4, 5, 6],
      multiDayEnabled: false,
      multiDayCount: 2,
    });
    setSlotModalOpen(true);
  };

  // Helper to execute slot save/move
  const executeSaveSlot = (
    origDate: string,
    origHour: number,
    targetDate: string,
    finalHour: number,
    slotId: string,
    isMoved: boolean,
    patch: Partial<WeeklyScheduleSlot>
  ) => {
    if (isMoved) {
      const origWeekKey = startOfWeek(new Date(origDate + "T00:00:00"));
      const targetWeekKey = startOfWeek(new Date(targetDate + "T00:00:00"));

      actions.moveScheduleSlot(
        origWeekKey,
        origDate,
        origHour,
        slotId,
        targetWeekKey,
        targetDate,
        finalHour,
        patch
      );

      if (targetWeekKey !== currentWeekKey) {
        setCurrentWeekKey(targetWeekKey);
      }

      // Synchronize with Study Planner monthly date!
      const lessonId = patch.linkedId;
      if (lessonId && state.lessons?.some((l) => l.id === lessonId)) {
        actions.scheduleLesson(lessonId, targetDate);
      }

      const dateName = weekDays.find((d) => d.dateStr === targetDate)?.name || targetDate;
      toast.success(`تم نقل المهمة بنجاح إلى يوم ${dateName}! 🚀`);
    } else {
      actions.updateScheduleSlot(
        currentWeekKey,
        origDate,
        origHour,
        slotId,
        patch
      );

      // Synchronize with Study Planner monthly date!
      const lessonId = patch.linkedId;
      if (lessonId && state.lessons?.some((l) => l.id === lessonId)) {
        actions.scheduleLesson(lessonId, targetDate);
      }

      toast.success("تم تحديث البلوك الزمني بنجاح");
    }
  };

  // Save slot (add or update)
  const handleSaveSlot = () => {
    if (!editingSlot || !editingSlot.title.trim()) {
      toast.error("يرجى كتابة عنوان النشاط أو البلوك الزمني");
      return;
    }

    // Determine final hour and formatted timeLabel from time picker
    let finalHour = editingSlot.hour;
    let finalEndHour: number | undefined = undefined;
    let finalDurationHours: number | undefined = undefined;
    let finalTimeLabel = "";

    if (editingSlot.startTime) {
      const parsedH = parseInt(editingSlot.startTime.split(":")[0], 10);
      if (!isNaN(parsedH)) {
        finalHour = parsedH;
      }
      if (editingSlot.endTime && editingSlot.endTime !== editingSlot.startTime) {
        const startM = parseInt(editingSlot.startTime.split(":")[1] || "0", 10);
        const endH = parseInt(editingSlot.endTime.split(":")[0], 10);
        const endM = parseInt(editingSlot.endTime.split(":")[1] || "0", 10);
        if (!isNaN(endH)) {
          const startTotalMin = finalHour * 60 + (isNaN(startM) ? 0 : startM);
          const endTotalMin = endH * 60 + (isNaN(endM) ? 0 : endM);
          // Support cross-midnight tasks (e.g. 11:00 PM to 1:00 AM next day)
          let diffMin = endTotalMin - startTotalMin;
          if (diffMin <= 0) {
            diffMin += 24 * 60;
          }

          if (diffMin >= 60) {
            finalDurationHours = Math.max(1, Math.round((diffMin / 60) * 10) / 10);
            finalEndHour = endH;
          } else {
            finalDurationHours = Math.round((diffMin / 60) * 10) / 10;
            finalEndHour = undefined;
          }
        }
      }
      const formattedStart = formatTimeToArabic(editingSlot.startTime);
      if (editingSlot.endTime && editingSlot.endTime !== editingSlot.startTime) {
        const formattedEnd = formatTimeToArabic(editingSlot.endTime);
        const isNextDay = editingSlot.startTime > editingSlot.endTime;
        finalTimeLabel = isNextDay
          ? `${formattedStart} - ${formattedEnd} (اليوم التالي)`
          : `${formattedStart} - ${formattedEnd}`;
      } else {
        finalTimeLabel = formattedStart;
      }
    } else if (editingSlot.timeLabel?.trim()) {
      finalTimeLabel = editingSlot.timeLabel.trim();
    }

    // 1. Repeating on selected days of the week
    if (editingSlot.repeatEnabled) {
      if (editingSlot.repeatDays.length === 0) {
        toast.error("يرجى اختيار يوم واحد على الأقل للتكرار");
        return;
      }
      const selectedDates = editingSlot.repeatDays.map((idx) => weekDays[idx]?.dateStr).filter(Boolean);
      selectedDates.forEach((dateStr) => {
        actions.addScheduleSlot(currentWeekKey, dateStr, finalHour, {
          title: editingSlot.title.trim(),
          type: editingSlot.type,
          color: editingSlot.color,
          notes: editingSlot.notes,
          timeLabel: finalTimeLabel || undefined,
          startTime: editingSlot.startTime,
          endTime: editingSlot.endTime,
          endHour: finalEndHour,
          durationHours: finalDurationHours,
          linkedId: editingSlot.linkedId,
        });
      });

      // Synchronize with Study Planner monthly date if linked to a lesson!
      if (editingSlot.linkedId && selectedDates.length > 0 && state.lessons?.some((l) => l.id === editingSlot.linkedId)) {
        actions.scheduleLesson(editingSlot.linkedId, selectedDates[0]);
      }

      const daysCountStr = selectedDates.length === 7 ? "كل أيام الأسبوع" : `${selectedDates.length} أيام من الأسبوع`;
      toast.success(`تم تثبيت "${editingSlot.title}" في ${daysCountStr} في تمام ${finalTimeLabel || formatHourArabic(finalHour)} 🚀`);
      setSlotModalOpen(false);
      setEditingSlot(null);
      return;
    }

    // 1b. Multi-day big task (creating new slot split across N consecutive days)
    if (!editingSlot.slotId && editingSlot.multiDayEnabled && (editingSlot.multiDayCount || 2) >= 2) {
      const daysCnt = editingSlot.multiDayCount || 2;
      actions.addMultiDayScheduleSlot(editingSlot.date, finalHour, daysCnt, {
        title: editingSlot.title.trim(),
        type: editingSlot.type,
        color: editingSlot.color,
        notes: editingSlot.notes,
        timeLabel: finalTimeLabel || undefined,
        startTime: editingSlot.startTime,
        endTime: editingSlot.endTime,
        endHour: finalEndHour,
        durationHours: finalDurationHours,
        linkedId: editingSlot.linkedId,
      });
      toast.success(`تمت إضافة "${editingSlot.title.trim()}" مقسمة على ${daysCnt} أيام متتالية!`);
      setSlotModalOpen(false);
      setEditingSlot(null);
      return;
    }

    // 2. Editing an existing slot
    if (editingSlot.slotId) {
      const origDate = editingSlot.originalDate || editingSlot.date;
      const origHour = editingSlot.originalHour !== undefined ? editingSlot.originalHour : editingSlot.hour;
      const isMoved = origDate !== editingSlot.date || origHour !== finalHour;
      const origTitle = editingSlot.originalTitle?.trim() || "";
      const newTitle = editingSlot.title.trim();
      const titleChanged = Boolean(origTitle && origTitle !== newTitle);

      const pendingPatch: Partial<WeeklyScheduleSlot> = {
        title: newTitle,
        type: editingSlot.type,
        color: editingSlot.color,
        notes: editingSlot.notes,
        timeLabel: finalTimeLabel || undefined,
        startTime: editingSlot.startTime,
        endTime: editingSlot.endTime,
        endHour: finalEndHour,
        durationHours: finalDurationHours,
        completed: editingSlot.completed ?? false,
        linkedId: editingSlot.linkedId,
        dropped: editingSlot.dropped,
        missedReason: editingSlot.missedReason,
        missedNote: editingSlot.missedNote,
      };

      // Check if there are other slots in this week with the old title
      if (titleChanged) {
        const normOld = origTitle.toLowerCase();
        let matchCount = 0;
        Object.values(weekData.slots || {}).forEach((daySlots) => {
          Object.values(daySlots || {}).forEach((slotsVal) => {
            const arr = Array.isArray(slotsVal) ? slotsVal : (slotsVal ? [slotsVal] : []);
            arr.forEach((s) => {
              if (s.title.trim().toLowerCase() === normOld) {
                matchCount++;
              }
            });
          });
        });

        if (matchCount > 1) {
          setBatchRenameConfirm({
            open: true,
            oldTitle: origTitle,
            newTitle,
            matchCount,
            pendingSlot: {
              origDate,
              origHour,
              targetDate: editingSlot.date,
              finalHour,
              isMoved,
              patch: pendingPatch,
            },
          });
          return;
        }
      }

      executeSaveSlot(origDate, origHour, editingSlot.date, finalHour, editingSlot.slotId, isMoved, pendingPatch);
      setSlotModalOpen(false);
      setEditingSlot(null);
    } else {
      actions.addScheduleSlot(currentWeekKey, editingSlot.date, finalHour, {
        title: editingSlot.title.trim(),
        type: editingSlot.type,
        color: editingSlot.color,
        notes: editingSlot.notes,
        timeLabel: finalTimeLabel || undefined,
        startTime: editingSlot.startTime,
        endTime: editingSlot.endTime,
        endHour: finalEndHour,
        durationHours: finalDurationHours,
        linkedId: editingSlot.linkedId,
      });

      // Synchronize with Study Planner monthly date!
      if (editingSlot.linkedId && state.lessons?.some((l) => l.id === editingSlot.linkedId)) {
        actions.scheduleLesson(editingSlot.linkedId, editingSlot.date);
      }

      toast.success("تمت إضافة المهمة إلى الجدول بنجاح");
      setSlotModalOpen(false);
      setEditingSlot(null);
    }
  };

  // Delete slot
  const handleDeleteSlot = () => {
    if (!editingSlot || !editingSlot.slotId) return;
    const origDate = editingSlot.originalDate || editingSlot.date;
    const origHour = editingSlot.originalHour !== undefined ? editingSlot.originalHour : editingSlot.hour;
    const origWeekKey = startOfWeek(new Date(origDate + "T00:00:00"));

    actions.deleteScheduleSlot(
      origWeekKey,
      origDate,
      origHour,
      editingSlot.slotId
    );

    // Free the lesson in Study Planner so it can be scheduled again
    if (editingSlot.linkedId && state.lessons?.some((l) => l.id === editingSlot.linkedId)) {
      actions.scheduleLesson(editingSlot.linkedId, null);
    }

    toast.success("تم حذف البلوك الزمني");
    setSlotModalOpen(false);
    setEditingSlot(null);
  };

  // Toggle slot completion (toggleScheduleSlotCompleted handles atomic 2-way lesson sync with slot's exact date)
  const handleToggleSlotCompleted = (dateStr: string, hour: number, slotId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const slots = getSlotsAt(dateStr, hour);
    const slot = slots.find((s) => s.id === slotId);
    actions.toggleScheduleSlotCompleted(currentWeekKey, dateStr, hour, slotId);

    if (slot && !slot.completed) {
      celebrate("streak");
      toast.success("تم إنجاز المهمة! 🔥");
    }
  };

  // Overdue incomplete tasks across the current week
  const overdueSlots = useMemo(() => {
    const list: { dateStr: string; hour: number; slot: WeeklyScheduleSlot; dayName: string }[] = [];
    const todayStr = today();
    const currentHour = new Date().getHours();

    weekDays.forEach((wd) => {
      if (wd.dateStr <= todayStr) {
        for (let h = 0; h <= 23; h++) {
          if (wd.dateStr === todayStr && h >= currentHour) continue;
          const slots = getSlotsAt(wd.dateStr, h);
          slots.forEach((s) => {
            if (!s.completed && !s.dropped && s.type !== "work" && s.type !== "routine") {
              list.push({ dateStr: wd.dateStr, hour: h, slot: s, dayName: wd.name });
            }
          });
        }
      }
    });

    return list;
  }, [weekData.slots, weekDays]);

  // Group overdue slots by date to support whole-day missed diagnosis
  const overdueGroupedByDate = useMemo(() => {
    const map = new Map<string, { dateStr: string; hour: number; slot: WeeklyScheduleSlot; dayName: string }[]>();
    overdueSlots.forEach((item) => {
      const arr = map.get(item.dateStr) || [];
      arr.push(item);
      map.set(item.dateStr, arr);
    });

    const groups: {
      dateStr: string;
      dayName: string;
      slots: typeof overdueSlots;
      isFullDayMissed: boolean;
      allDayCompletedCount: number;
      allDayTotalActionable: number;
    }[] = [];

    map.forEach((slotsForDate, dateStr) => {
      const dayName = slotsForDate[0]?.dayName || dateStr;
      let totalActionable = 0;
      let completedCount = 0;
      for (let h = 8; h <= 23; h++) {
        const slotsAtH = getSlotsAt(dateStr, h);
        slotsAtH.forEach((s) => {
          if (s.type !== "work" && s.type !== "routine") {
            totalActionable++;
            if (s.completed) completedCount++;
          }
        });
      }

      const isFullDayMissed = totalActionable > 0 && completedCount === 0;

      groups.push({
        dateStr,
        dayName,
        slots: slotsForDate,
        isFullDayMissed,
        allDayCompletedCount: completedCount,
        allDayTotalActionable: totalActionable,
      });
    });

    return groups.sort((a, b) => a.dateStr.localeCompare(b.dateStr));
  }, [overdueSlots, getSlotsAt]);

  // Batch reschedule overdue tasks to today
  const handleBatchRescheduleOverdue = () => {
    if (overdueSlots.length === 0) {
      toast.info("لا توجد مهام فائتة تحتاج للترحيل");
      return;
    }
    const todayStr = today();
    actions.batchRescheduleOverdueSlots(currentWeekKey, todayStr);
    celebrate("streak");
    toast.success(`تم ترحيل ${overdueSlots.length} مهمة فائتة إلى اليوم (${todayStr}) بنجاح! 🚀`);
    setOverdueReviewModalOpen(false);
  };

  // Assign reflection reason to slot
  const handleSetMissedReason = (dateStr: string, hour: number, slotId: string, reason: OverdueReason) => {
    actions.setSlotMissedReason(currentWeekKey, dateStr, hour, slotId, reason);
    const rMeta = OVERDUE_REASONS[reason];
    toast.success(`تم تسجيل السبب: ${rMeta.icon} ${rMeta.label} (+5 XP للوعي الذاتي) 💡`);
  };

  // Batch assign reflection reason to all slots on a day (whole day diagnosis)
  const handleSetWholeDayMissedReason = (dateStr: string, daySlots: typeof overdueSlots, reason: OverdueReason) => {
    daySlots.forEach(({ hour, slot }) => {
      actions.setSlotMissedReason(currentWeekKey, dateStr, hour, slot.id, reason);
    });
    const rMeta = OVERDUE_REASONS[reason];
    celebrate("streak");
    toast.success(`تم تشخيص يوم ${daySlots[0]?.dayName || dateStr} بالكامل كـ "${rMeta.icon} ${rMeta.label}" بنقرة واحدة! (+${daySlots.length * 5} XP) 💡`);
  };

  // Toggle drop status of slot
  const handleToggleDropSlot = (dateStr: string, hour: number, slotId: string) => {
    actions.toggleSlotDropped(currentWeekKey, dateStr, hour, slotId);
    toast.success("تم تعديل حالة الإسقاط الواعي للمهمة 🕊️");
  };

  // Reflection summary for Analytics
  const reflectionStats = useMemo(() => {
    const counts: Record<OverdueReason, number> = {
      time_underestimated: 0,
      low_energy: 0,
      emergency: 0,
      procrastination: 0,
      other: 0,
    };
    let totalDiagnosed = 0;
    let totalDropped = 0;

    Object.values(weekData.slots || {}).forEach((daySlots) => {
      Object.values(daySlots || {}).forEach((slotsVal) => {
        const arr = Array.isArray(slotsVal) ? slotsVal : (slotsVal ? [slotsVal] : []);
        arr.forEach((s) => {
          if (s.dropped) totalDropped++;
          if (s.missedReason && counts[s.missedReason] !== undefined) {
            counts[s.missedReason]++;
            totalDiagnosed++;
          }
        });
      });
    });

    let topReason: OverdueReason | null = null;
    let maxCount = 0;
    (Object.entries(counts) as [OverdueReason, number][]).forEach(([r, cnt]) => {
      if (cnt > maxCount) {
        maxCount = cnt;
        topReason = r;
      }
    });

    return { counts, totalDiagnosed, totalDropped, topReason, maxCount };
  }, [weekData.slots]);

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

  // Add or Edit Role in Sidebar
  const handleSaveRole = () => {
    if (!roleModalOpen || !roleModalOpen.roleName.trim()) {
      toast.error("يرجى كتابة اسم الدور");
      return;
    }
    if (roleModalOpen.roleId) {
      actions.updateWeeklyRole(
        currentWeekKey,
        roleModalOpen.category,
        roleModalOpen.roleId,
        {
          roleName: roleModalOpen.roleName.trim(),
          goal: roleModalOpen.goal.trim(),
          color: roleModalOpen.color,
          hasSubRoles: roleModalOpen.hasSubRoles,
          subRoles: roleModalOpen.subRoles,
          linkedType: roleModalOpen.linkedType,
          linkedId: roleModalOpen.linkedId,
          linkedTitle: roleModalOpen.linkedTitle,
          targetHours: roleModalOpen.targetHours,
          weeklyCount: roleModalOpen.weeklyCount,
        }
      );
      toast.success("تم تحديث الدور ومزامنته مع الأسابيع القادمة ✓");
    } else {
      actions.addWeeklyRole(
        currentWeekKey,
        roleModalOpen.category,
        roleModalOpen.roleName.trim(),
        roleModalOpen.goal.trim(),
        roleModalOpen.color,
        {
          hasSubRoles: roleModalOpen.hasSubRoles,
          subRoles: roleModalOpen.subRoles,
          linkedType: roleModalOpen.linkedType,
          linkedId: roleModalOpen.linkedId,
          linkedTitle: roleModalOpen.linkedTitle,
          targetHours: roleModalOpen.targetHours,
          weeklyCount: roleModalOpen.weeklyCount,
        }
      );
      toast.success("تمت إضافة الدور بنجاح ✓");
    }
    setEditingSubRoleIdx(null);
    setRoleModalOpen(null);
  };

  // Two-way atomic slot scheduler for study lessons
  const handleScheduleLessonIntoWeek = (
    lessonId: string,
    lessonTitle: string,
    targetDate: string,
    targetHour: number,
    courseColor?: string
  ) => {
    actions.addScheduleSlot(currentWeekKey, targetDate, targetHour, {
      title: `درس: ${lessonTitle}`,
      type: "study",
      linkedId: lessonId,
      color: courseColor || "sky",
    });

    // Synchronize with Study Planner monthly date!
    actions.scheduleLesson(lessonId, targetDate);
    toast.success(`تمت جدولة درس «${lessonTitle}» في يوم ${targetDate} بنجاح! 🚀`);
  };

  const handleAutoSlotLesson = (lesson: Lesson, dateStr: string, courseColor?: string) => {
    const daySlots = weekData.slots?.[dateStr] || {};
    let bestHour = 10;
    for (let h = 9; h <= 22; h++) {
      const slotsAtH = daySlots[h] || [];
      if (slotsAtH.length === 0) {
        bestHour = h;
        break;
      }
    }
    handleScheduleLessonIntoWeek(lesson.id, lesson.title, dateStr, bestHour, courseColor);
  };

  // Schedule a role or goal directly from sidebar: Opens modal with Day and Hour pickers!
  const handleScheduleRoleDirectly = (roleName: string, goal: string, type: ScheduleBlockType, color?: string) => {
    const todayStr = today();
    const targetDate = weekDays.some((w) => w.dateStr === todayStr) ? todayStr : weekDays[0].dateStr;
    const title = goal?.trim() ? goal.trim() : roleName;
    const nowHour = new Date().getHours();
    const defaultH = nowHour >= 8 && nowHour <= 22 ? nowHour : 12;
    openNewSlotDialog(targetDate, defaultH, title, type, "", color);
  };

  // Drag and drop handler onto a cell
  const handleCellDrop = (dateStr: string, hour: number, e: React.DragEvent) => {
    e.preventDefault();
    try {
      const dataStr = e.dataTransfer.getData("application/json") || e.dataTransfer.getData("text/plain");
      if (!dataStr) return;
      const data = JSON.parse(dataStr);

      // 1. Moving existing task between hours/days (TickTick & Google Calendar style)
      if (data && data.isExistingSlot && data.slotId) {
        const origWeekKey = startOfWeek(new Date(data.sourceDate + "T00:00:00"));
        const targetWeekKey = startOfWeek(new Date(dateStr + "T00:00:00"));

        const shifted = calculateShiftedTimeData(
          hour,
          data.timeLabel,
          data.durationHours,
          data.sourceHour
        );

        actions.moveScheduleSlot(
          origWeekKey,
          data.sourceDate,
          data.sourceHour,
          data.slotId,
          targetWeekKey,
          dateStr,
          hour,
          {
            timeLabel: shifted.newTimeLabel,
            endHour: shifted.newEndHour,
            durationHours: shifted.newDurationHours,
          }
        );

        // Synchronize with Study Planner monthly date if linked to a lesson!
        if (data.linkedId && state.lessons?.some((l) => l.id === data.linkedId)) {
          actions.scheduleLesson(data.linkedId, dateStr);
        }

        const timeNotice = shifted.newTimeLabel ? ` (${shifted.newTimeLabel})` : ` في تمام ${formatHourArabic(hour)}`;
        toast.success(`تم نقل "${data.title}" بنجاح${timeNotice}! 🚀`);
        return;
      }

      // 2. Dropping new item from sidebar or quick list
      if (data && data.title) {
        actions.addScheduleSlot(currentWeekKey, dateStr, hour, {
          title: data.title,
          type: data.type || "custom",
          color: data.color || BLOCK_TYPES[data.type as ScheduleBlockType]?.defaultColor || "violet",
          timeLabel: data.timeLabel || undefined,
          linkedId: data.linkedId,
        });

        // Synchronize with Study Planner monthly date if linked to a lesson!
        if (data.linkedId && state.lessons?.some((l) => l.id === data.linkedId)) {
          actions.scheduleLesson(data.linkedId, dateStr);
        }

        // Auto-mark as planned in the sidebar
        const targetTitle = data.title.trim();
        Object.entries(weekData.selfGoals || {}).forEach(([k, v]) => {
          if (typeof v === "string" && (v.trim() === targetTitle || k === targetTitle)) {
            if (!weekData.selfGoals?.planned?.[k]) {
              actions.toggleSelfRolePlanned(currentWeekKey, k);
            }
          }
        });
        weekData.passionRoles?.forEach((pr) => {
          if (pr.roleName.trim() === targetTitle || (pr.goal && pr.goal.trim() === targetTitle)) {
            if (!pr.planned) {
              actions.toggleWeeklyRolePlanned(currentWeekKey, "passion", pr.id);
            }
          }
        });
        weekData.otherRoles?.forEach((or) => {
          if (or.roleName.trim() === targetTitle || (or.goal && or.goal.trim() === targetTitle)) {
            if (!or.planned) {
              actions.toggleWeeklyRolePlanned(currentWeekKey, "other", or.id);
            }
          }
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

  // Courses lookup map
  const coursesById = useMemo(() => {
    const map = new Map<string, Course>();
    (state.courses || []).forEach((c) => map.set(c.id, c));
    return map;
  }, [state.courses]);

  // 3. SMART INTEGRATION: Self Care & General Life Role Goals
  const selfAndLifeRoleGoals = useMemo(() => {
    const list: {
      id: string;
      roleName: string;
      goal: string;
      type: ScheduleBlockType;
      color: string;
      categoryLabel: string;
      isPlanned?: boolean;
    }[] = [];

    const selfItems: { key: SelfGoalCategory; label: string; type: ScheduleBlockType; color: string }[] = [
      { key: "spiritual", label: "روحانياً", type: "prayer", color: "emerald" },
      { key: "physical", label: "جسدياً", type: "personal", color: "amber" },
      { key: "mental", label: "ذهنياً", type: "study", color: "violet" },
      { key: "psychological", label: "نفسياً", type: "personal", color: "rose" },
      { key: "social", label: "اجتماعياً", type: "personal", color: "sky" },
    ];

    selfItems.forEach((item) => {
      const val = weekData.selfGoals?.[item.key];
      if (val && typeof val === "string" && val.trim()) {
        list.push({
          id: `self-${item.key}`,
          roleName: item.label,
          goal: val.trim(),
          type: item.type,
          color: item.color,
          categoryLabel: "دورك تجاه نفسك",
          isPlanned: !!weekData.selfGoals?.planned?.[item.key],
        });
      }
    });

    (weekData.otherRoles || []).forEach((r) => {
      if (r.hasSubRoles && r.subRoles?.length) {
        r.subRoles.forEach((sr) => {
          if (sr.title || sr.goal) {
            list.push({
              id: `other-sub-${sr.id}`,
              roleName: `${r.roleName} (${sr.title})`,
              goal: sr.goal?.trim() || sr.title,
              type: "work",
              color: r.color || "sky",
              categoryLabel: "أدوار أخرى",
              isPlanned: !!sr.planned,
            });
          }
        });
      } else if (r.goal && r.goal.trim()) {
        list.push({
          id: `other-${r.id}`,
          roleName: r.roleName,
          goal: r.goal.trim(),
          type: "work",
          color: r.color || "sky",
          categoryLabel: "أدوار أخرى",
          isPlanned: !!r.planned,
        });
      }
    });

    return list;
  }, [weekData.selfGoals, weekData.otherRoles]);

  // 4. SMART INTEGRATION: Passion Roles with Linked Courses, Sub-Roles & Lessons
  const passionRoleItems = useMemo(() => {
    // Find previously linked courses by roleName across all historical weeks as auto-fallback
    const historicalCourseByRoleName = new Map<
      string,
      { linkedType: RoleGoalSourceType; linkedId: string; linkedTitle?: string; targetHours?: number }
    >();
    if (state.weeklySchedules) {
      Object.keys(state.weeklySchedules)
        .sort()
        .forEach((wk) => {
          state.weeklySchedules?.[wk]?.passionRoles?.forEach((pr) => {
            if (pr.linkedType === "course" && pr.linkedId) {
              historicalCourseByRoleName.set(pr.roleName.trim().toLowerCase(), {
                linkedType: pr.linkedType,
                linkedId: pr.linkedId,
                linkedTitle: pr.linkedTitle,
                targetHours: pr.targetHours,
              });
            }
          });
        });
    }

    return (weekData.passionRoles || []).map((r) => {
      let course: Course | undefined;
      let courseLessons: Lesson[] = [];
      let uncompletedLessons: Lesson[] = [];

      let lType = r.linkedType;
      let lId = r.linkedId;
      let lTitle = r.linkedTitle;
      let tHours = r.targetHours;

      // Auto-inherit historical course linkage or target hours if missing in current week
      if ((!lId || lType !== "course") && historicalCourseByRoleName.has(r.roleName.trim().toLowerCase())) {
        const hist = historicalCourseByRoleName.get(r.roleName.trim().toLowerCase())!;
        lType = hist.linkedType;
        lId = hist.linkedId;
        lTitle = lTitle || hist.linkedTitle;
        if (!tHours) tHours = hist.targetHours;
      }

      if (lType === "course" && lId) {
        course = coursesById.get(lId);
        courseLessons = (state.lessons || []).filter((l) => l.courseId === lId);
        uncompletedLessons = courseLessons.filter((l) => !l.completed);
      }

      return {
        id: r.id,
        roleName: r.roleName,
        goal: r.goal?.trim() || "",
        color: r.color || "amber",
        isPlanned: !!r.planned,
        hasSubRoles: !!r.hasSubRoles,
        subRoles: r.subRoles || [],
        linkedType: lType,
        linkedId: lId,
        linkedTitle: lTitle,
        targetHours: tHours,
        course,
        courseLessons,
        uncompletedLessons,
      };
    });
  }, [weekData.passionRoles, coursesById, state.lessons, state.weeklySchedules]);

  // Map of roleId -> total scheduled hours, merged sessions & items in the current week
  const { roleScheduledHoursMap, roleScheduledSessionsMap, roleScheduledItemsMap } = useMemo(() => {
    const hoursMap = new Map<string, number>();
    const sessionsMap = new Map<string, RoleScheduledSession[]>();
    const itemsMap = new Map<string, Array<{ title: string; cleanTitle: string; hours: number; timeLabel?: string; dateStr: string }>>();
    if (!weekData.slots) {
      return { roleScheduledHoursMap: hoursMap, roleScheduledSessionsMap: sessionsMap, roleScheduledItemsMap: itemsMap };
    }

    const allRoles = [...passionRoleItems, ...(weekData.otherRoles || [])];

    // Helper map: roleId -> Set of lesson IDs
    const roleLessonIds = new Map<string, Set<string>>();
    passionRoleItems.forEach((r) => {
      if (r.linkedType === "course" && r.linkedId) {
        const lIds = new Set(
          (state.lessons || [])
            .filter((l) => l.courseId === r.linkedId)
            .map((l) => l.id)
        );
        roleLessonIds.set(r.id, lIds);
      }
    });

    const seenSlotIds = new Set<string>();

    // Role ID -> Map<dateStr, Array of slot records>
    const roleSlotsByDate = new Map<
      string,
      Map<string, Array<{ slot: WeeklyScheduleSlot; startMin: number; endMin: number; rawHours: number }>>
    >();

    // Initialize map for all roles
    allRoles.forEach((r) => {
      roleSlotsByDate.set(r.id, new Map());
    });

    Object.entries(weekData.slots || {}).forEach(([dateStr, daySlots]) => {
      Object.entries(daySlots || {}).forEach(([hourStr, slotsVal]) => {
        const arr = Array.isArray(slotsVal) ? slotsVal : slotsVal ? [slotsVal] : [];
        arr.forEach((s) => {
          if (!s || !s.title) return;

          // Prevent double-counting the exact same slot across multiple cell references
          if (s.id) {
            if (seenSlotIds.has(s.id)) return;
            seenSlotIds.add(s.id);
          }

          const { startMin, endMin, slotHours } = computeSlotInterval(s);

          for (const r of allRoles) {
            let matches = false;

            // 1. Matched by course lesson ID or direct role ID
            if (s.linkedId) {
              const lessonsSet = roleLessonIds.get(r.id);
              if (lessonsSet && lessonsSet.has(s.linkedId)) {
                matches = true;
              } else if (s.linkedId === r.id || (r.linkedId && s.linkedId === r.linkedId)) {
                matches = true;
              }
            }

            // 2. Matched by exact or explicit title
            if (!matches && s.title) {
              const cleanSlot = s.title.trim().toLowerCase();
              const cleanRole = r.roleName.trim().toLowerCase();
              const cleanGoal = r.goal?.trim().toLowerCase();
              const cleanLinked = r.linkedTitle?.trim().toLowerCase();

              // Exact matches take top priority
              if (cleanSlot === cleanRole || (cleanGoal && cleanSlot === cleanGoal) || (cleanLinked && cleanSlot === cleanLinked)) {
                matches = true;
              } else if (r.subRoles?.some((sr) => cleanSlot === sr.title.trim().toLowerCase() || (sr.goal && cleanSlot === sr.goal.trim().toLowerCase()))) {
                matches = true;
              } else if (cleanRole.length >= 3 && (cleanSlot.startsWith(cleanRole) || cleanSlot.includes(cleanRole))) {
                // E.g. "Front-end Developer: كورس React" or "مذاكرة Front-end Developer"
                matches = true;
              } else if (cleanLinked && cleanLinked.length >= 4 && cleanSlot.includes(cleanLinked)) {
                // E.g. "دراسة كورس REACT.JS" includes "REACT.JS"
                matches = true;
              } else if (cleanGoal && cleanGoal.length >= 8 && cleanSlot.includes(cleanGoal)) {
                matches = true;
              } else if (r.subRoles?.some((sr) => sr.title.trim().length >= 4 && cleanSlot.includes(sr.title.trim().toLowerCase()))) {
                matches = true;
              }
            }

            // 3. Matched by notes if specifically named
            if (!matches && s.notes) {
              const cleanNotes = s.notes.toLowerCase();
              if (cleanNotes.includes(r.roleName.toLowerCase())) {
                matches = true;
              }
            }

            if (matches) {
              const roleDateMap = roleSlotsByDate.get(r.id);
              if (roleDateMap) {
                const daySlotsList = roleDateMap.get(dateStr) || [];
                daySlotsList.push({
                  slot: s,
                  startMin,
                  endMin,
                  rawHours: slotHours,
                });
                roleDateMap.set(dateStr, daySlotsList);
              }
              break;
            }
          }
        });
      });
    });

    // Now compute merged daily sessions and physical hours for each role
    allRoles.forEach((r) => {
      const roleDateMap = roleSlotsByDate.get(r.id);
      if (!roleDateMap || roleDateMap.size === 0) {
        hoursMap.set(r.id, 0);
        sessionsMap.set(r.id, []);
        itemsMap.set(r.id, []);
        return;
      }

      const roleSessions: RoleScheduledSession[] = [];
      const roleItems: Array<{ title: string; cleanTitle: string; hours: number; timeLabel?: string; dateStr: string }> = [];
      let totalPhysicalHours = 0;

      // Sort dates chronologically
      const sortedDates = Array.from(roleDateMap.keys()).sort();

      sortedDates.forEach((dateStr) => {
        const slotsOnDay = roleDateMap.get(dateStr) || [];
        if (slotsOnDay.length === 0) return;

        const dayObj = weekDays.find((d) => d.dateStr === dateStr);
        const dayName = dayObj ? dayObj.name : dateStr;

        // Sort slots on this day by startMin, then endMin
        slotsOnDay.sort((a, b) => a.startMin - b.startMin || a.endMin - b.endMin);

        const daySessions: RoleScheduledSession[] = [];

        slotsOnDay.forEach((item) => {
          const cleanTitle = cleanLessonTitle(item.slot.title);
          const itemRecord = {
            id: item.slot.id,
            title: item.slot.title,
            cleanTitle,
            timeLabel: item.slot.timeLabel,
            hours: item.rawHours,
          };

          roleItems.push({
            title: item.slot.title,
            cleanTitle,
            hours: item.rawHours,
            timeLabel: item.slot.timeLabel,
            dateStr,
          });

          if (daySessions.length === 0) {
            daySessions.push({
              dateStr,
              dayName,
              startMin: item.startMin,
              endMin: item.endMin,
              timeLabel: "",
              hours: 0,
              items: [itemRecord],
            });
          } else {
            const lastSession = daySessions[daySessions.length - 1];
            // Merge if overlapping or directly continuous
            if (item.startMin <= lastSession.endMin) {
              lastSession.endMin = Math.max(lastSession.endMin, item.endMin);
              lastSession.items.push(itemRecord);
            } else {
              // Distinct separate session on the same day
              daySessions.push({
                dateStr,
                dayName,
                startMin: item.startMin,
                endMin: item.endMin,
                timeLabel: "",
                hours: 0,
                items: [itemRecord],
              });
            }
          }
        });

        // Finalize hours and timeLabel for each session on this day
        daySessions.forEach((session) => {
          const diffMin = session.endMin - session.startMin;
          session.hours = Math.round((diffMin / 60) * 10) / 10;
          session.timeLabel = formatMinutesRangeToArabic(session.startMin, session.endMin);
          roleSessions.push(session);
          totalPhysicalHours += session.hours;
        });
      });

      const finalRoleHours = Math.round(totalPhysicalHours * 10) / 10;
      hoursMap.set(r.id, finalRoleHours);
      sessionsMap.set(r.id, roleSessions);
      itemsMap.set(r.id, roleItems);
    });

    return {
      roleScheduledHoursMap: hoursMap,
      roleScheduledSessionsMap: sessionsMap,
      roleScheduledItemsMap: itemsMap,
    };
  }, [weekData.slots, passionRoleItems, weekData.otherRoles, state.lessons, weekDays]);

  // 5. Scheduled Lessons for active slot date that are NOT already under a passion role
  const unlinkedScheduledLessonsForActiveDate = useMemo(() => {
    const linkedCourseIds = new Set(
      passionRoleItems
        .filter((p) => p.linkedType === "course" && p.linkedId)
        .map((p) => p.linkedId!)
    );
    return scheduledLessonsForActiveDate.filter((l) => !linkedCourseIds.has(l.courseId));
  }, [scheduledLessonsForActiveDate, passionRoleItems]);

  // Filtered lists for Resource Picker Modal
  const filteredSelfGoals = useMemo(() => {
    if (!resourceSearch.trim()) return selfAndLifeRoleGoals;
    const q = resourceSearch.toLowerCase().trim();
    return selfAndLifeRoleGoals.filter(
      (g) => g.goal.toLowerCase().includes(q) || g.roleName.toLowerCase().includes(q)
    );
  }, [selfAndLifeRoleGoals, resourceSearch]);

  const filteredPassionRoles = useMemo(() => {
    if (!resourceSearch.trim()) return passionRoleItems;
    const q = resourceSearch.toLowerCase().trim();
    return passionRoleItems.filter(
      (r) =>
        r.roleName.toLowerCase().includes(q) ||
        r.goal.toLowerCase().includes(q) ||
        Boolean(r.course?.title && r.course.title.toLowerCase().includes(q)) ||
        r.uncompletedLessons.some((l) => l.title.toLowerCase().includes(q))
    );
  }, [passionRoleItems, resourceSearch]);

  const filteredProblems = useMemo(() => {
    if (!resourceSearch.trim()) return focusProblems;
    const q = resourceSearch.toLowerCase().trim();
    return focusProblems.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        Boolean(p.area && p.area.toLowerCase().includes(q)) ||
        Boolean(p.personalStory && p.personalStory.toLowerCase().includes(q))
    );
  }, [focusProblems, resourceSearch]);

  // Unslotted Study Lessons across week dates
  const unslottedLessonsByDate = useMemo(() => {
    const map = new Map<string, Lesson[]>();
    const thisWeekDateSet = new Set(weekDays.map((d) => d.dateStr));
    const allLessons = state.lessons || [];

    for (const l of allLessons) {
      if (!l.scheduledDate || !thisWeekDateSet.has(l.scheduledDate)) continue;
      if (l.completed) continue;

      const daySlots = weekData.slots?.[l.scheduledDate] || {};
      const allSlotsForDay = Object.values(daySlots).flat();
      const normLessonTitle = l.title.trim().toLowerCase();

      const alreadySlotted = allSlotsForDay.some(
        (s) =>
          s.linkedId === l.id ||
          s.title.trim().toLowerCase().includes(normLessonTitle) ||
          normLessonTitle.includes(
            s.title.replace(/^\[.*?\]\s*/, "").replace(/^درس:\s*/, "").trim().toLowerCase()
          )
      );

      if (!alreadySlotted) {
        const list = map.get(l.scheduledDate) || [];
        list.push(l);
        map.set(l.scheduledDate, list);
      }
    }
    return map;
  }, [state.lessons, weekDays, weekData.slots]);

  const totalUnslottedThisWeek = useMemo(() => {
    let count = 0;
    for (const list of unslottedLessonsByDate.values()) {
      count += list.length;
    }
    return count;
  }, [unslottedLessonsByDate]);

  // 3. Priorities & Goals
  
  // Completed Tasks Stats across weeks and months
  const completedStats = useMemo(() => {
    let totalCompletedAllTime = 0;
    let totalCompletedThisMonth = 0;
    let totalCompletedThisWeek = 0;
    let totalSlotsThisWeek = 0;

    const currentMonthPrefix = currentMonth();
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
            // Work shifts and routine blocks are fixed anchors, not actionable tasks to complete
            if (isFixedScheduleSlot(s)) return;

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

  // Selected Analytics Week Key and Days
  const selectedAnalyticsWeekKey = useMemo(() => {
    return addDays(currentWeekKey, analyticsWeekOffset * 7);
  }, [currentWeekKey, analyticsWeekOffset]);

  const prevAnalyticsWeekKey = useMemo(() => {
    return addDays(selectedAnalyticsWeekKey, -7);
  }, [selectedAnalyticsWeekKey]);

  const selectedAnalyticsWeekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const dateStr = addDays(selectedAnalyticsWeekKey, i);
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
  }, [selectedAnalyticsWeekKey]);

  const selectedAnalyticsWeekRange = useMemo(
    () => formatWeekRangeArabic(selectedAnalyticsWeekDays),
    [selectedAnalyticsWeekDays, formatWeekRangeArabic]
  );

  const selectedAnalyticsWeekData: WeeklyScheduleWeek = useMemo(() => {
    const existing = state.weeklySchedules?.[selectedAnalyticsWeekKey];
    if (existing) return existing;
    return createDefaultScheduleWeek(selectedAnalyticsWeekKey, state);
  }, [state.weeklySchedules, selectedAnalyticsWeekKey, state]);

  const prevAnalyticsWeekData: WeeklyScheduleWeek = useMemo(() => {
    const existing = state.weeklySchedules?.[prevAnalyticsWeekKey];
    if (existing) return existing;
    return createDefaultScheduleWeek(prevAnalyticsWeekKey, state);
  }, [state.weeklySchedules, prevAnalyticsWeekKey, state]);

  // Energy and Health for the selected analytics week
  const selectedWeekEnergyHealth = useMemo(() => {
    const levels = selectedAnalyticsWeekData.energyLevels || {};
    let sum = 0;
    let ratedDaysCount = 0;
    let highDaysCount = 0;
    let moderateDaysCount = 0;
    let lowDaysCount = 0;
    let highestDay: { name: string; dateStr: string; val: number } | null = null;
    let lowestDay: { name: string; dateStr: string; val: number } | null = null;

    selectedAnalyticsWeekDays.forEach((wd) => {
      const val = levels[wd.dateStr] || 0;
      if (val > 0) {
        sum += val;
        ratedDaysCount++;
        if (val >= 8) highDaysCount++;
        else if (val >= 4) moderateDaysCount++;
        else lowDaysCount++;

        if (!highestDay || val > (highestDay as any).val) {
          highestDay = { name: wd.name, dateStr: wd.dateStr, val };
        }
        if (!lowestDay || val < (lowestDay as any).val) {
          lowestDay = { name: wd.name, dateStr: wd.dateStr, val };
        }
      }
    });

    const avg = ratedDaysCount > 0 ? (sum / ratedDaysCount).toFixed(1) : "0";
    const numAvg = parseFloat(avg);

    let totalSlots = 0;
    let completedSlots = 0;
    let fixedRoutineSlots = 0;
    const dayCompletedCounts: Record<string, number> = {};

    selectedAnalyticsWeekDays.forEach((wd) => {
      dayCompletedCounts[wd.dateStr] = 0;
      const hourSlots = selectedAnalyticsWeekData.slots?.[wd.dateStr] || {};
      Object.values(hourSlots).forEach((slotVal) => {
        const arr: WeeklyScheduleSlot[] = Array.isArray(slotVal) ? slotVal : slotVal ? [slotVal as WeeklyScheduleSlot] : [];
        arr.forEach((s) => {
          // Work shifts (e.g. standard daily job) and routine blocks are fixed time anchors, not actionable tasks to check off
          const isFixed = isFixedScheduleSlot(s);
          if (isFixed) {
            fixedRoutineSlots++;
            return;
          }

          totalSlots++;
          if (s.completed) {
            completedSlots++;
            dayCompletedCounts[wd.dateStr] = (dayCompletedCounts[wd.dateStr] || 0) + 1;
          }
        });
      });
    });

    const completionRate = totalSlots > 0 ? Math.round((completedSlots / totalSlots) * 100) : 0;

    const prevLevels = prevAnalyticsWeekData.energyLevels || {};
    let prevSum = 0;
    let prevRatedDays = 0;
    let prevCompleted = 0;

    selectedAnalyticsWeekDays.forEach((wd, i) => {
      const prevDateStr = addDays(prevAnalyticsWeekKey, i);
      const pVal = prevLevels[prevDateStr] || 0;
      if (pVal > 0) {
        prevSum += pVal;
        prevRatedDays++;
      }
      const prevSlots = prevAnalyticsWeekData.slots?.[prevDateStr] || {};
      Object.values(prevSlots).forEach((slotVal) => {
        const arr = Array.isArray(slotVal) ? slotVal : slotVal ? [slotVal as any] : [];
        arr.forEach((s) => {
          if (isFixedScheduleSlot(s)) return;
          if (s.completed) prevCompleted++;
        });
      });
    });

    const prevAvg = prevRatedDays > 0 ? (prevSum / prevRatedDays).toFixed(1) : "0";
    const prevNumAvg = parseFloat(prevAvg);

    let energyDiffNote = "";
    if (ratedDaysCount > 0 && prevRatedDays > 0) {
      const diff = numAvg - prevNumAvg;
      if (diff <= -0.5) {
        energyDiffNote = `انخفض متوسط الجهد بمقدار ${Math.abs(diff).toFixed(1)} درجة مقارنة بالأسبوع السابق (مؤشر راحة واستقرار إيجابي! 🌿)`;
      } else if (diff >= 0.5) {
        energyDiffNote = `ارتفع متوسط الجهد بمقدار ${diff.toFixed(1)} درجة مقارنة بالأسبوع السابق (احرص على أخذ قسط من الراحة ⚠️)`;
      } else {
        energyDiffNote = "مستوى الجهد متقارب ومستقر مع الأسبوع السابق.";
      }
    }

    let statusBadge = "متوازن ومنتج";
    let statusColor = "emerald";
    let statusIcon = "🌱";
    let statusDescription = "";

    if (highDaysCount >= 2 || numAvg >= 7.5) {
      statusBadge = "أسبوع ضغط وإجهاد مفرط (خطر الاحتراق)";
      statusColor = "rose";
      statusIcon = "🔥";
      statusDescription = `سجلت ${highDaysCount} أيام بدرجة جهد 8 أو أكثر بمتوسط ${avg}/10. هذا الأسبوع كان شاقاً جداً وقد يؤدي للإرهاق. نوصي فوراً بترحيل بعض المهام لأيام الراحة في الأسبوع القادم وتخفيف الكثافة.`;
    } else if (numAvg >= 4 && numAvg <= 7) {
      statusBadge = "أداء متوازن وممتاز (استدامة عالية)";
      statusColor = "emerald";
      statusIcon = "🟢";
      statusDescription = `توزيع طاقتك الأسبوعية متزن جداً (${avg}/10) ونسبة إنجازك (${completionRate}%) تعكس أداءً صحياً ومستداماً يدعم الإنتاجية بدون استنزاف.`;
    } else if (numAvg > 0 && numAvg < 4) {
      statusBadge = "أسبوع هادئ / بحاجة لتنشيط المهام";
      statusColor = "amber";
      statusIcon = "⚡";
      statusDescription = `مستوى الجهد كان منخفضاً نسبياً (${avg}/10). قد يفيدك جدولة فترات تركيز محددة (Focus Blocks) لرفع وتيرة الحماس والإنجاز.`;
    } else {
      statusBadge = "بانتظار تسجيل قياسات الطاقة (1-10)";
      statusColor = "zinc";
      statusIcon = "📊";
      statusDescription = "لم يتم تسجيل مستويات الطاقة لهذا الأسبوع بعد. استخدم أزرار (+ / -) أسفل كل يوم لتقييم مستوى طاقتك ومجهودك.";
    }

    let rebalanceAdvice = "";
    if (highestDay && (highestDay as any).val >= 8) {
      const highName = (highestDay as any).name;
      const highVal = (highestDay as any).val;
      if (lowestDay && (lowestDay as any).val <= 5 && (lowestDay as any).dateStr !== (highestDay as any).dateStr) {
        const lowName = (lowestDay as any).name;
        const lowVal = (lowestDay as any).val;
        rebalanceAdvice = `يوم ${highName} وصل الجهد فيه إلى (${highVal}/10) وهو ضغط مرتفع. يُنصح بنقل أو تخفيف مهام معينة ليوم ${lowName} (الجهد فيه ${lowVal}/10) لموازنة طاقتك وتجنب الاحتراق النفسي.`;
      } else {
        rebalanceAdvice = `يوم ${highName} كان شديد الكثافة (${highVal}/10). حاول في تخطيط الأسبوع القادم توزيع الالتزامات لتفادي الإرهاق.`;
      }
    }

    return {
      avg,
      numAvg,
      ratedDaysCount,
      highDaysCount,
      moderateDaysCount,
      lowDaysCount,
      totalSlots,
      completedSlots,
      fixedRoutineSlots,
      completionRate,
      highestDay,
      lowestDay,
      prevAvg,
      prevCompleted,
      energyDiffNote,
      statusBadge,
      statusColor,
      statusIcon,
      statusDescription,
      rebalanceAdvice,
      dayCompletedCounts,
    };
  }, [selectedAnalyticsWeekData, selectedAnalyticsWeekDays, prevAnalyticsWeekData, prevAnalyticsWeekKey]);

  // Available months list & per-month completed counts (excluding fixed routine/work blocks)
  const { availableMonthsList, availableMonthsGroupedByYear, monthlyCountsByPrefix } = useMemo(() => {
    const set = new Set<string>();
    const counts: Record<string, number> = {};
    const curr = currentMonth();
    set.add(curr);

    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    set.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);

    const d2 = new Date();
    d2.setMonth(d2.getMonth() - 2);
    set.add(`${d2.getFullYear()}-${String(d2.getMonth() + 1).padStart(2, "0")}`);

    Object.values(state.weeklySchedules || {}).forEach((wk) => {
      if (!wk.slots) return;
      Object.entries(wk.slots).forEach(([dateStr, hourSlots]) => {
        if (dateStr.length < 7) return;
        const mPrefix = dateStr.slice(0, 7);
        set.add(mPrefix);

        Object.values(hourSlots || {}).forEach((slotVal) => {
          const slotsArr: WeeklyScheduleSlot[] = Array.isArray(slotVal)
            ? slotVal
            : slotVal
            ? [slotVal as any]
            : [];
          slotsArr.forEach((s) => {
            if (s.completed && !isFixedScheduleSlot(s)) {
              counts[mPrefix] = (counts[mPrefix] || 0) + 1;
            }
          });
        });
      });
    });

    const sorted = Array.from(set).sort().reverse();
    const byYear: Record<string, string[]> = {};
    sorted.forEach((mPrefix) => {
      const yr = mPrefix.slice(0, 4);
      if (!byYear[yr]) byYear[yr] = [];
      byYear[yr].push(mPrefix);
    });

    const grouped = Object.entries(byYear).sort((a, b) => (a[0] < b[0] ? 1 : -1));
    return {
      availableMonthsList: sorted,
      availableMonthsGroupedByYear: grouped,
      monthlyCountsByPrefix: counts,
    };
  }, [state.weeklySchedules]);

  const monthNameFromPrefix = (prefix: string) => {
    const [y, m] = prefix.split("-");
    const monthIdx = parseInt(m, 10) - 1;
    const monthName = ARABIC_MONTHS[monthIdx] || prefix;
    return `${monthName} ${y}`;
  };

  const monthlyData = useMemo(() => {
    const list: {
      id: string;
      title: string;
      date: string;
      hour: number;
      timeLabel?: string;
      type: ScheduleBlockType;
      color?: string;
    }[] = [];

    const categoryCounts: Record<string, number> = {};
    let fixedCompletedCount = 0;

    Object.values(state.weeklySchedules || {}).forEach((wk) => {
      if (!wk.slots) return;
      Object.entries(wk.slots).forEach(([dateStr, hourSlots]) => {
        if (!dateStr.startsWith(selectedMonthPrefix)) return;

        Object.entries(hourSlots).forEach(([hStr, slotVal]) => {
          const h = parseInt(hStr, 10);
          const slotsArr: WeeklyScheduleSlot[] = Array.isArray(slotVal)
            ? slotVal
            : slotVal
            ? [slotVal as any]
            : [];

          slotsArr.forEach((s) => {
            if (!s.completed) return;
            // Match completedStats & Energy Balance: keep fixed anchors separate from actionable completed tasks
            if (isFixedScheduleSlot(s)) {
              fixedCompletedCount++;
              return;
            }
            list.push({
              id: s.id,
              title: s.title,
              date: dateStr,
              hour: h,
              timeLabel: s.timeLabel,
              type: s.type,
              color: s.color,
            });
            categoryCounts[s.type] = (categoryCounts[s.type] || 0) + 1;
          });
        });
      });
    });

    list.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.hour < b.hour ? 1 : -1));

    const categoryFiltered =
      tasksCategoryFilter === "all"
        ? list
        : list.filter((item) => item.type === tasksCategoryFilter);

    const filteredList = tasksSearchQuery.trim()
      ? categoryFiltered.filter((item) => item.title.toLowerCase().includes(tasksSearchQuery.toLowerCase()))
      : categoryFiltered;

    return {
      totalCompleted: list.length,
      totalXp: list.length * 15,
      fixedCompletedCount,
      categoryCounts,
      totalFiltered: filteredList.length,
      tasks: filteredList,
      visibleTasks: filteredList.slice(0, monthlyVisibleLimit),
    };
  }, [state.weeklySchedules, selectedMonthPrefix, tasksSearchQuery, tasksCategoryFilter, monthlyVisibleLimit]);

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
      ALL_HOURS.forEach((h) => {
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
    setNewRuleEndHour("none");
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
            margin: 5mm;
          }
          aside,
          header,
          nav,
          .no-print,
          .print\\:hidden,
          [data-slot="dialog-overlay"],
          [data-slot="dialog-content"],
          [data-slot="dialog-portal"],
          [data-dialog-overlay] {
            display: none !important;
          }
          html, body {
            background-color: #0c0b12 !important;
            color: #f4f4f5 !important;
            width: 100% !important;
            height: auto !important;
            min-height: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .schedule-main-layout {
            display: block !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          .schedule-table-card {
            display: block !important;
            width: 100% !important;
            max-width: 100% !important;
            border: 1px solid rgba(255, 255, 255, 0.2) !important;
            overflow: visible !important;
            box-shadow: none !important;
            background-color: #0e0d15 !important;
            margin: 0 !important;
          }
          .schedule-scroll-wrapper {
            overflow: visible !important;
            width: 100% !important;
          }
          .schedule-table {
            width: 100% !important;
            min-width: 0 !important;
            table-layout: fixed !important;
            border-collapse: separate !important;
          }
          col.schedule-col-time {
            width: 50px !important;
            min-width: 50px !important;
            max-width: 50px !important;
          }
          col.schedule-col-day {
            width: calc((100% - 50px) / 7) !important;
            min-width: 0 !important;
          }
          th, td {
            position: static !important;
            box-shadow: none !important;
            backdrop-filter: none !important;
          }
          tr {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
        }
      ` }} />
      {/* 1. Header & Week Controller (Hidden in Print) */}
      <div className="print:hidden relative z-20 flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#0d0d12]/90 p-4 sm:flex-row sm:items-center sm:justify-between shadow-2xl backdrop-blur-xl">
        {/* Left: Streamlined Executive Actions */}
        <div className="relative z-20 flex flex-wrap items-center gap-2 order-2 sm:order-1">
          {/* Primary 1: Smart AI Auto-Scheduler */}
          <Button
            variant="outline"
            size="sm"
            onClick={openAutoScheduleModal}
            className="gap-1.5 border-amber-500/40 bg-gradient-to-r from-amber-500/20 via-purple-500/20 to-sky-500/20 text-amber-200 hover:from-amber-500/30 hover:to-purple-500/30 text-xs font-bold shadow-lg shadow-amber-950/20"
          >
            <Sparkles className="size-3.5 text-amber-300" />
            <span>الجدولة الذكية ⚡</span>
          </Button>

          {/* Primary 2: Fill Routine */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleApplyRoutineRules}
            className="gap-1.5 border-purple-500/40 bg-[#6b21a8] text-white hover:bg-[#7e22ce] text-xs font-bold shadow-lg shadow-purple-900/30"
          >
            <Zap className="size-3.5 text-amber-300 fill-amber-300" />
            <span>تعبئة الروتين</span>
          </Button>

          {/* Primary 3: Go to Today / Current Week */}
          <Button
            variant="outline"
            size="sm"
            onClick={goToday}
            className="gap-1.5 border-white/10 text-xs text-zinc-300 hover:text-white"
          >
            <RotateCcw className="size-3.5" />
            <span>الأسبوع الحالي</span>
          </Button>

          {/* Primary 4: Energy & Completion Balance (Concise & Sleek) */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setAnalyticsModalOpen(true)}
            className="gap-1.5 border-emerald-500/30 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20 text-xs font-bold"
          >
            <Activity className="size-3.5 text-emerald-300" />
            <span>ميزان الطاقة</span>
            {completedStats.totalCompletedThisMonth > 0 && (
              <span className="rounded-full bg-emerald-400/20 px-1.5 py-0.2 text-[0.6rem] font-bold font-mono text-emerald-300">
                {completedStats.totalCompletedThisMonth}
              </span>
            )}
          </Button>

          {/* Exit Fullscreen Pill (Appears only when isExpanded is active) */}
          {isExpanded && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsExpanded(false)}
              className="gap-1.5 text-xs font-bold border-sky-500/40 text-sky-300 bg-sky-500/10 hover:bg-sky-500/20 shadow-md shadow-sky-950/40 animate-in fade-in"
            >
              <Minimize2 className="size-3.5" />
              <span>خروج من التكبير</span>
            </Button>
          )}

          {/* Secondary Actions: Pure React Dropdown Menu (Bulletproof & Fast) */}
          <div className="relative z-30">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setMoreMenuOpen((prev) => !prev)}
              className={cn(
                "h-8 gap-1.5 border-white/15 text-xs font-bold transition relative",
                totalUnslottedThisWeek > 0
                  ? "border-amber-400/50 bg-amber-500/10 text-amber-200 shadow-sm shadow-amber-950/40 hover:bg-amber-500/20"
                  : "bg-white/[0.04] text-zinc-300 hover:text-white hover:bg-white/[0.08]"
              )}
              title={totalUnslottedThisWeek > 0 ? `يوجد ${totalUnslottedThisWeek} دروس غير مسكنة في المخطط لهذا الأسبوع` : "المزيد من الخيارات"}
            >
              <MoreHorizontal className="size-3.5" />
              <span>المزيد</span>
              {totalUnslottedThisWeek > 0 && (
                <span className="flex items-center gap-1 font-mono text-[0.62rem] font-black text-amber-300 bg-amber-400/20 border border-amber-400/40 px-1.5 py-0.2 rounded-full animate-pulse">
                  <span className="size-1.5 rounded-full bg-amber-400 animate-ping shrink-0" />
                  <span>{totalUnslottedThisWeek}</span>
                </span>
              )}
            </Button>

            {moreMenuOpen && (
              <>
                {/* Backdrop to close on click outside */}
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setMoreMenuOpen(false)}
                />

                {/* Dropdown Card */}
                <div
                  className="absolute right-0 top-full mt-2 z-50 min-w-[230px] rounded-xl border border-purple-500/30 bg-[#161426] p-2 shadow-[0_20px_50px_rgba(0,0,0,0.9)] text-right animate-in fade-in zoom-in-95 duration-150"
                  dir="rtl"
                >
                  <div className="text-[0.65rem] text-zinc-400 font-bold px-2.5 py-1">
                    أدوات وإدارة الجدول
                  </div>

                  {/* Highlighted Unslotted Lessons Entry */}
                  {totalUnslottedThisWeek > 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        setWeeklyStudyDrawerOpen(true);
                      }}
                      className="flex items-center justify-between w-full text-right text-xs py-2 px-2.5 rounded-lg bg-sky-500/15 border border-sky-400/30 text-sky-200 hover:bg-sky-500/25 transition cursor-pointer mb-1 shadow-sm"
                    >
                      <div className="flex items-center gap-2">
                        <BookOpen className="size-3.5 text-sky-300 shrink-0" />
                        <span className="font-bold">دروس المخطط غير المسكنة</span>
                      </div>
                      <span className="font-mono text-[0.62rem] font-black text-sky-200 bg-sky-500/30 px-1.5 py-0.5 rounded-full">
                        {totalUnslottedThisWeek} ⚡
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        setWeeklyStudyDrawerOpen(true);
                      }}
                      className="flex items-center gap-2 w-full text-right text-xs py-2 px-2.5 rounded-lg text-zinc-300 hover:text-white hover:bg-white/5 transition cursor-pointer"
                    >
                      <BookOpen className="size-3.5 text-zinc-400 shrink-0" />
                      <span>دروس مخطط الدراسة لهذا الأسبوع</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      setRoutineModalOpen(true);
                    }}
                    className="flex items-center gap-2 w-full text-right text-xs py-2 px-2.5 rounded-lg text-zinc-200 hover:text-white hover:bg-purple-500/15 transition cursor-pointer"
                  >
                    <Sliders className="size-3.5 text-purple-400 shrink-0" />
                    <span>تخصيص قواعد الروتين ({routineRules.length})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      setExportModalOpen(true);
                    }}
                    className="flex items-center gap-2 w-full text-right text-xs py-2 px-2.5 rounded-lg text-zinc-200 hover:text-white hover:bg-white/10 transition cursor-pointer"
                  >
                    <Calendar className="size-3.5 text-sky-400 shrink-0" />
                    <span>تصدير وطباعة الجدول</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      setIsExpanded(!isExpanded);
                    }}
                    className="flex items-center gap-2 w-full text-right text-xs py-2 px-2.5 rounded-lg text-zinc-200 hover:text-white hover:bg-white/10 transition cursor-pointer"
                  >
                    {isExpanded ? (
                      <Minimize2 className="size-3.5 text-amber-400 shrink-0" />
                    ) : (
                      <Maximize2 className="size-3.5 text-zinc-400 shrink-0" />
                    )}
                    <span>{isExpanded ? "الخروج من ملء الشاشة" : "تكبير الجدول ملء الشاشة"}</span>
                  </button>

                  {previousPlannedWeekKey && (
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        actions.copyRolesAndGoalsFromWeek(currentWeekKey, previousPlannedWeekKey);
                        toast.success("تم استيراد الأدوار والأهداف من أسبوعك السابق بنجاح! ✓");
                      }}
                      className="flex items-center gap-2 w-full text-right text-xs py-2 px-2.5 rounded-lg text-purple-200 hover:text-white hover:bg-purple-500/15 transition cursor-pointer"
                    >
                      <Copy className="size-3.5 text-purple-400 shrink-0" />
                      <span>نسخ الأدوار والأهداف من الأسبوع السابق</span>
                    </button>
                  )}

                  <div className="my-1 border-t border-white/10" />

                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      setClearConfirmOpen(true);
                    }}
                    className="flex items-center gap-2 w-full text-right text-xs py-2 px-2.5 rounded-lg text-rose-300 hover:text-rose-200 hover:bg-rose-500/15 transition cursor-pointer font-bold"
                  >
                    <Trash2 className="size-3.5 text-rose-400 shrink-0" />
                    <span>مسح أوقات هذا الأسبوع</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right: Date Range Navigator (RTL: > Previous / < Next matching table Sat -> Fri direction) */}
        <div className="flex items-center justify-between sm:justify-end gap-3 order-1 sm:order-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={prevWeek}
            className="size-8 rounded-lg border border-white/10 hover:bg-white/10"
            title="الأسبوع السابق"
          >
            <ChevronRight className="size-4 text-zinc-200" />
          </Button>

          <div className="text-center sm:text-right">
            <span className="text-base sm:text-lg font-black text-zinc-50" dir="rtl">
              {weekRangeLabel}
            </span>
          </div>

          <Button
            variant="ghost"
            size="icon"
            onClick={nextWeek}
            className="size-8 rounded-lg border border-white/10 hover:bg-white/10"
            title="الأسبوع التالي"
          >
            <ChevronLeft className="size-4 text-zinc-200" />
          </Button>
        </div>
      </div>

      {/* Overdue Tasks Action Center Banner (Shown when uncompleted tasks exist in past dates/hours) */}
      {overdueSlots.length > 0 && (
        <div className="print:hidden rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-500/15 via-rose-500/10 to-purple-500/10 p-3 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-lg shadow-amber-950/20 animate-in fade-in slide-in-from-top duration-300">
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-9 rounded-xl bg-amber-500/20 border border-amber-500/40 grid place-items-center text-amber-300 shrink-0">
              <Clock className="size-4.5 animate-pulse text-amber-400" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs sm:text-sm font-black text-amber-200">
                  لديك {overdueSlots.length} مهمة فائتة تحتاج قرارك ⏳
                </span>
                <span className="text-[0.62rem] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  محطة التعلم والترحيل
                </span>
              </div>
              <p className="text-[0.68rem] text-zinc-400 mt-0.5 leading-relaxed">
                لا تجلد ذاتك! يمكنك ترحيلها إلى اليوم بلمسة واحدة، أو تشخيص سبب عدم الإنجاز للتعلم منه وتصحيحه، أو إسقاطها بوعي.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto shrink-0 justify-end">
            <Button
              size="sm"
              onClick={handleBatchRescheduleOverdue}
              className="h-8 text-xs font-bold bg-amber-500 hover:bg-amber-400 text-black gap-1.5 shadow-md shadow-amber-950/40"
            >
              <Zap className="size-3.5 fill-black" />
              <span>ترحيل الكل إلى اليوم ({today()})</span>
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setOverdueReviewModalOpen(true)}
              className="h-8 text-xs font-bold border-amber-500/40 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20 gap-1.5"
            >
              <Eye className="size-3.5" />
              <span>مراجعة وتشخيص ({overdueSlots.length})</span>
            </Button>
          </div>
        </div>
      )}

      {/* Printable Header Banner (Only visible in Print Mode) */}
      <div className="hidden print:flex items-center justify-between border border-white/15 pb-3 mb-4 text-right bg-[#13111c] p-3 rounded-2xl shadow-sm">
        <div className="flex items-center gap-3">
          <BrainMark className="size-10 shadow-none" iconClassName="size-6" />
          <div className="flex flex-col">
            <span className="text-sm font-black text-white tracking-wide">Brain Zenith | برين زينيث</span>
            <span className="text-[0.65rem] text-purple-300 font-medium">منظومة إدارة الشغف وتوازن الحياة</span>
          </div>
        </div>

        <div className="flex flex-col items-end">
          <h1 className="text-base font-black text-white">الجدول الأسبوعي المخصص</h1>
          <span className="text-xs font-bold text-amber-300 mt-0.5" dir="rtl">
            {weekRangeLabel}
          </span>
        </div>
      </div>

      {/* Mobile Day Selector & View Mode Switcher (Visible only on mobile/tablet) */}
      <div className="lg:hidden flex flex-col gap-2.5 print:hidden">
        {/* Toggle between Agenda and Full Week */}
        <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0d0d14] p-1">
          <button
            type="button"
            onClick={() => setMobileViewMode("agenda")}
            className={cn(
              "flex-1 py-1.5 text-xs font-bold rounded-lg transition",
              mobileViewMode === "agenda"
                ? "bg-purple-600 text-white shadow-md shadow-purple-900/40"
                : "text-zinc-400 hover:text-white"
            )}
          >
            📋 عرض اليوم (أجندة مريحة)
          </button>
          <button
            type="button"
            onClick={() => setMobileViewMode("grid")}
            className={cn(
              "flex-1 py-1.5 text-xs font-bold rounded-lg transition",
              mobileViewMode === "grid"
                ? "bg-purple-600 text-white shadow-md shadow-purple-900/40"
                : "text-zinc-400 hover:text-white"
            )}
          >
            📅 جدول الأسبوع كاملاً
          </button>
        </div>

        {/* 7 Days Horizontal Scroll Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto thin-scrollbar pb-1">
          {weekDays.map((wd, idx) => {
            const isSelected = idx === mobileActiveDayIdx;
            const energy = weekData.energyLevels?.[wd.dateStr] || 0;
            return (
              <button
                key={wd.dateStr}
                type="button"
                onClick={() => {
                  setMobileActiveDayIdx(idx);
                  setMobileViewMode("agenda");
                }}
                className={cn(
                  "flex flex-col items-center min-w-[70px] flex-1 py-2 px-1.5 rounded-xl border transition shrink-0",
                  isSelected && wd.isToday
                    ? "border-amber-400 bg-gradient-to-b from-amber-500/30 to-purple-950/50 text-amber-200 shadow-lg shadow-amber-950/40 ring-2 ring-amber-400/60"
                    : isSelected
                    ? "border-purple-400/60 bg-purple-950/40 text-purple-200 shadow-md shadow-purple-950/40 ring-1 ring-purple-400/40"
                    : wd.isToday
                    ? "border-amber-400/60 bg-gradient-to-b from-amber-500/20 to-amber-500/5 text-amber-200 ring-1 ring-amber-400/30 shadow-sm"
                    : "border-white/5 bg-white/[0.02] text-zinc-400 hover:border-white/10"
                )}
              >
                <span className="text-[0.68rem] font-bold">{wd.name}</span>
                <span className="font-mono text-[0.62rem] font-feature-latin font-bold">{wd.dayNum}</span>
                {wd.isToday && (
                  <span className="text-[0.5rem] font-black text-amber-300 bg-amber-500/20 px-1 rounded mt-0.5">
                    اليوم
                  </span>
                )}
                {energy > 0 && !wd.isToday && (
                  <span className="text-[0.52rem] font-mono text-zinc-500 mt-0.5">
                    ⚡ {energy}/10
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mobile Daily Agenda Timeline View (Visible when mobileViewMode is agenda) */}
      <div className={cn("flex flex-col gap-3 lg:hidden print:hidden", mobileViewMode !== "agenda" && "hidden")}>
        {(() => {
          const activeDay = weekDays[mobileActiveDayIdx] || weekDays[0];
          const activeDateStr = activeDay.dateStr;
          const energy = weekData.energyLevels?.[activeDateStr] || 0;

          return (
            <div className="flex flex-col gap-2.5">
              {/* Active Day Header Bar */}
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0d0d14] p-3 shadow-sm">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-black text-white">{activeDay.name}</span>
                  <span className="font-mono text-xs text-zinc-400 font-feature-latin">
                    {activeDay.dayNum} {ARABIC_MONTHS[activeDay.monthNum - 1]}
                  </span>
                  {activeDay.isToday && (
                    <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[0.6rem] font-black text-amber-300">
                      اليوم
                    </span>
                  )}
                  {unslottedLessonsByDate.get(activeDateStr)?.length ? (
                    <button
                      type="button"
                      onClick={() => setStudySchedulerDay(activeDateStr)}
                      className="flex items-center gap-1 rounded-full bg-sky-500/20 border border-sky-400/50 px-2 py-0.5 text-[0.6rem] font-bold text-sky-200"
                    >
                      <span>📚</span>
                      <span>{unslottedLessonsByDate.get(activeDateStr)!.length} بالمخطط</span>
                      <span className="underline">جدول ⚡</span>
                    </button>
                  ) : null}
                </div>

                {/* Energy Stepper on Mobile */}
                <div className="flex items-center gap-1.5">
                  <span className="text-[0.65rem] text-zinc-400 font-bold">طاقة اليوم:</span>
                  <button
                    type="button"
                    onClick={() => handleEnergyDelta(activeDateStr, -1)}
                    className="size-6 grid place-items-center rounded-lg border border-white/10 bg-white/5 text-zinc-300 text-xs font-bold"
                  >
                    -
                  </button>
                  <span className="min-w-6 text-center font-mono font-bold text-xs text-purple-300">
                    {energy}/10
                  </span>
                  <button
                    type="button"
                    onClick={() => handleEnergyDelta(activeDateStr, 1)}
                    className="size-6 grid place-items-center rounded-lg border border-white/10 bg-white/5 text-zinc-300 text-xs font-bold"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Vertical Hours Timeline */}
              <div className="flex flex-col gap-2">
                {/* Mobile Early Hours Toggle Banner */}
                <button
                  type="button"
                  onClick={toggleEarlyHours}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-indigo-500/20 bg-indigo-950/20 text-right text-xs transition cursor-pointer hover:bg-indigo-950/30"
                >
                  <div className="flex items-center gap-1.5">
                    <span>🌙</span>
                    <span className="font-bold text-indigo-200">ساعات الصباح الباكر والنوم (12 ص - 7 ص)</span>
                    {earlyHoursSlotCount > 0 && (
                      <span className="text-[0.6rem] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 px-1.5 py-0.2 rounded-full font-mono">
                        {earlyHoursSlotCount} مهام
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1 text-[0.65rem] text-indigo-300 font-bold">
                    <span>{showEarlyHours ? "طي الساعات" : "توسيع 24 س"}</span>
                    <ChevronDown className={cn("size-3 transition-transform", showEarlyHours && "rotate-180")} />
                  </div>
                </button>

                {visibleHours.map((hour) => {
                  const slots = getSlotsAt(activeDateStr, hour);
                  const spannedContinuations = getSpannedSlotContinuation(activeDateStr, hour);
                  const isCurrentHourCell = activeDay.isToday && hour === currentHour;

                  return (
                    <div
                      key={`mob-hour-${hour}`}
                      className={cn(
                        "flex items-start gap-2.5 p-2 rounded-xl border transition relative",
                        slots.length > 0 || spannedContinuations.length > 0
                          ? "border-white/10 bg-[#0e0d16]"
                          : "border-white/5 bg-white/[0.01]",
                        isCurrentHourCell && "border-amber-400/60 bg-amber-500/[0.08] ring-1 ring-amber-400/40 shadow-[0_0_15px_rgba(245,158,11,0.08)]"
                      )}
                    >
                      {/* Hour badge */}
                      <div className="w-16 shrink-0 pt-1 text-center flex flex-col items-center">
                        <span className={cn(
                          "font-mono text-xs font-bold",
                          isCurrentHourCell ? "text-amber-300 font-black" : "text-zinc-400"
                        )}>
                          {formatHour(hour)}
                        </span>
                        {isCurrentHourCell && (
                          <span className="text-[0.52rem] font-black text-amber-300 bg-amber-400/20 px-1 rounded mt-0.5 animate-pulse">
                            الآن ●
                          </span>
                        )}
                      </div>

                      {/* Slots content */}
                      <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                        {/* Multi-hour Spanned Continuations */}
                        {spannedContinuations.map((slot) => {
                          const colorStyle = COLOR_CLASSES[slot.color || "violet"] || COLOR_CLASSES.violet;
                          const isFromYesterday = Boolean((slot as any)._isFromYesterday);
                          const sourceDate = (slot as any)._sourceDate || activeDateStr;
                          const parsed = parseTimeLabelTo24(slot.timeLabel, slot.hour);
                          const endStr = slot.endTime || parsed.end;
                          const formattedEnd = endStr
                            ? formatTimeToArabic(endStr)
                            : slot.endHour !== undefined
                            ? formatHourArabic(slot.endHour)
                            : undefined;
                          return (
                            <div
                              key={`mob-cont-${slot.id}-${hour}`}
                              onClick={(e) => openEditSlotDialog(sourceDate, slot.hour, slot, e)}
                              className={cn(
                                "flex items-center justify-between gap-1.5 rounded-lg border border-dashed p-1.5 text-xs transition shadow-sm cursor-pointer opacity-85 hover:opacity-100",
                                colorStyle.bg,
                                colorStyle.border,
                                colorStyle.text
                              )}
                              title={`امتداد لمهمة: ${slot.title} (بدأت ${isFromYesterday ? "بالأمس " : ""}${formatHourArabic(slot.hour)})`}
                            >
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="text-[0.55rem] font-bold text-amber-300 bg-amber-500/20 px-1.5 py-0.2 rounded shrink-0">
                                  {isFromYesterday ? "↳ مستمر من الأمس" : "↳ مستمر"}
                                </span>
                                <span className="truncate font-semibold text-xs">{slot.title}</span>
                              </div>
                              {formattedEnd && (
                                <span className="text-[0.55rem] font-mono opacity-70 shrink-0">
                                  حتى {formattedEnd}
                                </span>
                              )}
                            </div>
                          );
                        })}

                        {/* Starting Slots: Consolidated Cluster if multiple slots in same hour, else normal */}
                        {slots.length > 1 ? (
                          <div className="flex flex-col gap-1.5 rounded-xl border border-purple-500/25 bg-[#12101f] p-2 shadow-sm">
                            <div className="flex items-center justify-between text-xs px-1 border-b border-white/5 pb-1">
                              <span className="font-bold text-purple-300 flex items-center gap-1.5">
                                <Layers className="size-3 text-purple-400" />
                                <span>حزمة مهام الساعة ({slots.length})</span>
                              </span>
                              <span className="text-[0.62rem] text-zinc-400 font-mono">
                                {slots.filter((s) => s.completed).length}/{slots.length} مكتمل
                              </span>
                            </div>
                            <div className="flex flex-col gap-1">
                              {slots.map((slot) => {
                                const colorStyle = COLOR_CLASSES[slot.color || "violet"] || COLOR_CLASSES.violet;
                                const isFixed = slot.type === "work" || slot.type === "routine";
                                return (
                                  <div
                                    key={slot.id}
                                    onClick={(e) => openEditSlotDialog(activeDateStr, hour, slot, e)}
                                    className={cn(
                                      "flex items-center justify-between gap-2 p-1.5 rounded-lg border text-xs transition cursor-pointer",
                                      slot.completed
                                        ? "bg-black/30 border-white/5 opacity-50 line-through text-zinc-500"
                                        : `${colorStyle.bg} ${colorStyle.border}`
                                    )}
                                  >
                                    <div className="flex items-center gap-1.5 min-w-0 flex-1">
                                      <span className={cn("size-2 rounded-full shrink-0", colorStyle.text.replace("text-", "bg-"))} />
                                      <span className={cn("font-bold text-xs truncate", slot.completed && "line-through text-zinc-500")}>
                                        {slot.title}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                                      {!isFixed && (
                                        <button
                                          type="button"
                                          onClick={(e) => handleToggleSlotCompleted(activeDateStr, hour, slot.id, e)}
                                          className={cn(
                                            "size-5 shrink-0 rounded-md grid place-items-center border transition",
                                            slot.completed
                                              ? "bg-emerald-500 border-emerald-400 text-white"
                                              : "border-white/20 text-transparent hover:border-white/50"
                                          )}
                                        >
                                          <Check className="size-3 stroke-[3]" />
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ) : (
                          slots.map((slot) => {
                            const colorStyle = COLOR_CLASSES[slot.color || "violet"] || COLOR_CLASSES.violet;
                            const isFixed = slot.type === "work" || slot.type === "routine";
                            const isOverdue = !isFixed && isSlotOverdue(activeDateStr, hour, slot);
                            const hasMultipleHours = (slot.durationHours && slot.durationHours > 1) || (slot.endHour && slot.endHour > hour + 1);

                            return (
                              <div
                                key={slot.id}
                                onClick={(e) => openEditSlotDialog(activeDateStr, hour, slot, e)}
                                className={cn(
                                  "flex items-center justify-between gap-2 rounded-lg border p-2 text-xs transition shadow-sm cursor-pointer",
                                  colorStyle.bg,
                                  colorStyle.border,
                                  !isFixed && slot.completed && "opacity-50 line-through bg-black/40",
                                  slot.dropped && "opacity-40 line-through bg-zinc-900/60 border-zinc-700/30",
                                  isOverdue && "border-amber-500/50 bg-amber-500/10 ring-1 ring-amber-500/20",
                                  hasMultipleHours && "border-r-2"
                                )}
                              >
                                <div className="flex flex-col min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className={cn(
                                      "font-bold text-xs leading-snug line-clamp-2 break-words",
                                      (!isFixed && slot.completed) || slot.dropped ? "text-zinc-400 line-through" : colorStyle.text
                                    )}>
                                      {slot.title}
                                    </span>
                                    {hasMultipleHours && (
                                      <span
                                        className="text-[0.55rem] font-bold px-1.5 py-0.2 rounded bg-white/10 text-white/90 border border-white/15 shrink-0"
                                        title={`تمتد لـ ${slot.durationHours || 2} ساعات`}
                                      >
                                        ⏱️ {slot.durationHours || 2}س
                                      </span>
                                    )}
                                    {isOverdue && (
                                      <span className="text-[0.55rem] font-bold px-1.5 py-0.2 rounded bg-amber-500/25 text-amber-300 border border-amber-500/40">
                                        ⏳ فائتة
                                      </span>
                                    )}
                                    {slot.rescheduledCount && slot.rescheduledCount > 1 && (
                                      <span
                                        className="text-[0.55rem] font-bold px-1.5 py-0.2 rounded bg-fuchsia-500/20 text-fuchsia-200 border border-fuchsia-500/35 shrink-0"
                                        title={`تُجدول للمرة رقم ${slot.rescheduledCount} بعد فواتها سابقاً`}
                                      >
                                        للمرة {slot.rescheduledCount}
                                      </span>
                                    )}
                                    {slot.missedReason && OVERDUE_REASONS[slot.missedReason] && (
                                      <span className="text-[0.55rem] font-bold px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                                        {OVERDUE_REASONS[slot.missedReason].icon} {OVERDUE_REASONS[slot.missedReason].shortLabel}
                                      </span>
                                    )}
                                    {slot.dropped && (
                                      <span className="text-[0.55rem] font-bold px-1.5 py-0.2 rounded bg-zinc-700/40 text-zinc-400 border border-white/10">
                                        🍂 مسقطة بوعي
                                      </span>
                                    )}
                                  </div>
                                  {slot.timeLabel && (
                                    <span className="text-[0.6rem] font-mono text-zinc-300 mt-0.5">
                                      🕒 {slot.timeLabel}
                                    </span>
                                  )}
                                </div>

                                {isFixed ? (
                                  <span className="p-1 rounded text-zinc-400" title="دوام أو روتين ثابت">
                                    {slot.type === "work" ? <Briefcase className="size-3.5" /> : <RotateCcw className="size-3.5" />}
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={(e) => handleToggleSlotCompleted(activeDateStr, hour, slot.id, e)}
                                    className={cn(
                                      "size-6 shrink-0 rounded-md grid place-items-center border transition",
                                      slot.completed
                                        ? "bg-emerald-500 border-emerald-400 text-white"
                                        : "border-white/20 text-transparent hover:border-white/50"
                                    )}
                                  >
                                    <Check className="size-3.5 stroke-[3]" />
                                  </button>
                                )}
                              </div>
                            );
                          })
                        )}

                        {/* Add Task Button for this hour */}
                        <button
                          type="button"
                          onClick={() => openNewSlotDialog(activeDateStr, hour)}
                          className={cn(
                            "flex items-center justify-center gap-1 py-1 rounded border border-dashed text-[0.68rem] transition",
                            slots.length === 0 && spannedContinuations.length === 0
                              ? "border-white/10 text-zinc-500 hover:border-white/20 hover:text-zinc-300"
                              : "border-purple-400/20 text-purple-300 hover:bg-purple-500/10"
                          )}
                        >
                          <Plus className="size-3" />
                          <span>{slots.length === 0 && spannedContinuations.length === 0 ? "إضافة نشاط" : "+ مهمة أخرى"}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}
      </div>

      {/* 2. Main Schedule Layout: Table + Roles Sidebar */}
      <div
        className={cn(
          "schedule-main-layout grid grid-cols-1 gap-4 items-start print:block print:w-full print:m-0 print:p-0",
          isExpanded || !showRolesSidebar ? "grid-cols-1 w-full" : "lg:grid-cols-12"
        )}
      >
        {/* Right Area: Roles & Weekly Goals Sidebar (Hidden in print, expanded mode, or when collapsed) */}
        {showRolesSidebar && !isExpanded && (
          <div
            className="lg:col-span-4 xl:col-span-3 flex flex-col gap-3.5 print:hidden animate-in fade-in slide-in-from-right-4 duration-300"
          >
            {/* Card: الأدوار والأهداف الأسبوعية */}
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d0d14]/90 shadow-2xl backdrop-blur-md">
              {/* Sidebar Header with Collapse Button */}
              <div className="border-b border-white/10 bg-purple-950/40 p-3 flex items-center justify-between gap-2">
                <div className="flex flex-col text-right min-w-0">
                  <span className="text-xs font-black tracking-wide text-purple-200">
                    الأدوار والأهداف الأسبوعية
                  </span>
                  <span className="text-[0.6rem] text-purple-300/70 mt-0.5 truncate">
                    (اسحب أي هدف وأفلته في الجدول مباشرة)
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={toggleRolesSidebar}
                    className="p-1.5 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-purple-200 text-[0.65rem] font-bold flex items-center gap-1 transition shrink-0 cursor-pointer"
                    title="إخفاء شريط الأدوار لتوسيع الجدول"
                  >
                    <EyeOff className="size-3 text-purple-300" />
                    <span>إخفاء</span>
                  </button>
                </div>
              </div>

            {/* Quick Fix / Import Banner for Legacy Dummy Roles */}
            {hasLegacyDummyRoles && previousPlannedWeekKey && (
              <div className="m-2 p-2.5 rounded-xl bg-gradient-to-r from-amber-500/15 to-purple-500/15 border border-amber-400/30 flex flex-col gap-2">
                <div className="flex items-center gap-1.5 text-amber-300 font-bold text-xs">
                  <Sparkles className="size-3.5 shrink-0" />
                  <span>استيراد أهدافك وأدوارك الحقيقية؟</span>
                </div>
                <p className="text-[0.65rem] text-zinc-300 leading-relaxed">
                  يحتوي هذا الأسبوع على الأدوار التجريبية القديمة. يمكنك بلمسة واحدة استبدالها بالأدوار والأهداف الحقيقية التي خططتها في أسبوعك السابق.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    actions.copyRolesAndGoalsFromWeek(currentWeekKey, previousPlannedWeekKey);
                    toast.success("تم استيراد أدوارك الحقيقية بنجاح! 🚀");
                  }}
                  className="self-start text-[0.68rem] font-black bg-amber-400 hover:bg-amber-300 text-black px-3 py-1.5 rounded-lg transition shadow-md shadow-amber-950/40 cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="size-3.5 stroke-[3]" />
                  <span>استيراد أدواري من الأسبوع السابق</span>
                </button>
              </div>
            )}

            {/* Subheader: مستوى الجهد/الطاقة المستهلكة (1-10) */}
            <div className="border-b border-white/10 bg-violet-950/20 py-1.5 px-3 text-center">
              <span className="text-[0.68rem] font-bold text-zinc-300">
                مستوى الجهد/الطاقة المستهلكة (1-10)
              </span>
            </div>

            <div className="flex flex-col divide-y divide-white/5 p-1">
              {/* SECTION 1: دورك تجاه نفسك */}
              <div className="flex flex-col">
                <div className="bg-[#2d1b3e] px-3 py-1.5 text-[0.72rem] font-black text-purple-300 flex items-center justify-between">
                  <span>دورك تجاه نفسك</span>
                  <span className="text-[0.6rem] text-purple-300/70 font-normal">علّم على ما خُطط</span>
                </div>
                <div className="flex flex-col gap-1.5 p-2.5">
                  {[
                    { key: "spiritual" as SelfGoalCategory, label: "روحانياً (Spiritual)", type: "prayer" as const, defaultColor: "emerald" },
                    { key: "physical" as SelfGoalCategory, label: "جسدياً (Physical)", type: "personal" as const, defaultColor: "amber" },
                    { key: "mental" as SelfGoalCategory, label: "ذهنياً (Mental)", type: "study" as const, defaultColor: "violet" },
                    { key: "psychological" as SelfGoalCategory, label: "نفسياً (Psychological)", type: "personal" as const, defaultColor: "rose" },
                    { key: "social" as SelfGoalCategory, label: "اجتماعياً/عاطفياً (Social/Emotional)", type: "personal" as const, defaultColor: "sky" },
                  ].map((item) => {
                    const goalVal = (weekData.selfGoals?.[item.key] as string) || "";
                    const titleForDrag = goalVal.trim() ? goalVal.trim() : item.label;
                    const isPlanned = !!weekData.selfGoals?.planned?.[item.key];

                    return (
                      <div
                        key={item.key}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData(
                            "application/json",
                            JSON.stringify({ title: titleForDrag, type: item.type, color: item.defaultColor })
                          );
                        }}
                        className={cn(
                          "flex flex-col gap-1 rounded-xl p-2 transition cursor-grab active:cursor-grabbing border",
                          isPlanned
                            ? "border-emerald-500/40 bg-emerald-950/20 shadow-sm shadow-emerald-950/20"
                            : "border-transparent hover:border-white/10 hover:bg-white/[0.02]"
                        )}
                      >
                        <div className="flex items-center justify-between text-[0.68rem] font-bold text-zinc-300">
                          <div className="flex items-center gap-1.5 min-w-0">
                            {/* Planning Checkbox */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                actions.toggleSelfRolePlanned(currentWeekKey, item.key);
                              }}
                              className={cn(
                                "size-4 shrink-0 rounded flex items-center justify-center transition border",
                                isPlanned
                                  ? "bg-emerald-500 border-emerald-400 text-black shadow-[0_0_8px_rgba(16,185,129,0.5)]"
                                  : "border-white/20 bg-black/40 hover:border-purple-400"
                              )}
                              title={isPlanned ? "تم تخطيط هذا الجانب (اضغط للإلغاء)" : "علّم بأنه تم تخطيطه وجدولته"}
                            >
                              {isPlanned && <Check className="size-3 stroke-[3]" />}
                            </button>
                            <GripVertical className="size-3 text-zinc-600 shrink-0" />
                            <span className={cn("truncate", isPlanned && "text-emerald-200")}>
                              {item.label}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {isPlanned && (
                              <span className="text-[0.55rem] font-bold text-emerald-300 bg-emerald-500/20 px-1.5 py-0.2 rounded border border-emerald-500/30">
                                مخطّط ✔️
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                handleScheduleRoleDirectly(item.label, goalVal, item.type, item.defaultColor)
                              }
                              className="text-[0.62rem] text-purple-400 hover:text-purple-200 flex items-center gap-0.5"
                              title="جدولة وقت لهذا الدور في الجدول"
                            >
                              <CalendarClock className="size-2.5" />
                              <span>جدول</span>
                            </button>
                          </div>
                        </div>

                        <Input
                          placeholder="الهدف..."
                          value={goalVal}
                          onChange={(e) =>
                            actions.updateSelfGoal(
                              currentWeekKey,
                              item.key,
                              e.target.value
                            )
                          }
                          className={cn(
                            "h-7 text-xs bg-black/40 border-white/10 focus:border-purple-400/50",
                            isPlanned && "border-emerald-500/30 text-emerald-100"
                          )}
                        />

                        {/* Duration & Frequency for Smart Scheduler */}
                        <div className="grid grid-cols-2 gap-1.5 mt-0.5">
                          <Select
                            value={String(weekData.selfGoals?.durations?.[item.key] || 0)}
                            onValueChange={(val) => {
                              if (val !== null) {
                                actions.updateSelfGoalMeta(
                                  currentWeekKey,
                                  item.key,
                                  Number(val),
                                  undefined
                                );
                              }
                            }}
                          >
                            <SelectTrigger
                              size="sm"
                              aria-label="المدة للجدولة الذكية"
                              className="h-6 w-full min-w-0 rounded-md border-white/10 bg-black/40 px-1.5 text-[0.62rem] text-zinc-300 hover:bg-white/[0.04]"
                            >
                              <SelectValue className="truncate">
                                {({
                                  "0": "اختر مدة...",
                                  "15": "15 د",
                                  "30": "30 د",
                                  "45": "45 د",
                                  "60": "ساعة",
                                  "90": "1.5 س",
                                  "120": "ساعتين",
                                } as Record<string, string>)[
                                  String(weekData.selfGoals?.durations?.[item.key] || 0)
                                ] || "اختر مدة..."}
                              </SelectValue>
                            </SelectTrigger>
                            <SelectContent dir="rtl" className="bg-[#14131f] border-white/10 text-zinc-200">
                              <SelectItem value="0" className="text-xs">بدون مدة تلقائية</SelectItem>
                              <SelectItem value="15" className="text-xs">15 دقيقة</SelectItem>
                              <SelectItem value="30" className="text-xs">30 دقيقة</SelectItem>
                              <SelectItem value="45" className="text-xs">45 دقيقة</SelectItem>
                              <SelectItem value="60" className="text-xs">ساعة (60 د)</SelectItem>
                              <SelectItem value="90" className="text-xs">ساعة ونصف</SelectItem>
                              <SelectItem value="120" className="text-xs">ساعتين</SelectItem>
                            </SelectContent>
                          </Select>

                          <Select
                            value={String(weekData.selfGoals?.weeklyCounts?.[item.key] || 3)}
                            onValueChange={(val) => {
                              if (val !== null) {
                                actions.updateSelfGoalMeta(
                                  currentWeekKey,
                                  item.key,
                                  undefined,
                                  Number(val)
                                );
                              }
                            }}
                          >
                            <SelectTrigger
                              size="sm"
                              aria-label="عدد المرات أسبوعياً"
                              className="h-6 w-full min-w-0 rounded-md border-purple-500/25 bg-purple-500/10 px-1.5 text-[0.62rem] text-purple-200 hover:bg-purple-500/20"
                            >
                              <SelectValue className="truncate">
                                {({
                                  "1": "مرة / أسبوع",
                                  "2": "مرتين / أسبوع",
                                  "3": "3 مرات / أسبوع",
                                  "4": "4 مرات / أسبوع",
                                  "5": "5 مرات / أسبوع",
                                  "6": "6 مرات / أسبوع",
                                  "7": "يومياً (7)",
                                } as Record<string, string>)[
                                  String(weekData.selfGoals?.weeklyCounts?.[item.key] || 3)
                                ] || "3 مرات / أسبوع"}
                              </SelectValue>
                            </SelectTrigger>
                            <SelectContent dir="rtl" className="bg-[#14131f] border-white/10 text-zinc-200">
                              <SelectItem value="1" className="text-xs">مرة / أسبوع</SelectItem>
                              <SelectItem value="2" className="text-xs">مرتين / أسبوع</SelectItem>
                              <SelectItem value="3" className="text-xs">3 مرات / أسبوع</SelectItem>
                              <SelectItem value="4" className="text-xs">4 مرات / أسبوع</SelectItem>
                              <SelectItem value="5" className="text-xs">5 مرات / أسبوع</SelectItem>
                              <SelectItem value="6" className="text-xs">6 مرات / أسبوع</SelectItem>
                              <SelectItem value="7" className="text-xs">يومياً (7)</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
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
                        color: "fuchsia",
                      })
                    }
                    className="print:hidden text-[0.65rem] font-bold text-fuchsia-300 hover:text-white"
                  >
                    + إضافة دور
                  </button>
                </div>

                <div className="flex flex-col gap-2 p-2.5">
                  {weekData.passionRoles?.map((r) => {
                    const rColor = r.color || "fuchsia";
                    const colorMeta = ROLE_COLOR_PALETTE.find((c) => c.key === rColor) || ROLE_COLOR_PALETTE[0];
                    const isCompound = !!(r.hasSubRoles && r.subRoles && r.subRoles.length > 0);
                    const plannedSubCount = r.subRoles?.filter((sr) => sr.planned).length || 0;
                    const totalSubCount = r.subRoles?.length || 0;
                    const schedHours = roleScheduledHoursMap.get(r.id) || 0;
                    const hasTarget = typeof r.targetHours === "number" && r.targetHours > 0;
                    const isHoursComplete = hasTarget && schedHours >= (r.targetHours as number);
                    const isAllPlanned = isCompound
                      ? ((totalSubCount > 0 && plannedSubCount === totalSubCount) || isHoursComplete)
                      : (!!r.planned || isHoursComplete);

                    if (isCompound) {
                      return (
                        <div
                          key={r.id}
                          className={cn(
                            "relative flex flex-col gap-1.5 rounded-xl p-2.5 transition border",
                            isAllPlanned
                              ? "border-emerald-500/40 bg-emerald-950/20 shadow-sm shadow-emerald-950/20"
                              : "border-fuchsia-500/20 bg-fuchsia-950/10 hover:border-fuchsia-500/30"
                          )}
                        >
                          {/* Header of compound role */}
                          <div className="flex items-center justify-between text-[0.68rem]">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className={cn("size-2.5 rounded-full shrink-0 shadow-sm", colorMeta.bg)} />
                              <span className={cn("font-black truncate", colorMeta.text)}>
                                {r.roleName}
                              </span>
                              <span className="text-[0.58rem] font-bold text-zinc-400 bg-white/5 px-1.5 py-0.5 rounded-full font-mono">
                                {plannedSubCount}/{totalSubCount} مخطط
                              </span>
                              {isHoursComplete && (
                                <span className="text-[0.55rem] font-bold text-emerald-300 bg-emerald-500/20 px-1.5 py-0.2 rounded border border-emerald-500/30">
                                  مخطط بالكامل ✔️
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1 print:hidden shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  setRoleModalOpen({
                                    roleId: r.id,
                                    category: "passion",
                                    roleName: r.roleName,
                                    goal: r.goal,
                                    color: rColor,
                                    hasSubRoles: true,
                                    subRoles: r.subRoles ? [...r.subRoles] : [],
                                    linkedType: r.linkedType,
                                    linkedId: r.linkedId,
                                    linkedTitle: r.linkedTitle,
                                    targetHours: r.targetHours,
                                    weeklyCount: r.weeklyCount,
                                  })
                                }
                                className="text-zinc-500 hover:text-purple-300 p-0.5 rounded transition"
                                title="تعديل الدور وأدواره الفرعية"
                              >
                                <Edit3 className="size-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => actions.deleteWeeklyRole(currentWeekKey, "passion", r.id)}
                                className="text-zinc-500 hover:text-rose-400 p-0.5 rounded transition"
                                title="حذف هذا الدور"
                              >
                                <X className="size-3" />
                              </button>
                            </div>
                          </div>

                          {/* Target hours progress bar if specified */}
                          {hasTarget && (
                            <button
                              type="button"
                              onClick={() => {
                                const sessions = roleScheduledSessionsMap.get(r.id) || [];
                                const items = roleScheduledItemsMap.get(r.id) || [];
                                setRoleSessionsModal({
                                  roleId: r.id,
                                  roleName: r.roleName,
                                  targetHours: r.targetHours,
                                  scheduledHours: schedHours,
                                  isComplete: isHoursComplete,
                                  sessions,
                                  totalItemsCount: items.length,
                                });
                              }}
                              className="w-full text-right flex flex-col gap-1 px-2 py-1.5 rounded-lg bg-black/30 hover:bg-black/50 border border-white/5 hover:border-amber-500/25 transition cursor-pointer group"
                            >
                              <div className="flex items-center justify-between text-[0.62rem]">
                                <span className="flex items-center gap-1 text-zinc-400 group-hover:text-zinc-300 transition">
                                  <Clock className="size-2.5 text-amber-400" />
                                  <span>الساعات المخططة:</span>
                                  {(roleScheduledSessionsMap.get(r.id)?.length || 0) > 0 && (
                                    <span className="text-[0.55rem] text-zinc-500 font-mono">
                                      ({roleScheduledSessionsMap.get(r.id)!.length} {roleScheduledSessionsMap.get(r.id)!.length === 1 ? "جلسة" : "جلسات"})
                                    </span>
                                  )}
                                </span>
                                <div className="flex items-center gap-1">
                                  <span className={cn(
                                    "font-mono font-bold text-[0.65rem]",
                                    isHoursComplete ? "text-emerald-300" : "text-amber-300"
                                  )}>
                                    {schedHours} / {r.targetHours} س
                                  </span>
                                  <ChevronLeft className="size-2.5 text-zinc-600 group-hover:text-amber-400 transition transform group-hover:-translate-x-0.5" />
                                </div>
                              </div>
                              <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                                <div
                                  className={cn(
                                    "h-full rounded-full transition-all duration-300",
                                    isHoursComplete ? "bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.6)]" : "bg-amber-400 shadow-[0_0_4px_rgba(251,191,36,0.4)]"
                                  )}
                                  style={{
                                    width: `${Math.min(100, Math.round((schedHours / (r.targetHours as number)) * 100))}%`,
                                  }}
                                />
                              </div>
                            </button>
                          )}

                          {/* Overall big goal badge */}
                          {r.goal && (
                            <div className="flex items-center justify-between gap-1.5 px-2 py-1 rounded-lg bg-black/40 border border-white/5 text-[0.65rem] text-zinc-300">
                              <span className="truncate">🎯 {r.goal}</span>
                              {r.linkedType === "course" && r.linkedId && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCourseLessonsModal({
                                      courseId: r.linkedId!,
                                      courseTitle: r.linkedTitle || r.goal,
                                      color: rColor,
                                    })
                                  }
                                  className="shrink-0 text-[0.6rem] font-bold text-sky-300 hover:text-sky-100 flex items-center gap-0.5 bg-sky-500/20 px-1.5 py-0.5 rounded border border-sky-400/30"
                                >
                                  <BookOpen className="size-2.5" />
                                  <span>دروس الكورس</span>
                                </button>
                              )}
                            </div>
                          )}

                          {/* Sub-roles list */}
                          <div className="flex flex-col gap-1.5 pt-1">
                            {r.subRoles?.map((sr) => {
                              const srTitleForDrag = sr.goal?.trim() ? `${sr.title}: ${sr.goal.trim()}` : sr.title;
                              const srPlanned = !!sr.planned;
                              return (
                                <div
                                  key={sr.id}
                                  draggable
                                  onDragStart={(e) => {
                                    e.dataTransfer.setData(
                                      "application/json",
                                      JSON.stringify({
                                        title: srTitleForDrag,
                                        type: "passion",
                                        color: rColor,
                                        linkedId: sr.linkedId,
                                      })
                                    );
                                  }}
                                  className={cn(
                                    "group/sub relative flex items-center justify-between gap-1.5 rounded-lg px-2 py-1.5 transition cursor-grab active:cursor-grabbing border text-xs",
                                    srPlanned
                                      ? "border-emerald-500/30 bg-emerald-950/30 text-emerald-100"
                                      : "border-white/5 bg-black/30 hover:border-white/15 text-zinc-200"
                                  )}
                                >
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        actions.toggleWeeklySubRolePlanned(currentWeekKey, "passion", r.id, sr.id);
                                      }}
                                      className={cn(
                                        "size-3.5 shrink-0 rounded flex items-center justify-center transition border",
                                        srPlanned
                                          ? "bg-emerald-500 border-emerald-400 text-black shadow-[0_0_6px_rgba(16,185,129,0.5)]"
                                          : "border-white/20 bg-black/40 hover:border-fuchsia-400"
                                      )}
                                      title={srPlanned ? "تم تخطيط هذا الهدف الفرعي" : "تحديد كمخطط"}
                                    >
                                      {srPlanned && <Check className="size-2.5 stroke-[3]" />}
                                    </button>
                                    <GripVertical className="size-2.5 text-zinc-600 print:hidden shrink-0" />
                                    <div className="flex flex-col min-w-0">
                                      <span className={cn("font-bold text-[0.68rem] truncate", srPlanned && "line-through text-emerald-300/80")}>
                                        {sr.title}
                                      </span>
                                      {sr.goal && sr.goal !== sr.title && (
                                        <span className="text-[0.6rem] text-zinc-400 truncate">
                                          {sr.goal}
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-1 shrink-0 print:hidden">
                                    {sr.linkedType === "course" && sr.linkedId && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setCourseLessonsModal({
                                            courseId: sr.linkedId!,
                                            courseTitle: sr.linkedTitle || sr.title,
                                            color: rColor,
                                          })
                                        }
                                        className="text-[0.58rem] font-bold text-sky-300 hover:text-white bg-sky-500/15 border border-sky-400/30 px-1 py-0.5 rounded flex items-center gap-0.5"
                                        title="عرض وجدولة دروس هذا الكورس"
                                      >
                                        <BookOpen className="size-2.5" />
                                        <span>دروس</span>
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => handleScheduleRoleDirectly(r.roleName + ": " + sr.title, sr.goal || sr.title, "passion", rColor)}
                                      className="text-[0.6rem] text-fuchsia-400 hover:text-fuchsia-200 flex items-center gap-0.5"
                                      title="جدولة وقت لهذا الهدف الفرعي"
                                    >
                                      <CalendarClock className="size-2.5" />
                                      <span>جدول</span>
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    }

                    const titleForDrag = r.goal?.trim() ? r.goal.trim() : r.roleName;
                    const isPlanned = !!r.planned || isHoursComplete;

                    return (
                      <div
                        key={r.id}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData(
                            "application/json",
                            JSON.stringify({
                              title: titleForDrag,
                              type: "passion",
                              color: rColor,
                              linkedId: r.linkedId,
                            })
                          );
                        }}
                        className={cn(
                          "group relative flex flex-col gap-1.5 rounded-xl p-2 transition cursor-grab active:cursor-grabbing border",
                          isPlanned
                            ? "border-emerald-500/40 bg-emerald-950/20 shadow-sm shadow-emerald-950/20"
                            : "border-white/5 bg-white/[0.01] hover:border-white/10 hover:bg-white/[0.03]"
                        )}
                      >
                        <div className="flex items-center justify-between text-[0.68rem] gap-1">
                          <div className="flex items-center gap-1.5 min-w-0 flex-1">
                            {/* Planning Checkbox */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                actions.toggleWeeklyRolePlanned(currentWeekKey, "passion", r.id);
                              }}
                              className={cn(
                                "size-4 shrink-0 rounded flex items-center justify-center transition border",
                                isPlanned
                                  ? "bg-emerald-500 border-emerald-400 text-black shadow-[0_0_8px_rgba(16,185,129,0.5)]"
                                  : "border-white/20 bg-black/40 hover:border-fuchsia-400"
                              )}
                              title={isPlanned ? "تم تخطيط هذا الدور (اضغط للإلغاء)" : "علّم بأنه تم تخطيطه"}
                            >
                              {isPlanned && <Check className="size-3 stroke-[3]" />}
                            </button>

                            <GripVertical className="size-3 text-zinc-600 print:hidden shrink-0" />
                            {/* Color indicator dot */}
                            <span className={cn("size-2 rounded-full shrink-0 shadow-sm", colorMeta.bg)} />
                            <span className={cn("font-bold text-xs truncate min-w-0 flex-1", colorMeta.text)} title={r.roleName}>
                              {r.roleName}
                            </span>
                          </div>

                          <div className="flex items-center gap-1 print:hidden shrink-0">
                            {isPlanned && (
                              <span className="text-[0.55rem] font-bold text-emerald-300 bg-emerald-500/20 px-1.5 py-0.2 rounded border border-emerald-500/30">
                                {isHoursComplete ? "مخطط بالكامل ✔️" : "مخطّط ✔️"}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => handleScheduleRoleDirectly(r.roleName, r.goal, "passion", rColor)}
                              className="text-[0.62rem] text-fuchsia-400 hover:text-fuchsia-200 flex items-center gap-0.5"
                              title="جدولة وقت لهذا الشغف"
                            >
                              <CalendarClock className="size-2.5" />
                              <span>جدول</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setRoleModalOpen({
                                  roleId: r.id,
                                  category: "passion",
                                  roleName: r.roleName,
                                  goal: r.goal,
                                  color: rColor,
                                  hasSubRoles: r.hasSubRoles,
                                  subRoles: r.subRoles ? [...r.subRoles] : [],
                                  linkedType: r.linkedType,
                                  linkedId: r.linkedId,
                                  linkedTitle: r.linkedTitle,
                                  targetHours: r.targetHours,
                                  weeklyCount: r.weeklyCount,
                                })
                              }
                              className="opacity-0 group-hover:opacity-100 text-zinc-500 hover:text-purple-300 p-0.5 rounded transition"
                              title="تعديل هذا الدور وتغيير لونه"
                            >
                              <Edit3 className="size-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => actions.deleteWeeklyRole(currentWeekKey, "passion", r.id)}
                              className="opacity-0 group-hover:opacity-100 text-zinc-500 hover:text-rose-400 p-0.5 rounded transition"
                              title="حذف هذا الدور"
                            >
                              <X className="size-3" />
                            </button>
                          </div>
                        </div>

                        {/* Target hours progress bar if specified */}
                        {hasTarget && (
                          <button
                            type="button"
                            onClick={() => {
                              const sessions = roleScheduledSessionsMap.get(r.id) || [];
                              const items = roleScheduledItemsMap.get(r.id) || [];
                              setRoleSessionsModal({
                                roleId: r.id,
                                roleName: r.roleName,
                                targetHours: r.targetHours,
                                scheduledHours: schedHours,
                                isComplete: isHoursComplete,
                                sessions,
                                totalItemsCount: items.length,
                              });
                            }}
                            className="w-full text-right flex flex-col gap-1 px-2 py-1.5 rounded-lg bg-black/30 hover:bg-black/50 border border-white/5 hover:border-amber-500/25 transition cursor-pointer group"
                          >
                            <div className="flex items-center justify-between text-[0.62rem]">
                              <span className="flex items-center gap-1 text-zinc-400 group-hover:text-zinc-300 transition">
                                <Clock className="size-2.5 text-amber-400" />
                                <span>الساعات المخططة:</span>
                                {(roleScheduledSessionsMap.get(r.id)?.length || 0) > 0 && (
                                  <span className="text-[0.55rem] text-zinc-500 font-mono">
                                    ({roleScheduledSessionsMap.get(r.id)!.length} {roleScheduledSessionsMap.get(r.id)!.length === 1 ? "جلسة" : "جلسات"})
                                  </span>
                                )}
                              </span>
                              <div className="flex items-center gap-1">
                                <span className={cn(
                                  "font-mono font-bold text-[0.65rem]",
                                  isHoursComplete ? "text-emerald-300" : "text-amber-300"
                                )}>
                                  {schedHours} / {r.targetHours} س
                                </span>
                                <ChevronLeft className="size-2.5 text-zinc-600 group-hover:text-amber-400 transition transform group-hover:-translate-x-0.5" />
                              </div>
                            </div>
                            <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                              <div
                                className={cn(
                                  "h-full rounded-full transition-all duration-300",
                                  isHoursComplete ? "bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.6)]" : "bg-amber-400 shadow-[0_0_4px_rgba(251,191,36,0.4)]"
                                )}
                                style={{
                                  width: `${Math.min(100, Math.round((schedHours / (r.targetHours as number)) * 100))}%`,
                                }}
                              />
                            </div>
                          </button>
                        )}

                        {/* Dedicated course lessons card or goal input */}
                        {r.linkedType === "course" && r.linkedId ? (
                          <button
                            type="button"
                            onClick={() =>
                              setCourseLessonsModal({
                                courseId: r.linkedId!,
                                courseTitle: r.linkedTitle || r.goal,
                                color: rColor,
                              })
                            }
                            className="flex items-center justify-between gap-1.5 w-full px-2.5 py-1.5 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 border border-sky-400/25 transition text-right group/cbtn"
                            title="اضغط لاستعراض دروس الكورس وتسكينها في ساعات الأسبوع"
                          >
                            <div className="flex items-center gap-1.5 min-w-0 flex-1">
                              <BookOpen className="size-3.5 text-sky-400 shrink-0" />
                              <span className="font-bold text-[0.7rem] text-sky-200 truncate">
                                {r.linkedTitle || r.goal || "كورس تعليمي"}
                              </span>
                            </div>
                            <span className="text-[0.58rem] font-bold text-sky-300 bg-sky-500/20 px-2 py-0.5 rounded-full border border-sky-400/30 shrink-0 group-hover/cbtn:bg-sky-500 group-hover/cbtn:text-black group-hover/cbtn:border-sky-400 transition">
                              دروس الكورس ⚡
                            </span>
                          </button>
                        ) : r.linkedType === "problem" && r.linkedTitle ? (
                          <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-black/40 border border-white/5 text-[0.68rem] text-zinc-300">
                            <span className="text-amber-400 shrink-0">🧩</span>
                            <span className="truncate">{r.linkedTitle}</span>
                          </div>
                        ) : r.linkedType === "goal" && r.linkedTitle ? (
                          <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-black/40 border border-white/5 text-[0.68rem] text-zinc-300">
                            <span className="text-purple-400 shrink-0">🎯</span>
                            <span className="truncate">{r.linkedTitle}</span>
                          </div>
                        ) : (
                          <Input
                            placeholder="الهدف..."
                            value={r.goal}
                            onChange={(e) =>
                              actions.updateWeeklyRole(currentWeekKey, "passion", r.id, {
                                goal: e.target.value,
                              })
                            }
                            className={cn(
                              "h-7 text-xs bg-black/40 border-white/10 focus:border-fuchsia-400/50 print:border-zinc-300 print:bg-white print:text-black",
                              isPlanned && "border-emerald-500/30 text-emerald-100"
                            )}
                          />
                        )}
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
                        color: "sky",
                        hasSubRoles: false,
                        subRoles: [],
                        linkedType: "custom",
                      })
                    }
                    className="print:hidden text-[0.65rem] font-bold text-sky-300 hover:text-white"
                  >
                    + إضافة دور
                  </button>
                </div>

                <div className="flex flex-col gap-2 p-2.5">
                  {weekData.otherRoles?.map((r) => {
                    const rColor = r.color || (r.roleName.includes("دان كو") || r.roleName.includes("اقتصاد") ? "teal" : "sky");
                    const colorMeta = ROLE_COLOR_PALETTE.find((c) => c.key === rColor) || ROLE_COLOR_PALETTE[1];
                    const isCompound = !!(r.hasSubRoles && r.subRoles && r.subRoles.length > 0);
                    const plannedSubCount = r.subRoles?.filter((sr) => sr.planned).length || 0;
                    const totalSubCount = r.subRoles?.length || 0;
                    const schedHours = roleScheduledHoursMap.get(r.id) || 0;
                    const hasTarget = typeof r.targetHours === "number" && r.targetHours > 0;
                    const isHoursComplete = hasTarget && schedHours >= (r.targetHours as number);
                    const isAllPlanned = isCompound
                      ? ((totalSubCount > 0 && plannedSubCount === totalSubCount) || isHoursComplete)
                      : (!!r.planned || isHoursComplete);

                    if (isCompound) {
                      return (
                        <div
                          key={r.id}
                          className={cn(
                            "relative flex flex-col gap-1.5 rounded-xl p-2.5 transition border",
                            isAllPlanned
                              ? "border-emerald-500/40 bg-emerald-950/20 shadow-sm shadow-emerald-950/20"
                              : "border-sky-500/20 bg-sky-950/10 hover:border-sky-500/30"
                          )}
                        >
                          {/* Header of compound role */}
                          <div className="flex items-center justify-between text-[0.68rem]">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className={cn("size-2.5 rounded-full shrink-0 shadow-sm", colorMeta.bg)} />
                              <span className={cn("font-black truncate", colorMeta.text)}>
                                {r.roleName}
                              </span>
                              <span className="text-[0.58rem] font-bold text-zinc-400 bg-white/5 px-1.5 py-0.5 rounded-full font-mono">
                                {plannedSubCount}/{totalSubCount} مخطط
                              </span>
                              {isHoursComplete && (
                                <span className="text-[0.55rem] font-bold text-emerald-300 bg-emerald-500/20 px-1.5 py-0.2 rounded border border-emerald-500/30">
                                  مخطط بالكامل ✔️
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1 print:hidden shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  setRoleModalOpen({
                                    roleId: r.id,
                                    category: "other",
                                    roleName: r.roleName,
                                    goal: r.goal,
                                    color: rColor,
                                    hasSubRoles: true,
                                    subRoles: r.subRoles ? [...r.subRoles] : [],
                                    linkedType: r.linkedType,
                                    linkedId: r.linkedId,
                                    linkedTitle: r.linkedTitle,
                                    targetHours: r.targetHours,
                                    weeklyCount: r.weeklyCount,
                                  })
                                }
                                className="text-zinc-500 hover:text-sky-300 p-0.5 rounded transition"
                                title="تعديل الدور وأدواره الفرعية"
                              >
                                <Edit3 className="size-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => actions.deleteWeeklyRole(currentWeekKey, "other", r.id)}
                                className="text-zinc-500 hover:text-rose-400 p-0.5 rounded transition"
                                title="حذف هذا الدور"
                              >
                                <X className="size-3" />
                              </button>
                            </div>
                          </div>

                          {/* Target hours progress bar if specified */}
                          {hasTarget && (
                            <button
                              type="button"
                              onClick={() => {
                                const sessions = roleScheduledSessionsMap.get(r.id) || [];
                                const items = roleScheduledItemsMap.get(r.id) || [];
                                setRoleSessionsModal({
                                  roleId: r.id,
                                  roleName: r.roleName,
                                  targetHours: r.targetHours,
                                  scheduledHours: schedHours,
                                  isComplete: isHoursComplete,
                                  sessions,
                                  totalItemsCount: items.length,
                                });
                              }}
                              className="w-full text-right flex flex-col gap-1 px-2 py-1.5 rounded-lg bg-black/30 hover:bg-black/50 border border-white/5 hover:border-amber-500/25 transition cursor-pointer group"
                            >
                              <div className="flex items-center justify-between text-[0.62rem]">
                                <span className="flex items-center gap-1 text-zinc-400 group-hover:text-zinc-300 transition">
                                  <Clock className="size-2.5 text-amber-400" />
                                  <span>الساعات المخططة:</span>
                                  {(roleScheduledSessionsMap.get(r.id)?.length || 0) > 0 && (
                                    <span className="text-[0.55rem] text-zinc-500 font-mono">
                                      ({roleScheduledSessionsMap.get(r.id)!.length} {roleScheduledSessionsMap.get(r.id)!.length === 1 ? "جلسة" : "جلسات"})
                                    </span>
                                  )}
                                </span>
                                <div className="flex items-center gap-1">
                                  <span className={cn(
                                    "font-mono font-bold text-[0.65rem]",
                                    isHoursComplete ? "text-emerald-300" : "text-amber-300"
                                  )}>
                                    {schedHours} / {r.targetHours} س
                                  </span>
                                  <ChevronLeft className="size-2.5 text-zinc-600 group-hover:text-amber-400 transition transform group-hover:-translate-x-0.5" />
                                </div>
                              </div>
                              <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                                <div
                                  className={cn(
                                    "h-full rounded-full transition-all duration-300",
                                    isHoursComplete ? "bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.6)]" : "bg-amber-400 shadow-[0_0_4px_rgba(251,191,36,0.4)]"
                                  )}
                                  style={{
                                    width: `${Math.min(100, Math.round((schedHours / (r.targetHours as number)) * 100))}%`,
                                  }}
                                />
                              </div>
                            </button>
                          )}

                          {/* Overall big goal badge */}
                          {r.goal && (
                            <div className="flex items-center justify-between gap-1.5 px-2 py-1 rounded-lg bg-black/40 border border-white/5 text-[0.65rem] text-zinc-300">
                              <span className="truncate">🎯 {r.goal}</span>
                              {r.linkedType === "course" && r.linkedId && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCourseLessonsModal({
                                      courseId: r.linkedId!,
                                      courseTitle: r.linkedTitle || r.goal,
                                      color: rColor,
                                    })
                                  }
                                  className="shrink-0 text-[0.6rem] font-bold text-sky-300 hover:text-sky-100 flex items-center gap-0.5 bg-sky-500/20 px-1.5 py-0.5 rounded border border-sky-400/30"
                                >
                                  <BookOpen className="size-2.5" />
                                  <span>دروس الكورس</span>
                                </button>
                              )}
                            </div>
                          )}

                          {/* Sub-roles list */}
                          <div className="flex flex-col gap-1.5 pt-1">
                            {r.subRoles?.map((sr) => {
                              const srTitleForDrag = sr.goal?.trim() ? `${sr.title}: ${sr.goal.trim()}` : sr.title;
                              const srPlanned = !!sr.planned;
                              return (
                                <div
                                  key={sr.id}
                                  draggable
                                  onDragStart={(e) => {
                                    e.dataTransfer.setData(
                                      "application/json",
                                      JSON.stringify({
                                        title: srTitleForDrag,
                                        type: "work",
                                        color: rColor,
                                        linkedId: sr.linkedId,
                                      })
                                    );
                                  }}
                                  className={cn(
                                    "group/sub relative flex items-center justify-between gap-1.5 rounded-lg px-2 py-1.5 transition cursor-grab active:cursor-grabbing border text-xs",
                                    srPlanned
                                      ? "border-emerald-500/30 bg-emerald-950/30 text-emerald-100"
                                      : "border-white/5 bg-black/30 hover:border-white/15 text-zinc-200"
                                  )}
                                >
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        actions.toggleWeeklySubRolePlanned(currentWeekKey, "other", r.id, sr.id);
                                      }}
                                      className={cn(
                                        "size-3.5 shrink-0 rounded flex items-center justify-center transition border",
                                        srPlanned
                                          ? "bg-emerald-500 border-emerald-400 text-black shadow-[0_0_6px_rgba(16,185,129,0.5)]"
                                          : "border-white/20 bg-black/40 hover:border-sky-400"
                                      )}
                                      title={srPlanned ? "تم تخطيط هذا الهدف الفرعي" : "تحديد كمخطط"}
                                    >
                                      {srPlanned && <Check className="size-2.5 stroke-[3]" />}
                                    </button>
                                    <GripVertical className="size-2.5 text-zinc-600 print:hidden shrink-0" />
                                    <div className="flex flex-col min-w-0">
                                      <span className={cn("font-bold text-[0.68rem] truncate", srPlanned && "line-through text-emerald-300/80")}>
                                        {sr.title}
                                      </span>
                                      {sr.goal && sr.goal !== sr.title && (
                                        <span className="text-[0.6rem] text-zinc-400 truncate">
                                          {sr.goal}
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-1 shrink-0 print:hidden">
                                    {sr.linkedType === "course" && sr.linkedId && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setCourseLessonsModal({
                                            courseId: sr.linkedId!,
                                            courseTitle: sr.linkedTitle || sr.title,
                                            color: rColor,
                                          })
                                        }
                                        className="text-[0.58rem] font-bold text-sky-300 hover:text-white bg-sky-500/15 border border-sky-400/30 px-1 py-0.5 rounded flex items-center gap-0.5"
                                        title="عرض وجدولة دروس هذا الكورس"
                                      >
                                        <BookOpen className="size-2.5" />
                                        <span>دروس</span>
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => handleScheduleRoleDirectly(r.roleName + ": " + sr.title, sr.goal || sr.title, "work", rColor)}
                                      className="text-[0.6rem] text-sky-400 hover:text-sky-200 flex items-center gap-0.5"
                                      title="جدولة وقت لهذا الهدف الفرعي"
                                    >
                                      <CalendarClock className="size-2.5" />
                                      <span>جدول</span>
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    }

                    const titleForDrag = r.goal?.trim() ? r.goal.trim() : r.roleName;
                    const isPlanned = !!r.planned || isHoursComplete;

                    return (
                      <div
                        key={r.id}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData(
                            "application/json",
                            JSON.stringify({
                              title: titleForDrag,
                              type: "work",
                              color: rColor,
                              linkedId: r.linkedId,
                            })
                          );
                        }}
                        className={cn(
                          "group relative flex flex-col gap-1.5 rounded-xl p-2 transition cursor-grab active:cursor-grabbing border",
                          isPlanned
                            ? "border-emerald-500/40 bg-emerald-950/20 shadow-sm shadow-emerald-950/20"
                            : "border-white/5 bg-white/[0.01] hover:border-white/10 hover:bg-white/[0.03]"
                        )}
                      >
                        <div className="flex items-center justify-between text-[0.68rem] gap-1">
                          <div className="flex items-center gap-1.5 min-w-0 flex-1">
                            {/* Planning Checkbox */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                actions.toggleWeeklyRolePlanned(currentWeekKey, "other", r.id);
                              }}
                              className={cn(
                                "size-4 shrink-0 rounded flex items-center justify-center transition border",
                                isPlanned
                                  ? "bg-emerald-500 border-emerald-400 text-black shadow-[0_0_8px_rgba(16,185,129,0.5)]"
                                  : "border-white/20 bg-black/40 hover:border-sky-400"
                              )}
                              title={isPlanned ? "تم تخطيط هذا الدور (اضغط للإلغاء)" : "علّم بأنه تم تخطيطه"}
                            >
                              {isPlanned && <Check className="size-3 stroke-[3]" />}
                            </button>

                            <GripVertical className="size-3 text-zinc-600 print:hidden shrink-0" />
                            {/* Color indicator dot */}
                            <span className={cn("size-2 rounded-full shrink-0 shadow-sm", colorMeta.bg)} />
                            <span className={cn("font-bold text-xs truncate min-w-0 flex-1", colorMeta.text)} title={r.roleName}>
                              {r.roleName}
                            </span>
                          </div>

                          <div className="flex items-center gap-1 print:hidden shrink-0">
                            {isPlanned && (
                              <span className="text-[0.55rem] font-bold text-emerald-300 bg-emerald-500/20 px-1.5 py-0.2 rounded border border-emerald-500/30">
                                {isHoursComplete ? "مخطط بالكامل ✔️" : "مخطّط ✔️"}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => handleScheduleRoleDirectly(r.roleName, r.goal, "work", rColor)}
                              className="text-[0.62rem] text-sky-400 hover:text-sky-200 flex items-center gap-0.5"
                              title="جدولة وقت لهذا العمل"
                            >
                              <CalendarClock className="size-2.5" />
                              <span>جدول</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setRoleModalOpen({
                                  roleId: r.id,
                                  category: "other",
                                  roleName: r.roleName,
                                  goal: r.goal,
                                  color: rColor,
                                  hasSubRoles: r.hasSubRoles,
                                  subRoles: r.subRoles ? [...r.subRoles] : [],
                                  linkedType: r.linkedType,
                                  linkedId: r.linkedId,
                                  linkedTitle: r.linkedTitle,
                                  targetHours: r.targetHours,
                                  weeklyCount: r.weeklyCount,
                                })
                              }
                              className="opacity-0 group-hover:opacity-100 text-zinc-500 hover:text-sky-300 p-0.5 rounded transition"
                              title="تعديل هذا الدور وتغيير لونه"
                            >
                              <Edit3 className="size-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => actions.deleteWeeklyRole(currentWeekKey, "other", r.id)}
                              className="opacity-0 group-hover:opacity-100 text-zinc-500 hover:text-rose-400 p-0.5 rounded transition"
                              title="حذف هذا الدور"
                            >
                              <X className="size-3" />
                            </button>
                          </div>
                        </div>

                        {/* Target hours progress bar if specified */}
                        {hasTarget && (
                          <button
                            type="button"
                            onClick={() => {
                              const sessions = roleScheduledSessionsMap.get(r.id) || [];
                              const items = roleScheduledItemsMap.get(r.id) || [];
                              setRoleSessionsModal({
                                roleId: r.id,
                                roleName: r.roleName,
                                targetHours: r.targetHours,
                                scheduledHours: schedHours,
                                isComplete: isHoursComplete,
                                sessions,
                                totalItemsCount: items.length,
                              });
                            }}
                            className="w-full text-right flex flex-col gap-1 px-2 py-1.5 rounded-lg bg-black/30 hover:bg-black/50 border border-white/5 hover:border-amber-500/25 transition cursor-pointer group"
                          >
                            <div className="flex items-center justify-between text-[0.62rem]">
                              <span className="flex items-center gap-1 text-zinc-400 group-hover:text-zinc-300 transition">
                                <Clock className="size-2.5 text-amber-400" />
                                <span>الساعات المخططة:</span>
                                {(roleScheduledSessionsMap.get(r.id)?.length || 0) > 0 && (
                                  <span className="text-[0.55rem] text-zinc-500 font-mono">
                                    ({roleScheduledSessionsMap.get(r.id)!.length} {roleScheduledSessionsMap.get(r.id)!.length === 1 ? "جلسة" : "جلسات"})
                                  </span>
                                )}
                              </span>
                              <div className="flex items-center gap-1">
                                <span className={cn(
                                  "font-mono font-bold text-[0.65rem]",
                                  isHoursComplete ? "text-emerald-300" : "text-amber-300"
                                )}>
                                  {schedHours} / {r.targetHours} س
                                </span>
                                <ChevronLeft className="size-2.5 text-zinc-600 group-hover:text-amber-400 transition transform group-hover:-translate-x-0.5" />
                              </div>
                            </div>
                            <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                              <div
                                className={cn(
                                  "h-full rounded-full transition-all duration-300",
                                  isHoursComplete ? "bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.6)]" : "bg-amber-400 shadow-[0_0_4px_rgba(251,191,36,0.4)]"
                                )}
                                style={{
                                  width: `${Math.min(100, Math.round((schedHours / (r.targetHours as number)) * 100))}%`,
                                }}
                              />
                            </div>
                          </button>
                        )}

                        {/* Dedicated course lessons card or goal input */}
                        {r.linkedType === "course" && r.linkedId ? (
                          <button
                            type="button"
                            onClick={() =>
                              setCourseLessonsModal({
                                courseId: r.linkedId!,
                                courseTitle: r.linkedTitle || r.goal,
                                color: rColor,
                              })
                            }
                            className="flex items-center justify-between gap-1.5 w-full px-2.5 py-1.5 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 border border-sky-400/25 transition text-right group/cbtn"
                            title="اضغط لاستعراض دروس الكورس وتسكينها في ساعات الأسبوع"
                          >
                            <div className="flex items-center gap-1.5 min-w-0 flex-1">
                              <BookOpen className="size-3.5 text-sky-400 shrink-0" />
                              <span className="font-bold text-[0.7rem] text-sky-200 truncate">
                                {r.linkedTitle || r.goal || "كورس تعليمي"}
                              </span>
                            </div>
                            <span className="text-[0.58rem] font-bold text-sky-300 bg-sky-500/20 px-2 py-0.5 rounded-full border border-sky-400/30 shrink-0 group-hover/cbtn:bg-sky-500 group-hover/cbtn:text-black group-hover/cbtn:border-sky-400 transition">
                              دروس الكورس ⚡
                            </span>
                          </button>
                        ) : r.linkedType === "problem" && r.linkedTitle ? (
                          <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-black/40 border border-white/5 text-[0.68rem] text-zinc-300">
                            <span className="text-amber-400 shrink-0">🧩</span>
                            <span className="truncate">{r.linkedTitle}</span>
                          </div>
                        ) : r.linkedType === "goal" && r.linkedTitle ? (
                          <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-black/40 border border-white/5 text-[0.68rem] text-zinc-300">
                            <span className="text-purple-400 shrink-0">🎯</span>
                            <span className="truncate">{r.linkedTitle}</span>
                          </div>
                        ) : (
                          <Input
                            placeholder="الهدف..."
                            value={r.goal}
                            onChange={(e) =>
                              actions.updateWeeklyRole(currentWeekKey, "other", r.id, {
                                goal: e.target.value,
                              })
                            }
                            className={cn(
                              "h-7 text-xs bg-black/40 border-white/10 focus:border-sky-400/50 print:border-zinc-300 print:bg-white print:text-black",
                              isPlanned && "border-emerald-500/30 text-emerald-100"
                            )}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

        {/* Left Area: The Calendar Grid */}
        <div
          className={cn(
            "schedule-table-card flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0e0d15]/80 shadow-2xl backdrop-blur-md print:border-white/20 print:bg-[#0e0d15] print:shadow-none print:w-full print:block print:overflow-visible print:max-w-none",
            isExpanded || !showRolesSidebar ? "w-full col-span-12" : "lg:col-span-8 xl:col-span-9",
            mobileViewMode === "agenda" && "hidden lg:flex print:flex"
          )}
        >
          {/* Full-width mode indicator with quick restore button */}
          {!showRolesSidebar && !isExpanded && (
            <div className="print:hidden border-b border-white/10 bg-[#12111d] px-3.5 py-2 flex items-center justify-between gap-2 text-xs">
              <span className="text-zinc-400 text-[0.7rem] flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>الجدول في وضع العرض الكامل المريح (Full Width)</span>
              </span>
              <button
                type="button"
                onClick={toggleRolesSidebar}
                className="px-2.5 py-1 rounded-lg border border-purple-500/30 bg-purple-500/10 hover:bg-purple-500/20 text-purple-200 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                <Sliders className="size-3.5 text-purple-300" />
                <span>إظهار شريط الأدوار والأهداف ‹</span>
              </button>
            </div>
          )}

          {/* Calendar Horizontal Scroll Container */}
          <div className="schedule-scroll-wrapper overflow-x-auto thin-scrollbar print:overflow-visible print:w-full">
            <table className="schedule-table w-full table-fixed min-w-[760px] border-separate border-spacing-0 text-right text-xs print:min-w-0 print:w-full">
              <colgroup>
                <col className="schedule-col-time w-16 min-w-16 max-w-16" />
                {weekDays.map((wd) => (
                  <col key={`col-${wd.dateStr}`} className="schedule-col-day w-[calc((100%-4rem)/7)] min-w-[105px]" />
                ))}
              </colgroup>
              {/* Row 1: Days Header */}
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.02] print:border-white/20 print:bg-white/[0.04]">
                  {/* Hours Label Column - Sticky on Right in RTL */}
                  <th className="sticky right-0 z-30 w-16 p-2 text-center text-[0.72rem] font-black text-zinc-300 border-l border-b border-white/10 bg-[#12111e] shadow-[-4px_0_12px_rgba(0,0,0,0.5)] select-none print:static print:border-white/20 print:text-zinc-300 print:w-14">
                    الوقت
                  </th>
                  {weekDays.map((wd) => (
                    <th
                      key={wd.dateStr}
                      className={cn(
                        "p-2 text-center transition print:border-white/15 border-b border-white/10",
                        wd.isToday
                          ? "bg-gradient-to-b from-amber-500/30 via-amber-500/15 to-amber-500/[0.05] border-x-2 border-amber-500/50 border-t-2 border-t-amber-400 shadow-md shadow-amber-950/30"
                          : "border-l border-white/5"
                      )}
                    >
                      <div className="flex flex-col items-center gap-1">
                        <span
                          className={cn(
                            "font-black tracking-wide print:text-zinc-100",
                            wd.isToday ? "text-amber-300 text-sm drop-shadow-[0_2px_8px_rgba(245,158,11,0.3)]" : "text-xs text-zinc-100"
                          )}
                        >
                          {wd.name}
                        </span>
                        <span
                          title={wd.dateStr}
                          className={cn(
                            "text-[0.68rem] print:text-zinc-400",
                            wd.isToday ? "text-amber-200 font-bold" : "text-zinc-400 font-medium"
                          )}
                        >
                          {wd.dayNum} {ARABIC_MONTHS[wd.monthNum - 1]}
                        </span>
                        {wd.isToday && (
                          <span className="print:hidden rounded-full bg-amber-400 text-black px-2 py-0.5 text-[0.58rem] font-black shadow-sm flex items-center gap-1 animate-pulse">
                            <span>📍</span>
                            <span>اليوم الحالي</span>
                          </span>
                        )}
                        {/* Unslotted study lessons badge for this day */}
                        {unslottedLessonsByDate.get(wd.dateStr)?.length ? (
                          <button
                            type="button"
                            onClick={() => setStudySchedulerDay(wd.dateStr)}
                            className="print:hidden mt-0.5 flex items-center gap-1 rounded-full bg-sky-500/20 border border-sky-400/50 px-2 py-0.5 text-[0.6rem] font-bold text-sky-200 hover:bg-sky-500/30 transition shadow-sm animate-pulse cursor-pointer"
                            title="دروس مجدولة لهذا اليوم في مخطط الدراسة لم تُسكن في ساعة بعد"
                          >
                            <span>📚</span>
                            <span>{unslottedLessonsByDate.get(wd.dateStr)!.length} بالمخطط</span>
                            <span className="text-[0.52rem] text-sky-300 underline font-normal">جدول ⚡</span>
                          </button>
                        ) : null}
                      </div>
                    </th>
                  ))}
                </tr>

                {/* Row 2: Energy / Effort Level Stepper Row */}
                <tr className="border-b border-white/10 bg-violet-950/20 print:border-white/20 print:bg-violet-950/30">
                  <th className="sticky right-0 z-30 p-1 text-center text-[0.62rem] font-bold text-zinc-400 border-l border-b border-white/10 bg-[#151224] shadow-[-4px_0_12px_rgba(0,0,0,0.5)] leading-tight print:static print:border-white/20 print:text-zinc-300">
                    الطاقة
                  </th>
                  {weekDays.map((wd) => {
                    const energy = weekData.energyLevels?.[wd.dateStr] || 0;
                    const energyBadgeColor =
                      energy >= 8
                        ? "text-rose-300 border-rose-500/30 bg-rose-500/10 print:text-rose-300 print:border-rose-400"
                        : energy >= 5
                        ? "text-amber-300 border-amber-500/30 bg-amber-500/10 print:text-amber-300 print:border-amber-400"
                        : energy > 0
                        ? "text-emerald-300 border-emerald-500/30 bg-emerald-500/10 print:text-emerald-300 print:border-emerald-400"
                        : "text-zinc-500 border-white/5 bg-white/[0.02] print:text-zinc-400";

                    return (
                      <td
                        key={`energy-${wd.dateStr}`}
                        className={cn(
                          "p-1 text-center print:border-white/15 transition border-b border-white/10",
                          wd.isToday
                            ? "bg-amber-500/[0.08] border-x-2 border-amber-500/40"
                            : "border-l border-white/5"
                        )}
                      >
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
                <tr className="border-b border-white/10 bg-[#161324] print:border-white/20 print:bg-[#161324]">
                  <th
                    colSpan={8}
                    className="py-1 text-center text-xs font-bold text-zinc-300 tracking-wide border-b border-white/10 print:text-zinc-200"
                  >
                    المواعيد / الإلتزامات
                  </th>
                </tr>
              </thead>

              {/* Hourly Grid Rows with Drag & Drop */}
              <tbody>
                {/* Collapsible Early Morning / Sleep Block (12 AM - 7 AM) - TickTick style */}
                <tr className="border-b border-indigo-500/20 bg-indigo-950/20 hover:bg-indigo-950/30 transition print:hidden">
                  <td colSpan={8} className="p-0">
                    <button
                      type="button"
                      onClick={toggleEarlyHours}
                      className="w-full flex items-center justify-between px-3 py-1.5 text-right transition cursor-pointer group/early"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-sm">🌙</span>
                        <span className="text-xs font-bold text-indigo-200">
                          الساعات المبكرة والنوم (12:00 ص - 7:00 ص)
                        </span>
                        {earlyHoursSlotCount > 0 ? (
                          <span className="text-[0.62rem] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded-full font-mono">
                            ⚡ {earlyHoursSlotCount} مهام مجدولة
                          </span>
                        ) : (
                          <span className="text-[0.62rem] text-zinc-500">
                            {showEarlyHours ? "(معروضة للجدولة)" : "(مطوية لتركيز اليوم - اضغط للعرض والتخطيط)"}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 text-xs text-indigo-300 group-hover/early:text-white font-bold">
                        <span>{showEarlyHours ? "طي الساعات المبكرة" : "توسيع 24 ساعة"}</span>
                        <ChevronDown className={cn("size-3.5 transition-transform duration-200", showEarlyHours && "rotate-180")} />
                      </div>
                    </button>
                  </td>
                </tr>

                {visibleHours.map((hour) => (
                  <tr
                    key={`hour-${hour}`}
                    className="border-b border-white/[0.04] hover:bg-white/[0.01] transition print:border-white/10"
                  >
                    {/* Hour Column - Sticky on Right in RTL */}
                    <td className="sticky right-0 z-20 p-1.5 text-center font-mono text-[0.68rem] text-zinc-300 font-bold border-l border-b border-white/10 bg-[#110f1c] shadow-[-4px_0_12px_rgba(0,0,0,0.5)] select-none print:static print:border-white/20 print:text-zinc-300">
                      {formatHour(hour)}
                    </td>

                    {/* Day Cells (Supporting Drag-and-Drop and Multiple Tasks) */}
                    {weekDays.map((wd) => {
                      const slots = getSlotsAt(wd.dateStr, hour);
                      const spannedContinuations = getSpannedSlotContinuation(wd.dateStr, hour);
                      const isCurrentHourCell = wd.isToday && hour === currentHour;

                      return (
                        <td
                          key={`${wd.dateStr}-${hour}`}
                          onClick={() => openNewSlotDialog(wd.dateStr, hour)}
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.dataTransfer.dropEffect = "move";
                          }}
                          onDrop={(e) => handleCellDrop(wd.dateStr, hour, e)}
                          className={cn(
                            "group relative min-h-12 p-1 align-top cursor-pointer transition print:border-white/10 print:min-h-9 border-b border-white/[0.04]",
                            wd.isToday
                              ? "bg-amber-500/[0.05] border-x-2 border-amber-500/30 hover:bg-amber-500/[0.09]"
                              : "border-l border-white/5 hover:bg-white/[0.04]",
                            isCurrentHourCell && "ring-1 ring-inset ring-amber-400/60 bg-amber-500/[0.12] shadow-[inset_0_0_14px_rgba(245,158,11,0.15)]"
                          )}
                        >
                          {/* Live Current Hour Indicator Badge */}
                          {isCurrentHourCell && (
                            <div className="print:hidden absolute top-0.5 left-1 flex items-center gap-1 text-[0.52rem] font-black text-amber-300 pointer-events-none select-none opacity-90 z-10">
                              <span className="size-1.5 rounded-full bg-amber-400 animate-ping" />
                              <span>الآن</span>
                            </div>
                          )}
                          <div className="flex flex-col gap-1 min-h-8">
                            {/* Multi-hour Spanned Continuations from earlier hours */}
                            {spannedContinuations.map((slot) => {
                              const colorStyle = COLOR_CLASSES[slot.color || "violet"] || COLOR_CLASSES.violet;
                              const isFromYesterday = Boolean((slot as any)._isFromYesterday);
                              const sourceDate = (slot as any)._sourceDate || wd.dateStr;
                              const parsed = parseTimeLabelTo24(slot.timeLabel, slot.hour);
                              const endStr = slot.endTime || parsed.end;
                              const formattedEnd = endStr
                                ? formatTimeToArabic(endStr)
                                : slot.endHour !== undefined
                                ? formatHourArabic(slot.endHour)
                                : undefined;

                              return (
                                <div
                                  key={`cont-${slot.id}-${hour}`}
                                  draggable={true}
                                  onDragStart={(e) => {
                                    e.stopPropagation();
                                    e.dataTransfer.setData(
                                      "application/json",
                                      JSON.stringify({
                                        isExistingSlot: true,
                                        slotId: slot.id,
                                        title: slot.title,
                                        sourceDate: sourceDate,
                                        sourceHour: slot.hour,
                                        durationHours: slot.durationHours,
                                        timeLabel: slot.timeLabel,
                                        endHour: slot.endHour,
                                      })
                                    );
                                    e.dataTransfer.effectAllowed = "move";
                                  }}
                                  onClick={(e) => openEditSlotDialog(sourceDate, slot.hour, slot, e)}
                                  className={cn(
                                    "flex items-center justify-between gap-1 rounded border border-dashed px-1.5 py-0.5 text-[0.62rem] transition cursor-grab active:cursor-grabbing opacity-80 hover:opacity-100",
                                    colorStyle.bg,
                                    colorStyle.border,
                                    colorStyle.text
                                  )}
                                  title={`امتداد لمهمة: ${slot.title} (بدأت ${isFromYesterday ? "بالأمس " : ""}${formatHourArabic(slot.hour)})`}
                                >
                                  <div className="flex items-center gap-1 min-w-0">
                                    <span className="text-[0.52rem] font-bold text-amber-300 bg-amber-500/20 px-1 rounded shrink-0">
                                      {isFromYesterday ? "↳ مستمر من الأمس" : "↳ مستمر"}
                                    </span>
                                    <span className="truncate font-semibold text-[0.62rem]">{slot.title}</span>
                                  </div>
                                  {formattedEnd && (
                                    <span className="text-[0.52rem] font-mono opacity-70 shrink-0">
                                      حتى {formattedEnd}
                                    </span>
                                  )}
                                </div>
                              );
                            })}

                            {/* Starting Slots: Consolidated Cluster if multiple slots in same hour, else normal */}
                            {slots.length > 1 ? (
                              <div className="flex flex-col gap-1 rounded-lg border border-purple-500/30 bg-[#12101e]/90 p-1 shadow-sm transition hover:border-purple-400/50">
                                {/* Cluster Header */}
                                <div className="flex items-center justify-between text-[0.58rem] px-1 py-0.5 border-b border-white/5 font-mono">
                                  <span className="font-bold text-purple-300 flex items-center gap-1">
                                    <Layers className="size-2.5 text-purple-400" />
                                    <span>حزمة ({slots.length})</span>
                                  </span>
                                  <span className={cn(
                                    "text-[0.52rem] font-bold px-1 rounded",
                                    slots.every((s) => s.completed)
                                      ? "text-emerald-300 bg-emerald-500/20"
                                      : "text-zinc-400 bg-white/5"
                                  )}>
                                    {slots.filter((s) => s.completed).length}/{slots.length} منجز
                                  </span>
                                </div>

                                {/* Micro rows for each slot */}
                                <div className="flex flex-col gap-0.5">
                                  {slots.map((slot) => {
                                    const colorStyle = COLOR_CLASSES[slot.color || "violet"] || COLOR_CLASSES.violet;
                                    const isFixed = slot.type === "work" || slot.type === "routine";
                                    const isOverdue = !isFixed && isSlotOverdue(wd.dateStr, hour, slot);

                                    return (
                                      <div
                                        key={slot.id}
                                        draggable={true}
                                        onDragStart={(e) => {
                                          e.stopPropagation();
                                          e.dataTransfer.setData(
                                            "application/json",
                                            JSON.stringify({
                                              isExistingSlot: true,
                                              slotId: slot.id,
                                              title: slot.title,
                                              sourceDate: wd.dateStr,
                                              sourceHour: hour,
                                              timeLabel: slot.timeLabel,
                                            })
                                          );
                                          e.dataTransfer.effectAllowed = "move";
                                        }}
                                        onClick={(e) => openEditSlotDialog(wd.dateStr, hour, slot, e)}
                                        className={cn(
                                          "group/citem flex items-center justify-between gap-1 px-1.5 py-0.5 rounded text-[0.62rem] transition cursor-pointer border",
                                          slot.completed
                                            ? "bg-black/40 border-white/5 opacity-50 line-through text-zinc-500"
                                            : `${colorStyle.bg} ${colorStyle.border} hover:opacity-100 opacity-95`,
                                          isOverdue && !slot.completed && "border-amber-500/50"
                                        )}
                                        title={slot.notes ? `${slot.title} (${slot.notes})` : slot.title}
                                      >
                                        <div className="flex items-center gap-1 min-w-0 flex-1">
                                          <span className={cn("size-1.5 rounded-full shrink-0", colorStyle.text.replace("text-", "bg-"))} />
                                          <span className={cn("truncate font-medium leading-tight", slot.completed && "line-through text-zinc-500")}>
                                            {slot.title}
                                          </span>
                                          {slot.rescheduledCount && slot.rescheduledCount > 1 && (
                                            <span
                                              className="text-[0.5rem] font-bold px-1 rounded bg-fuchsia-500/25 text-fuchsia-200 border border-fuchsia-500/40 shrink-0"
                                              title={`تُجدول للمرة رقم ${slot.rescheduledCount} بعد فواتها سابقاً`}
                                            >
                                              ×{slot.rescheduledCount}
                                            </span>
                                          )}
                                        </div>

                                        <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                                          {!isFixed && (
                                            <button
                                              type="button"
                                              onClick={(e) => handleToggleSlotCompleted(wd.dateStr, hour, slot.id, e)}
                                              className={cn(
                                                "size-3 rounded grid place-items-center border transition print:hidden",
                                                slot.completed
                                                  ? "bg-emerald-500 border-emerald-400 text-white"
                                                  : "border-white/20 text-transparent hover:border-white/50"
                                              )}
                                              title={slot.completed ? "إلغاء الإنجاز" : "تعليم كمنجز"}
                                            >
                                              <Check className="size-2 stroke-[3]" />
                                            </button>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            ) : (
                              slots.map((slot) => {
                                const colorStyle = COLOR_CLASSES[slot.color || "violet"] || COLOR_CLASSES.violet;
                                const isFixed = slot.type === "work" || slot.type === "routine";
                                const isOverdue = !isFixed && isSlotOverdue(wd.dateStr, hour, slot);
                                const hasMultipleHours = (slot.durationHours && slot.durationHours > 1) || (slot.endHour && slot.endHour > hour + 1);
                                const dur = slot.durationHours || (slot.endHour && slot.endHour > hour ? slot.endHour - hour : 1);

                                return (
                                  <div
                                    key={slot.id}
                                    draggable={true}
                                    onDragStart={(e) => {
                                      e.stopPropagation();
                                      e.dataTransfer.setData(
                                        "application/json",
                                        JSON.stringify({
                                          isExistingSlot: true,
                                          slotId: slot.id,
                                          title: slot.title,
                                          sourceDate: wd.dateStr,
                                          sourceHour: hour,
                                          durationHours: dur,
                                          timeLabel: slot.timeLabel,
                                          endHour: slot.endHour,
                                        })
                                      );
                                      e.dataTransfer.effectAllowed = "move";
                                    }}
                                    onClick={(e) => openEditSlotDialog(wd.dateStr, hour, slot, e)}
                                    className={cn(
                                      "flex items-start justify-between gap-1 rounded-md border p-1 text-[0.7rem] transition shadow-sm print:p-0.5 print:text-[0.6rem] cursor-grab active:cursor-grabbing hover:shadow-md",
                                      colorStyle.bg,
                                      colorStyle.border,
                                      !isFixed && slot.completed && "opacity-50 line-through bg-black/40",
                                      slot.dropped && "opacity-40 line-through bg-zinc-900/60 border-zinc-700/30",
                                      isOverdue && "border-amber-500/50 bg-amber-500/10 ring-1 ring-amber-500/20",
                                      hasMultipleHours && "border-r-2"
                                    )}
                                    title={slot.notes ? `${slot.title} (${slot.notes})` : slot.title}
                                  >
                                    <div className="flex flex-col min-w-0 flex-1 leading-tight">
                                      <div className="flex items-center gap-1 flex-wrap">
                                        <span
                                          className={cn(
                                            "font-bold text-[0.68rem] leading-snug line-clamp-2 break-words",
                                            (!isFixed && slot.completed) || slot.dropped ? "text-zinc-400 line-through" : colorStyle.text
                                          )}
                                        >
                                          {slot.title}
                                        </span>
                                        {hasMultipleHours && (
                                          <span
                                            className="text-[0.52rem] font-bold px-1 rounded bg-white/10 text-white/90 border border-white/15 shrink-0"
                                            title={`تمتد لـ ${slot.durationHours || 2} ساعات`}
                                          >
                                            ⏱️ {slot.durationHours || 2}س
                                          </span>
                                        )}
                                        {isOverdue && (
                                          <span className="text-[0.5rem] font-bold px-1 rounded bg-amber-500/25 text-amber-300 border border-amber-500/30 shrink-0">
                                            ⏳ فائتة
                                          </span>
                                        )}
                                        {slot.missedReason && OVERDUE_REASONS[slot.missedReason] && (
                                          <span className="text-[0.5rem] font-bold px-1 rounded bg-purple-500/20 text-purple-300 shrink-0">
                                            {OVERDUE_REASONS[slot.missedReason].icon}
                                          </span>
                                        )}
                                      </div>
                                      {slot.timeLabel && (
                                        <span className="text-[0.58rem] font-mono text-zinc-300/90 truncate mt-0.5 print:text-zinc-400">
                                          🕒 {slot.timeLabel}
                                        </span>
                                      )}
                                    </div>

                                    {isFixed ? (
                                      <span
                                        className="shrink-0 p-0.5 rounded text-zinc-400/80 opacity-70 print:opacity-100"
                                        title={slot.type === "work" ? "دوام / عمل ثابت" : "روتين ثابت"}
                                      >
                                        {slot.type === "work" ? (
                                          <Briefcase className="size-2.5" />
                                        ) : (
                                          <RotateCcw className="size-2.5" />
                                        )}
                                      </span>
                                    ) : (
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
                                    )}
                                  </div>
                                );
                              })
                            )}

                            {/* '+' button to add another task */}
                            {(slots.length > 0 || spannedContinuations.length > 0) && (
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
                            {slots.length === 0 && spannedContinuations.length === 0 && (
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

      {/* 3. Slot Add / Edit Dialog (Scrollable, Constrained Height & Pinned Header/Footer) */}
      <Dialog open={slotModalOpen} onOpenChange={setSlotModalOpen}>
        <DialogContent className="max-w-md sm:max-w-lg bg-[#0f0e17] border-white/10 text-right p-0 max-h-[82vh] flex flex-col overflow-hidden shadow-2xl" dir="rtl">
          <DialogHeader className="p-3.5 sm:p-4 pb-2.5 border-b border-white/10 shrink-0">
            <DialogTitle className="text-sm sm:text-base font-black text-white flex items-center justify-between">
              <span className="flex items-center gap-2">
                <CalendarClock className="size-4 text-violet-400" />
                <span>{editingSlot?.slotId ? "تعديل البلوك الزمني" : "إضافة مهمة للجدول"}</span>
              </span>
              {editingSlot && (
                <span className="text-[0.65rem] font-bold text-amber-300 font-mono bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-md">
                  {editingSlot.date}
                </span>
              )}
            </DialogTitle>
          </DialogHeader>

          {editingSlot && (
            <div className="flex-1 overflow-y-auto thin-scrollbar p-3.5 sm:p-4 flex flex-col gap-2.5">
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

                            {/* Row 1.2: Linked Resource Card / Connect Button */}
              {editingSlot.linkedId ? (
                <div className="flex items-center justify-between p-2 rounded-xl bg-violet-950/25 border border-violet-500/30 gap-2">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span className="size-6 rounded-lg bg-violet-600/30 border border-violet-500/40 flex items-center justify-center text-violet-300 text-xs shrink-0">
                      🔗
                    </span>
                    <div className="flex flex-col min-w-0">
                      <span className="text-[0.6rem] text-violet-300/80 font-medium">مرتبط بمصدر خارجي:</span>
                      <span className="text-xs text-white font-bold truncate">
                        {(() => {
                          const linkedLesson = (state.lessons || []).find((l) => l.id === editingSlot.linkedId);
                          const linkedCourse = linkedLesson ? (state.courses || []).find((c) => c.id === linkedLesson.courseId) : null;
                          const linkedProblem = (state.problems || []).find((p) => p.id === editingSlot.linkedId);
                          if (linkedLesson) return `[${linkedCourse?.title || "كورس"}] ${linkedLesson.title}`;
                          if (linkedProblem) return `مشكلة: ${linkedProblem.title}`;
                          return editingSlot.title;
                        })()}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setResourceSearch("");
                        setResourcePickerOpen(true);
                      }}
                      className="text-[0.62rem] font-bold px-2 py-1 rounded-md bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white border border-white/10 transition cursor-pointer"
                    >
                      تغيير
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingSlot({ ...editingSlot, linkedId: undefined })}
                      className="text-[0.62rem] font-bold px-2 py-1 rounded-md bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/20 transition cursor-pointer"
                    >
                      فك الربط ✕
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setResourceSearch("");
                    setResourcePickerOpen(true);
                  }}
                  className="flex items-center justify-between w-full p-2.5 rounded-xl border border-violet-500/25 bg-gradient-to-r from-violet-950/25 via-[#12101e] to-violet-950/20 hover:bg-violet-950/35 hover:border-violet-500/40 text-violet-200 transition cursor-pointer text-right group"
                >
                  <span className="flex items-center gap-2 text-xs font-bold">
                    <span className="size-6 rounded-lg bg-violet-600/30 border border-violet-500/30 flex items-center justify-center text-violet-300 group-hover:scale-105 transition-transform">
                      <Sparkles className="size-3.5 text-amber-300" />
                    </span>
                    <span>ربط المهمة بهدف حياتي أو كورس أو مشكلة</span>
                  </span>
                  <span className="text-[0.62rem] font-mono font-medium text-violet-300/80 bg-violet-500/10 border border-violet-500/20 px-2 py-0.5 rounded-md group-hover:bg-violet-500/20 group-hover:text-white transition">
                    اختيار من أهدافك ↗
                  </span>
                </button>
              )}

              {/* Row 2: Unified Day & Time Panel */}
              <div className="rounded-xl border border-white/10 bg-white/[0.02] p-2.5 flex flex-col gap-2">
                {/* Day selector & reschedule shortcuts (when editing existing slot) */}
                {editingSlot.slotId ? (
                  <div className="flex flex-col gap-1.5 pb-1 border-b border-white/5">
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
                          {!weekDays.some((wd) => wd.dateStr === editingSlot.date) && (
                            <SelectItem value={editingSlot.date} className="text-xs text-amber-300">
                              {editingSlot.date} (تاريخ محدد)
                            </SelectItem>
                          )}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {editingSlot.date !== today() && (
                        <button
                          type="button"
                          onClick={() => setEditingSlot({ ...editingSlot, date: today() })}
                          className="text-[0.62rem] px-2 py-0.5 rounded-md border border-amber-500/40 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25 font-bold flex items-center gap-1 transition cursor-pointer"
                        >
                          <Zap className="size-2.5" />
                          <span>⚡ نقل إلى اليوم ({today()})</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setEditingSlot({ ...editingSlot, date: addDays(editingSlot.date, 1) })}
                        className="text-[0.62rem] px-2 py-0.5 rounded-md border border-violet-500/40 bg-violet-500/15 text-violet-300 hover:bg-violet-500/25 font-bold flex items-center gap-1 transition cursor-pointer"
                      >
                        <span>➡️ ترحيل إلى الغد</span>
                      </button>
                      {editingSlot.originalDate && editingSlot.originalDate !== editingSlot.date && (
                        <button
                          type="button"
                          onClick={() => setEditingSlot({ ...editingSlot, date: editingSlot.originalDate! })}
                          className="text-[0.6rem] px-2 py-0.5 rounded-md border border-white/10 bg-white/5 text-zinc-400 hover:text-white transition cursor-pointer"
                        >
                          إلغاء النقل
                        </button>
                      )}
                    </div>
                  </div>
                ) : null}

                {/* Time Picker Bar: Two Custom Cyber Buttons (Start & End) */}
                <div className="grid grid-cols-2 gap-2">
                  {/* Start Time Box */}
                  <div className="space-y-1">
                    <Label className="text-[0.68rem] text-zinc-300 font-bold flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <Clock className="size-3 text-amber-400" />
                        <span>وقت البدء (من)</span>
                      </span>
                      {editingSlot.startTime && (
                        <span className="text-[0.6rem] font-mono text-amber-300 font-bold">
                          {formatTimeToArabic(editingSlot.startTime)}
                        </span>
                      )}
                    </Label>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveTimePicker(activeTimePicker === "start" ? null : "start")
                      }
                      className={cn(
                        "w-full h-9 px-3 rounded-xl border transition flex items-center justify-between text-xs font-mono font-bold cursor-pointer shadow-inner",
                        activeTimePicker === "start"
                          ? "bg-amber-950/40 border-amber-400 text-amber-300 ring-2 ring-amber-500/30 shadow-md"
                          : "bg-black/60 border-white/10 text-amber-300 hover:border-amber-400/40 hover:bg-black/80"
                      )}
                    >
                      <span className="flex items-center gap-1.5">
                        <Clock className="size-3.5 text-amber-400 shrink-0" />
                        <span className="text-sm tracking-wide">
                          {editingSlot.startTime ? formatTimeToArabic(editingSlot.startTime) : "اختر وقت البدء"}
                        </span>
                      </span>
                      <span className="text-[0.62rem] text-zinc-400 font-sans">
                        {activeTimePicker === "start" ? "إغلاق ▲" : "تعديل ▾"}
                      </span>
                    </button>
                  </div>

                  {/* End Time Box */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <Label className="text-[0.68rem] text-zinc-300 font-bold flex items-center gap-1">
                        <span>وقت الانتهاء (إلى)</span>
                        {editingSlot.endTime && (
                          <span className="text-[0.6rem] font-mono text-zinc-300 font-bold">
                            {formatTimeToArabic(editingSlot.endTime)}
                          </span>
                        )}
                      </Label>
                      {editingSlot.endTime && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSlot({ ...editingSlot, endTime: "" });
                            if (activeTimePicker === "end") setActiveTimePicker(null);
                          }}
                          className="text-[0.58rem] text-zinc-500 hover:text-rose-400 cursor-pointer"
                        >
                          إلغاء
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveTimePicker(activeTimePicker === "end" ? null : "end")
                      }
                      className={cn(
                        "w-full h-9 px-3 rounded-xl border transition flex items-center justify-between text-xs font-mono font-bold cursor-pointer shadow-inner",
                        activeTimePicker === "end"
                          ? "bg-sky-950/40 border-sky-400 text-sky-200 ring-2 ring-sky-500/30 shadow-md"
                          : "bg-black/60 border-white/10 text-zinc-300 hover:border-sky-400/40 hover:bg-black/80"
                      )}
                    >
                      <span className="flex items-center gap-1.5">
                        <span className="size-2 rounded-full bg-sky-400 shrink-0" />
                        <span className="text-sm tracking-wide">
                          {editingSlot.endTime ? formatTimeToArabic(editingSlot.endTime) : "-- : --"}
                        </span>
                      </span>
                      <span className="text-[0.62rem] text-zinc-400 font-sans">
                        {activeTimePicker === "end" ? "إغلاق ▲" : "تعديل ▾"}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Custom Inline Cyber Time Selector Panel */}
                {activeTimePicker && (() => {
                  const isStart = activeTimePicker === "start";
                  const currentVal = isStart
                    ? editingSlot.startTime || `${String(editingSlot.hour).padStart(2, "0")}:00`
                    : editingSlot.endTime || editingSlot.startTime || "10:00";
                  const defaultH = isStart ? editingSlot.hour : (editingSlot.hour + 1) % 24;
                  const { h12, minute, period } = parseTimeToParts(currentVal, defaultH);

                  const updateCurrentTime = (newH12: number, newMin: number, newPeriod: "AM" | "PM") => {
                    const final24 = formatPartsTo24(newH12, newMin, newPeriod);
                    if (isStart) {
                      setEditingSlot({
                        ...editingSlot,
                        startTime: final24,
                        hour: parseInt(final24.split(":")[0], 10),
                      });
                    } else {
                      setEditingSlot({
                        ...editingSlot,
                        endTime: final24,
                      });
                    }
                  };

                  return (
                    <div className="rounded-2xl border border-amber-500/30 bg-[#110f1d] p-3 shadow-xl flex flex-col gap-2.5 animate-in fade-in slide-in-from-top-2 duration-150">
                      {/* Header */}
                      <div className="flex items-center justify-between pb-1.5 border-b border-white/10">
                        <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                          <Clock className="size-3.5 text-amber-400" />
                          <span>تحديد {isStart ? "وقت البدء (من)" : "وقت الانتهاء (إلى)"}</span>
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-black text-amber-300 bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 rounded-lg">
                            {formatTimeToArabic(currentVal)}
                          </span>
                          <button
                            type="button"
                            onClick={() => setActiveTimePicker(null)}
                            className="text-xs font-bold text-emerald-400 hover:text-emerald-300 px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 hover:bg-emerald-500/20 transition cursor-pointer"
                          >
                            تم ✓
                          </button>
                        </div>
                      </div>

                      {/* Digits Display + Period Switch */}
                      <div className="flex items-center justify-center gap-2 py-0.5">
                        <div className="flex flex-col items-center">
                          <span className="text-[0.55rem] text-zinc-400 mb-0.5">الساعة</span>
                          <div className="text-lg font-mono font-black px-3 py-1 rounded-xl bg-black/60 border border-amber-500/40 text-amber-300 shadow-inner">
                            {String(h12).padStart(2, "0")}
                          </div>
                        </div>

                        <span className="text-lg font-black text-amber-400 mt-3">:</span>

                        <div className="flex flex-col items-center">
                          <span className="text-[0.55rem] text-zinc-400 mb-0.5">الدقيقة</span>
                          <div className="text-lg font-mono font-black px-3 py-1 rounded-xl bg-black/60 border border-amber-500/40 text-amber-300 shadow-inner">
                            {String(minute).padStart(2, "0")}
                          </div>
                        </div>

                        {/* AM/PM toggle */}
                        <div className="flex flex-col items-center mr-1.5">
                          <span className="text-[0.55rem] text-zinc-400 mb-0.5">الفترة</span>
                          <div className="flex rounded-xl bg-black/60 border border-white/10 p-0.5">
                            <button
                              type="button"
                              onClick={() => updateCurrentTime(h12, minute, "AM")}
                              className={cn(
                                "px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer",
                                period === "AM"
                                  ? "bg-amber-500 text-black shadow-sm font-black"
                                  : "text-zinc-400 hover:text-white"
                              )}
                            >
                              ☀️ ص
                            </button>
                            <button
                              type="button"
                              onClick={() => updateCurrentTime(h12, minute, "PM")}
                              className={cn(
                                "px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer",
                                period === "PM"
                                  ? "bg-amber-500 text-black shadow-sm font-black"
                                  : "text-zinc-400 hover:text-white"
                              )}
                            >
                              🌙 م
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* 12 Hours Buttons */}
                      <div className="space-y-1">
                        <span className="text-[0.6rem] text-zinc-400 font-medium">الساعات (1 - 12):</span>
                        <div className="grid grid-cols-6 gap-1">
                          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((h) => (
                            <button
                              key={h}
                              type="button"
                              onClick={() => {
                                let chosenPeriod = period;
                                if (!isStart && editingSlot.startTime) {
                                  const [shStr, smStr] = editingSlot.startTime.split(":");
                                  const startTotal = (parseInt(shStr, 10) || 0) * 60 + (parseInt(smStr, 10) || 0);

                                  const h24AM = h === 12 ? 0 : h;
                                  const totalAM = h24AM * 60 + minute;
                                  const diffAM = totalAM <= startTotal ? (totalAM + 24 * 60) - startTotal : totalAM - startTotal;

                                  const h24PM = h === 12 ? 12 : h + 12;
                                  const totalPM = h24PM * 60 + minute;
                                  const diffPM = totalPM <= startTotal ? (totalPM + 24 * 60) - startTotal : totalPM - startTotal;

                                  chosenPeriod = diffAM < diffPM ? "AM" : "PM";
                                }
                                updateCurrentTime(h, minute, chosenPeriod);
                              }}
                              className={cn(
                                "py-1 rounded-lg text-xs font-mono font-bold transition cursor-pointer text-center",
                                h12 === h
                                  ? "bg-amber-500 text-black shadow-md shadow-amber-900/40 font-black"
                                  : "bg-white/[0.04] border border-white/5 text-zinc-300 hover:text-white hover:bg-white/10"
                              )}
                            >
                              {h}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Minutes Chips */}
                      <div className="space-y-1">
                        <span className="text-[0.6rem] text-zinc-400 font-medium">الدقائق:</span>
                        <div className="flex flex-wrap items-center gap-1">
                          {[0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map((m) => {
                            const isSelected = minute === m;
                            const isCommon = [0, 15, 30, 45].includes(m);
                            return (
                              <button
                                key={m}
                                type="button"
                                onClick={() => updateCurrentTime(h12, m, period)}
                                className={cn(
                                  "px-2 py-0.5 rounded-md text-[0.62rem] font-mono transition cursor-pointer",
                                  isSelected
                                    ? "bg-amber-500 text-black font-black shadow-sm"
                                    : isCommon
                                    ? "bg-white/15 text-white font-bold border border-white/10 hover:bg-white/20"
                                    : "bg-white/5 text-zinc-400 border border-white/5 hover:text-white"
                                )}
                              >
                                :{String(m).padStart(2, "0")}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Quick Presets */}
                      <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-white/5">
                        <span className="text-[0.58rem] text-zinc-500">مواعيد سريعة:</span>
                        {[
                          { label: "9:00 ص", t: "09:00" },
                          { label: "12:30 م", t: "12:30" },
                          { label: "1:00 م", t: "13:00" },
                          { label: "4:30 م", t: "16:30" },
                          { label: "8:00 م", t: "20:00" },
                          { label: "10:00 م", t: "22:00" },
                        ].map((preset) => (
                          <button
                            key={preset.t}
                            type="button"
                            onClick={() => {
                              if (isStart) {
                                setEditingSlot({
                                  ...editingSlot,
                                  startTime: preset.t,
                                  hour: parseInt(preset.t.split(":")[0], 10),
                                });
                              } else {
                                setEditingSlot({
                                  ...editingSlot,
                                  endTime: preset.t,
                                });
                              }
                            }}
                            className="text-[0.58rem] px-1.5 py-0.5 rounded border border-white/10 bg-white/5 text-zinc-400 hover:text-amber-300 hover:border-amber-400/40 transition cursor-pointer font-mono"
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {/* Quick Duration Chips */}
                <div className="flex flex-col gap-1 pt-1.5 border-t border-white/5">
                  <span className="text-[0.6rem] text-zinc-400 font-medium">تحديد المدة بنقرة واحدة:</span>
                  <div className="flex flex-wrap items-center gap-1">
                    {[
                      { label: "15 د", mins: 15 },
                      { label: "30 د", mins: 30 },
                      { label: "45 د", mins: 45 },
                      { label: "1 س", mins: 60 },
                      { label: "1.5 س", mins: 90 },
                      { label: "2 س", mins: 120 },
                      { label: "3 س", mins: 180 },
                    ].map((dur) => {
                      const currentDur = getDurationMinutes(editingSlot.startTime, editingSlot.endTime);
                      const isActive = currentDur === dur.mins;
                      return (
                        <button
                          key={dur.mins}
                          type="button"
                          onClick={() => {
                            const baseStart =
                              editingSlot.startTime || `${String(editingSlot.hour).padStart(2, "0")}:00`;
                            const newEnd = addMinutesToTime(baseStart, dur.mins);
                            setEditingSlot({
                              ...editingSlot,
                              startTime: baseStart,
                              endTime: newEnd,
                            });
                          }}
                          className={cn(
                            "px-2 py-0.5 rounded-md text-[0.62rem] font-mono font-medium border transition cursor-pointer",
                            isActive
                              ? "bg-amber-500 text-black border-amber-400 font-bold shadow-sm"
                              : "bg-white/5 border-white/10 text-zinc-400 hover:text-white hover:bg-white/10"
                          )}
                        >
                          {dur.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Live Formatted Time Preview */}
                {editingSlot.startTime && (
                  <div className="flex items-center justify-between text-[0.62rem] text-amber-300 font-mono bg-amber-500/10 px-2 py-1 rounded border border-amber-500/20">
                    <span className="flex items-center gap-1">
                      <span>🕒 التوقيت المعتمد:</span>
                      <strong>
                        {formatTimeToArabic(editingSlot.startTime)}
                        {editingSlot.endTime && editingSlot.endTime !== editingSlot.startTime
                          ? ` - ${formatTimeToArabic(editingSlot.endTime)}`
                          : ""}
                      </strong>
                    </span>
                    {getDurationMinutes(editingSlot.startTime, editingSlot.endTime) ? (
                      <span className="text-amber-200/90 font-bold">
                        ⏱️ {formatMinutesArabic(getDurationMinutes(editingSlot.startTime, editingSlot.endTime)!)}
                      </span>
                    ) : (
                      <span className="text-zinc-500 text-[0.55rem]">(ساعة {formatHour(editingSlot.hour)})</span>
                    )}
                  </div>
                )}
              </div>

              {/* Row 3: Visual Block Type Picker (Grid of Icons) */}
              <div className="space-y-1.5">
                <Label className="text-xs text-zinc-300 font-bold flex items-center justify-between">
                  <span>نوع النشاط</span>
                  <span className="text-[0.62rem] text-zinc-400 font-normal">
                    {BLOCK_TYPES[editingSlot.type]?.label}
                  </span>
                </Label>
                <div className="grid grid-cols-4 gap-1.5">
                  {Object.entries(BLOCK_TYPES).map(([k, meta]) => {
                    const isSelected = editingSlot.type === k;
                    const IconComponent = meta.icon;
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => {
                          setEditingSlot({
                            ...editingSlot,
                            type: k as ScheduleBlockType,
                            color: BLOCK_TYPES[k as ScheduleBlockType]?.defaultColor || editingSlot.color,
                          });
                        }}
                        className={cn(
                          "flex flex-col items-center justify-center py-2 px-1 rounded-xl border text-center transition cursor-pointer gap-1",
                          isSelected
                            ? `${meta.bg} ${meta.border} ${meta.text} font-bold ring-1 ring-violet-500/50 shadow-sm`
                            : "bg-black/30 border-white/10 text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]"
                        )}
                      >
                        <IconComponent className="size-3.5" />
                        <span className="text-[0.65rem] truncate max-w-full">
                          {meta.label.split("/")[0].trim()}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Row 4: Visual Color Swatches */}
              <div className="space-y-1.5">
                <Label className="text-xs text-zinc-300 font-bold flex items-center justify-between">
                  <span>لون التمييز</span>
                  <span className="text-[0.62rem] text-zinc-400 font-normal">
                    {ROLE_COLOR_PALETTE.find((c) => c.key === editingSlot.color)?.label || editingSlot.color}
                  </span>
                </Label>
                <div className="flex items-center justify-between gap-1 p-2 rounded-xl bg-black/40 border border-white/5">
                  {ROLE_COLOR_PALETTE.map((c) => {
                    const isSelected = editingSlot.color === c.key;
                    return (
                      <button
                        key={c.key}
                        type="button"
                        onClick={() => setEditingSlot({ ...editingSlot, color: c.key })}
                        title={c.label}
                        className={cn(
                          "size-7 rounded-full transition-all flex items-center justify-center cursor-pointer relative",
                          c.bg,
                          isSelected
                            ? "scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#0f0e17] shadow-lg shadow-white/20"
                            : "opacity-70 hover:opacity-100 hover:scale-105"
                        )}
                      >
                        {isSelected && <Check className="size-3.5 text-white stroke-[3]" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Row 5: Compact Repeat Trigger Card (only when adding new task) */}
              {!editingSlot.slotId && (
                <div className="rounded-xl border border-white/10 bg-white/[0.02] p-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <div
                      className={cn(
                        "size-7 rounded-lg flex items-center justify-center border shrink-0",
                        editingSlot.repeatEnabled
                          ? "bg-violet-600/30 border-violet-400 text-violet-300 shadow-sm"
                          : "bg-white/5 border-white/10 text-zinc-400"
                      )}
                    >
                      <Repeat className="size-3.5" />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-bold text-white">تكرار النشاط في أيام الأسبوع</span>
                      <span className="text-[0.62rem] text-zinc-400 truncate">
                        {editingSlot.repeatEnabled
                          ? editingSlot.repeatDays.length === 7
                            ? "مكرر طوال الأسبوع (7 أيام)"
                            : `مكرر في ${editingSlot.repeatDays.length} أيام (${editingSlot.repeatDays
                                .map((d) => DAY_NAMES[d])
                                .join("، ")})`
                          : "غير مكرر (اليوم الحالي فقط)"}
                      </span>
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setRepeatModalOpen(true)}
                    className={cn(
                      "text-xs h-7.5 px-3 rounded-lg border transition cursor-pointer font-bold shrink-0",
                      editingSlot.repeatEnabled
                        ? "bg-violet-600 text-white border-violet-400 shadow-sm hover:bg-violet-500"
                        : "bg-white/5 border-white/10 text-zinc-300 hover:text-white hover:bg-white/10"
                    )}
                  >
                    {editingSlot.repeatEnabled ? "تعديل الأيام ⚙️" : "تفعيل التكرار 🔁"}
                  </Button>
                </div>
              )}

              {/* Collapsible Multi-Day Big Task Option (quiet until checked) */}
              {!editingSlot.repeatEnabled && !editingSlot.slotId && (
                <div className="rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2">
                  <label className="flex items-center justify-between gap-2 cursor-pointer select-none">
                    <span className="text-xs font-bold text-zinc-200">
                      هل المهمة كبيرة وممتدة على أكثر من يوم؟
                    </span>
                    <input
                      type="checkbox"
                      checked={!!editingSlot.multiDayEnabled}
                      onChange={(e) =>
                        setEditingSlot({
                          ...editingSlot,
                          multiDayEnabled: e.target.checked,
                          multiDayCount: editingSlot.multiDayCount || 2,
                        })
                      }
                      className="rounded border-white/20 bg-black/40 size-4 accent-sky-500 cursor-pointer"
                    />
                  </label>

                  {editingSlot.multiDayEnabled && (
                    <div className="mt-2.5 pt-2 border-t border-white/10 flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-[0.68rem]">
                        <span className="text-zinc-300 font-bold">عدد الأيام المطلوبة:</span>
                        <span className="text-sky-300 text-[0.62rem]">
                          تُقسم تلقائياً (1/{editingSlot.multiDayCount || 2}، 2/{editingSlot.multiDayCount || 2}...)
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {[2, 3, 4, 5].map((cnt) => {
                          const active = (editingSlot.multiDayCount || 2) === cnt;
                          return (
                            <button
                              key={cnt}
                              type="button"
                              onClick={() => setEditingSlot({ ...editingSlot, multiDayCount: cnt })}
                              className={cn(
                                "h-7 rounded-lg border text-[0.7rem] font-bold transition cursor-pointer",
                                active
                                  ? "border-sky-400 bg-sky-500/25 text-sky-100"
                                  : "border-white/10 bg-black/40 text-zinc-400 hover:border-white/20 hover:text-zinc-200"
                              )}
                            >
                              {cnt === 2 ? "يومين" : `${cnt} أيام`}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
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

          <DialogFooter className="p-3 sm:p-3.5 border-t border-white/10 bg-[#0c0b14] shrink-0 flex flex-wrap items-center justify-between gap-2">
            {editingSlot?.slotId ? (
              <div className="flex items-center gap-1.5">
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={handleDeleteSlot}
                  className="gap-1 bg-rose-500/10 text-rose-300 border border-rose-500/30 hover:bg-rose-500/20 text-xs h-8"
                >
                  <Trash2 className="size-3" />
                  <span>حذف</span>
                </Button>
                {!editingSlot.completed && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const origDate = editingSlot.originalDate || editingSlot.date;
                      const origHour =
                        editingSlot.originalHour !== undefined ? editingSlot.originalHour : editingSlot.hour;
                      actions.splitSlotToNextDay(currentWeekKey, origDate, origHour, editingSlot.slotId!);
                      toast.success("تم حفظ إنجاز اليوم (1/2) وإضافة الاستكمال لغداً (2/2)!");
                      setSlotModalOpen(false);
                      setEditingSlot(null);
                    }}
                    className="gap-1 border-sky-500/30 bg-sky-500/10 text-sky-200 hover:bg-sky-500/20 text-xs h-8"
                    title="يحفظ شغل اليوم كمنجز (1/2) ويضيف الجزء الثاني (2/2) في الغد"
                  >
                    <span>استكمال غداً (1/2 ← 2/2)</span>
                  </Button>
                )}
              </div>
            ) : <span />}

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSlotModalOpen(false)}
                className="text-xs h-8 hover:bg-white/5"
              >
                إلغاء
              </Button>
              <Button
                size="sm"
                onClick={handleSaveSlot}
                className="bg-brain-gradient text-white text-xs font-bold h-8 shadow-md shadow-purple-900/40"
              >
                {editingSlot?.slotId ? "حفظ التعديل" : "إضافة للجدول"}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 4. Independent Resource Picker Modal (Life Goals, Passion Courses, Problems) */}
      <Dialog open={resourcePickerOpen} onOpenChange={setResourcePickerOpen}>
        <DialogContent className="max-w-2xl bg-[#0e0d16] border-white/10 text-right p-0 max-h-[88vh] flex flex-col overflow-hidden shadow-2xl" dir="rtl">
          <DialogHeader className="p-4 pb-3 border-b border-white/10 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <DialogTitle className="text-base font-black text-white flex items-center gap-2">
                <Sparkles className="size-4.5 text-violet-400" />
                <span>ربط المهمة بهدف أو كورس أو مشكلة</span>
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs text-zinc-400 mt-1">
              اختر مصدراً لملء اسم المهمة ونوعها ولونها ورابطها بضغطة واحدة دون كتابة يدوية.
            </DialogDescription>

            {/* Search Input */}
            <div className="relative mt-2.5">
              <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 size-3.5 text-zinc-400" />
              <Input
                value={resourceSearch}
                onChange={(e) => setResourceSearch(e.target.value)}
                placeholder="بحث في الأهداف، أسماء الكورسات، الدروس، المشاكل..."
                className="h-8 pr-8 bg-black/40 border-white/10 text-xs text-white placeholder:text-zinc-500"
              />
              {resourceSearch && (
                <button
                  type="button"
                  onClick={() => setResourceSearch("")}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white text-xs cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Tabs Switcher */}
            <div className="flex items-center gap-1.5 pt-2.5">
              <button
                type="button"
                onClick={() => setResourcePickerTab("self")}
                className={cn(
                  "px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer",
                  resourcePickerTab === "self"
                    ? "bg-purple-600 text-white shadow-md shadow-purple-900/40"
                    : "bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10"
                )}
              >
                <Target className="size-3" />
                <span>أهداف الحياة والنفس ({filteredSelfGoals.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setResourcePickerTab("passion")}
                className={cn(
                  "px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer",
                  resourcePickerTab === "passion"
                    ? "bg-amber-600 text-white shadow-md shadow-amber-900/40"
                    : "bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10"
                )}
              >
                <BookOpen className="size-3" />
                <span>الشغف والكورسات ({filteredPassionRoles.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setResourcePickerTab("problems")}
                className={cn(
                  "px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer",
                  resourcePickerTab === "problems"
                    ? "bg-rose-600 text-white shadow-md shadow-rose-900/40"
                    : "bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10"
                )}
              >
                <Puzzle className="size-3" />
                <span>المشاكل قيد التركيز ({filteredProblems.length})</span>
              </button>
            </div>
          </DialogHeader>

          {/* Tab Content Scrolling Body */}
          <div className="flex-1 overflow-y-auto thin-scrollbar p-4 space-y-3">
            {/* Tab 1: Self & Life Role Goals */}
            {resourcePickerTab === "self" && (
              <div className="space-y-2">
                {filteredSelfGoals.length === 0 ? (
                  <p className="text-xs text-zinc-500 text-center py-8">
                    {resourceSearch ? "لا توجد أهداف تطابق بحثك" : "لا توجد أهداف مسجلة لهذا الأسبوع في أدوار الحياة والنفس"}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {filteredSelfGoals.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => {
                          if (editingSlot) {
                            setEditingSlot({
                              ...editingSlot,
                              title: g.goal,
                              type: g.type,
                              color: g.color,
                            });
                          }
                          setResourcePickerOpen(false);
                          toast.success(`تم اختيار: "${g.goal}"`);
                        }}
                        className="p-3 rounded-xl border border-white/10 bg-white/[0.02] hover:bg-purple-950/20 hover:border-purple-500/40 text-right transition flex flex-col gap-1.5 cursor-pointer group"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[0.65rem] font-bold text-purple-300 bg-purple-500/15 border border-purple-500/30 px-2 py-0.5 rounded-md">
                            {g.roleName}
                          </span>
                          <span className="text-[0.6rem] text-zinc-500 group-hover:text-purple-300 transition">
                            اختر هذا الهدف ↵
                          </span>
                        </div>
                        <p className="text-xs text-zinc-200 font-bold leading-relaxed line-clamp-2">
                          {g.goal}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab 2: Passion Roles & Courses & Lessons */}
            {resourcePickerTab === "passion" && (
              <div className="space-y-3">
                {filteredPassionRoles.length === 0 ? (
                  <p className="text-xs text-zinc-500 text-center py-8">
                    {resourceSearch ? "لا توجد كورسات أو أدوار شغف تطابق بحثك" : "لا توجد أدوار شغف مسجلة لهذا الأسبوع"}
                  </p>
                ) : (() => {
                  // Determine active role
                  const activeRole =
                    filteredPassionRoles.find((r) => r.id === selectedPassionRoleId) ||
                    filteredPassionRoles[0];
                  const colorMeta =
                    ROLE_COLOR_PALETTE.find((c) => c.key === activeRole.color) || ROLE_COLOR_PALETTE[0];
                  const hasLinkedCourse = Boolean(activeRole.course && activeRole.courseLessons.length > 0);

                  const freshLessons = activeRole.uncompletedLessons.filter((l) => {
                    const detail = getLessonSlotDetail(l);
                    return !detail || detail.slotId === editingSlot?.slotId;
                  });

                  const alreadySlottedLessons = activeRole.uncompletedLessons.filter((l) => {
                    const detail = getLessonSlotDetail(l);
                    return detail && detail.slotId !== editingSlot?.slotId;
                  });

                  // The next chronological lesson available to slot
                  const nextSpotlightLesson = freshLessons.length > 0 ? freshLessons[0] : null;

                  return (
                    <div className="space-y-3">
                      {/* 1. Horizontal Course / Role Switcher (Pills) */}
                      {filteredPassionRoles.length > 1 && (
                        <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 thin-scrollbar">
                          {filteredPassionRoles.map((r) => {
                            const isSelected = r.id === activeRole.id;
                            const rColorMeta =
                              ROLE_COLOR_PALETTE.find((c) => c.key === r.color) || ROLE_COLOR_PALETTE[0];
                            const label = r.course ? r.course.title : r.roleName;
                            const unslottedCount = r.uncompletedLessons.filter((l) => {
                              const d = getLessonSlotDetail(l);
                              return !d || d.slotId === editingSlot?.slotId;
                            }).length;

                            return (
                              <button
                                key={r.id}
                                type="button"
                                onClick={() => setSelectedPassionRoleId(r.id)}
                                className={cn(
                                  "px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-2 shrink-0 cursor-pointer border",
                                  isSelected
                                    ? "bg-amber-500/20 border-amber-500/60 text-white shadow-sm shadow-amber-950/40"
                                    : "bg-white/[0.03] border-white/10 text-zinc-400 hover:text-white hover:bg-white/[0.07]"
                                )}
                              >
                                <span className={cn("size-2 rounded-full shrink-0", rColorMeta.bg)} />
                                <span className="truncate max-w-[140px] sm:max-w-[180px]">{label}</span>
                                {r.course && (
                                  <span
                                    className={cn(
                                      "text-[0.6rem] font-mono px-1.5 py-0.5 rounded-md",
                                      isSelected
                                        ? "bg-amber-400/30 text-amber-200 border border-amber-400/40"
                                        : "bg-white/10 text-zinc-400"
                                    )}
                                  >
                                    {unslottedCount} متاح
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* 2. Active Role & Course Card */}
                      <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-3.5 space-y-3 shadow-lg">
                        {/* Header: Role Name, Course Badge, General Goal Button */}
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-2">
                            <span className={cn("size-2.5 rounded-full shrink-0", colorMeta.bg)} />
                            <span className="font-black text-sm text-white">{activeRole.roleName}</span>
                            {activeRole.course && (
                              <span className="text-[0.65rem] font-mono font-bold text-amber-300 bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 rounded-md flex items-center gap-1">
                                <BookOpen className="size-3 text-amber-400" />
                                <span>{activeRole.course.title}</span>
                                <span className="text-zinc-400">({activeRole.uncompletedLessons.length} متبقي)</span>
                              </span>
                            )}
                          </div>

                          {activeRole.goal && (
                            <button
                              type="button"
                              onClick={() => {
                                if (editingSlot) {
                                  setEditingSlot({
                                    ...editingSlot,
                                    title: activeRole.goal,
                                    type: "passion",
                                    color: activeRole.color,
                                  });
                                }
                                setResourcePickerOpen(false);
                                toast.success(`تم اختيار: "${activeRole.goal}"`);
                              }}
                              className="text-[0.62rem] font-bold px-2.5 py-1 rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20 transition cursor-pointer"
                            >
                              اختيار الهدف العام للشغف 🎯
                            </button>
                          )}
                        </div>

                        {/* If Course has lessons */}
                        {hasLinkedCourse ? (
                          <div className="space-y-3 pt-1">
                            {/* 3. Next Up Spotlight Card (الدرس التالي المقترح في مسارك) */}
                            {nextSpotlightLesson && (
                              <div className="relative overflow-hidden rounded-xl border border-amber-500/40 bg-gradient-to-r from-amber-950/40 via-purple-950/30 to-black/50 p-3 shadow-md">
                                <div className="flex items-center justify-between gap-2 mb-1.5">
                                  <div className="flex items-center gap-1.5 text-[0.65rem] font-bold text-amber-300 uppercase tracking-wider">
                                    <Sparkles className="size-3.5 text-amber-400 animate-pulse" />
                                    <span>الدرس القادم في مسارك ⚡ (تسكين فوري)</span>
                                  </div>
                                  <span className="text-[0.6rem] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 border border-amber-500/30">
                                    درس رقم {nextSpotlightLesson.order || 1}
                                  </span>
                                </div>

                                <div className="flex items-center justify-between gap-3">
                                  <p className="text-xs text-white font-bold leading-snug flex-1 truncate">
                                    {cleanLessonTitle(nextSpotlightLesson.title)}
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (editingSlot) {
                                        const coursePrefix = activeRole.course ? `[${activeRole.course.title}] ` : "";
                                        const cleanTitle = cleanLessonTitle(nextSpotlightLesson.title);
                                        setEditingSlot({
                                          ...editingSlot,
                                          title: `${coursePrefix}${cleanTitle}`,
                                          type: "study",
                                          color: activeRole.color || activeRole.course?.color || "violet",
                                          linkedId: nextSpotlightLesson.id,
                                          notes: editingSlot.notes || `كورس: ${activeRole.course?.title || ""}`,
                                        });
                                      }
                                      setResourcePickerOpen(false);
                                      toast.success(`تم اختيار الدرس التالي: "${cleanLessonTitle(nextSpotlightLesson.title)}" 🚀`);
                                    }}
                                    className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-black text-xs transition shadow-md shadow-amber-950/50 cursor-pointer shrink-0 flex items-center gap-1"
                                  >
                                    <span>تسكين هذا الدرس الآن</span>
                                    <span>↵</span>
                                  </button>
                                </div>
                              </div>
                            )}

                            {/* 4. Sub-Tabs: Available vs Scheduled */}
                            <div className="flex items-center gap-1.5 p-1 bg-black/40 rounded-xl border border-white/5">
                              <button
                                type="button"
                                onClick={() => setPassionLessonsView("available")}
                                className={cn(
                                  "flex-1 py-1.5 px-2.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer",
                                  passionLessonsView === "available"
                                    ? "bg-sky-500/20 border border-sky-500/40 text-sky-200 shadow-sm"
                                    : "text-zinc-400 hover:text-white hover:bg-white/5"
                                )}
                              >
                                <Sparkles className="size-3 text-sky-400" />
                                <span>الدروس المتاحة للجدولة ({freshLessons.length})</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => setPassionLessonsView("scheduled")}
                                className={cn(
                                  "flex-1 py-1.5 px-2.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer",
                                  passionLessonsView === "scheduled"
                                    ? "bg-amber-500/20 border border-amber-500/40 text-amber-200 shadow-sm"
                                    : "text-zinc-400 hover:text-white hover:bg-white/5"
                                )}
                              >
                                <Calendar className="size-3 text-amber-400" />
                                <span>مجدولة هذا الأسبوع ({alreadySlottedLessons.length})</span>
                              </button>
                            </div>

                            {/* 5. Lessons Body depending on Sub-Tab */}
                            {passionLessonsView === "available" && (
                              <div className="space-y-1.5">
                                {freshLessons.length === 0 ? (
                                  <div className="text-center py-6 px-4 bg-black/20 rounded-xl border border-white/5 space-y-1.5">
                                    <p className="text-xs font-bold text-zinc-300">
                                      {activeRole.uncompletedLessons.length === 0
                                        ? "🎉 رائع! تم إكمال جميع دروس هذا الكورس."
                                        : "جميع الدروس المتبقية مجدولة بالفعل في جدول هذا الأسبوع!"}
                                    </p>
                                    {alreadySlottedLessons.length > 0 && (
                                      <p className="text-[0.68rem] text-zinc-500">
                                        يمكنك التبديل إلى تبويب "مجدولة هذا الأسبوع" لنقل أي درس إلى موعد اليوم بضغطة واحدة.
                                      </p>
                                    )}
                                  </div>
                                ) : (
                                  <div className="grid grid-cols-1 gap-1.5 max-h-56 overflow-y-auto thin-scrollbar pr-0.5">
                                    {freshLessons.map((l) => {
                                      const cleanTitle = cleanLessonTitle(l.title);
                                      return (
                                        <button
                                          key={l.id}
                                          type="button"
                                          onClick={() => {
                                            if (editingSlot) {
                                              const coursePrefix = activeRole.course ? `[${activeRole.course.title}] ` : "";
                                              setEditingSlot({
                                                ...editingSlot,
                                                title: `${coursePrefix}${cleanTitle}`,
                                                type: "study",
                                                color: activeRole.color || activeRole.course?.color || "violet",
                                                linkedId: l.id,
                                                notes: editingSlot.notes || `كورس: ${activeRole.course?.title || ""}`,
                                              });
                                            }
                                            setResourcePickerOpen(false);
                                            toast.success(`تم اختيار الدرس: "${cleanTitle}" 🚀`);
                                          }}
                                          className="p-2 rounded-xl border border-white/10 bg-black/40 hover:bg-sky-950/30 hover:border-sky-500/40 text-right transition flex items-center justify-between gap-2 cursor-pointer group"
                                        >
                                          <div className="flex items-center gap-2 min-w-0 flex-1">
                                            <span className="size-5 rounded-md bg-white/5 border border-white/10 text-[0.65rem] font-mono font-bold flex items-center justify-center text-zinc-300 shrink-0">
                                              {l.order || "•"}
                                            </span>
                                            <span className="text-xs text-white font-bold leading-snug break-words flex-1">
                                              {cleanTitle}
                                            </span>
                                          </div>
                                          <span className="text-[0.62rem] font-bold text-sky-300 bg-sky-500/15 border border-sky-500/30 px-2.5 py-0.5 rounded-md shrink-0 group-hover:bg-sky-500/25 transition">
                                            تسكين الدرس ↵
                                          </span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            )}

                            {passionLessonsView === "scheduled" && (
                              <div className="space-y-1.5">
                                {alreadySlottedLessons.length === 0 ? (
                                  <div className="text-center py-6 px-4 bg-black/20 rounded-xl border border-white/5">
                                    <p className="text-xs text-zinc-400">
                                      لا توجد أي دروس من هذا الكورس مجدولة في هذا الأسبوع حتى الآن.
                                    </p>
                                  </div>
                                ) : (
                                  <div className="grid grid-cols-1 gap-1.5 max-h-56 overflow-y-auto thin-scrollbar pr-0.5">
                                    {alreadySlottedLessons.map((l) => {
                                      const slotInfo = getLessonSlotDetail(l)!;
                                      const cleanTitle = cleanLessonTitle(l.title);
                                      return (
                                        <div
                                          key={l.id}
                                          className="p-2.5 rounded-xl border border-amber-500/30 bg-amber-950/20 flex items-center justify-between gap-2"
                                        >
                                          <div className="flex items-center gap-2 min-w-0 flex-1">
                                            <span className="size-5 rounded-md bg-amber-500/20 border border-amber-500/40 text-[0.65rem] font-mono font-bold flex items-center justify-center text-amber-300 shrink-0">
                                              {l.order || "•"}
                                            </span>
                                            <div className="flex flex-col min-w-0 flex-1">
                                              <span className="text-xs text-zinc-100 font-bold leading-snug break-words">
                                                {cleanTitle}
                                              </span>
                                              <span className="text-[0.6rem] text-amber-300/90 font-mono mt-0.5 flex items-center gap-1">
                                                <span>📅 مجدول حالياً:</span>
                                                <strong className="text-white">يوم {slotInfo.dayName}</strong>
                                                <span>(ساعة {formatHour(slotInfo.hour)})</span>
                                              </span>
                                            </div>
                                          </div>

                                          <button
                                            type="button"
                                            onClick={() => {
                                              if (editingSlot) {
                                                // 1. Delete from old day to avoid duplicate!
                                                const origWeekKey = startOfWeek(new Date(slotInfo.dateStr + "T00:00:00"));
                                                actions.deleteScheduleSlot(
                                                  origWeekKey,
                                                  slotInfo.dateStr,
                                                  slotInfo.hour,
                                                  slotInfo.slotId
                                                );

                                                // 2. Assign to current slot
                                                const coursePrefix = activeRole.course ? `[${activeRole.course.title}] ` : "";
                                                setEditingSlot({
                                                  ...editingSlot,
                                                  title: `${coursePrefix}${cleanTitle}`,
                                                  type: "study",
                                                  color: activeRole.color || activeRole.course?.color || "violet",
                                                  linkedId: l.id,
                                                  notes: editingSlot.notes || `كورس: ${activeRole.course?.title || ""}`,
                                                });

                                                // 3. Update lesson date in Study Planner
                                                if (editingSlot.date) {
                                                  actions.scheduleLesson(l.id, editingSlot.date);
                                                }
                                              }
                                              setResourcePickerOpen(false);
                                              toast.success(
                                                `تم نقل الدرس "${cleanTitle}" من يوم ${slotInfo.dayName} إلى اليوم بنجاح! 🚀`
                                              );
                                            }}
                                            className="text-[0.62rem] font-bold px-2.5 py-1 rounded-lg border border-amber-400 bg-amber-500 hover:bg-amber-400 text-black flex items-center gap-1 transition cursor-pointer shrink-0 shadow-md shadow-amber-950/40"
                                          >
                                            <Zap className="size-3" />
                                            <span>نقل إلى اليوم ⚡</span>
                                          </button>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="py-4 text-center text-xs text-zinc-500">
                            هذا الدور غير مربوط بكورس تعليمي حالياً، يمكنك اختيار الهدف العام أعلاه لتسكينه.
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Tab 3: Solving Focus Problems */}
            {resourcePickerTab === "problems" && (
              <div className="space-y-2">
                {filteredProblems.length === 0 ? (
                  <p className="text-xs text-zinc-500 text-center py-8">
                    {resourceSearch ? "لا توجد مشاكل تطابق بحثك" : "لا توجد مشاكل قيد الحل والتركيز"}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {filteredProblems.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          if (editingSlot) {
                            setEditingSlot({
                              ...editingSlot,
                              title: p.title,
                              type: "problem",
                              color: "rose",
                              linkedId: p.id,
                              notes: p.personalStory?.trim()
                                ? `مشكلة: ${p.personalStory.trim()}`
                                : p.area
                                ? `المجال: ${p.area}`
                                : editingSlot.notes,
                            });
                          }
                          setResourcePickerOpen(false);
                          toast.success(`تم اختيار المشكلة: "${p.title}"`);
                        }}
                        className="p-3 rounded-xl border border-white/10 bg-white/[0.02] hover:bg-rose-950/20 hover:border-rose-500/40 text-right transition flex flex-col gap-1.5 cursor-pointer group"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[0.65rem] font-bold text-rose-300 bg-rose-500/15 border border-rose-500/30 px-2 py-0.5 rounded-md">
                            {p.area || "مشكلة قيد الحل"}
                          </span>
                          <span className="text-[0.6rem] text-zinc-500 group-hover:text-rose-300 transition">
                            اختر المشكلة ↵
                          </span>
                        </div>
                        <p className="text-xs text-zinc-200 font-bold leading-relaxed line-clamp-2">
                          {p.title}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <DialogFooter className="p-3 border-t border-white/10 bg-[#0c0b14] shrink-0 flex items-center justify-end">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setResourcePickerOpen(false)}
              className="text-xs h-8 hover:bg-white/5"
            >
              إغلاق
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 5. Sub-Dialog for Repeat Days Configuration */}
      <Dialog open={repeatModalOpen} onOpenChange={setRepeatModalOpen}>
        <DialogContent className="max-w-md bg-[#0f0e17] border-white/10 text-right p-4 max-h-[85vh] flex flex-col gap-3 shadow-2xl" dir="rtl">
          <DialogHeader className="pb-2 border-b border-white/10 shrink-0">
            <DialogTitle className="text-base font-black text-white flex items-center gap-2">
              <Repeat className="size-4 text-violet-400" />
              <span>تكرار المهمة في أيام الأسبوع</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              حدد الأيام التي ترغب في تثبيت هذا النشاط فيها بصورة متكررة في جدولك.
            </DialogDescription>
          </DialogHeader>

          {editingSlot && (
            <div className="flex flex-col gap-3">
              {/* Enable / Disable Checkbox */}
              <label className="flex items-center justify-between p-2.5 rounded-xl border border-white/10 bg-white/[0.02] cursor-pointer select-none">
                <span className="text-xs font-bold text-zinc-200">
                  تفعيل تكرار هذا النشاط في الأسبوع
                </span>
                <input
                  type="checkbox"
                  checked={editingSlot.repeatEnabled}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setEditingSlot({
                      ...editingSlot,
                      repeatEnabled: checked,
                      repeatDays: checked ? [0, 1, 2, 3, 4, 5] : [],
                    });
                  }}
                  className="rounded border-white/20 bg-black/40 size-4 text-violet-500 cursor-pointer accent-violet-600"
                />
              </label>

              {editingSlot.repeatEnabled && (
                <div className="flex flex-col gap-2.5 pt-1">
                  {/* Presets header */}
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-1 text-[0.65rem]">
                      <span className="text-zinc-300 font-bold flex items-center gap-1">
                        <Sparkles className="size-3 text-amber-400" />
                        <span>قوالب تكرار سريعة:</span>
                      </span>
                      <span className="text-[0.6rem] text-violet-300/80 font-mono font-medium">
                        {editingSlot.repeatDays.length === 7
                          ? "كل الأسبوع (7 أيام)"
                          : editingSlot.repeatDays.length > 0
                          ? `${editingSlot.repeatDays.length} أيام مختارة`
                          : "لم يتم اختيار أيام"}
                      </span>
                    </div>

                    {/* Preset buttons */}
                    <div className="flex flex-wrap items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setRepeatRangeStart(0);
                          setRepeatRangeEnd(5);
                          setEditingSlot({ ...editingSlot, repeatDays: [0, 1, 2, 3, 4, 5] });
                        }}
                        className={cn(
                          "px-2 py-1 rounded-md text-[0.62rem] font-medium border transition cursor-pointer",
                          editingSlot.repeatDays.length === 6 && !editingSlot.repeatDays.includes(6)
                            ? "bg-violet-600 text-white border-violet-400 shadow-sm"
                            : "bg-white/5 text-zinc-400 border-white/10 hover:text-white hover:bg-white/10"
                        )}
                      >
                        السبت - الخميس (6 أيام)
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setRepeatRangeStart(1);
                          setRepeatRangeEnd(4);
                          setEditingSlot({ ...editingSlot, repeatDays: [1, 2, 3, 4] });
                        }}
                        className={cn(
                          "px-2 py-1 rounded-md text-[0.62rem] font-medium border transition cursor-pointer",
                          editingSlot.repeatDays.length === 4 &&
                            [1, 2, 3, 4].every((d) => editingSlot.repeatDays.includes(d))
                            ? "bg-violet-600 text-white border-violet-400 shadow-sm"
                            : "bg-white/5 text-zinc-400 border-white/10 hover:text-white hover:bg-white/10"
                        )}
                      >
                        الأحد - الأربعاء (4 أيام)
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setRepeatRangeStart(1);
                          setRepeatRangeEnd(5);
                          setEditingSlot({ ...editingSlot, repeatDays: [1, 2, 3, 4, 5] });
                        }}
                        className={cn(
                          "px-2 py-1 rounded-md text-[0.62rem] font-medium border transition cursor-pointer",
                          editingSlot.repeatDays.length === 5 &&
                            !editingSlot.repeatDays.includes(0) &&
                            !editingSlot.repeatDays.includes(6)
                            ? "bg-violet-600 text-white border-violet-400 shadow-sm"
                            : "bg-white/5 text-zinc-400 border-white/10 hover:text-white hover:bg-white/10"
                        )}
                      >
                        الأحد - الخميس (5 أيام)
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setRepeatRangeStart(0);
                          setRepeatRangeEnd(6);
                          setEditingSlot({ ...editingSlot, repeatDays: [0, 1, 2, 3, 4, 5, 6] });
                        }}
                        className={cn(
                          "px-2 py-1 rounded-md text-[0.62rem] font-medium border transition cursor-pointer",
                          editingSlot.repeatDays.length === 7
                            ? "bg-violet-600 text-white border-violet-400 shadow-sm"
                            : "bg-white/5 text-zinc-400 border-white/10 hover:text-white hover:bg-white/10"
                        )}
                      >
                        كل الأيام (7)
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setEditingSlot({ ...editingSlot, repeatDays: [0, 6] });
                        }}
                        className={cn(
                          "px-2 py-1 rounded-md text-[0.62rem] font-medium border transition cursor-pointer",
                          editingSlot.repeatDays.length === 2 &&
                            editingSlot.repeatDays.includes(0) &&
                            editingSlot.repeatDays.includes(6)
                            ? "bg-violet-600 text-white border-violet-400 shadow-sm"
                            : "bg-white/5 text-zinc-400 border-white/10 hover:text-white hover:bg-white/10"
                        )}
                      >
                        عطلة الأسبوع (جمعة وسبت)
                      </button>

                      {editingSlot.repeatDays.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setEditingSlot({ ...editingSlot, repeatDays: [] })}
                          className="px-2 py-1 rounded-md text-[0.62rem] font-medium border border-rose-500/20 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                        >
                          مسح
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Mode switcher: Range vs Individual */}
                  <div className="flex flex-wrap items-center justify-between gap-2 p-1.5 rounded-lg bg-black/40 border border-white/5">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setRepeatSelectMode("range")}
                        className={cn(
                          "px-2 py-0.5 rounded text-[0.62rem] font-medium transition cursor-pointer",
                          repeatSelectMode === "range"
                            ? "bg-violet-600 text-white shadow-sm"
                            : "text-zinc-400 hover:text-white"
                        )}
                      >
                        نطاق متصل (من .. إلى)
                      </button>
                      <button
                        type="button"
                        onClick={() => setRepeatSelectMode("individual")}
                        className={cn(
                          "px-2 py-0.5 rounded text-[0.62rem] font-medium transition cursor-pointer",
                          repeatSelectMode === "individual"
                            ? "bg-violet-600 text-white shadow-sm"
                            : "text-zinc-400 hover:text-white"
                        )}
                      >
                        أيام فردية (تحديد حر)
                      </button>
                    </div>

                    {repeatSelectMode === "range" && (
                      <div className="flex items-center gap-1.5 text-[0.62rem]">
                        <span className="text-zinc-500">من:</span>
                        <select
                          value={repeatRangeStart}
                          onChange={(e) => {
                            const newStart = parseInt(e.target.value, 10);
                            setRepeatRangeStart(newStart);
                            const range = getDayRange(newStart, repeatRangeEnd);
                            setEditingSlot({ ...editingSlot, repeatDays: range });
                          }}
                          className="bg-black/60 border border-white/15 rounded px-1.5 py-0.5 text-zinc-200 text-[0.62rem] cursor-pointer"
                        >
                          {DAY_NAMES.map((name, idx) => (
                            <option key={idx} value={idx}>
                              {name}
                            </option>
                          ))}
                        </select>

                        <span className="text-zinc-500">إلى:</span>
                        <select
                          value={repeatRangeEnd}
                          onChange={(e) => {
                            const newEnd = parseInt(e.target.value, 10);
                            setRepeatRangeEnd(newEnd);
                            const range = getDayRange(repeatRangeStart, newEnd);
                            setEditingSlot({ ...editingSlot, repeatDays: range });
                          }}
                          className="bg-black/60 border border-white/15 rounded px-1.5 py-0.5 text-zinc-200 text-[0.62rem] cursor-pointer"
                        >
                          {DAY_NAMES.map((name, idx) => (
                            <option key={idx} value={idx}>
                              {name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  {/* 7 Days interactive buttons */}
                  <div className="grid grid-cols-7 gap-1">
                    {weekDays.map((wd, idx) => {
                      const isSelected = editingSlot.repeatDays.includes(idx);
                      return (
                        <button
                          key={wd.dateStr}
                          type="button"
                          onClick={() => {
                            if (repeatSelectMode === "range") {
                              if (repeatRangeStep === "start") {
                                setRepeatRangeStart(idx);
                                setRepeatRangeStep("end");
                                setEditingSlot({
                                  ...editingSlot,
                                  repeatDays: [idx],
                                });
                              } else {
                                setRepeatRangeEnd(idx);
                                setRepeatRangeStep("start");
                                const range = getDayRange(repeatRangeStart, idx);
                                setEditingSlot({
                                  ...editingSlot,
                                  repeatDays: range,
                                });
                              }
                            } else {
                              const newDays = isSelected
                                ? editingSlot.repeatDays.filter((d) => d !== idx)
                                : [...editingSlot.repeatDays, idx].sort((a, b) => a - b);
                              setEditingSlot({
                                ...editingSlot,
                                repeatDays: newDays,
                              });
                            }
                          }}
                          className={cn(
                            "flex flex-col items-center justify-center py-1.5 rounded-lg border text-center transition cursor-pointer relative",
                            isSelected
                              ? "bg-violet-600/30 border-violet-400 text-violet-200 font-bold shadow-sm ring-1 ring-violet-500/40"
                              : "bg-black/30 border-white/10 text-zinc-500 hover:text-zinc-300 hover:border-white/20"
                          )}
                        >
                          <span className="text-[0.65rem]">{wd.name}</span>
                          <span className="text-[0.55rem] font-mono opacity-70">{wd.dayNum}</span>
                          {repeatSelectMode === "range" &&
                            isSelected &&
                            (idx === repeatRangeStart || idx === repeatRangeEnd) && (
                              <span className="absolute -top-1 -right-1 size-2 rounded-full bg-violet-400 ring-2 ring-black" />
                            )}
                        </button>
                      );
                    })}
                  </div>

                  {repeatSelectMode === "range" && (
                    <p className="text-[0.6rem] text-zinc-400 text-center">
                      {repeatRangeStep === "start"
                        ? "انقر على يوم لتحديده كيوم بداية النطاق"
                        : `تم اختيار ${DAY_NAMES[repeatRangeStart]}، الآن انقر على يوم النهاية لتحديد كل الأيام بينهما`}
                    </p>
                  )}

                  {editingSlot.repeatDays.length === 0 && (
                    <p className="text-[0.62rem] text-rose-300 font-medium text-center">
                      يرجى تحديد يوم واحد على الأقل للتكرار.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          <DialogFooter className="pt-2 border-t border-white/10 shrink-0 flex items-center justify-end">
            <Button
              type="button"
              size="sm"
              onClick={() => setRepeatModalOpen(false)}
              className="bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs h-8 px-4"
            >
              تم واعتماد التكرار
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>


      {/* Batch Rename Confirmation Dialog for identical recurring tasks */}
      <Dialog
        open={Boolean(batchRenameConfirm)}
        onOpenChange={(open) => {
          if (!open) setBatchRenameConfirm(null);
        }}
      >
        <DialogContent className="max-w-md bg-[#12101e] border-purple-500/30 text-right p-4 shadow-2xl" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-white flex items-center gap-2">
              <RotateCcw className="size-4 text-purple-400" />
              <span>تعديل اسم المهمة المكررة</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-300 leading-relaxed mt-2">
              وجدنا <strong>{batchRenameConfirm?.matchCount}</strong> مهام في جدول هذا الأسبوع تحمل نفس الاسم القديم:
              <span className="text-amber-300 font-bold block mt-1">"{batchRenameConfirm?.oldTitle}"</span>
              هل تريد تغيير الاسم لهذه المهمة فقط، أم تحديث جميع المهام المماثلة في الأسبوع إلى:
              <span className="text-emerald-300 font-bold block mt-1">"{batchRenameConfirm?.newTitle}"</span>
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-white/10 pt-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (!batchRenameConfirm || !editingSlot?.slotId) return;
                const { pendingSlot } = batchRenameConfirm;
                executeSaveSlot(
                  pendingSlot.origDate,
                  pendingSlot.origHour,
                  pendingSlot.targetDate,
                  pendingSlot.finalHour,
                  editingSlot.slotId,
                  pendingSlot.isMoved,
                  pendingSlot.patch
                );
                setBatchRenameConfirm(null);
                setSlotModalOpen(false);
                setEditingSlot(null);
              }}
              className="text-xs border-white/10 text-zinc-300 hover:text-white w-full sm:w-auto"
            >
              هذه المهمة فقط
            </Button>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setBatchRenameConfirm(null)}
                className="text-xs text-zinc-400 hover:text-white"
              >
                إلغاء
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  if (!batchRenameConfirm || !editingSlot?.slotId) return;
                  const { pendingSlot, oldTitle, newTitle, matchCount } = batchRenameConfirm;
                  actions.renameScheduleSlotsMatchingTitle(
                    currentWeekKey,
                    oldTitle,
                    newTitle,
                    {
                      color: editingSlot.color,
                      type: editingSlot.type,
                      notes: editingSlot.notes,
                    }
                  );
                  executeSaveSlot(
                    pendingSlot.origDate,
                    pendingSlot.origHour,
                    pendingSlot.targetDate,
                    pendingSlot.finalHour,
                    editingSlot.slotId,
                    pendingSlot.isMoved,
                    pendingSlot.patch
                  );
                  toast.success(`تم تحديث اسم جميع المهام (${matchCount}) إلى "${newTitle}" بنجاح! 🎯`);
                  setBatchRenameConfirm(null);
                  setSlotModalOpen(false);
                  setEditingSlot(null);
                }}
                className="bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-md shadow-purple-950/40 w-full sm:w-auto"
              >
                تحديث كل المهام المماثلة ({batchRenameConfirm?.matchCount}) ⚡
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
              <span>إدارة وتصميم الروتين</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              اضبط قواعد الروتين اليومية أو ارسم روتينك بخطواته الزمنية ونزّله في جدولك بضغطة واحدة.
            </DialogDescription>
          </DialogHeader>

          {/* Tabs: Time Rules vs Visual Step-by-Step Routine Builder */}
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1">
            <button
              type="button"
              onClick={() => setRoutineModalTab("rules")}
              className={cn(
                "rounded-lg py-1.5 text-xs font-bold transition cursor-pointer",
                routineModalTab === "rules"
                  ? "bg-purple-600/30 text-purple-100 border border-purple-400/40"
                  : "text-zinc-400 hover:text-zinc-200"
              )}
            >
              قواعد وتوقيتات الروتين
            </button>
            <button
              type="button"
              onClick={() => setRoutineModalTab("builder")}
              className={cn(
                "rounded-lg py-1.5 text-xs font-bold transition cursor-pointer",
                routineModalTab === "builder"
                  ? "bg-emerald-600/25 text-emerald-100 border border-emerald-400/40"
                  : "text-zinc-400 hover:text-zinc-200"
              )}
            >
              خريطة الروتين وخطواته
            </button>
          </div>

          {routineModalTab === "builder" ? (
            <div className="py-2">
              <RoutineBuilder weekKey={currentWeekKey} />
            </div>
          ) : (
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
                      <SelectValue>
                        {(val: string | null) =>
                          (val && BLOCK_TYPES[val as ScheduleBlockType]?.label) || val || "اختر الفئة"
                        }
                      </SelectValue>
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
                  <Select
                    value={newRuleHour}
                    onValueChange={(val) => {
                      if (!val) return;
                      setNewRuleHour(val);
                      const startNum = parseInt(val, 10);
                      if (newRuleEndHour !== "none" && parseInt(newRuleEndHour, 10) <= startNum) {
                        setNewRuleEndHour("none");
                      }
                    }}
                  >
                    <SelectTrigger className="h-8 text-xs bg-black/40 border-white/10">
                      <SelectValue>
                        {(val: string | null) =>
                          val !== null && val !== "" ? formatHourArabic(parseInt(val, 10)) : "اختر"
                        }
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent className="bg-[#12111d] border-white/10">
                      {ALL_HOURS.map((h) => (
                        <SelectItem key={h} value={String(h)} className="text-xs">
                          {formatHourArabic(h)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs text-zinc-300">ساعة النهاية (اختياري للمهام الممتدة)</Label>
                  <Select value={newRuleEndHour} onValueChange={(val) => val && setNewRuleEndHour(val)}>
                    <SelectTrigger className="h-8 text-xs bg-black/40 border-white/10">
                      <SelectValue>
                        {(val: string | null) =>
                          !val || val === "none"
                            ? "ساعة واحدة فقط"
                            : `إلى ${formatHourArabic(parseInt(val, 10))}`
                        }
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent className="bg-[#12111d] border-white/10">
                      <SelectItem value="none" className="text-xs">ساعة واحدة فقط</SelectItem>
                      {ALL_HOURS.filter((h) => h > parseInt(newRuleHour, 10)).map((h) => (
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
                    ? rule.endHour && rule.endHour > rule.hour && !rule.exactTime.includes("-")
                      ? `${rule.exactTime} إلى ${formatHourArabic(rule.endHour)}`
                      : rule.exactTime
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
          )}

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

      {/* 5. Add / Edit Role Modal (Sidebar) with Color Swatches, Sub-roles & Linked Sources */}
      <Dialog
        open={!!roleModalOpen}
        onOpenChange={(o, details) => {
          if (!o && (details as any)?.reason === "outside-press") return;
          if (!o) {
            setEditingSubRoleIdx(null);
            setRoleModalOpen(null);
          }
        }}
      >
        <DialogContent
          className="max-w-lg bg-[#0f0e17] border-white/10 text-right max-h-[90vh] overflow-y-auto"
          dir="rtl"
        >
          <DialogHeader>
            <DialogTitle className="text-base font-black text-white">
              {roleModalOpen?.roleId
                ? "تعديل الدور وتخصيص تفاصيله"
                : roleModalOpen?.category === "passion"
                ? "إضافة دور تجاه شغفك"
                : "إضافة دور من أدوارك الحياتية / المهنية"}
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              حدد طبيعة الدور (فردي أو مقسم لأدوار فرعية)، واربطه بمخطط الدراسة أو بنك المشاكل إذا رغبت.
            </DialogDescription>
          </DialogHeader>

          {roleModalOpen && (
            <div className="flex flex-col gap-4 py-2">
              {/* Mode Toggle: Single Role vs Compound Role */}
              <div className="flex rounded-xl bg-black/40 p-1 border border-white/10">
                <button
                  type="button"
                  onClick={() => setRoleModalOpen({ ...roleModalOpen, hasSubRoles: false })}
                  className={cn(
                    "flex-1 py-1.5 text-xs font-bold rounded-lg transition flex items-center justify-center gap-1.5",
                    !roleModalOpen.hasSubRoles
                      ? "bg-purple-600 text-white shadow-sm"
                      : "text-zinc-400 hover:text-white"
                  )}
                >
                  <span>🎯 دور فردي مباشر</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRoleModalOpen({ ...roleModalOpen, hasSubRoles: true })}
                  className={cn(
                    "flex-1 py-1.5 text-xs font-bold rounded-lg transition flex items-center justify-center gap-1.5",
                    roleModalOpen.hasSubRoles
                      ? "bg-purple-600 text-white shadow-sm"
                      : "text-zinc-400 hover:text-white"
                  )}
                >
                  <span>🌳 دور مركب (مقسم لأدوار فرعية)</span>
                </button>
              </div>

              {/* Role Name */}
              <div className="space-y-1">
                <Label className="text-xs text-zinc-300">
                  {roleModalOpen.hasSubRoles ? "اسم الدور الرئيسي" : "اسم الدور"}
                </Label>
                <Input
                  value={roleModalOpen.roleName}
                  onChange={(e) =>
                    setRoleModalOpen({ ...roleModalOpen, roleName: e.target.value })
                  }
                  placeholder={
                    roleModalOpen.category === "passion"
                      ? "مثال: مبرمج Front-end، كاتب ومفكر، صانع محتوى..."
                      : "مثال: رب أسرة، موظف شركة، رياضي، شريك..."
                  }
                  className="bg-black/40 border-white/10 text-xs text-white"
                  autoFocus
                />
              </div>

              {/* SINGLE ROLE FORM */}
              {!roleModalOpen.hasSubRoles && (
                <div className="flex flex-col gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3">
                  <div className="space-y-1">
                    <Label className="text-xs text-zinc-300">مصدر الهدف الأسبوعي</Label>
                    <div className="grid grid-cols-4 gap-1">
                      {[
                        { type: "custom", label: "✍️ نص حر" },
                        { type: "course", label: "📚 كورس" },
                        { type: "problem", label: "🧩 مسألة" },
                        { type: "goal", label: "🎯 هدف كبير" },
                      ].map((src) => {
                        const active = (roleModalOpen.linkedType || "custom") === src.type;
                        return (
                          <button
                            key={src.type}
                            type="button"
                            onClick={() =>
                              setRoleModalOpen({
                                ...roleModalOpen,
                                linkedType: src.type as RoleGoalSourceType,
                                linkedId: undefined,
                                linkedTitle: undefined,
                              })
                            }
                            className={cn(
                              "py-1 px-1 rounded text-[0.68rem] font-bold border transition text-center",
                              active
                                ? "bg-purple-500/20 border-purple-400 text-purple-200"
                                : "border-white/10 bg-black/30 text-zinc-400 hover:text-white"
                            )}
                          >
                            {src.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Based on source */}
                  {roleModalOpen.linkedType === "course" && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs text-zinc-300">اختر الكورس من مخطط الدراسة:</Label>
                        <span className="text-[0.65rem] text-sky-400 font-mono">
                          {state.courses?.length || 0} كورسات متاحة
                        </span>
                      </div>

                      {(!state.courses || state.courses.length === 0) ? (
                        <div className="p-4 rounded-xl border border-white/5 bg-black/40 text-center text-xs text-zinc-400">
                          لا توجد كورسات في مخطط الدراسة بعد. يمكنك إضافة كورس من صفحة «المخطط الدراسي».
                        </div>
                      ) : (
                        <div className="flex flex-col gap-1.5 max-h-56 overflow-y-auto pr-1">
                          {state.courses.map((c) => {
                            const count = (state.lessons || []).filter((l) => l.courseId === c.id).length;
                            const isSelected = roleModalOpen.linkedId === c.id;
                            return (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => {
                                  setRoleModalOpen({
                                    ...roleModalOpen,
                                    linkedId: c.id,
                                    linkedTitle: c.title,
                                    goal: `دراسة كورس: ${c.title}`,
                                  });
                                }}
                                className={cn(
                                  "flex items-center justify-between gap-2 p-2.5 rounded-xl border text-right transition cursor-pointer",
                                  isSelected
                                    ? "border-sky-400 bg-sky-500/20 text-white ring-1 ring-sky-400/50 shadow-md shadow-sky-950/30"
                                    : "border-white/10 bg-black/40 text-zinc-300 hover:border-white/20 hover:bg-white/[0.04]"
                                )}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className={cn(
                                    "size-2.5 rounded-full shrink-0",
                                    isSelected ? "bg-sky-400 ring-2 ring-sky-300/50 shadow-sm shadow-sky-400" : "bg-zinc-600"
                                  )} />
                                  <span className="font-bold text-xs truncate">{c.title}</span>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="text-[0.62rem] text-sky-300 bg-sky-500/15 border border-sky-500/30 px-2 py-0.5 rounded-full font-mono">
                                    {count} درس
                                  </span>
                                  {isSelected && <Check className="size-4 text-sky-400 stroke-[3]" />}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {roleModalOpen.linkedId && (
                        <p className="text-[0.68rem] text-sky-300 bg-sky-500/10 border border-sky-500/20 rounded-lg p-2 flex items-center gap-1.5">
                          <span>💡 تم اختيار «{roleModalOpen.linkedTitle}»! سيظهر لك كارت مخصص في الشريط الجانبي لتسكين دروسه بالأسبوع.</span>
                        </p>
                      )}
                    </div>
                  )}

                  {roleModalOpen.linkedType === "problem" && (
                    <div className="space-y-2">
                      <Label className="text-xs text-zinc-300">اختر مسألة من بنك المشاكل:</Label>
                      {(!state.problems || state.problems.length === 0) ? (
                        <div className="p-4 rounded-xl border border-white/5 bg-black/40 text-center text-xs text-zinc-400">
                          لا توجد مسائل مسجلة في بنك المشاكل بعد.
                        </div>
                      ) : (
                        <div className="flex flex-col gap-1.5 max-h-56 overflow-y-auto pr-1">
                          {state.problems.map((p) => {
                            const isSelected = roleModalOpen.linkedId === p.id;
                            return (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => {
                                  setRoleModalOpen({
                                    ...roleModalOpen,
                                    linkedId: p.id,
                                    linkedTitle: p.title,
                                    goal: `حل مسألة: ${p.title}`,
                                  });
                                }}
                                className={cn(
                                  "flex items-center justify-between gap-2 p-2.5 rounded-xl border text-right transition cursor-pointer",
                                  isSelected
                                    ? "border-amber-400 bg-amber-500/20 text-white ring-1 ring-amber-400/50 shadow-md shadow-amber-950/30"
                                    : "border-white/10 bg-black/40 text-zinc-300 hover:border-white/20 hover:bg-white/[0.04]"
                                )}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="text-amber-400 shrink-0">🧩</span>
                                  <span className="font-bold text-xs truncate">{p.title}</span>
                                </div>
                                {isSelected && <Check className="size-4 text-amber-400 stroke-[3]" />}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {roleModalOpen.linkedType === "goal" && (
                    <div className="space-y-2">
                      <Label className="text-xs text-zinc-300">اختر هدفاً استراتيجياً:</Label>
                      {(!state.goals || state.goals.length === 0) ? (
                        <div className="p-4 rounded-xl border border-white/5 bg-black/40 text-center text-xs text-zinc-400">
                          لا توجد أهداف استراتيجية مسجلة بعد.
                        </div>
                      ) : (
                        <div className="flex flex-col gap-1.5 max-h-56 overflow-y-auto pr-1">
                          {state.goals.map((g) => {
                            const isSelected = roleModalOpen.linkedId === g.id;
                            return (
                              <button
                                key={g.id}
                                type="button"
                                onClick={() => {
                                  setRoleModalOpen({
                                    ...roleModalOpen,
                                    linkedId: g.id,
                                    linkedTitle: g.title,
                                    goal: `تحقيق: ${g.title}`,
                                  });
                                }}
                                className={cn(
                                  "flex items-center justify-between gap-2 p-2.5 rounded-xl border text-right transition cursor-pointer",
                                  isSelected
                                    ? "border-purple-400 bg-purple-500/20 text-white ring-1 ring-purple-400/50 shadow-md shadow-purple-950/30"
                                    : "border-white/10 bg-black/40 text-zinc-300 hover:border-white/20 hover:bg-white/[0.04]"
                                )}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="text-purple-400 shrink-0">🎯</span>
                                  <span className="font-bold text-xs truncate">{g.title}</span>
                                </div>
                                {isSelected && <Check className="size-4 text-purple-400 stroke-[3]" />}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="space-y-1">
                    <Label className="text-xs text-zinc-300">الهدف الأسبوعي لهذا الدور</Label>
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

              {/* COMPOUND ROLE FORM */}
              {roleModalOpen.hasSubRoles && (
                <div className="flex flex-col gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3">
                  <div className="space-y-1">
                    <Label className="text-xs text-zinc-300">🎯 الهدف الشامل الكبير لهذا الدور الأسبوعي</Label>
                    <Input
                      value={roleModalOpen.goal}
                      onChange={(e) =>
                        setRoleModalOpen({ ...roleModalOpen, goal: e.target.value })
                      }
                      placeholder="مثال: إتقان أساسيات React وبناء المشروع الأول..."
                      className="bg-black/40 border-white/10 text-xs text-white"
                    />
                  </div>

                  {/* Existing Sub-Roles List (View + Inline Edit + Delete) */}
                  <div className="space-y-1.5">
                    <Label className="text-xs text-zinc-300 flex items-center justify-between">
                      <span>الأدوار والأهداف الفرعية ({roleModalOpen.subRoles?.length || 0}):</span>
                    </Label>

                    {(!roleModalOpen.subRoles || roleModalOpen.subRoles.length === 0) ? (
                      <p className="text-[0.7rem] text-zinc-500 py-1 italic">
                        لم تضف أدواراً فرعية بعد. استخدم الحقول بالأسفل لإضافة هدف فرعي أو كورس لهذا الدور.
                      </p>
                    ) : (
                      <div className="flex flex-col gap-1.5 max-h-60 overflow-y-auto thin-scrollbar pr-1">
                        {roleModalOpen.subRoles.map((sr, idx) => {
                          const isEditingSub = editingSubRoleIdx === idx;
                          const updateSubRoleAt = (patch: Partial<WeeklySubRole>) => {
                            const updated = (roleModalOpen.subRoles || []).map((item, i) =>
                              i === idx ? { ...item, ...patch } : item
                            );
                            setRoleModalOpen({ ...roleModalOpen, subRoles: updated });
                          };

                          if (isEditingSub) {
                            return (
                              <div
                                key={sr.id || idx}
                                className="flex flex-col gap-2 p-2.5 rounded-lg bg-purple-950/20 border border-purple-500/40 text-xs"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[0.65rem] font-bold text-purple-300">
                                    تعديل الدور الفرعي #{idx + 1}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setEditingSubRoleIdx(null)}
                                    className="text-[0.65rem] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded hover:bg-emerald-500/25 transition"
                                  >
                                    تم ✓
                                  </button>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                  <Input
                                    value={sr.title}
                                    onChange={(e) => updateSubRoleAt({ title: e.target.value })}
                                    placeholder="اسم الدور الفرعي..."
                                    className="h-7.5 text-xs bg-black/50 border-white/15 text-white"
                                  />
                                  <Input
                                    value={sr.goal || ""}
                                    onChange={(e) => updateSubRoleAt({ goal: e.target.value })}
                                    placeholder="الهدف الفرعي..."
                                    className="h-7.5 text-xs bg-black/50 border-white/15 text-white"
                                  />
                                </div>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <Select
                                    value={sr.linkedType || "custom"}
                                    onValueChange={(val) => {
                                      if (!val) return;
                                      updateSubRoleAt({
                                        linkedType: val as RoleGoalSourceType,
                                        linkedId: undefined,
                                        linkedTitle: undefined,
                                      });
                                    }}
                                  >
                                    <SelectTrigger className="h-7.5 bg-black/60 border-white/10 text-[0.68rem] text-zinc-200 w-36 shrink-0">
                                      <SelectValue>
                                        {(val: string | null) =>
                                          val === "course"
                                            ? "📚 كورس من المخطط"
                                            : val === "problem"
                                            ? "🧩 مسألة"
                                            : val === "goal"
                                            ? "🎯 هدف كبير"
                                            : "✍️ هدف مخصص"
                                        }
                                      </SelectValue>
                                    </SelectTrigger>
                                    <SelectContent className="bg-[#12111d] border-white/15 text-right">
                                      <SelectItem value="custom" className="text-xs">✍️ هدف مخصص</SelectItem>
                                      <SelectItem value="course" className="text-xs">📚 كورس من المخطط</SelectItem>
                                      <SelectItem value="problem" className="text-xs">🧩 مسألة</SelectItem>
                                      <SelectItem value="goal" className="text-xs">🎯 هدف كبير</SelectItem>
                                    </SelectContent>
                                  </Select>

                                  {sr.linkedType === "course" && (
                                    <Select
                                      value={sr.linkedId || ""}
                                      onValueChange={(val) => {
                                        if (!val) return;
                                        const c = state.courses?.find((item) => item.id === val);
                                        updateSubRoleAt({ linkedId: val, linkedTitle: c?.title });
                                      }}
                                    >
                                      <SelectTrigger className="h-7.5 bg-black/60 border-white/10 text-[0.68rem] text-white flex-1 min-w-[130px]">
                                        <SelectValue>
                                          {(val: string | null) =>
                                            (val && state.courses?.find((c) => c.id === val)?.title) ||
                                            sr.linkedTitle ||
                                            "-- اختر كورس --"
                                          }
                                        </SelectValue>
                                      </SelectTrigger>
                                      <SelectContent className="bg-[#12111d] border-white/15 text-right max-h-56">
                                        {state.courses?.map((c) => (
                                          <SelectItem key={c.id} value={c.id} className="text-xs">
                                            {c.title}
                                          </SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                  )}

                                  {sr.linkedType === "problem" && (
                                    <Select
                                      value={sr.linkedId || ""}
                                      onValueChange={(val) => {
                                        if (!val) return;
                                        const p = state.problems?.find((item) => item.id === val);
                                        updateSubRoleAt({ linkedId: val, linkedTitle: p?.title });
                                      }}
                                    >
                                      <SelectTrigger className="h-7.5 bg-black/60 border-white/10 text-[0.68rem] text-white flex-1 min-w-[130px]">
                                        <SelectValue>
                                          {(val: string | null) =>
                                            (val && state.problems?.find((p) => p.id === val)?.title) ||
                                            sr.linkedTitle ||
                                            "-- اختر مسألة --"
                                          }
                                        </SelectValue>
                                      </SelectTrigger>
                                      <SelectContent className="bg-[#12111d] border-white/15 text-right max-h-56">
                                        {state.problems?.map((p) => (
                                          <SelectItem key={p.id} value={p.id} className="text-xs">
                                            {p.title}
                                          </SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                  )}

                                  {sr.linkedType === "goal" && (
                                    <Select
                                      value={sr.linkedId || ""}
                                      onValueChange={(val) => {
                                        if (!val) return;
                                        const g = state.goals?.find((item) => item.id === val);
                                        updateSubRoleAt({ linkedId: val, linkedTitle: g?.title });
                                      }}
                                    >
                                      <SelectTrigger className="h-7.5 bg-black/60 border-white/10 text-[0.68rem] text-white flex-1 min-w-[130px]">
                                        <SelectValue>
                                          {(val: string | null) =>
                                            (val && state.goals?.find((g) => g.id === val)?.title) ||
                                            sr.linkedTitle ||
                                            "-- اختر هدف --"
                                          }
                                        </SelectValue>
                                      </SelectTrigger>
                                      <SelectContent className="bg-[#12111d] border-white/15 text-right max-h-56">
                                        {state.goals?.map((g) => (
                                          <SelectItem key={g.id} value={g.id} className="text-xs">
                                            {g.title}
                                          </SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                  )}
                                </div>
                              </div>
                            );
                          }

                          return (
                            <div
                              key={sr.id || idx}
                              className="flex items-center justify-between gap-2 p-2 rounded-lg bg-black/40 border border-white/5 text-xs hover:border-white/15 transition"
                            >
                              <div className="flex flex-col min-w-0 flex-1">
                                <span className="font-bold text-white text-[0.72rem] truncate">
                                  {sr.title}
                                </span>
                                {sr.goal && (
                                  <span className="text-[0.65rem] text-zinc-400 truncate">
                                    {sr.goal}
                                  </span>
                                )}
                                {sr.linkedTitle && (
                                  <span className="text-[0.58rem] text-sky-300">
                                    مرتبط بـ: {sr.linkedTitle}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-0.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => setEditingSubRoleIdx(idx)}
                                  className="text-zinc-400 hover:text-purple-300 p-1 rounded hover:bg-purple-500/10 transition"
                                  title="تعديل هذا الدور الفرعي"
                                >
                                  <Edit3 className="size-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const updated = (roleModalOpen.subRoles || []).filter((_, i) => i !== idx);
                                    setRoleModalOpen({ ...roleModalOpen, subRoles: updated });
                                    if (editingSubRoleIdx === idx) setEditingSubRoleIdx(null);
                                  }}
                                  className="text-zinc-500 hover:text-rose-400 p-1 rounded hover:bg-rose-500/10 transition"
                                  title="حذف هذا الدور الفرعي"
                                >
                                  <X className="size-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Add Sub-Role Form */}
                  <div className="flex flex-col gap-2 rounded-lg border border-purple-500/20 bg-purple-500/5 p-2.5">
                    <span className="text-[0.7rem] font-bold text-purple-300">
                      + إضافة دور أو هدف فرعي جديد:
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        placeholder="عنوان الدور الفرعي (مثال: دراسة، تطبيق عملي)..."
                        value={newSubRoleTitle}
                        onChange={(e) => setNewSubRoleTitle(e.target.value)}
                        className="h-8 text-xs bg-black/50 border-white/10 text-white"
                      />
                      <Input
                        placeholder="الهدف الفرعي المحدد..."
                        value={newSubRoleGoal}
                        onChange={(e) => setNewSubRoleGoal(e.target.value)}
                        className="h-8 text-xs bg-black/50 border-white/10 text-white"
                      />
                    </div>

                    {/* Optional link for sub-role */}
                    <div className="flex items-center gap-2 flex-wrap">
                      <Select
                        value={newSubRoleType}
                        onValueChange={(val) => {
                          if (val) {
                            setNewSubRoleType(val as RoleGoalSourceType);
                            setNewSubRoleId("");
                          }
                        }}
                      >
                        <SelectTrigger className="h-8 bg-black/60 border-white/10 text-[0.68rem] text-zinc-200 w-36 shrink-0">
                          <SelectValue>
                            {(val: string | null) =>
                              val === "course"
                                ? "📚 كورس من المخطط"
                                : val === "problem"
                                ? "🧩 مسألة"
                                : val === "goal"
                                ? "🎯 هدف كبير"
                                : "✍️ هدف مخصص"
                            }
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent className="bg-[#12111d] border-white/15 text-right">
                          <SelectItem value="custom" className="text-xs">✍️ هدف مخصص</SelectItem>
                          <SelectItem value="course" className="text-xs">📚 كورس من المخطط</SelectItem>
                          <SelectItem value="problem" className="text-xs">🧩 مسألة</SelectItem>
                          <SelectItem value="goal" className="text-xs">🎯 هدف كبير</SelectItem>
                        </SelectContent>
                      </Select>

                      {newSubRoleType === "course" && (
                        <Select value={newSubRoleId} onValueChange={(val) => val && setNewSubRoleId(val)}>
                          <SelectTrigger className="h-8 bg-black/60 border-white/10 text-[0.68rem] text-white flex-1 min-w-[130px]">
                            <SelectValue>
                              {(val: string | null) =>
                                (val && state.courses?.find((c) => c.id === val)?.title) || "-- اختر كورس --"
                              }
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent className="bg-[#12111d] border-white/15 text-right max-h-56">
                            {state.courses?.map((c) => (
                              <SelectItem key={c.id} value={c.id} className="text-xs">
                                {c.title}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}

                      {newSubRoleType === "problem" && (
                        <Select value={newSubRoleId} onValueChange={(val) => val && setNewSubRoleId(val)}>
                          <SelectTrigger className="h-8 bg-black/60 border-white/10 text-[0.68rem] text-white flex-1 min-w-[130px]">
                            <SelectValue>
                              {(val: string | null) =>
                                (val && state.problems?.find((p) => p.id === val)?.title) || "-- اختر مسألة --"
                              }
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent className="bg-[#12111d] border-white/15 text-right max-h-56">
                            {state.problems?.map((p) => (
                              <SelectItem key={p.id} value={p.id} className="text-xs">
                                {p.title}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}

                      {newSubRoleType === "goal" && (
                        <Select value={newSubRoleId} onValueChange={(val) => val && setNewSubRoleId(val)}>
                          <SelectTrigger className="h-8 bg-black/60 border-white/10 text-[0.68rem] text-white flex-1 min-w-[130px]">
                            <SelectValue>
                              {(val: string | null) =>
                                (val && state.goals?.find((g) => g.id === val)?.title) || "-- اختر هدف --"
                              }
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent className="bg-[#12111d] border-white/15 text-right max-h-56">
                            {state.goals?.map((g) => (
                              <SelectItem key={g.id} value={g.id} className="text-xs">
                                {g.title}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}

                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          if (!newSubRoleTitle.trim()) {
                            toast.error("يرجى إدخال عنوان للدور الفرعي");
                            return;
                          }
                          let linkedTitle: string | undefined;
                          if (newSubRoleType === "course" && newSubRoleId) {
                            linkedTitle = state.courses?.find((c) => c.id === newSubRoleId)?.title;
                          } else if (newSubRoleType === "problem" && newSubRoleId) {
                            linkedTitle = state.problems?.find((p) => p.id === newSubRoleId)?.title;
                          } else if (newSubRoleType === "goal" && newSubRoleId) {
                            linkedTitle = state.goals?.find((g) => g.id === newSubRoleId)?.title;
                          }

                          const newSub: WeeklySubRole = {
                            id: uid("wsub"),
                            title: newSubRoleTitle.trim(),
                            goal: newSubRoleGoal.trim() || undefined,
                            planned: false,
                            linkedType: newSubRoleType,
                            linkedId: newSubRoleId || undefined,
                            linkedTitle,
                          };

                          setRoleModalOpen({
                            ...roleModalOpen,
                            subRoles: [...(roleModalOpen.subRoles || []), newSub],
                          });
                          setNewSubRoleTitle("");
                          setNewSubRoleGoal("");
                          setNewSubRoleId("");
                          setNewSubRoleType("custom");
                          toast.success("تمت إضافة الدور الفرعي إلى القائمة!");
                        }}
                        className="h-7 px-3 bg-purple-600 hover:bg-purple-500 text-white text-[0.68rem] font-bold shrink-0"
                      >
                        + إضافة
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Target Hours for Role */}
              <div className="space-y-2 rounded-xl border border-white/5 bg-white/[0.02] p-3">
                <div className="flex items-center justify-between">
                  <Label className="text-xs text-zinc-300 flex items-center gap-1.5">
                    <Clock className="size-3.5 text-amber-400" />
                    <span>الساعات المستهدفة لهذا الدور أسبوعياً (اختياري)</span>
                  </Label>
                  {roleModalOpen.targetHours && roleModalOpen.targetHours > 0 ? (
                    <span className="text-[0.68rem] font-bold text-amber-300 font-mono bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 rounded-full">
                      {roleModalOpen.targetHours} ساعة / الأسبوع
                    </span>
                  ) : (
                    <span className="text-[0.65rem] text-zinc-500">غير محدد</span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Input
                      type="number"
                      min={0.5}
                      step={0.5}
                      placeholder="مثال: 6 أو 10 ساعات..."
                      value={roleModalOpen.targetHours !== undefined ? roleModalOpen.targetHours : ""}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        setRoleModalOpen({
                          ...roleModalOpen,
                          targetHours: isNaN(val) || val <= 0 ? undefined : val,
                        });
                      }}
                      className="h-8 text-xs bg-black/40 border-white/10 text-white pl-8 font-mono"
                    />
                    <span className="absolute left-2.5 top-2 text-[0.65rem] text-zinc-500">ساعة</span>
                  </div>
                  {roleModalOpen.targetHours ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setRoleModalOpen({ ...roleModalOpen, targetHours: undefined })}
                      className="h-8 px-2 text-[0.65rem] text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10"
                      title="إلغاء تحديد الساعات"
                    >
                      مسح
                    </Button>
                  ) : null}
                </div>

                {/* Quick hour presets */}
                <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                  <span className="text-[0.62rem] text-zinc-500">خيارات سريعة:</span>
                  {[2, 4, 6, 8, 10, 15, 20].map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setRoleModalOpen({ ...roleModalOpen, targetHours: h })}
                      className={cn(
                        "px-2 py-0.5 rounded text-[0.65rem] font-mono transition border",
                        roleModalOpen.targetHours === h
                          ? "bg-amber-500 text-black border-amber-400 font-bold shadow-[0_0_8px_rgba(245,158,11,0.4)]"
                          : "bg-white/[0.03] text-zinc-400 border-white/10 hover:border-amber-400/50 hover:text-amber-200"
                      )}
                    >
                      {h} س
                    </button>
                  ))}
                </div>
                <p className="text-[0.62rem] text-zinc-400 leading-relaxed">
                  💡 عند تحديد الساعات، سيقوم الجدول آلياً بحساب الساعات المسكنة لهذا الدور في الأسبوع ويضع علامة «مخطط بالكامل ✔️» بمجرد اكتمال الساعات!
                </p>

                {/* Weekly Frequency (عدد المرات في الأسبوع) */}
                <div className="pt-2 border-t border-white/10 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-[0.68rem] text-zinc-300">عدد المرات في الأسبوع (اختياري)</Label>
                    <span className="text-[0.62rem] text-fuchsia-300 font-bold">
                      {roleModalOpen.weeklyCount
                        ? roleModalOpen.weeklyCount === 7
                          ? "يومياً (7 مرات)"
                          : `${roleModalOpen.weeklyCount} ${roleModalOpen.weeklyCount === 1 ? "مرة" : roleModalOpen.weeklyCount === 2 ? "مرتين" : "مرات"} / أسبوع`
                        : "تلقائي"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setRoleModalOpen({ ...roleModalOpen, weeklyCount: undefined })}
                      className={cn(
                        "px-2 py-0.5 rounded text-[0.65rem] transition border cursor-pointer",
                        !roleModalOpen.weeklyCount
                          ? "bg-purple-500/25 text-purple-200 border-purple-400/50 font-bold"
                          : "bg-white/[0.03] text-zinc-400 border-white/10 hover:border-white/20"
                      )}
                    >
                      تلقائي
                    </button>
                    {[1, 2, 3, 4, 5, 6, 7].map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setRoleModalOpen({ ...roleModalOpen, weeklyCount: cnt })}
                        className={cn(
                          "px-2 py-0.5 rounded text-[0.65rem] font-mono transition border cursor-pointer",
                          roleModalOpen.weeklyCount === cnt
                            ? "bg-fuchsia-500 text-white border-fuchsia-400 font-bold shadow-[0_0_8px_rgba(217,70,239,0.4)]"
                            : "bg-white/[0.03] text-zinc-400 border-white/10 hover:border-fuchsia-400/50 hover:text-fuchsia-200"
                        )}
                      >
                        {cnt === 7 ? "يومياً" : `${cnt}×`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Color Swatch Picker */}
              <div className="space-y-1.5">
                <Label className="text-xs text-zinc-300">لون الدور المميز في الجدول والأسبوع</Label>
                <div className="grid grid-cols-4 gap-1.5">
                  {ROLE_COLOR_PALETTE.map((c) => {
                    const selectedColor = roleModalOpen.color || (roleModalOpen.category === "passion" ? "fuchsia" : "sky");
                    const isSelected = selectedColor === c.key;
                    return (
                      <button
                        key={c.key}
                        type="button"
                        onClick={() => setRoleModalOpen({ ...roleModalOpen, color: c.key })}
                        className={cn(
                          "flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-xs font-bold transition",
                          isSelected
                            ? `${c.border} bg-white/10 text-white shadow-md ring-1 ring-white/30`
                            : "border-white/10 bg-white/[0.02] text-zinc-400 hover:text-white"
                        )}
                      >
                        <span className={cn("size-2.5 rounded-full shrink-0", c.bg)} />
                        <span className="truncate text-[0.68rem]">{c.label}</span>
                      </button>
                    );
                  })}
                </div>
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
              {roleModalOpen?.roleId ? "حفظ التعديل" : "إضافة الدور"}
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

      {/* 8. AI Auto-Scheduler Dialog */}
      {/* 6. AI Auto-Scheduler Modal */}
      <Dialog open={autoScheduleModalOpen} onOpenChange={setAutoScheduleModalOpen}>
        <DialogContent className="max-w-xl bg-[#0f0e17] border-white/10 text-right max-h-[88vh] overflow-y-auto thin-scrollbar" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-white flex items-center gap-2">
              <Sparkles className="size-5 text-amber-400" />
              <span>إعدادات وتوليد الجدولة الذكية</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              يقرأ المحرك فراغاتك بالدقيقة بعد تثبيت الروتين والصلوات وأوقات النوم، ويوزع أولوياتك وأدوارك ودروسك حسب ساعاتها المحددة.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3 py-2">
            {/* Sleep & Session & Prayer Settings */}
            <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="flex flex-col gap-1">
                  <label className="text-[0.68rem] font-bold text-zinc-300">بداية وقت النوم (محظور)</label>
                  <Select
                    value={String(autoScheduleOpts.sleepStartHour ?? 23)}
                    onValueChange={(val) => {
                      if (val !== null) {
                        setAutoScheduleOpts((prev) => ({ ...prev, sleepStartHour: Number(val) }));
                      }
                    }}
                  >
                    <SelectTrigger className="h-8 w-full rounded-lg border-white/10 bg-black/50 text-xs text-zinc-200">
                      <SelectValue>
                        {(() => {
                          const h = autoScheduleOpts.sleepStartHour ?? 23;
                          return h === 0 ? "12:00 ص" : h < 12 ? `${h}:00 ص` : `${h === 12 ? 12 : h - 12}:00 م`;
                        })()}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent dir="rtl" className="bg-[#14131f] border-white/10 text-zinc-200">
                      {[21, 22, 23, 0, 1, 2].map((h) => (
                        <SelectItem key={h} value={String(h)} className="text-xs">
                          {h === 0 ? "12:00 ص" : h < 12 ? `${h}:00 ص` : `${h === 12 ? 12 : h - 12}:00 م`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[0.68rem] font-bold text-zinc-300">نهاية وقت النوم (الاستيقاظ)</label>
                  <Select
                    value={String(autoScheduleOpts.sleepEndHour ?? 6)}
                    onValueChange={(val) => {
                      if (val !== null) {
                        setAutoScheduleOpts((prev) => ({ ...prev, sleepEndHour: Number(val) }));
                      }
                    }}
                  >
                    <SelectTrigger className="h-8 w-full rounded-lg border-white/10 bg-black/50 text-xs text-zinc-200">
                      <SelectValue>
                        {`${autoScheduleOpts.sleepEndHour ?? 6}:00 ص`}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent dir="rtl" className="bg-[#14131f] border-white/10 text-zinc-200">
                      {[4, 5, 6, 7, 8, 9, 10].map((h) => (
                        <SelectItem key={h} value={String(h)} className="text-xs">
                          {`${h}:00 ص`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[0.68rem] font-bold text-zinc-300">مدة الجلسة الافتراضية</label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                  {[
                    { value: 30 as const, label: "30 د" },
                    { value: 45 as const, label: "45 د" },
                    { value: 60 as const, label: "ساعة" },
                    { value: 90 as const, label: "1.5 س" },
                    { value: 120 as const, label: "ساعتين" },
                    { value: "flexible" as const, label: "مرن" },
                  ].map((opt) => {
                    const active = (autoScheduleOpts.sessionDurationMinutes ?? 60) === opt.value;
                    return (
                      <button
                        key={String(opt.value)}
                        type="button"
                        onClick={() =>
                          setAutoScheduleOpts((prev) => ({ ...prev, sessionDurationMinutes: opt.value }))
                        }
                        className={cn(
                          "h-8 rounded-lg border text-[0.7rem] font-bold transition cursor-pointer",
                          active
                            ? "border-purple-400 bg-purple-500/25 text-white shadow-sm"
                            : "border-white/10 bg-black/40 text-zinc-400 hover:border-white/20 hover:text-zinc-200"
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[0.68rem] font-bold text-zinc-300">مدة الدرس التقديرية (لتجميع الدروس في الساعة)</label>
                <div className="grid grid-cols-5 gap-1.5">
                  {([15, 20, 30, 45, 60] as const).map((mins) => {
                    const active = (autoScheduleOpts.lessonDurationMinutes ?? 20) === mins;
                    return (
                      <button
                        key={mins}
                        type="button"
                        onClick={() =>
                          setAutoScheduleOpts((prev) => ({ ...prev, lessonDurationMinutes: mins }))
                        }
                        className={cn(
                          "h-8 rounded-lg border text-[0.7rem] font-bold transition cursor-pointer",
                          active
                            ? "border-violet-400 bg-violet-500/25 text-violet-100 shadow-sm"
                            : "border-white/10 bg-black/40 text-zinc-400 hover:border-white/20 hover:text-zinc-200"
                        )}
                      >
                        {mins} د
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[0.68rem] font-bold text-zinc-300">مدة الصلاة المحجوزة</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {[10, 15, 20, 30].map((mins) => {
                    const active = (autoScheduleOpts.prayerDurationMinutes ?? 15) === mins;
                    return (
                      <button
                        key={mins}
                        type="button"
                        onClick={() =>
                          setAutoScheduleOpts((prev) => ({ ...prev, prayerDurationMinutes: mins }))
                        }
                        className={cn(
                          "h-8 rounded-lg border text-[0.7rem] font-bold transition cursor-pointer",
                          active
                            ? "border-emerald-400 bg-emerald-500/20 text-emerald-200 shadow-sm"
                            : "border-white/10 bg-black/40 text-zinc-400 hover:border-white/20 hover:text-zinc-200"
                        )}
                      >
                        {mins} دقيقة
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center gap-2 pt-0.5 cursor-pointer text-zinc-300 hover:text-white text-[0.72rem]">
                <input
                  type="checkbox"
                  checked={autoScheduleOpts.allowTasksInPrayerHour !== false}
                  onChange={(e) =>
                    setAutoScheduleOpts((prev) => ({ ...prev, allowTasksInPrayerHour: e.target.checked }))
                  }
                  className="rounded accent-emerald-500 size-4"
                />
                <span>استغلال باقي ساعة الصلاة لجدولة مهام خفيفة بعد/قبل وقت الصلاة</span>
              </label>
            </div>

            {/* Per-Passion Role Session/Lesson Duration & Max Passions Per Day */}
            {weekData.passionRoles && weekData.passionRoles.length > 0 && (
              <div className="flex flex-col gap-2.5 rounded-xl border border-fuchsia-500/20 bg-fuchsia-950/10 p-3 text-xs">
                <div className="flex flex-col gap-1.5">
                  <span className="font-bold text-fuchsia-200 text-xs">
                    الحد الأقصى لأدوار الشغف في اليوم الواحد:
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { value: 1 as const, label: "1 شغف / يوم" },
                      { value: 2 as const, label: "2 شغف (مقترح)" },
                      { value: 0 as const, label: "بدون حد" },
                    ].map((opt) => {
                      const active = (autoScheduleOpts.maxPassionsPerDay ?? 2) === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() =>
                            setAutoScheduleOpts((prev) => ({ ...prev, maxPassionsPerDay: opt.value }))
                          }
                          className={cn(
                            "h-8 rounded-lg border text-[0.68rem] font-bold transition cursor-pointer",
                            active
                              ? "border-fuchsia-400 bg-fuchsia-500/25 text-fuchsia-100 shadow-sm"
                              : "border-white/10 bg-black/40 text-zinc-400 hover:border-white/20 hover:text-zinc-200"
                          )}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <span className="font-bold text-fuchsia-200 text-xs pt-1 border-t border-white/10">
                  تخصيص مدة الجلسة/الدرس لكل دور شغف (اختياري):
                </span>
                <div className="flex flex-col gap-1.5">
                  {weekData.passionRoles.map((pr) => {
                    const colorMeta =
                      ROLE_COLOR_PALETTE.find((c) => c.key === (pr.color || "fuchsia")) ||
                      ROLE_COLOR_PALETTE[0];
                    const customVal = autoScheduleOpts.roleSessionMinutes?.[pr.id] || 0;
                    return (
                      <div
                        key={pr.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-white/5 bg-black/30 px-2.5 py-1.5"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className={cn("size-2 rounded-full shrink-0", colorMeta.bg)} />
                          <span className="truncate font-bold text-zinc-200 text-[0.7rem]">
                            {pr.roleName}
                          </span>
                          {pr.targetHours ? (
                            <span className="text-[0.6rem] text-zinc-400 font-mono shrink-0">
                              ({pr.targetHours} س)
                            </span>
                          ) : null}
                        </div>

                        <Select
                          value={String(customVal)}
                          onValueChange={(val) => {
                            if (val === null) return;
                            const num = Number(val);
                            setAutoScheduleOpts((prev) => {
                              const nextMap = { ...(prev.roleSessionMinutes || {}) };
                              if (num <= 0) delete nextMap[pr.id];
                              else nextMap[pr.id] = num;
                              return { ...prev, roleSessionMinutes: nextMap };
                            });
                          }}
                        >
                          <SelectTrigger
                            size="sm"
                            className="h-7 w-28 shrink-0 rounded-md border-white/10 bg-black/50 px-2 text-[0.65rem] text-zinc-200"
                          >
                            <SelectValue className="truncate">
                              {({
                                "0": "افتراضي",
                                "15": "15 دقيقة",
                                "20": "20 دقيقة",
                                "30": "30 دقيقة",
                                "45": "45 دقيقة",
                                "60": "ساعة",
                                "90": "ساعة ونصف",
                                "120": "ساعتين",
                              } as Record<string, string>)[String(customVal)] || "افتراضي"}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent dir="rtl" className="bg-[#14131f] border-white/10 text-zinc-200">
                            <SelectItem value="0" className="text-xs">افتراضي</SelectItem>
                            <SelectItem value="15" className="text-xs">15 دقيقة</SelectItem>
                            <SelectItem value="20" className="text-xs">20 دقيقة</SelectItem>
                            <SelectItem value="30" className="text-xs">30 دقيقة</SelectItem>
                            <SelectItem value="45" className="text-xs">45 دقيقة</SelectItem>
                            <SelectItem value="60" className="text-xs">ساعة (60 د)</SelectItem>
                            <SelectItem value="90" className="text-xs">ساعة ونصف</SelectItem>
                            <SelectItem value="120" className="text-xs">ساعتين</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Inclusion Toggles */}
            <div className="flex flex-col gap-2 rounded-xl border border-white/10 bg-white/[0.02] p-3 text-xs">
              <span className="font-bold text-zinc-200 text-xs mb-0.5">ما يتم جدولته (حسب ترتيب الأولوية):</span>

              <label className="flex items-center gap-2 cursor-pointer text-zinc-300 hover:text-white">
                <input
                  type="checkbox"
                  checked={autoScheduleOpts.includeRoutine !== false}
                  onChange={(e) => setAutoScheduleOpts((prev) => ({ ...prev, includeRoutine: e.target.checked }))}
                  className="rounded accent-purple-500 size-4"
                />
                <span>1. تثبيت قواعد وتوقيتات الروتين (الصلوات، الدوام، الثوابت)</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-zinc-300 hover:text-white">
                <input
                  type="checkbox"
                  checked={autoScheduleOpts.includePriorities !== false}
                  onChange={(e) => setAutoScheduleOpts((prev) => ({ ...prev, includePriorities: e.target.checked }))}
                  className="rounded accent-purple-500 size-4"
                />
                <span>2. جدولة الأولويات النشطة (حاسمة لليوم & مساندة وتقدم)</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-zinc-300 hover:text-white">
                <input
                  type="checkbox"
                  checked={autoScheduleOpts.includeSelfRoles !== false}
                  onChange={(e) => setAutoScheduleOpts((prev) => ({ ...prev, includeSelfRoles: e.target.checked }))}
                  className="rounded accent-purple-500 size-4"
                />
                <span>3. جدولة أدوارك تجاه نفسك (فقط الأدوار التي حددت لها مدة بالدقائق)</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-zinc-300 hover:text-white">
                <input
                  type="checkbox"
                  checked={autoScheduleOpts.includePassions !== false}
                  onChange={(e) => setAutoScheduleOpts((prev) => ({ ...prev, includePassions: e.target.checked }))}
                  className="rounded accent-purple-500 size-4"
                />
                <span>4. جدولة أدوارك تجاه شغفك</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-zinc-300 hover:text-white">
                <input
                  type="checkbox"
                  checked={autoScheduleOpts.includeOtherRoles !== false}
                  onChange={(e) => setAutoScheduleOpts((prev) => ({ ...prev, includeOtherRoles: e.target.checked }))}
                  className="rounded accent-purple-500 size-4"
                />
                <span>5. توزيع أدوارك الباقية والأدوار المتعددة حسب الساعات المحددة</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-zinc-300 hover:text-white">
                <input
                  type="checkbox"
                  checked={autoScheduleOpts.includeLessons !== false}
                  onChange={(e) => setAutoScheduleOpts((prev) => ({ ...prev, includeLessons: e.target.checked }))}
                  className="rounded accent-purple-500 size-4"
                />
                <span>6. سحب وجدولة الدروس غير المكتملة بترتيبها الطبيعي</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-zinc-300 hover:text-white">
                <input
                  type="checkbox"
                  checked={autoScheduleOpts.balanceEnergy !== false}
                  onChange={(e) => setAutoScheduleOpts((prev) => ({ ...prev, balanceEnergy: e.target.checked }))}
                  className="rounded accent-purple-500 size-4"
                />
                <span>موازنة درجات الطاقة تلقائياً (1..10)</span>
              </label>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:justify-between">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                actions.updateSmartSchedulePrefs(autoScheduleOpts);
                toast.success("تم حفظ إعدادات الجدولة الذكية");
              }}
              className="text-xs border-white/10"
            >
              حفظ الإعدادات فقط
            </Button>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setAutoScheduleModalOpen(false)}
                className="text-xs"
              >
                إلغاء
              </Button>
              <Button
                onClick={handleRunAutoScheduler}
                className="gap-1.5 bg-gradient-to-r from-amber-500 via-purple-600 to-sky-500 text-white font-bold text-xs px-4 shadow-lg shadow-purple-900/40"
              >
                <Sparkles className="size-3.5" />
                <span>توليد واعتماد الجدول بذكاء</span>
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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

      {/* 8.5. Overdue Review & Triage Dialog */}
      <Dialog open={overdueReviewModalOpen} onOpenChange={setOverdueReviewModalOpen}>
        <DialogContent className="w-full sm:max-w-2xl md:max-w-3xl bg-[#0f0e17] border-amber-500/30 text-right max-h-[85vh] flex flex-col p-4 sm:p-5" dir="rtl">
          <DialogHeader className="pb-2 border-b border-white/10">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <DialogTitle className="text-base font-black text-white flex items-center gap-2">
                <Clock className="size-5 text-amber-400 shrink-0" />
                <span>مركز مراجعة وتشخيص المهام الفائتة ({overdueSlots.length})</span>
              </DialogTitle>
              <span className="text-xs text-amber-300 font-mono font-bold bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 rounded-full w-fit">
                محطة الوعي الذاتي 💡
              </span>
            </div>
            <DialogDescription className="text-xs text-zinc-400 mt-1">
              راجع المهام التي لم تُنجز دون أي شعور بالذنب؛ حدد سبب التعثر للتعلم منه، رحّلها لليوم أو الغد، أو أسقطها بوعي.
            </DialogDescription>
          </DialogHeader>

          {overdueSlots.length === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center text-center gap-3">
              <div className="size-12 rounded-full bg-emerald-500/20 border border-emerald-500/40 grid place-items-center text-emerald-300">
                <Check className="size-6 stroke-[3]" />
              </div>
              <span className="text-sm font-bold text-white">رائع جداً! لا توجد أي مهام فائتة حالياً 🎉</span>
              <p className="text-xs text-zinc-400 max-w-sm">
                جدولك منظم بالكامل ومحدث بنسبة 100%. استمر في هذا الأداء الرائع!
              </p>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto thin-scrollbar flex flex-col gap-4 py-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200">
                <span className="font-bold">⚡ إجراء جماعي سريع لجميع المهام:</span>
                <Button
                  size="sm"
                  onClick={handleBatchRescheduleOverdue}
                  className="h-8 text-xs bg-amber-500 hover:bg-amber-400 text-black font-bold gap-1 w-full sm:w-auto"
                >
                  <Zap className="size-3.5 fill-black" />
                  <span>ترحيل الكل لليوم ({today()})</span>
                </Button>
              </div>

              {/* Grouped by Date */}
              {overdueGroupedByDate.map((group) => (
                <div key={group.dateStr} className="flex flex-col gap-2.5 rounded-2xl border border-white/5 bg-black/30 p-3">
                  {/* Day Header */}
                  <div className="flex items-center justify-between flex-wrap gap-2 pb-1 border-b border-white/5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-amber-300 font-mono">
                        📅 {group.dayName} ({group.dateStr})
                      </span>
                      <span className="text-[0.68rem] text-zinc-400 font-medium">
                        • {group.slots.length} {group.slots.length === 1 ? "مهمة فائتة" : "مهام فائتة"}
                      </span>
                    </div>

                    {group.isFullDayMissed ? (
                      <span className="text-[0.62rem] font-bold bg-rose-500/15 border border-rose-500/30 text-rose-300 px-2 py-0.5 rounded-full">
                        لم يُنجز شيء في هذا اليوم (0 من {group.allDayTotalActionable})
                      </span>
                    ) : (
                      <span className="text-[0.62rem] font-bold bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 px-2 py-0.5 rounded-full">
                        أُنجز {group.allDayCompletedCount} من {group.allDayTotalActionable} مهام
                      </span>
                    )}
                  </div>

                  {/* Whole-Day Missed Diagnosis Banner (Only when entire day had 0 completed tasks) */}
                  {group.isFullDayMissed && (
                    <div className="rounded-xl border border-amber-500/40 bg-gradient-to-r from-amber-500/15 via-purple-500/10 to-transparent p-3 flex flex-col gap-2">
                      <div className="flex items-center justify-between flex-wrap gap-1">
                        <span className="text-xs font-black text-amber-200 flex items-center gap-1.5">
                          <span>⚡</span>
                          <span>تشخيص سبب عدم تأدية اليوم ككل (بضغطة واحدة):</span>
                        </span>
                        <span className="text-[0.6rem] text-zinc-400">
                          يطبق السبب فوراً على كل مهام اليوم ({group.slots.length})
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                        {(Object.entries(OVERDUE_REASONS) as [OverdueReason, typeof OVERDUE_REASONS[OverdueReason]][]).map(([key, meta]) => (
                          <button
                            key={`wholeday-${group.dateStr}-${key}`}
                            type="button"
                            onClick={() => handleSetWholeDayMissedReason(group.dateStr, group.slots, key)}
                            className="text-xs px-2.5 py-1.5 rounded-lg border border-amber-500/30 bg-black/60 text-amber-200 hover:bg-amber-500/25 hover:border-amber-400 font-bold flex items-center gap-1.5 transition active:scale-95 shadow-sm"
                          >
                            <span>{meta.icon}</span>
                            <span>{meta.shortLabel}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Individual Tasks List for this Day */}
                  <div className="flex flex-col gap-2 pt-1">
                    {group.slots.map(({ dateStr, hour, slot, dayName }) => {
                      const isSelectedReason = slot.missedReason;
                      return (
                        <div
                          key={`${dateStr}-${hour}-${slot.id}`}
                          className="p-3 rounded-xl border border-white/10 bg-[#12111d] flex flex-col gap-2 hover:border-amber-500/30 transition shadow-sm"
                        >
                          {/* Tier 1: Task Title & Date/Time Info */}
                          <div className="flex flex-col gap-1.5">
                            <div className="flex items-start justify-between gap-2">
                              <span className="font-bold text-sm text-white break-words leading-snug">
                                {slot.title || "مهمة بدون عنوان"}
                              </span>
                              {slot.dropped && (
                                <span className="text-[0.6rem] font-bold px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-300 border border-rose-500/30 shrink-0">
                                  🍂 مسقطة بوعي
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 flex-wrap text-[0.65rem]">
                              <span className="font-mono text-zinc-300 bg-black/50 px-2 py-0.5 rounded-md border border-white/10">
                                🕒 {slot.timeLabel || formatHourArabic(hour)}
                              </span>
                              {isSelectedReason && OVERDUE_REASONS[isSelectedReason] && (
                                <span className="font-bold text-purple-300 bg-purple-500/20 border border-purple-500/30 px-2 py-0.5 rounded-md">
                                  {OVERDUE_REASONS[isSelectedReason].icon} {OVERDUE_REASONS[isSelectedReason].label}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Tier 2: Action Buttons */}
                          <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-white/5">
                            <button
                              type="button"
                              onClick={() => {
                                const todayStr = today();
                                const origWeek = startOfWeek(new Date(dateStr + "T00:00:00"));
                                const targetWeek = startOfWeek(new Date(todayStr + "T00:00:00"));
                                actions.deleteScheduleSlot(origWeek, dateStr, hour, slot.id);
                                actions.addScheduleSlot(targetWeek, todayStr, hour, {
                                  id: slot.id,
                                  title: slot.title,
                                  type: slot.type,
                                  color: slot.color,
                                  notes: slot.notes,
                                  timeLabel: slot.timeLabel,
                                  completed: false,
                                  dropped: false,
                                  missedReason: slot.missedReason,
                                  missedNote: `تم ترحيلها من ${dateStr}`,
                                });
                                toast.success(`تم ترحيل "${slot.title}" لليوم! 🚀`);
                              }}
                              className="text-xs px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30 font-bold flex items-center gap-1 active:scale-95 transition"
                            >
                              <Zap className="size-3.5 text-amber-400 fill-amber-400" />
                              <span>نقل لليوم</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleToggleSlotCompleted(dateStr, hour, slot.id)}
                              className="text-xs px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30 font-bold flex items-center gap-1 active:scale-95 transition"
                            >
                              <Check className="size-3.5 stroke-[3]" />
                              <span>أُنجزت</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleToggleDropSlot(dateStr, hour, slot.id)}
                              className="text-xs px-2.5 py-1 rounded-lg bg-white/5 text-zinc-400 border border-white/10 hover:text-rose-300 hover:border-rose-500/30 active:scale-95 transition"
                              title="إسقاط لعدم الأهمية"
                            >
                              🍂 إسقاط
                            </button>
                          </div>

                          {/* Tier 3: Individual Micro-Reflection Selector */}
                          <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-white/5">
                            <span className="text-[0.62rem] font-bold text-zinc-400 shrink-0">سبب المهمة:</span>
                            {(Object.entries(OVERDUE_REASONS) as [OverdueReason, typeof OVERDUE_REASONS[OverdueReason]][]).map(([key, meta]) => {
                              const isMatch = isSelectedReason === key;
                              return (
                                <button
                                  key={key}
                                  type="button"
                                  onClick={() => handleSetMissedReason(dateStr, hour, slot.id, key)}
                                  className={cn(
                                    "text-[0.62rem] px-2 py-0.5 rounded-lg border transition flex items-center gap-1",
                                    isMatch
                                      ? "bg-amber-500/25 border-amber-400 text-amber-200 font-bold shadow-sm"
                                      : "border-white/5 bg-black/40 text-zinc-400 hover:text-zinc-200 hover:border-white/20"
                                  )}
                                >
                                  <span>{meta.icon}</span>
                                  <span>{meta.shortLabel}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          <DialogFooter className="pt-2 border-t border-white/10 flex items-center justify-between">
            <span className="text-[0.65rem] text-zinc-500 font-mono">
              💡 الوعي بأسباب التعثر هو أساس التخطيط الواقعي
            </span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setOverdueReviewModalOpen(false)}
              className="text-xs h-8"
            >
              إغلاق
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 8. Energy & Monthly Completion Analytics Dialog */}
      <Dialog open={analyticsModalOpen} onOpenChange={setAnalyticsModalOpen}>
        <DialogContent className="w-full sm:max-w-3xl lg:max-w-4xl bg-[#0f0e17] border-white/10 text-right max-h-[90vh] overflow-y-auto thin-scrollbar" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="size-5 text-purple-400" />
                <span>تحليل الطاقة الأسبوعية وسجل الإنجاز الشهري</span>
              </div>
              <span className="text-[0.68rem] text-zinc-400 font-normal">
                {analyticsTab === "energy" ? "⚡ ميزان الأداء والطاقة" : "🎯 سجل المهام المنجزة"}
              </span>
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              لوحة قياس الجهد وحماية طاقتك من الاحتراق، مع سجل مفصل ومقارنة بين الأسابيع والأشهر.
            </DialogDescription>
          </DialogHeader>

          {/* Tab Switcher */}
          <div className="flex items-center gap-1.5 p-1 bg-black/50 border border-white/10 rounded-xl mt-1">
            <button
              type="button"
              onClick={() => setAnalyticsTab("energy")}
              className={cn(
                "flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold transition",
                analyticsTab === "energy"
                  ? "bg-purple-600 text-white shadow-md shadow-purple-900/50"
                  : "text-zinc-400 hover:text-white hover:bg-white/[0.04]"
              )}
            >
              <Activity className="size-4 shrink-0" />
              <span>⚡ ميزان الطاقة</span>
            </button>
            <button
              type="button"
              onClick={() => setAnalyticsTab("tasks")}
              className={cn(
                "flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold transition",
                analyticsTab === "tasks"
                  ? "bg-emerald-600 text-white shadow-md shadow-emerald-900/50"
                  : "text-zinc-400 hover:text-white hover:bg-white/[0.04]"
              )}
            >
              <CheckCircle2 className="size-4 shrink-0" />
              <span>🏆 منجزات الشهر ({completedStats.totalCompletedThisMonth})</span>
            </button>
            <button
              type="button"
              onClick={() => setAnalyticsTab("reflection")}
              className={cn(
                "flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold transition",
                analyticsTab === "reflection"
                  ? "bg-amber-600 text-white shadow-md shadow-amber-900/50"
                  : "text-zinc-400 hover:text-white hover:bg-white/[0.04]"
              )}
            >
              <Lightbulb className="size-4 shrink-0" />
              <span>💡 تشخيص التعثر ({reflectionStats.totalDiagnosed})</span>
            </button>
          </div>

          {/* TAB 1: ENERGY & WEEKLY ANALYSIS */}
          {analyticsTab === "energy" && (
            <div className="flex flex-col gap-4 py-2">
              {/* Week Navigation / Selector Bar (RTL: > Previous / < Next) */}
              <div className="flex items-center justify-between bg-white/[0.02] border border-white/10 rounded-xl px-3 py-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAnalyticsWeekOffset((prev) => prev - 1)}
                    title="الأسبوع السابق"
                    className="grid size-8 place-items-center rounded-lg border border-white/10 bg-white/[0.05] text-zinc-300 hover:text-white hover:bg-white/10 transition active:scale-95"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setAnalyticsWeekOffset((prev) => prev + 1)}
                    title="الأسبوع التالي"
                    className="grid size-8 place-items-center rounded-lg border border-white/10 bg-white/[0.05] text-zinc-300 hover:text-white hover:bg-white/10 transition active:scale-95"
                  >
                    <ChevronLeft className="size-4" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <Calendar className="size-3.5 text-purple-400" />
                  <span className="text-xs font-black text-purple-200">
                    أسبوع: {selectedAnalyticsWeekRange}
                  </span>
                </div>

                {analyticsWeekOffset !== 0 ? (
                  <button
                    type="button"
                    onClick={() => setAnalyticsWeekOffset(0)}
                    className="text-[0.68rem] text-amber-300 bg-amber-500/15 border border-amber-500/30 px-2.5 py-1 rounded-lg hover:bg-amber-500/25 transition font-bold"
                  >
                    الأسبوع الحالي
                  </button>
                ) : (
                  <span className="text-[0.68rem] text-purple-400 bg-purple-500/15 border border-purple-500/30 px-2.5 py-1 rounded-lg font-bold">
                    هذا الأسبوع
                  </span>
                )}
              </div>

              {/* Weekly Performance Health Verdict Card */}
              <div
                className={cn(
                  "rounded-2xl border p-4 transition",
                  selectedWeekEnergyHealth.statusColor === "rose"
                    ? "border-rose-500/40 bg-rose-950/20 shadow-lg shadow-rose-950/20"
                    : selectedWeekEnergyHealth.statusColor === "emerald"
                    ? "border-emerald-500/40 bg-emerald-950/20 shadow-lg shadow-emerald-950/20"
                    : selectedWeekEnergyHealth.statusColor === "amber"
                    ? "border-amber-500/40 bg-amber-950/20 shadow-lg shadow-amber-950/20"
                    : "border-white/10 bg-white/[0.02]"
                )}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{selectedWeekEnergyHealth.statusIcon}</span>
                    <div className="flex flex-col">
                      <span className="text-[0.65rem] text-zinc-400 font-bold uppercase">
                        حالة الأداء وجودة الطاقة الأسبوعية
                      </span>
                      <span className="text-sm font-black text-white">
                        {selectedWeekEnergyHealth.statusBadge}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-black/40 border border-white/10 px-2.5 py-1 text-xs font-mono font-bold text-amber-300">
                      متوسط الجهد: {selectedWeekEnergyHealth.avg}/10
                    </span>
                    <span className="rounded-lg bg-black/40 border border-white/10 px-2.5 py-1 text-xs font-mono font-bold text-emerald-300">
                      إنجاز المهام: {selectedWeekEnergyHealth.completionRate}%
                    </span>
                  </div>
                </div>

                <p className="text-xs text-zinc-300 leading-relaxed mt-3">
                  {selectedWeekEnergyHealth.statusDescription}
                </p>

                {/* Comparison Note with Previous Week */}
                {selectedWeekEnergyHealth.energyDiffNote && (
                  <div className="mt-3 flex items-center gap-2 text-xs text-zinc-300 bg-black/40 p-2.5 rounded-xl border border-white/5">
                    <BarChart3 className="size-4 text-purple-400 shrink-0" />
                    <span>
                      <strong>مقارنة بالأسبوع السابق:</strong> {selectedWeekEnergyHealth.energyDiffNote} · أنجزت {selectedWeekEnergyHealth.completedSlots} مهمة مقابل {selectedWeekEnergyHealth.prevCompleted} مهمة سابقة.
                    </span>
                  </div>
                )}
              </div>

              {/* 3 Metric Summary Cards */}
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-xl border border-white/10 bg-white/[0.02] p-2.5 text-center">
                  <span className="block text-[0.62rem] text-zinc-400 font-bold mb-1">أيام الضغط المرتفع (8+)</span>
                  <span className={cn(
                    "text-lg font-black font-mono",
                    selectedWeekEnergyHealth.highDaysCount > 0 ? "text-rose-400" : "text-zinc-300"
                  )}>
                    {selectedWeekEnergyHealth.highDaysCount} من 7 أيام
                  </span>
                  <span className="block text-[0.55rem] text-zinc-500 mt-0.5">
                    {selectedWeekEnergyHealth.highDaysCount >= 2 ? "تحتاج ترحيل ⚠️" : "ضمن الحدود الطبيعية"}
                  </span>
                </div>

                <div className="rounded-xl border border-white/10 bg-white/[0.02] p-2.5 text-center">
                  <span className="block text-[0.62rem] text-zinc-400 font-bold mb-1">الأيام المعتدلة (4 - 7)</span>
                  <span className="text-lg font-black text-amber-300 font-mono">
                    {selectedWeekEnergyHealth.moderateDaysCount} أيام
                  </span>
                  <span className="block text-[0.55rem] text-amber-400 mt-0.5">إنتاجية نشطة ⚡</span>
                </div>

                <div className="rounded-xl border border-white/10 bg-white/[0.02] p-2.5 text-center">
                  <span className="block text-[0.62rem] text-zinc-400 font-bold mb-1">مهام الأسبوع المنجزة</span>
                  <span className="text-lg font-black text-emerald-300 font-mono">
                    {selectedWeekEnergyHealth.completedSlots} من {selectedWeekEnergyHealth.totalSlots}
                  </span>
                  <span className="block text-[0.55rem] text-emerald-400 mt-0.5">
                    {selectedWeekEnergyHealth.completionRate}% مكتمل
                    {selectedWeekEnergyHealth.fixedRoutineSlots > 0 && (
                      <span className="text-zinc-500 font-sans block text-[0.52rem] mt-0.5">
                        (+{selectedWeekEnergyHealth.fixedRoutineSlots} خانة روتين وثوابت)
                      </span>
                    )}
                  </span>
                </div>
              </div>

              {/* 7-Day Energy Chart */}
              <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-zinc-200 flex items-center gap-1.5">
                    <Flame className="size-4 text-amber-400" />
                    <span>مخطط الجهد اليومي لأيام الأسبوع (1-10)</span>
                  </span>
                  <span className="text-[0.62rem] text-zinc-500">
                    (أخضر 1-4 معتدل · برتقالي 5-7 ضغط · أحمر 8+ إرهاق)
                  </span>
                </div>

                <div className="grid grid-cols-7 gap-1.5 pt-1">
                  {selectedAnalyticsWeekDays.map((wd) => {
                    const energy = selectedAnalyticsWeekData.energyLevels?.[wd.dateStr] || 0;
                    const barPercent = Math.max(8, energy * 10);
                    const completedOnDay = selectedWeekEnergyHealth.dayCompletedCounts[wd.dateStr] || 0;
                    const barColor =
                      energy >= 8
                        ? "bg-rose-500 shadow-rose-900/50"
                        : energy >= 5
                        ? "bg-amber-500 shadow-amber-900/50"
                        : energy > 0
                        ? "bg-emerald-500 shadow-emerald-900/50"
                        : "bg-zinc-800";

                    return (
                      <div key={`heatmap-${wd.dateStr}`} className="flex flex-col items-center gap-1 bg-black/40 p-2 rounded-lg border border-white/5">
                        <span className="text-[0.65rem] font-bold text-zinc-300">{wd.name}</span>
                        <div className="w-full h-16 bg-white/[0.04] rounded flex flex-col justify-end p-0.5">
                          <div
                            className={`w-full rounded transition-all duration-300 ${barColor}`}
                            style={{ height: `${barPercent}%` }}
                          />
                        </div>
                        <span className="text-[0.68rem] font-bold font-mono text-zinc-200">
                          {energy > 0 ? `${energy}/10` : "–"}
                        </span>
                        <span className="text-[0.55rem] text-emerald-400 font-mono">
                          {completedOnDay > 0 ? `✔️ ${completedOnDay}` : "0"}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Smart Rebalance Recommendation */}
                {selectedWeekEnergyHealth.rebalanceAdvice && (
                  <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-200 leading-relaxed flex items-start gap-2">
                    <span className="text-base shrink-0">💡</span>
                    <div>
                      <strong className="block text-amber-300 font-bold mb-0.5">نصيحة إعادة موازنة الطاقة الذكية:</strong>
                      <span>{selectedWeekEnergyHealth.rebalanceAdvice}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: MONTHLY COMPLETED TASKS */}
          {analyticsTab === "tasks" && (() => {
            const currentMonthIdx = availableMonthsList.indexOf(selectedMonthPrefix);
            const hasPrevMonth = currentMonthIdx !== -1 && currentMonthIdx < availableMonthsList.length - 1;
            const hasNextMonth = currentMonthIdx > 0;
            const selectMonth = (mPrefix: string) => {
              setSelectedMonthPrefix(mPrefix);
              setTasksCategoryFilter("all");
              setMonthlyVisibleLimit(30);
            };

            return (
            <div className="flex flex-col gap-3.5 py-2">
              {/* Month Selector Bar (Compact Arrows + Year-Grouped Dropdown) */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-white/[0.02] border border-white/10 rounded-xl p-2.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-bold text-zinc-400 ms-1 shrink-0">الشهر:</span>
                  <button
                    type="button"
                    disabled={!hasPrevMonth}
                    onClick={() => hasPrevMonth && selectMonth(availableMonthsList[currentMonthIdx + 1])}
                    title="الشهر السابق"
                    className="grid size-8 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-zinc-300 hover:text-white hover:bg-white/10 transition disabled:opacity-30 disabled:pointer-events-none shrink-0"
                  >
                    <ChevronRight className="size-4" />
                  </button>

                  <Select
                    value={selectedMonthPrefix}
                    onValueChange={(val) => {
                      if (val) selectMonth(val);
                    }}
                  >
                    <SelectTrigger className="h-8 min-w-[185px] bg-black/40 border-emerald-500/30 text-xs font-bold text-white">
                      <SelectValue>
                        {(val: string | null) =>
                          val ? `📅 ${monthNameFromPrefix(val)} (${monthlyCountsByPrefix[val] || 0})` : "اختر الشهر"
                        }
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent className="bg-[#12111d] border-white/15 text-right max-h-72">
                      {availableMonthsGroupedByYear.map(([year, monthsInYear]) => (
                        <SelectGroup key={year}>
                          <SelectLabel className="text-[0.65rem] font-black text-emerald-400/90 px-2 py-1">
                            سنة {year}
                          </SelectLabel>
                          {monthsInYear.map((mPrefix) => (
                            <SelectItem key={mPrefix} value={mPrefix} className="text-xs font-medium">
                              📅 {monthNameFromPrefix(mPrefix)} ({monthlyCountsByPrefix[mPrefix] || 0})
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      ))}
                    </SelectContent>
                  </Select>

                  <button
                    type="button"
                    disabled={!hasNextMonth}
                    onClick={() => hasNextMonth && selectMonth(availableMonthsList[currentMonthIdx - 1])}
                    title="الشهر التالي"
                    className="grid size-8 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-zinc-300 hover:text-white hover:bg-white/10 transition disabled:opacity-30 disabled:pointer-events-none shrink-0"
                  >
                    <ChevronLeft className="size-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-xs font-mono font-bold text-emerald-300">
                    {monthlyData.totalCompleted} مهمة مكتملة
                  </span>
                  <span className="rounded-full bg-purple-500/15 border border-purple-500/30 px-2.5 py-0.5 text-xs font-mono font-bold text-purple-300">
                    +{monthlyData.totalXp} XP
                  </span>
                  {monthlyData.fixedCompletedCount > 0 && (
                    <span
                      title="خانات الروتين والدوام الثابت لا تُحتسب ضمن عداد المهام المرنة أو الـ XP"
                      className="rounded-full bg-white/[0.04] border border-white/10 px-2 py-0.5 text-[0.62rem] font-mono text-zinc-400"
                    >
                      +{monthlyData.fixedCompletedCount} روتين ثابت
                    </span>
                  )}
                </div>
              </div>

              {/* Interactive Category Filter Chips */}
              {Object.keys(monthlyData.categoryCounts).length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 p-2 bg-black/40 rounded-xl border border-white/5">
                  <span className="text-[0.62rem] font-bold text-zinc-400">توزيع منجزات {monthNameFromPrefix(selectedMonthPrefix)}:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setTasksCategoryFilter("all");
                      setMonthlyVisibleLimit(30);
                    }}
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 text-[0.65rem] font-bold transition cursor-pointer",
                      tasksCategoryFilter === "all"
                        ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-200"
                        : "bg-white/[0.04] border-white/10 text-zinc-400 hover:text-white"
                    )}
                  >
                    الكل ({monthlyData.totalCompleted})
                  </button>
                  {Object.entries(monthlyData.categoryCounts).map(([catKey, count]) => {
                    const meta = BLOCK_TYPES[catKey as ScheduleBlockType];
                    const isActive = tasksCategoryFilter === catKey;
                    return (
                      <button
                        key={catKey}
                        type="button"
                        onClick={() => {
                          setTasksCategoryFilter(isActive ? "all" : catKey);
                          setMonthlyVisibleLimit(30);
                        }}
                        className={cn(
                          "rounded-full border px-2 py-0.5 text-[0.65rem] font-medium transition cursor-pointer",
                          isActive
                            ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-200 font-bold"
                            : "bg-white/[0.04] border-white/10 text-zinc-300 hover:bg-white/[0.08]"
                        )}
                      >
                        {meta?.label || catKey}: <strong>{count}</strong>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Search Bar for Monthly Tasks */}
              <div className="relative">
                <Input
                  value={tasksSearchQuery}
                  onChange={(e) => {
                    setTasksSearchQuery(e.target.value);
                    setMonthlyVisibleLimit(30);
                  }}
                  placeholder={`ابحث في مهام ${monthNameFromPrefix(selectedMonthPrefix)}...`}
                  className="h-8.5 bg-black/40 border-white/10 text-xs text-white pr-3 pl-8"
                />
                {tasksSearchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setTasksSearchQuery("");
                      setMonthlyVisibleLimit(30);
                    }}
                    className="absolute left-2.5 top-2 text-zinc-500 hover:text-white text-xs"
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* Tasks List (Paginated cleanly for long-term scalability) */}
              <div className="max-h-72 overflow-y-auto thin-scrollbar rounded-xl border border-white/10 bg-black/30 p-2 space-y-1.5">
                {monthlyData.totalFiltered === 0 ? (
                  <div className="py-8 text-center text-xs text-zinc-500">
                    {tasksSearchQuery || tasksCategoryFilter !== "all"
                      ? "لا توجد مهام تطابق الفلتر أو البحث في هذا الشهر"
                      : `لم تسجل مهام منجزة في ${monthNameFromPrefix(selectedMonthPrefix)} حتى الآن.`}
                  </div>
                ) : (
                  <>
                    {monthlyData.visibleTasks.map((item) => {
                      const bMeta = BLOCK_TYPES[item.type];
                      return (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-white/5 bg-white/[0.02] hover:bg-white/[0.04] transition"
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1 overflow-hidden">
                            <span className="size-6 rounded-md bg-emerald-500/20 text-emerald-300 grid place-items-center shrink-0">
                              <Check className="size-3.5 stroke-[3]" />
                            </span>
                            <div className="flex flex-col min-w-0 flex-1 overflow-hidden">
                              <span className="text-xs font-bold text-zinc-100 truncate" title={item.title}>{item.title}</span>
                              <div className="flex items-center gap-1.5 text-[0.62rem] text-zinc-400 font-mono mt-0.5">
                                <span>{item.date}</span>
                                <span>•</span>
                                <span>{item.timeLabel || `ساعة ${formatHourArabic(item.hour)}`}</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="rounded bg-white/[0.05] border border-white/10 px-1.5 py-0.5 text-[0.6rem] text-zinc-300">
                              {bMeta?.label || item.type}
                            </span>
                            <span className="rounded bg-purple-500/15 border border-purple-500/30 px-1.5 py-0.5 text-[0.6rem] font-bold text-purple-300 font-mono">
                              +15 XP
                            </span>
                          </div>
                        </div>
                      );
                    })}

                    {monthlyData.totalFiltered > monthlyVisibleLimit && (
                      <button
                        type="button"
                        onClick={() => setMonthlyVisibleLimit((prev) => prev + 30)}
                        className="w-full mt-1 py-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-200 text-xs font-bold transition cursor-pointer"
                      >
                        عرض {Math.min(30, monthlyData.totalFiltered - monthlyVisibleLimit)} مهمة إضافية (متبقي {monthlyData.totalFiltered - monthlyVisibleLimit})
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
            );
          })()}

          {/* TAB 3: REFLECTION & MISSED TASKS ANALYSIS */}
          {analyticsTab === "reflection" && (() => {
            const topReasonMeta = reflectionStats.topReason ? OVERDUE_REASONS[reflectionStats.topReason as OverdueReason] : null;
            return (
            <div className="flex flex-col gap-4 py-2">
              {/* Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="p-3 rounded-xl border border-white/10 bg-white/[0.02] flex flex-col gap-1">
                  <span className="text-[0.68rem] text-zinc-400 font-bold">مهام تم تشخيص سببها</span>
                  <span className="text-xl font-black text-amber-300 font-mono">
                    {reflectionStats.totalDiagnosed}
                  </span>
                  <span className="text-[0.6rem] text-zinc-500">منحتك +{reflectionStats.totalDiagnosed * 5} XP للوعي الذاتي</span>
                </div>

                <div className="p-3 rounded-xl border border-white/10 bg-white/[0.02] flex flex-col gap-1">
                  <span className="text-[0.68rem] text-zinc-400 font-bold">مهام أُسقطت بوعي 🍂</span>
                  <span className="text-xl font-black text-zinc-300 font-mono">
                    {reflectionStats.totalDropped}
                  </span>
                  <span className="text-[0.6rem] text-zinc-500">التخلي عن غير المهم فن إنتاجي</span>
                </div>

                <div className="p-3 rounded-xl border border-white/10 bg-white/[0.02] flex flex-col gap-1">
                  <span className="text-[0.68rem] text-zinc-400 font-bold">السبب الأبرز للتعثر</span>
                  <span className="text-sm font-black text-white truncate">
                    {topReasonMeta ? topReasonMeta.label : "لا يوجد تعثر مسجل 🎉"}
                  </span>
                  <span className="text-[0.6rem] text-amber-400">
                    {topReasonMeta ? `تكرر ${reflectionStats.maxCount} مرات` : "أداء ممتاز"}
                  </span>
                </div>
              </div>

              {/* Reasons Breakdown Bars */}
              <div className="rounded-xl border border-white/10 bg-white/[0.01] p-3 flex flex-col gap-2.5">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <TrendingUp className="size-3.5 text-amber-400" />
                  <span>توزيع أسباب عدم إنجاز المهام هذا الأسبوع:</span>
                </span>

                <div className="flex flex-col gap-2">
                  {(Object.entries(OVERDUE_REASONS) as [OverdueReason, typeof OVERDUE_REASONS[OverdueReason]][]).map(([key, meta]) => {
                    const count = reflectionStats.counts[key] || 0;
                    const pct = reflectionStats.totalDiagnosed > 0 ? Math.round((count / reflectionStats.totalDiagnosed) * 100) : 0;
                    return (
                      <div key={key} className="flex flex-col gap-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-1.5 text-zinc-300">
                            <span>{meta.icon}</span>
                            <span>{meta.label}</span>
                          </span>
                          <span className="font-mono text-xs font-bold text-amber-300">
                            {count} ({pct}%)
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-white/5 overflow-hidden">
                          <div
                            className="h-full bg-amber-500 transition-all duration-500 rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Actionable Coaching Recommendation */}
              {topReasonMeta && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 flex flex-col gap-1.5">
                  <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                    <Lightbulb className="size-4 text-amber-400" />
                    <span>توصية موجهة لأسبوعك القادم بناءً على تحليلك:</span>
                  </span>
                  <p className="text-xs text-amber-100 leading-relaxed">
                    {topReasonMeta.tip}
                  </p>
                </div>
              )}
            </div>
            );
          })()}

          <DialogFooter className="flex items-center justify-between border-t border-white/10 pt-3">
            <span className="text-[0.65rem] text-zinc-500 font-mono">
              إجمالي المهام المنجزة كل الأوقات: {completedStats.totalCompletedAllTime} مهمة
            </span>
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

      {/* 9. Course Lessons Explorer & Direct Week Scheduler Modal */}
      <Dialog
        open={!!courseLessonsModal}
        onOpenChange={(o, details) => {
          if (!o && (details as any)?.reason === "outside-press") return;
          if (!o) setCourseLessonsModal(null);
        }}
      >
        <DialogContent
          className="max-w-lg bg-[#0f0e17] border-white/10 text-right max-h-[88vh] overflow-y-auto"
          dir="rtl"
        >
          <DialogHeader>
            <div className="flex items-center justify-between gap-2">
              <DialogTitle className="text-base font-black text-white flex items-center gap-2 truncate">
                <BookOpen className="size-5 text-sky-400 shrink-0" />
                <span className="truncate">دروس: {courseLessonsModal?.courseTitle}</span>
              </DialogTitle>
              {courseLessonsModal && (() => {
                const lessons = (state.lessons || []).filter((l) => l.courseId === courseLessonsModal.courseId);
                const doneCount = lessons.filter((l) => l.completed).length;
                return (
                  <span className="text-[0.65rem] font-bold text-sky-300 bg-sky-500/15 border border-sky-500/30 px-2 py-0.5 rounded-full shrink-0 font-mono">
                    {doneCount}/{lessons.length} منجز
                  </span>
                );
              })()}
            </div>
            <DialogDescription className="text-xs text-zinc-400">
              حدد موعد التسكين من الشريط السريع أدناه، ثم اضغط «تسكين» بجانب أي درس لجدولته ومزامنته فوراً.
            </DialogDescription>
          </DialogHeader>

          {courseLessonsModal && (() => {
            const lessons = (state.lessons || []).filter(
              (l) => l.courseId === courseLessonsModal.courseId
            );

            return (
              <div className="flex flex-col gap-3 py-1">
                {/* Global Quick Scheduler Bar */}
                <div className="rounded-xl border border-sky-500/25 bg-sky-500/5 p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-1">
                    <span className="text-[0.68rem] font-bold text-sky-200 shrink-0">موعد التسكين:</span>
                    <div className="flex-1">
                      <Select value={courseLessonTargetDay} onValueChange={(val) => val && setCourseLessonTargetDay(val)}>
                        <SelectTrigger className="h-7.5 bg-black/60 border-white/10 text-[0.7rem] text-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-[#12111d] border-white/15 text-right">
                          {weekDays.map((wd) => (
                            <SelectItem key={wd.dateStr} value={wd.dateStr} className="text-xs">
                              {wd.name} ({wd.dayNum} {ARABIC_MONTHS[wd.monthNum - 1]}) {wd.isToday ? "· اليوم" : ""}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="w-28 shrink-0">
                      <Select value={courseLessonTargetHour} onValueChange={(val) => val && setCourseLessonTargetHour(val)}>
                        <SelectTrigger className="h-7.5 bg-black/60 border-white/10 text-[0.7rem] text-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-[#12111d] border-white/15 text-right">
                          {Array.from({ length: 17 }, (_, i) => i + 6).map((h) => (
                            <SelectItem key={h} value={String(h)} className="text-xs">
                              {formatHourArabic(h)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                {lessons.length === 0 ? (
                  <div className="text-center py-8 text-zinc-400 text-xs">
                    لا توجد دروس مسجلة في هذا الكورس بعد. يمكنك إضافتها من صفحة مخطط الدراسة.
                  </div>
                ) : (
                  <div className="flex flex-col gap-2 max-h-[55vh] overflow-y-auto pr-1">
                    {lessons.map((lesson) => {
                      const isDone = lesson.completed;
                      const isAlreadySlotted = slottedLessonIdsInWeek.has(lesson.id);
                      const hasScheduledDate = !!lesson.scheduledDate;

                      return (
                        <div
                          key={lesson.id}
                          className={cn(
                            "flex items-center justify-between gap-2.5 p-2.5 rounded-xl border transition",
                            isDone
                              ? "border-emerald-500/20 bg-emerald-950/10 text-zinc-400"
                              : isAlreadySlotted
                              ? "border-emerald-500/30 bg-emerald-950/20"
                              : "border-white/10 bg-white/[0.02] hover:border-sky-500/30"
                          )}
                        >
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <span
                              className={cn(
                                "size-5.5 rounded-md flex items-center justify-center shrink-0 text-[0.68rem] font-bold",
                                isDone || isAlreadySlotted
                                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                                  : "bg-white/5 text-zinc-300 border border-white/10 font-mono"
                              )}
                            >
                              {isDone ? "✓" : isAlreadySlotted ? "✔" : (lesson.order || "•")}
                            </span>
                            <div className="flex flex-col min-w-0 flex-1">
                              <span
                                className={cn(
                                  "font-bold text-xs text-white truncate",
                                  isDone && "line-through text-zinc-500"
                                )}
                                title={lesson.title}
                              >
                                {lesson.title}
                              </span>
                              {isAlreadySlotted ? (
                                <span className="text-[0.62rem] text-emerald-400 font-mono">
                                  ⚡ مجدول بالجدول الأسبوعي
                                </span>
                              ) : hasScheduledDate ? (
                                <span className="text-[0.62rem] text-sky-300 font-mono">
                                  📅 مجدول بالمخطط: {lesson.scheduledDate}
                                </span>
                              ) : null}
                            </div>
                          </div>

                          {/* Quick Scheduler Buttons or Slotted Badge */}
                          <div className="flex items-center gap-1.5 shrink-0">
                            {isAlreadySlotted ? (
                              <span className="h-7 px-2.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[0.68rem] font-bold flex items-center gap-1">
                                <Check className="size-3 stroke-[3]" />
                                <span>مجدول بالأسبوع ✔️</span>
                              </span>
                            ) : (
                              <>
                                <Button
                                  size="sm"
                                  onClick={() => {
                                    handleScheduleLessonIntoWeek(
                                      lesson.id,
                                      lesson.title,
                                      courseLessonTargetDay,
                                      parseInt(courseLessonTargetHour, 10),
                                      courseLessonsModal.color
                                    );
                                  }}
                                  className="h-7 px-2.5 bg-sky-600 hover:bg-sky-500 text-white text-[0.68rem] font-bold gap-1 shadow-sm"
                                  title="تسكين في اليوم والساعة المحددة بالشريط السريع"
                                >
                                  <Plus className="size-3" />
                                  <span>تسكين</span>
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    handleAutoSlotLesson(
                                      lesson,
                                      courseLessonTargetDay,
                                      courseLessonsModal.color
                                    );
                                  }}
                                  className="h-7 px-2 border-sky-500/30 bg-sky-500/10 text-sky-200 hover:bg-sky-500/20 text-[0.62rem] font-bold"
                                  title="تسكين تلقائي في أول ساعة شاغرة باليوم المحدد"
                                >
                                  <span>⚡ أول فراغ</span>
                                </Button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          <DialogFooter className="flex items-center justify-between border-t border-white/10 pt-3">
            <span className="text-[0.65rem] text-zinc-400">
              ⚡ أي درس يتم تسكينه هنا يظهر في ساعته بالجدول ويحدد تاريخه في مخطط الدراسة.
            </span>
            <Button
              size="sm"
              onClick={() => setCourseLessonsModal(null)}
              className="text-xs font-bold"
            >
              تم
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 10. Unslotted Study Planner Lessons Modal & Drawer */}
      <Dialog
        open={!!studySchedulerDay || weeklyStudyDrawerOpen}
        onOpenChange={(o, details) => {
          if (!o && (details as any)?.reason === "outside-press") return;
          if (!o) {
            setStudySchedulerDay(null);
            setWeeklyStudyDrawerOpen(false);
          }
        }}
      >
        <DialogContent
          className="max-w-xl bg-[#0f0e17] border-white/10 text-right max-h-[90vh] overflow-y-auto"
          dir="rtl"
        >
          <DialogHeader>
            <DialogTitle className="text-base font-black text-white flex items-center gap-2">
              <BookOpen className="size-5 text-sky-400" />
              <span>
                {studySchedulerDay
                  ? `دروس المخطط غير المسكنة ليوم ${
                      weekDays.find((d) => d.dateStr === studySchedulerDay)?.name || studySchedulerDay
                    }`
                  : `دروس مخطط الدراسة لهذا الأسبوع (${totalUnslottedThisWeek} غير مسكنة)`}
              </span>
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              هذه الدروس تم تحديد تاريخها في مخطط الدراسة، لكن لم يتم تخصيص ساعة معينة لها في الجدول الأسبوعي بعد.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3 py-2">
            {/* Auto Slot All Button if in drawer mode and there are unslotted */}
            {weeklyStudyDrawerOpen && totalUnslottedThisWeek > 0 && (
              <div className="p-3 rounded-xl border border-sky-500/30 bg-sky-500/10 flex items-center justify-between gap-3">
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-sky-200">
                    تسكين ذكي فوري لكل الدروس ⚡
                  </span>
                  <span className="text-[0.68rem] text-zinc-400">
                    سيتم توزيع كل درس في أول ساعة شاغرة في يومه المحدد تلقائياً!
                  </span>
                </div>
                <Button
                  size="sm"
                  onClick={() => {
                    let slottedCount = 0;
                    for (const [dateStr, lessons] of unslottedLessonsByDate.entries()) {
                      lessons.forEach((l) => {
                        const course = coursesById.get(l.courseId);
                        handleAutoSlotLesson(l, dateStr, course?.color);
                        slottedCount++;
                      });
                    }
                    toast.success(`تم تسكين ${slottedCount} دروس بنجاح في الساعات الشاغرة! 🎉`);
                  }}
                  className="bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold shrink-0"
                >
                  ⚡ تسكين الكل تلقائياً
                </Button>
              </div>
            )}

            {/* List by Day or Single Day */}
            {studySchedulerDay ? (
              // Single Day Mode
              (() => {
                const lessons = unslottedLessonsByDate.get(studySchedulerDay) || [];
                if (lessons.length === 0) {
                  return (
                    <div className="text-center py-8 text-emerald-400 text-xs font-bold">
                      🎉 جميع دروس هذا اليوم مسكنة في ساعات بالجدول!
                    </div>
                  );
                }
                return (
                  <div className="flex flex-col gap-2">
                    {lessons.map((lesson) => {
                      const course = coursesById.get(lesson.courseId);
                      return (
                        <div
                          key={lesson.id}
                          className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-white/10 bg-white/[0.02]"
                        >
                          <div className="flex flex-col min-w-0">
                            <span className="text-xs font-bold text-white truncate">
                              {lesson.title}
                            </span>
                            <span className="text-[0.65rem] text-sky-300">
                              كورس: {course?.title || "كورس تعليمي"}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <Button
                              size="sm"
                              onClick={() => handleAutoSlotLesson(lesson, studySchedulerDay, course?.color)}
                              className="h-7 px-2.5 bg-sky-600 hover:bg-sky-500 text-white text-[0.68rem] font-bold"
                            >
                              ⚡ تسكين بأول ساعة فارغة
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()
            ) : (
              // Weekly Drawer Mode (All 7 Days)
              <div className="flex flex-col gap-3">
                {weekDays.map((wd) => {
                  const dayLessons = unslottedLessonsByDate.get(wd.dateStr) || [];
                  return (
                    <div
                      key={wd.dateStr}
                      className="flex flex-col gap-1.5 rounded-xl border border-white/5 bg-white/[0.01] p-2.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-zinc-200">
                          {wd.name} ({wd.dayNum}/{wd.monthNum})
                        </span>
                        {dayLessons.length === 0 ? (
                          <span className="text-[0.65rem] text-emerald-400 font-bold">
                            ✓ لا توجد دروس معلقة
                          </span>
                        ) : (
                          <span className="text-[0.65rem] text-amber-400 font-bold">
                            {dayLessons.length} دروس بانتظار التسكين
                          </span>
                        )}
                      </div>

                      {dayLessons.length > 0 && (
                        <div className="flex flex-col gap-1.5 pt-1">
                          {dayLessons.map((l) => {
                            const course = coursesById.get(l.courseId);
                            return (
                              <div
                                key={l.id}
                                className="flex items-center justify-between gap-2 p-2 rounded-lg bg-black/40 border border-white/5 text-xs"
                              >
                                <div className="flex flex-col min-w-0">
                                  <span className="text-white text-[0.72rem] font-bold truncate">
                                    {l.title}
                                  </span>
                                  <span className="text-sky-300 text-[0.62rem]">
                                    {course?.title}
                                  </span>
                                </div>
                                <Button
                                  size="sm"
                                  onClick={() => handleAutoSlotLesson(l, wd.dateStr, course?.color)}
                                  className="h-6 px-2 bg-sky-600 hover:bg-sky-500 text-white text-[0.62rem] font-bold shrink-0"
                                >
                                  ⚡ تسكين
                                </Button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <DialogFooter className="flex items-center justify-end border-t border-white/10 pt-3">
            <Button
              size="sm"
              onClick={() => {
                setStudySchedulerDay(null);
                setWeeklyStudyDrawerOpen(false);
              }}
              className="text-xs font-bold"
            >
              إغلاق
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 11. Role Scheduled Sessions Breakdown Modal */}
      <Dialog
        open={!!roleSessionsModal}
        onOpenChange={(o) => {
          if (!o) setRoleSessionsModal(null);
        }}
      >
        <DialogContent
          className="w-[95vw] sm:max-w-xl md:max-w-2xl bg-[#0e0d16] border border-amber-500/25 text-zinc-100 p-5 sm:p-7 rounded-2xl shadow-2xl backdrop-blur-2xl max-h-[88vh] overflow-hidden flex flex-col"
          dir="rtl"
        >
          {roleSessionsModal && (
            <div className="space-y-4 text-right flex flex-col min-h-0 flex-1">
              <DialogHeader className="text-right space-y-1.5 pl-10 shrink-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="size-3.5 rounded-full bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.6)] shrink-0" />
                  <DialogTitle className="text-base sm:text-lg font-black text-white tracking-wide">
                    {roleSessionsModal.roleName}
                  </DialogTitle>
                  {roleSessionsModal.isComplete ? (
                    <Badge className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs px-2.5 py-0.5">
                      ✓ مكتمل الخطة
                    </Badge>
                  ) : (
                    <Badge className="bg-amber-500/20 text-amber-300 border border-amber-500/40 text-xs px-2.5 py-0.5 font-mono">
                      قيد الإنجاز
                    </Badge>
                  )}
                </div>
                <DialogDescription className="text-xs text-zinc-400 leading-relaxed">
                  تفاصيل الجلسات الفعلية المحجوزة في الجدول لهذا الأسبوع (مع دمج الساعات المتداخلة لعدم تكرار الوقت)
                </DialogDescription>
              </DialogHeader>

              {/* Progress Summary Card */}
              <div className="p-4 rounded-xl bg-black/50 border border-white/10 space-y-3 shrink-0 shadow-inner">
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="text-zinc-300 flex items-center gap-2 font-medium">
                    <Clock className="size-4 text-amber-400 shrink-0" />
                    <span>إجمالي الوقت المخطط:</span>
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-black text-base sm:text-lg text-amber-300">
                      {roleSessionsModal.scheduledHours} / {roleSessionsModal.targetHours || "—"} س
                    </span>
                    {roleSessionsModal.targetHours && (
                      <span className="text-xs font-mono font-bold text-zinc-400 bg-white/5 px-2 py-0.5 rounded border border-white/10">
                        {Math.min(100, Math.round((roleSessionsModal.scheduledHours / roleSessionsModal.targetHours) * 100))}%
                      </span>
                    )}
                  </div>
                </div>

                {roleSessionsModal.targetHours && (
                  <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden p-0.5">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-500",
                        roleSessionsModal.isComplete
                          ? "bg-gradient-to-r from-emerald-500 to-teal-400 shadow-[0_0_10px_rgba(52,211,153,0.7)]"
                          : "bg-gradient-to-r from-amber-500 to-yellow-400 shadow-[0_0_8px_rgba(251,191,36,0.5)]"
                      )}
                      style={{
                        width: `${Math.min(100, Math.round((roleSessionsModal.scheduledHours / roleSessionsModal.targetHours) * 100))}%`,
                      }}
                    />
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400 pt-2 border-t border-white/5">
                  <span className="flex items-center gap-1.5">
                    <span>📅 عدد الجلسات:</span>
                    <strong className="text-white font-mono bg-white/5 px-2 py-0.5 rounded border border-white/5">
                      {roleSessionsModal.sessions.length}
                    </strong>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span>📚 عدد الدروس / المهمات:</span>
                    <strong className="text-white font-mono bg-white/5 px-2 py-0.5 rounded border border-white/5">
                      {roleSessionsModal.totalItemsCount}
                    </strong>
                  </span>
                </div>
              </div>

              {/* Sessions List */}
              <div className="space-y-3 overflow-y-auto pl-3 sm:pl-4 pr-1 min-h-0 flex-1">
                {roleSessionsModal.sessions.length === 0 ? (
                  <div className="py-8 text-center text-zinc-500 text-xs bg-black/20 rounded-xl border border-dashed border-white/10">
                    لا توجد مهمات أو جلسات مجدولة لهذا الدور في هذا الأسبوع حتى الآن
                  </div>
                ) : (
                  roleSessionsModal.sessions.map((session, idx) => (
                    <div
                      key={`sess-${session.dateStr}-${session.startMin}-${idx}`}
                      className="p-3.5 sm:p-4 rounded-xl bg-black/40 border border-white/10 hover:border-amber-500/30 transition space-y-2.5"
                    >
                      {/* Session Header */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs sm:text-sm font-bold text-amber-300">
                            🗓️ {session.dayName}
                          </span>
                          <span className="text-[0.68rem] text-zinc-400 font-mono">
                            ({session.dateStr})
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-300 border border-amber-500/20 shrink-0">
                          <Clock className="size-3 text-amber-400" />
                          <span>{session.hours} س</span>
                        </div>
                      </div>

                      {/* Time Range */}
                      <div className="text-xs font-mono text-zinc-300 bg-black/50 px-3 py-1.5 rounded-lg border border-white/5 flex items-center justify-between">
                        <span className="text-zinc-400 font-sans">فترة الجلسة:</span>
                        <span className="text-amber-200 font-bold">{session.timeLabel}</span>
                      </div>

                      {/* Lessons / Tasks inside this session */}
                      <div className="space-y-1.5 pt-1">
                        <span className="text-[0.68rem] text-zinc-400 font-medium">
                          المهمات والدروس في هذه الجلسة ({session.items.length}):
                        </span>
                        <div className="space-y-1.5">
                          {session.items.map((it, itIdx) => (
                            <div
                              key={`it-${it.id || itIdx}`}
                              className="text-xs text-zinc-300 bg-white/[0.03] px-3 py-2 rounded-lg border border-white/5 flex items-center justify-between gap-2 hover:bg-white/[0.05] transition"
                            >
                              <span className="truncate" title={it.cleanTitle}>
                                • {it.cleanTitle}
                              </span>
                              {it.timeLabel && (
                                <span className="text-[0.65rem] font-mono text-zinc-400 shrink-0 bg-white/5 px-2 py-0.5 rounded border border-white/5">
                                  {it.timeLabel}
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <DialogFooter className="sm:justify-start pt-2 shrink-0">
                <Button
                  size="sm"
                  type="button"
                  onClick={() => setRoleSessionsModal(null)}
                  className="w-full text-xs font-bold bg-white/10 hover:bg-white/15 text-zinc-200"
                >
                  إغلاق
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

    </div>
  );
}
