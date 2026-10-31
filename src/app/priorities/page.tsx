"use client";

import { useMemo, useState, useEffect, useRef } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ListTodo,
  Plus,
  Check,
  Clock,
  Flame,
  Sun,
  Sunrise,
  Moon,
  Calendar,
  Sparkles,
  Target,
  Puzzle,
  TrendingUp,
  Trash2,
  Edit3,
  Archive,
  RotateCcw,
  CheckCircle2,
  CalendarDays,
  ChevronLeft,
  AlertCircle,
  Compass,
  ArrowRight,
  Layers,
  Timer,
  Zap,
  Play,
  Pause,
  Repeat,
  Minus,
} from "lucide-react";
import { toast } from "sonner";
import { useBrain } from "@/components/store";
import {
  GlassCard,
  PageHeader,
  StatCard,
  SectionLabel,
  GradientButton,
  celebrate,
  ARABIC_MONTHS,
} from "@/components/ui-extras";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { today, startOfWeek, addDays } from "@/lib/db";
import {
  PriorityItem,
  PriorityLevel,
  PriorityTimeBlock,
  PriorityFrequency,
} from "@/lib/types";
import { cn } from "@/lib/utils";

// Egyptian week days: Starts on Saturday (6), Sunday (0), ... Friday (5)
const EGYPTIAN_WEEK_DAYS = [
  { index: 6, name: "السبت", short: "سبت" },
  { index: 0, name: "الأحد", short: "أحد" },
  { index: 1, name: "الإثنين", short: "إثنين" },
  { index: 2, name: "الثلاثاء", short: "ثلاثاء" },
  { index: 3, name: "الأربعاء", short: "أربعاء" },
  { index: 4, name: "الخميس", short: "خميس" },
  { index: 5, name: "الجمعة", short: "جمعة" },
];

const LEVEL_CONFIG: Record<
  PriorityLevel,
  {
    label: string;
    sublabel: string;
    color: string;
    badgeStyle: string;
    icon: string;
    bgRing: string;
  }
> = {
  must: {
    label: "أولوية حاسمة",
    sublabel: "لا ينتهي اليوم بدونها (Must-do)",
    color: "text-amber-400",
    badgeStyle: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    icon: "🔥",
    bgRing: "border-amber-500/40 shadow-[0_0_15px_rgba(245,158,11,0.15)]",
  },
  should: {
    label: "أولوية مساندة",
    sublabel: "مهمة تدفعك للأمام (Supporting)",
    color: "text-sky-400",
    badgeStyle: "bg-sky-500/15 text-sky-300 border-sky-500/30",
    icon: "⚡",
    bgRing: "border-sky-500/30",
  },
  could: {
    label: "أولوية مرنة",
    sublabel: "استكشاف إذا سمح الوقت (Exploration)",
    color: "text-emerald-400",
    badgeStyle: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    icon: "🌿",
    bgRing: "border-emerald-500/30",
  },
};

const TIME_BLOCKS: Record<
  PriorityTimeBlock,
  { label: string; en: string; icon: any; color: string }
> = {
  morning: { label: "الصباح الباكر", en: "Morning", icon: Sunrise, color: "text-amber-300" },
  afternoon: { label: "فترة الظهيرة", en: "Afternoon", icon: Sun, color: "text-orange-300" },
  evening: { label: "فترة المساء", en: "Evening", icon: Moon, color: "text-indigo-300" },
  anytime: { label: "أي وقت خلال اليوم", en: "Anytime", icon: Zap, color: "text-violet-300" },
};

function formatMinutes(mins: number): string {
  if (mins < 60) return `${mins} دقيقة`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  if (rem === 0) return `${hrs} ${hrs === 1 ? "ساعة" : hrs === 2 ? "ساعتان" : "ساعات"}`;
  return `${hrs} س و ${rem} د`;
}

export default function PrioritiesPage() {
  const { state, actions } = useBrain();
  const [activeTab, setActiveTab] = useState<"today" | "week" | "all">("today");
  const [filterLevel, setFilterLevel] = useState<"all" | PriorityLevel>("all");
  const [showArchived, setShowArchived] = useState(false);

  // Dialog State (Create / Edit)
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PriorityItem | null>(null);

  // Form State
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [level, setLevel] = useState<PriorityLevel>("must");
  const [timeEstimateMinutes, setTimeEstimateMinutes] = useState(30);
  const [timeBlock, setTimeBlock] = useState<PriorityTimeBlock>("morning");
  const [frequency, setFrequency] = useState<PriorityFrequency>("daily");
  const [targetDays, setTargetDays] = useState<number[]>([6, 0, 1, 2, 3, 4, 5]);
  const [weeklyTargetCount, setWeeklyTargetCount] = useState(3);
  const [dailyTargetCount, setDailyTargetCount] = useState(1);
  const [linkedGoalMode, setLinkedGoalMode] = useState<"none" | "existing" | "custom">("none");
  const [selectedGoalId, setSelectedGoalId] = useState<string>("");
  const [customGoalTitle, setCustomGoalTitle] = useState<string>("");

  // Quick inline add for today
  const [inlineTitle, setInlineTitle] = useState("");

  // Focus Timer Dialog State
  const [timerItem, setTimerItem] = useState<PriorityItem | null>(null);
  const [timerDialogOpen, setTimerDialogOpen] = useState(false);
  const [timerSecondsRemaining, setTimerSecondsRemaining] = useState(25 * 60);
  const [timerTotalDuration, setTimerTotalDuration] = useState(25 * 60);
  const [timerIsRunning, setTimerIsRunning] = useState(false);
  const timerIntervalRef = useRef<any>(null);

  const td = today();
  const now = new Date();
  const currentDayOfWeek = now.getDay();

  // Timer Tick Hook
  useEffect(() => {
    if (timerIsRunning) {
      timerIntervalRef.current = setInterval(() => {
        setTimerSecondsRemaining((prev) => {
          if (prev <= 1) {
            clearInterval(timerIntervalRef.current);
            setTimerIsRunning(false);
            if (timerItem) {
              const loggedMins = Math.max(1, Math.round(timerTotalDuration / 60));
              actions.logPriorityTime(timerItem.id, td, loggedMins);
              celebrate("streak");
              toast.success(`أحسنت! أتممت جلسة التركيز وتم احتساب ${loggedMins} دقيقة ⏱️✨`);
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      clearInterval(timerIntervalRef.current);
    }

    return () => clearInterval(timerIntervalRef.current);
  }, [timerIsRunning, timerItem, timerTotalDuration, td, actions]);

  const openTimer = (item: PriorityItem, defaultMinutes = 25) => {
    setTimerItem(item);
    const secs = defaultMinutes * 60;
    setTimerTotalDuration(secs);
    setTimerSecondsRemaining(secs);
    setTimerIsRunning(false);
    setTimerDialogOpen(true);
  };

  const handleStopAndCreditTimer = () => {
    if (!timerItem) return;
    const elapsedSeconds = timerTotalDuration - timerSecondsRemaining;
    const elapsedMinutes = Math.round(elapsedSeconds / 60);
    if (elapsedMinutes >= 1) {
      actions.logPriorityTime(timerItem.id, td, elapsedMinutes);
      celebrate("streak");
      toast.success(`تم تسجيل ${elapsedMinutes} دقيقة مقضية في أولوية «${timerItem.title}» 👍`);
    }
    setTimerIsRunning(false);
    setTimerDialogOpen(false);
  };

  const handleQuickLogTime = (item: PriorityItem, minutesToAdd: number) => {
    actions.logPriorityTime(item.id, td, minutesToAdd);
    celebrate("streak");
    toast.success(`تمت إضافة ${minutesToAdd} دقيقة لإنجاز «${item.title}» ⏱️`);
  };

  // Filter helper: Is a priority planned for a specific day?
  const isScheduledForDay = (item: PriorityItem, dayIndex: number) => {
    if (item.archived) return false;
    if (item.frequency === "daily") return true;
    if (item.frequency === "weekdays") return dayIndex !== 5; // الجمعة إجازة
    if (item.frequency === "custom_days" && item.targetDays) {
      return item.targetDays.includes(dayIndex);
    }
    if (item.frequency === "weekly_count") return true;
    return true;
  };

  // Today's priorities
  const todayPriorities = useMemo(() => {
    const list = (state.priorities ?? []).filter((p) => isScheduledForDay(p, currentDayOfWeek));
    return list.sort((a, b) => {
      const aDone = (a.completedDates ?? []).includes(td) ? 1 : 0;
      const bDone = (b.completedDates ?? []).includes(td) ? 1 : 0;
      if (aDone !== bDone) return aDone - bDone;
      const weight: Record<PriorityLevel, number> = { must: 0, should: 1, could: 2 };
      return weight[a.level] - weight[b.level];
    });
  }, [state.priorities, currentDayOfWeek, td]);

  // Metrics
  const totalToday = todayPriorities.length;
  const doneToday = todayPriorities.filter((p) => (p.completedDates ?? []).includes(td)).length;
  const todayPct = totalToday > 0 ? Math.round((doneToday / totalToday) * 100) : 0;

  const totalPlannedMinutesToday = todayPriorities.reduce((acc, p) => acc + (p.timeEstimateMinutes || 0), 0);
  const donePlannedMinutesToday = todayPriorities.reduce((acc, p) => {
    const isCompleted = (p.completedDates ?? []).includes(td);
    const spent = p.timeSpentMinutes?.[td];
    if (spent !== undefined && spent > 0) return acc + spent;
    return isCompleted ? acc + (p.timeEstimateMinutes || 0) : acc;
  }, 0);

  const topMustPriority = todayPriorities.find((p) => p.level === "must");
  const isTopMustDone = topMustPriority ? (topMustPriority.completedDates ?? []).includes(td) : false;

  const activePriorities = useMemo(() => {
    return (state.priorities ?? []).filter((p) => (showArchived ? true : !p.archived));
  }, [state.priorities, showArchived]);

  const filteredPriorities = useMemo(() => {
    if (filterLevel === "all") return activePriorities;
    return activePriorities.filter((p) => p.level === filterLevel);
  }, [activePriorities, filterLevel]);

  // Open modal for new item
  const openCreateDialog = () => {
    setEditingItem(null);
    setTitle("");
    setDescription("");
    setLevel("must");
    setTimeEstimateMinutes(30);
    setTimeBlock("morning");
    setFrequency("daily");
    setTargetDays([6, 0, 1, 2, 3, 4, 5]);
    setWeeklyTargetCount(3);
    setDailyTargetCount(1);
    setLinkedGoalMode("none");
    setSelectedGoalId("");
    setCustomGoalTitle("");
    setDialogOpen(true);
  };

  // Open modal for editing
  const openEditDialog = (item: PriorityItem) => {
    setEditingItem(item);
    setTitle(item.title);
    setDescription(item.description || "");
    setLevel(item.level);
    setTimeEstimateMinutes(item.timeEstimateMinutes);
    setTimeBlock(item.timeBlock);
    setFrequency(item.frequency);
    setTargetDays(item.targetDays || [6, 0, 1, 2, 3, 4, 5]);
    setWeeklyTargetCount(item.weeklyTargetCount || 3);
    setDailyTargetCount(item.dailyTargetCount || 1);
    if (item.linkedType === "goal" && item.linkedId) {
      setLinkedGoalMode("existing");
      setSelectedGoalId(item.linkedId);
      setCustomGoalTitle(item.linkedTitle || "");
    } else if (item.linkedTitle) {
      setLinkedGoalMode("custom");
      setSelectedGoalId("");
      setCustomGoalTitle(item.linkedTitle);
    } else {
      setLinkedGoalMode("none");
      setSelectedGoalId("");
      setCustomGoalTitle("");
    }
    setDialogOpen(true);
  };

  // Save handler
  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    let finalLinkedType: PriorityItem["linkedType"] = undefined;
    let finalLinkedId: string | undefined = undefined;
    let finalLinkedTitle: string | undefined = undefined;

    if (linkedGoalMode === "existing" && selectedGoalId) {
      const g = state.goals?.find((goal) => goal.id === selectedGoalId);
      finalLinkedType = "goal";
      finalLinkedId = selectedGoalId;
      finalLinkedTitle = g?.title;
    } else if (linkedGoalMode === "custom" && customGoalTitle.trim()) {
      finalLinkedType = "custom";
      finalLinkedTitle = customGoalTitle.trim();
    }

    if (editingItem) {
      actions.updatePriority(editingItem.id, {
        title: title.trim(),
        description: description.trim() || undefined,
        level,
        timeEstimateMinutes,
        timeBlock,
        frequency,
        targetDays,
        weeklyTargetCount,
        dailyTargetCount,
        linkedType: finalLinkedType,
        linkedId: finalLinkedId,
        linkedTitle: finalLinkedTitle,
      });
      celebrate("message");
    } else {
      actions.addPriority({
        title: title.trim(),
        description: description.trim() || undefined,
        level,
        timeEstimateMinutes,
        timeBlock,
        frequency,
        targetDays,
        weeklyTargetCount,
        dailyTargetCount,
        linkedType: finalLinkedType,
        linkedId: finalLinkedId,
        linkedTitle: finalLinkedTitle,
      });
      celebrate("streak");
    }

    setDialogOpen(false);
  };

  // Quick inline add
  const handleInlineAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inlineTitle.trim()) return;

    actions.addPriority({
      title: inlineTitle.trim(),
      level: "must",
      timeEstimateMinutes: 30,
      timeBlock: "anytime",
      frequency: "daily",
      dailyTargetCount: 1,
      targetDays: [6, 0, 1, 2, 3, 4, 5],
    });

    setInlineTitle("");
    celebrate("streak");
  };

  const toggleDaySelection = (dayIndex: number) => {
    setTargetDays((prev) =>
      prev.includes(dayIndex) ? prev.filter((d) => d !== dayIndex) : [...prev, dayIndex]
    );
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <PageHeader
        icon={<ListTodo className="size-6 text-amber-400" />}
        title="أولوياتي وإيقاع اليوم"
        subtitle="محرك تشغيل طاقتك لمتعدد الشغف: رتّب أولوياتك الحاسمة، حدد أوقاتها وتكرارها، وتتبع الوقت المنجز فعلياً بدون شتات."
        actions={
          <div className="flex items-center gap-2">
            <Button
              onClick={openCreateDialog}
              className="gap-2 bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs h-9 px-3.5 shadow-md shadow-amber-500/20"
            >
              <Plus className="size-4" />
              <span>إضافة أولوية جديدة</span>
            </Button>
          </div>
        }
      />

      {/* Top 4 Executive Stat Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 sm:gap-4">
        <StatCard
          icon={<CheckCircle2 className={cn("size-5", doneToday > 0 ? "text-emerald-400" : "text-zinc-500")} />}
          label="إنجاز أولويات اليوم"
          value={`${doneToday} / ${totalToday}`}
          sub={
            <div className="flex items-center gap-2 mt-1">
              <Progress value={todayPct} className="h-1.5 flex-1 bg-white/10" />
              <span className="font-feature-latin text-[0.65rem] tabular-nums font-bold text-zinc-300">
                {todayPct}%
              </span>
            </div>
          }
          accent="amber"
        />

        <StatCard
          icon={<Flame className={cn("size-5", isTopMustDone ? "text-amber-400 animate-pulse" : "text-amber-500/70")} />}
          label="الأولوية الحاسمة اليوم 🔥"
          value={
            topMustPriority ? (
              <span className={cn("truncate block text-sm", isTopMustDone && "text-emerald-400 line-through")}>
                {topMustPriority.title}
              </span>
            ) : (
              <span className="text-zinc-500 text-xs">لم تحدد بعد</span>
            )
          }
          sub={
            topMustPriority ? (
              isTopMustDone ? (
                <span className="text-emerald-400 font-bold">تمت بنجاح اليوم ✓</span>
              ) : (
                <span className="text-amber-400/90 font-bold">بانتظار إنجازك ⏳</span>
              )
            ) : (
              <span className="text-zinc-500">أضف أهم مهمة في يومك</span>
            )
          }
          accent="violet"
        />

        <StatCard
          icon={<Clock className="size-5 text-sky-400" />}
          label="الوقت المخطط لليوم"
          value={formatMinutes(totalPlannedMinutesToday)}
          sub={
            <span className="text-zinc-400 text-[0.68rem]">
              أنجزت وقضيت:{" "}
              <span className="font-bold text-emerald-400 font-mono">
                {formatMinutes(donePlannedMinutesToday)}
              </span>
            </span>
          }
          accent="teal"
        />

        <StatCard
          icon={<Layers className="size-5 text-fuchsia-400" />}
          label="إجمالي بنك الأولويات"
          value={activePriorities.length}
          sub={
            <span className="text-zinc-400 text-[0.68rem]">
              منها{" "}
              <span className="font-bold text-amber-300 font-mono">
                {activePriorities.filter((p) => p.level === "must").length}
              </span>{" "}
              أولويات حاسمة
            </span>
          }
          accent="fuchsia"
        />
      </div>

      {/* Tabs Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 pb-2">
        <div className="flex items-center gap-1.5 rounded-xl border border-white/8 bg-white/[0.02] p-1">
          <button
            onClick={() => setActiveTab("today")}
            className={cn(
              "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition",
              activeTab === "today"
                ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm"
                : "text-zinc-400 hover:text-zinc-200"
            )}
          >
            <Sun className="size-3.5" />
            <span>تركيز اليوم ({todayPriorities.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("week")}
            className={cn(
              "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition",
              activeTab === "week"
                ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm"
                : "text-zinc-400 hover:text-zinc-200"
            )}
          >
            <CalendarDays className="size-3.5" />
            <span>الجدول والتوزيع الأسبوعي</span>
          </button>

          <button
            onClick={() => setActiveTab("all")}
            className={cn(
              "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition",
              activeTab === "all"
                ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm"
                : "text-zinc-400 hover:text-zinc-200"
            )}
          >
            <Layers className="size-3.5" />
            <span>بنك الأولويات ({activePriorities.length})</span>
          </button>
        </div>

        {/* Level Filters for All Tab */}
        {activeTab === "all" && (
          <div className="flex items-center gap-1 text-xs">
            <span className="text-zinc-500 text-[0.68rem] me-1">تصفية:</span>
            {(["all", "must", "should", "could"] as const).map((lvl) => (
              <button
                key={lvl}
                onClick={() => setFilterLevel(lvl)}
                className={cn(
                  "rounded-lg px-2.5 py-1 text-[0.68rem] font-bold transition border",
                  filterLevel === lvl
                    ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                    : "border-white/5 bg-white/[0.02] text-zinc-400 hover:text-zinc-200"
                )}
              >
                {lvl === "all"
                  ? "الكل"
                  : lvl === "must"
                  ? "🔥 حاسمة"
                  : lvl === "should"
                  ? "⚡ مساندة"
                  : "🌿 مرنة"}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ------------------------------------------------------------- */}
      {/* TAB 1: TODAY'S FOCUS */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "today" && (
        <div className="flex flex-col gap-5">
          {/* Quick inline priority bar */}
          <GlassCard className="p-3 border-amber-500/20 bg-amber-500/[0.03]">
            <form onSubmit={handleInlineAdd} className="flex items-center gap-2">
              <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-amber-500/15 text-amber-400">
                <Flame className="size-3.5" />
              </span>
              <Input
                value={inlineTitle}
                onChange={(e) => setInlineTitle(e.target.value)}
                placeholder="أضف أولوية سريعة لليوم (مثال: قراءة 20 صفحة، الصلاة على وقتها، تمرين...)"
                className="h-9 border-none bg-transparent text-xs text-white placeholder:text-zinc-500 focus-visible:ring-0"
              />
              <Button
                type="submit"
                disabled={!inlineTitle.trim()}
                size="sm"
                className="h-8 px-3 gap-1 bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs shrink-0 shadow-sm"
              >
                <Plus className="size-3.5" />
                <span>إضافة</span>
              </Button>
            </form>
          </GlassCard>

          {/* Today's Priorities List */}
          {todayPriorities.length === 0 ? (
            <GlassCard className="flex flex-col items-center gap-3 py-12 text-center border-dashed">
              <span className="grid size-12 place-items-center rounded-2xl bg-white/5 text-amber-400">
                <ListTodo className="size-6" />
              </span>
              <h3 className="text-base font-black text-white">لا توجد أولويات مجدولة لليوم</h3>
              <p className="max-w-sm text-xs leading-relaxed text-zinc-400">
                ابدأ بتحديد أولوية حاسمة واحدة على الأقل لليوم لتمنح طاقتك وجهة واضحة وتقضي على تشتت المهام.
              </p>
              <Button
                onClick={openCreateDialog}
                className="mt-2 gap-2 bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs h-9 px-4"
              >
                <Plus className="size-4" />
                <span>أضف أولوية اليوم الأولى</span>
              </Button>
            </GlassCard>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {todayPriorities.map((item) => {
                const targetReps = item.dailyTargetCount || 1;
                const completedReps = item.dailyCompletions?.[td] ?? ((item.completedDates ?? []).includes(td) ? targetReps : 0);
                const isFullyDone = completedReps >= targetReps;
                const spentMinutes = item.timeSpentMinutes?.[td] || (isFullyDone ? item.timeEstimateMinutes : 0);
                const cfg = LEVEL_CONFIG[item.level];
                const tb = TIME_BLOCKS[item.timeBlock];
                const TbIcon = tb.icon;

                return (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn(
                      "group relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5 rounded-2xl border p-3.5 sm:p-4 transition-all",
                      isFullyDone
                        ? "border-emerald-500/25 bg-emerald-500/[0.03] opacity-80"
                        : cn("bg-white/[0.02] hover:bg-white/[0.04]", cfg.bgRing)
                    )}
                  >
                    <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1 w-full">
                      {/* Interactive Primary Check / Toggle */}
                      {targetReps === 1 ? (
                        <button
                          type="button"
                          aria-label={isFullyDone ? "إلغاء الإنجاز" : "علّم كمنجز"}
                          onClick={() => {
                            actions.togglePriorityForDate(item.id, td);
                            if (!isFullyDone) celebrate("streak");
                          }}
                          className={cn(
                            "grid size-6 sm:size-7 shrink-0 place-items-center rounded-lg border transition-all mt-0.5 sm:mt-0",
                            isFullyDone
                              ? "border-emerald-400 bg-emerald-500 text-white shadow-[0_0_12px_rgba(16,185,129,0.4)]"
                              : "border-white/20 bg-white/5 text-transparent hover:border-amber-400 hover:text-amber-400/50"
                          )}
                        >
                          <Check className="size-4 stroke-[3]" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          title={`أنجزت ${completedReps} من ${targetReps} مرات`}
                          onClick={() => {
                            actions.togglePriorityForDate(item.id, td);
                            if (!isFullyDone) celebrate("streak");
                          }}
                          className={cn(
                            "grid size-6 sm:size-7 shrink-0 place-items-center rounded-lg border transition-all mt-0.5 sm:mt-0",
                            isFullyDone
                              ? "border-emerald-400 bg-emerald-500 text-white shadow-[0_0_12px_rgba(16,185,129,0.4)]"
                              : completedReps > 0
                              ? "border-amber-400/50 bg-amber-500/20 text-amber-300 font-bold font-mono text-[0.65rem]"
                              : "border-white/20 bg-white/5 text-transparent hover:border-amber-400"
                          )}
                        >
                          {isFullyDone ? (
                            <Check className="size-4 stroke-[3]" />
                          ) : completedReps > 0 ? (
                            <span>{completedReps}</span>
                          ) : (
                            <Check className="size-3.5" />
                          )}
                        </button>
                      )}

                      {/* Content */}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={cn(
                              "text-sm sm:text-base font-bold transition",
                              isFullyDone ? "text-zinc-500 line-through" : "text-white"
                            )}
                          >
                            {item.title}
                          </span>

                          <span className={cn("rounded-md border px-2 py-0.5 text-[0.62rem] font-bold", cfg.badgeStyle)}>
                            {cfg.icon} {cfg.label}
                          </span>

                          {/* Prominent Linked Goal */}
                          {item.linkedTitle ? (
                            <div className="flex items-center gap-1.5 text-xs text-amber-200/90 font-medium bg-amber-500/10 border border-amber-500/25 px-2.5 py-0.5 rounded-lg">
                              <Target className="size-3 text-amber-400 shrink-0" />
                              <span className="text-[0.65rem] text-zinc-400">الهدف:</span>
                              <span className="font-bold text-amber-300">{item.linkedTitle}</span>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openEditDialog(item)}
                              className="flex items-center gap-1 text-[0.65rem] text-zinc-500 hover:text-amber-300 transition"
                            >
                              <Target className="size-2.5 text-zinc-600" />
                              <span>+ ربط بهدف</span>
                            </button>
                          )}

                          {/* Multi-rep Counter Badge */}
                          {targetReps > 1 && (
                            <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[0.65rem] font-bold font-mono text-amber-300">
                              {completedReps} من {targetReps} مرات اليوم
                            </span>
                          )}
                        </div>

                        {item.description && (
                          <p className="mt-1 text-xs text-zinc-400 leading-relaxed max-w-xl">
                            {item.description}
                          </p>
                        )}

                        {/* Multi-rep Interactive Buttons (e.g. for Prayer 5x) */}
                        {targetReps > 1 && (
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <span className="text-[0.65rem] text-zinc-400 me-1">تسجيل التكرار:</span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={completedReps <= 0}
                                onClick={() => actions.recordPriorityProgress(item.id, td, -1)}
                                className="grid size-6 place-items-center rounded-md border border-white/10 bg-white/5 text-zinc-400 hover:text-white disabled:opacity-30 disabled:pointer-events-none"
                              >
                                <Minus className="size-3" />
                              </button>

                              {/* Visual dots / pills */}
                              <div className="flex items-center gap-1">
                                {Array.from({ length: targetReps }).map((_, idx) => {
                                  const pillActive = idx < completedReps;
                                  return (
                                    <button
                                      key={idx}
                                      type="button"
                                      onClick={() => {
                                        const newCount = idx + 1;
                                        const delta = newCount - completedReps;
                                        actions.recordPriorityProgress(item.id, td, delta);
                                        if (newCount === targetReps) celebrate("streak");
                                      }}
                                      className={cn(
                                        "size-5 rounded-md font-mono text-[0.62rem] font-bold transition border",
                                        pillActive
                                          ? "border-emerald-500/50 bg-emerald-500/20 text-emerald-300"
                                          : "border-white/10 bg-white/[0.02] text-zinc-500 hover:border-white/30 hover:text-zinc-300"
                                      )}
                                    >
                                      {idx + 1}
                                    </button>
                                  );
                                })}
                              </div>

                              <button
                                type="button"
                                disabled={completedReps >= targetReps}
                                onClick={() => {
                                  actions.recordPriorityProgress(item.id, td, 1);
                                  if (completedReps + 1 >= targetReps) celebrate("streak");
                                }}
                                className="grid size-6 place-items-center rounded-md border border-white/10 bg-white/5 text-zinc-400 hover:text-white disabled:opacity-30 disabled:pointer-events-none"
                              >
                                <Plus className="size-3" />
                              </button>
                            </div>
                          </div>
                        )}

                        <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[0.68rem] text-zinc-400">
                          {/* Time estimation and actual logged time */}
                          <div className="flex items-center gap-1.5 font-mono">
                            <span className="flex items-center gap-1 text-sky-300">
                              <Clock className="size-3 text-sky-400" />
                              <span>{formatMinutes(item.timeEstimateMinutes)} مقدرة</span>
                            </span>

                            {spentMinutes > 0 && (
                              <span className="bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 px-1.5 py-0.2 rounded font-bold">
                                أنجزت: {spentMinutes}د ✓
                              </span>
                            )}
                          </div>

                          <span className="flex items-center gap-1">
                            <TbIcon className={cn("size-3", tb.color)} />
                            <span>{tb.label}</span>
                          </span>

                          {item.frequency !== "daily" && (
                            <span className="text-zinc-500">
                              {item.frequency === "weekdays"
                                ? "أيام العمل"
                                : item.frequency === "weekly_count"
                                ? `${item.weeklyTargetCount} مرات أسبوعياً`
                                : "أيام محددة"}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Quick Focus Timer & Actions */}
                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center w-full sm:w-auto justify-end border-t sm:border-t-0 border-white/5 pt-2 sm:pt-0">
                      {/* Timer Launcher Button */}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openTimer(item, Math.min(60, item.timeEstimateMinutes || 25))}
                        className="h-8 gap-1.5 border-white/10 hover:border-amber-400/40 hover:bg-amber-500/10 text-zinc-300 hover:text-amber-200 text-xs px-2.5"
                      >
                        <Timer className="size-3.5 text-amber-400" />
                        <span>مؤقت / تسجيل وقت</span>
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEditDialog(item)}
                        className="size-8 p-0 text-zinc-500 hover:text-zinc-200 hover:bg-white/5 rounded-lg"
                      >
                        <Edit3 className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => actions.deletePriority(item.id)}
                        className="size-8 p-0 text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB 2: WEEKLY DISTRIBUTION & RHYTHM */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "week" && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-400">
              خريطة توزيع أولوياتك وتكرارها على مدار أيام الأسبوع لضمان توازن طاقتك:
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3">
            {EGYPTIAN_WEEK_DAYS.map((day) => {
              const isTodayDay = day.index === currentDayOfWeek;
              const dayPriorities = (state.priorities ?? []).filter((p) =>
                isScheduledForDay(p, day.index)
              );
              const totalDayMinutes = dayPriorities.reduce(
                (acc, p) => acc + (p.timeEstimateMinutes || 0),
                0
              );

              return (
                <div
                  key={day.index}
                  className={cn(
                    "flex flex-col justify-between rounded-2xl border p-3.5 transition-all min-h-[220px]",
                    isTodayDay
                      ? "border-amber-500/50 bg-amber-500/[0.08] ring-1 ring-amber-500/30 shadow-[0_0_20px_rgba(245,158,11,0.15)]"
                      : "border-white/5 bg-white/[0.015] hover:bg-white/[0.03]"
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between border-b border-white/5 pb-2">
                      <span
                        className={cn(
                          "text-sm font-black",
                          isTodayDay ? "text-amber-300 font-extrabold" : "text-zinc-200"
                        )}
                      >
                        {day.name}
                      </span>
                      {isTodayDay && (
                        <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/40 text-[0.6rem] px-1.5 py-0 font-bold">
                          اليوم 🔥
                        </Badge>
                      )}
                    </div>

                    <div className="mt-2.5 flex flex-col gap-1.5">
                      {dayPriorities.length === 0 ? (
                        <span className="text-[0.68rem] text-zinc-600 py-4 text-center block">
                          يوم راحة / مرن
                        </span>
                      ) : (
                        dayPriorities.map((p) => {
                          const cfg = LEVEL_CONFIG[p.level];
                          return (
                            <div
                              key={p.id}
                              className="rounded-lg border border-white/5 bg-white/[0.02] p-1.5 text-start"
                            >
                              <div className="flex items-center justify-between gap-1 text-[0.72rem] font-bold text-zinc-200 truncate">
                                <span className="flex items-center gap-1 truncate">
                                  <span>{cfg.icon}</span>
                                  <span className="truncate">{p.title}</span>
                                </span>
                                {(p.dailyTargetCount || 1) > 1 && (
                                  <span className="font-mono text-[0.6rem] text-amber-300 bg-amber-500/10 px-1 rounded shrink-0">
                                    ×{p.dailyTargetCount}
                                  </span>
                                )}
                              </div>
                              <div className="mt-0.5 flex items-center justify-between text-[0.58rem] text-zinc-500 font-mono">
                                <span>{p.timeEstimateMinutes}د</span>
                                <span>{TIME_BLOCKS[p.timeBlock].label}</span>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  <div className="border-t border-white/5 pt-2 mt-2 flex items-center justify-between text-[0.62rem] text-zinc-500 font-mono">
                    <span>{dayPriorities.length} أولويات</span>
                    <span>{formatMinutes(totalDayMinutes)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB 3: ALL PRIORITIES & ARCHIVE */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "all" && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-white/5 pb-2">
            <span className="text-xs text-zinc-400">
              جميع أولوياتك المسجلة ({filteredPriorities.length}):
            </span>
            <label className="flex items-center gap-2 cursor-pointer text-xs text-zinc-400">
              <input
                type="checkbox"
                checked={showArchived}
                onChange={(e) => setShowArchived(e.target.checked)}
                className="rounded border-zinc-700 bg-zinc-900 text-amber-500 focus:ring-0"
              />
              <span>إظهار المؤرشف</span>
            </label>
          </div>

          {filteredPriorities.length === 0 ? (
            <GlassCard className="flex flex-col items-center gap-2 py-10 text-center">
              <span className="text-sm font-bold text-zinc-300">لا توجد أولويات في هذا التصنيف</span>
              <span className="text-xs text-zinc-500">أضف أولويات جديدة لترتيب يومك وأسبوعك</span>
            </GlassCard>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredPriorities.map((item) => {
                const cfg = LEVEL_CONFIG[item.level];
                const tb = TIME_BLOCKS[item.timeBlock];
                const TbIcon = tb.icon;

                return (
                  <GlassCard
                    key={item.id}
                    className={cn(
                      "flex flex-col justify-between gap-3 p-4 border transition",
                      item.archived ? "opacity-50 border-white/5" : cfg.bgRing
                    )}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className={cn("rounded-md border px-2 py-0.5 text-[0.65rem] font-bold", cfg.badgeStyle)}>
                            {cfg.icon} {cfg.label}
                          </span>
                          {(item.dailyTargetCount || 1) > 1 && (
                            <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[0.62rem] font-bold font-mono text-amber-300">
                              {item.dailyTargetCount} مرات/يوم
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditDialog(item)}
                            className="size-7 p-0 text-zinc-500 hover:text-zinc-200"
                          >
                            <Edit3 className="size-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => actions.archivePriority(item.id)}
                            title={item.archived ? "استعادة" : "أرشفة"}
                            className="size-7 p-0 text-zinc-500 hover:text-amber-300"
                          >
                            {item.archived ? <RotateCcw className="size-3" /> : <Archive className="size-3" />}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => actions.deletePriority(item.id)}
                            className="size-7 p-0 text-zinc-500 hover:text-rose-400"
                          >
                            <Trash2 className="size-3" />
                          </Button>
                        </div>
                      </div>

                      <h4 className="mt-2 text-sm font-black text-white">{item.title}</h4>
                      {item.description && (
                        <p className="mt-1 text-xs text-zinc-400 leading-relaxed">
                          {item.description}
                        </p>
                      )}

                      {item.linkedTitle && (
                        <div className="mt-2 flex items-center gap-1.5 text-xs text-amber-200/90 font-medium bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-lg w-fit">
                          <Target className="size-3 text-amber-400" />
                          <span className="text-[0.62rem] text-zinc-400">الهدف:</span>
                          <span className="font-bold text-amber-300">{item.linkedTitle}</span>
                        </div>
                      )}
                    </div>

                    <div className="border-t border-white/5 pt-2 flex flex-col gap-1.5 text-[0.65rem] text-zinc-400">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1">
                          <Clock className="size-3 text-sky-400" />
                          <span>{formatMinutes(item.timeEstimateMinutes)}</span>
                        </span>
                        <span className="flex items-center gap-1">
                          <TbIcon className={cn("size-3", tb.color)} />
                          <span>{tb.label}</span>
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-zinc-500 font-mono text-[0.6rem]">
                        <span>
                          {item.frequency === "daily"
                            ? "يومياً"
                            : item.frequency === "weekdays"
                            ? "أيام العمل"
                            : item.frequency === "weekly_count"
                            ? `${item.weeklyTargetCount} مرات أسبوعياً`
                            : "أيام محددة"}
                        </span>
                        <span>أنجزت {(item.completedDates ?? []).length} يوم</span>
                      </div>
                    </div>
                  </GlassCard>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* DIALOG: FOCUS TIMER & TIME LOGGER */}
      {/* ------------------------------------------------------------- */}
      <Dialog open={timerDialogOpen} onOpenChange={setTimerDialogOpen}>
        <DialogContent className="max-w-md bg-[#0d0d12] border-white/10 text-center">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-white flex items-center justify-center gap-2">
              <Timer className="size-5 text-amber-400" />
              <span>مؤقت التركيز وتسجيل الوقت</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              {timerItem ? `أولوية: «${timerItem.title}»` : "جلسة تركيز وإنجاز"}
            </DialogDescription>
          </DialogHeader>

          {timerItem && (
            <div className="flex flex-col items-center gap-5 my-3">
              {/* Big Digital Countdown Display */}
              <div className="relative flex flex-col items-center justify-center size-44 rounded-full border border-amber-500/30 bg-gradient-to-b from-amber-500/10 to-transparent shadow-[0_0_35px_rgba(245,158,11,0.15)]">
                <span className="font-mono text-4xl font-black text-white tracking-wider">
                  {String(Math.floor(timerSecondsRemaining / 60)).padStart(2, "0")}:
                  {String(timerSecondsRemaining % 60).padStart(2, "0")}
                </span>
                <span className="text-[0.65rem] text-zinc-400 mt-1 font-bold">
                  {timerIsRunning ? "الجلسة جارية... ركّز! ⚡" : "جاهز للبدء"}
                </span>
              </div>

              {/* Timer Controls */}
              <div className="flex items-center gap-2">
                <Button
                  onClick={() => setTimerIsRunning((r) => !r)}
                  className={cn(
                    "gap-2 font-bold text-xs h-10 px-5 shadow-md",
                    timerIsRunning
                      ? "bg-rose-500 hover:bg-rose-600 text-white"
                      : "bg-amber-500 hover:bg-amber-400 text-black shadow-amber-500/20"
                  )}
                >
                  {timerIsRunning ? (
                    <>
                      <Pause className="size-4" />
                      <span>إيقاف مؤقت</span>
                    </>
                  ) : (
                    <>
                      <Play className="size-4" />
                      <span>بدء التركيز</span>
                    </>
                  )}
                </Button>

                <Button
                  variant="outline"
                  onClick={handleStopAndCreditTimer}
                  className="gap-1.5 h-10 border-white/10 hover:border-emerald-400/50 hover:bg-emerald-500/10 text-emerald-300 text-xs px-4"
                >
                  <Check className="size-4" />
                  <span>إنهاء واحتساب الوقت</span>
                </Button>
              </div>

              {/* Preset Durations */}
              <div className="w-full border-t border-white/5 pt-3">
                <span className="text-[0.68rem] text-zinc-400 block mb-2 font-bold">
                  اختر مدة الجلسة:
                </span>
                <div className="flex flex-wrap justify-center gap-1.5">
                  {[15, 25, 30, 45, 60].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => {
                        setTimerIsRunning(false);
                        setTimerTotalDuration(mins * 60);
                        setTimerSecondsRemaining(mins * 60);
                      }}
                      className={cn(
                        "rounded-lg px-2.5 py-1 text-xs font-mono font-bold transition border",
                        timerTotalDuration === mins * 60
                          ? "border-amber-500/50 bg-amber-500/20 text-amber-300"
                          : "border-white/5 bg-white/[0.02] text-zinc-400 hover:text-zinc-200"
                      )}
                    >
                      {mins}د {mins === 25 ? "(بومودورو)" : ""}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quick Direct Log without timer */}
              <div className="w-full border-t border-white/5 pt-3">
                <span className="text-[0.68rem] text-zinc-400 block mb-2 font-bold">
                  أو سجّل وقتاً قضيته بالفعل الآن:
                </span>
                <div className="flex flex-wrap justify-center gap-1.5">
                  {[10, 15, 30, 45, 60].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => {
                        handleQuickLogTime(timerItem, mins);
                        setTimerDialogOpen(false);
                      }}
                      className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-mono text-zinc-300 hover:border-sky-400/50 hover:bg-sky-500/10 hover:text-sky-200 transition"
                    >
                      +{mins} دقيقة
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ------------------------------------------------------------- */}
      {/* DIALOG: CREATE / EDIT PRIORITY */}
      {/* ------------------------------------------------------------- */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto thin-scrollbar bg-[#0d0d12] border-white/10">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-white flex items-center gap-2">
              <ListTodo className="size-5 text-amber-400" />
              <span>{editingItem ? "تعديل الأولوية" : "إضافة أولوية جديدة"}</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              حدّد مستواها، وقتها المقترح، وتكرارها اليومي والأسبوعي لتنظيم طاقتك.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="flex flex-col gap-4 mt-2">
            {/* Title */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-zinc-300">اسم الأولوية اليومية *</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: الصلوات الخمس في وقتها، قراءة 20 صفحة، العمل على المشروع..."
                className="bg-white/[0.03] border-white/10 focus-visible:border-amber-400"
                required
              />
            </div>

            {/* Linked Goal Concept Section */}
            <div className="space-y-2 rounded-xl border border-amber-500/25 bg-amber-500/[0.04] p-3">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                  <Target className="size-3.5 text-amber-400" />
                  <span>الهدف المرتبط بهذه الأولوية (اختياري)</span>
                </Label>
                <span className="text-[0.62rem] text-zinc-400">
                  لوضوح الرؤية والمعرفة
                </span>
              </div>

              {/* Mode Selection Pills */}
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => setLinkedGoalMode("existing")}
                  className={cn(
                    "flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-bold transition border",
                    linkedGoalMode === "existing"
                      ? "border-amber-500/50 bg-amber-500/20 text-amber-200"
                      : "border-white/5 bg-white/[0.02] text-zinc-400 hover:text-zinc-200"
                  )}
                >
                  <Target className="size-3" />
                  <span>من أهدافي</span>
                </button>

                <button
                  type="button"
                  onClick={() => setLinkedGoalMode("custom")}
                  className={cn(
                    "flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-bold transition border",
                    linkedGoalMode === "custom"
                      ? "border-amber-500/50 bg-amber-500/20 text-amber-200"
                      : "border-white/5 bg-white/[0.02] text-zinc-400 hover:text-zinc-200"
                  )}
                >
                  <Edit3 className="size-3" />
                  <span>كتابة هدف مخصص</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setLinkedGoalMode("none");
                    setSelectedGoalId("");
                    setCustomGoalTitle("");
                  }}
                  className={cn(
                    "rounded-lg py-1.5 text-xs font-bold transition border text-center",
                    linkedGoalMode === "none"
                      ? "border-white/20 bg-white/10 text-white"
                      : "border-white/5 bg-white/[0.02] text-zinc-500 hover:text-zinc-300"
                  )}
                >
                  بدون ربط
                </button>
              </div>

              {/* Mode: Existing Goal dropdown */}
              {linkedGoalMode === "existing" && (
                <div className="pt-1">
                  {state.goals && state.goals.length > 0 ? (
                    <select
                      value={selectedGoalId}
                      onChange={(e) => setSelectedGoalId(e.target.value)}
                      className="w-full h-9 rounded-xl border border-white/10 bg-[#12121a] px-2.5 text-xs text-zinc-200 outline-none focus:border-amber-400"
                    >
                      <option value="">اختر هدفاً من أهدافك المسجلة بالمنصة...</option>
                      {state.goals.map((g) => (
                        <option key={g.id} value={g.id}>
                          🎯 {g.title}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="rounded-lg border border-white/5 bg-black/30 p-2 text-center text-xs text-zinc-400">
                      <span>لم تسجل أهدافاً كبرى بعد في صفحة الأهداف. يمكنك كتابة هدف مخصص الآن:</span>
                      <Button
                        type="button"
                        variant="link"
                        size="sm"
                        onClick={() => setLinkedGoalMode("custom")}
                        className="text-amber-400 text-xs p-0 h-auto font-bold block mx-auto mt-1"
                      >
                        التبديل إلى كتابة هدف مخصص ←
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {/* Mode: Custom Goal text input */}
              {linkedGoalMode === "custom" && (
                <div className="pt-1">
                  <Input
                    value={customGoalTitle}
                    onChange={(e) => setCustomGoalTitle(e.target.value)}
                    placeholder="اكتب الهدف الذي تخدمه هذه الأولوية (مثال: ختم 3 كتب هذا الشهر، المحافظة على الصلاة...)"
                    className="h-9 bg-black/40 border-white/10 text-xs text-white placeholder:text-zinc-500 focus-visible:border-amber-400"
                  />
                </div>
              )}
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-zinc-300">ملاحظة أو تفاصيل إضافية (اختياري)</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="إيه النتيجة المطلوبة بالضبط عشان تعتبر الأولوية دي خلصت؟"
                rows={2}
                className="bg-white/[0.03] border-white/10 focus-visible:border-amber-400 text-xs"
              />
            </div>

            {/* Level (Must, Should, Could) */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-zinc-300">درجة الأهمية والحسم</Label>
              <div className="grid grid-cols-3 gap-2">
                {(["must", "should", "could"] as const).map((lvl) => {
                  const cfg = LEVEL_CONFIG[lvl];
                  const selected = level === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setLevel(lvl)}
                      className={cn(
                        "flex flex-col items-center gap-1 rounded-xl border p-2.5 text-center transition",
                        selected
                          ? "border-amber-500/60 bg-amber-500/15 text-white ring-1 ring-amber-500/40"
                          : "border-white/5 bg-white/[0.02] text-zinc-400 hover:border-white/20"
                      )}
                    >
                      <span className="text-base">{cfg.icon}</span>
                      <span className="text-xs font-bold">{cfg.label}</span>
                      <span className="text-[0.6rem] text-zinc-500 leading-tight">
                        {lvl === "must" ? "حاسمة لليوم" : lvl === "should" ? "مساندة وتقدم" : "مرنة واستكشاف"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Daily Target Count (Reps per day e.g. 5 for prayer) */}
            <div className="space-y-1.5 border-t border-white/5 pt-3">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold text-zinc-300">
                  عدد مرات التكرار في اليوم الواحد
                </Label>
                <span className="text-[0.65rem] text-amber-300 font-mono font-bold">
                  {dailyTargetCount === 1 ? "مرة واحدة باليوم" : `${dailyTargetCount} مرات باليوم`}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { cnt: 1, label: "مرة واحدة" },
                  { cnt: 2, label: "مرتان" },
                  { cnt: 3, label: "3 مرات" },
                  { cnt: 4, label: "4 جلسات" },
                  { cnt: 5, label: "5 مرات (الصلوات الخمس 🕌)" },
                  { cnt: 8, label: "8 مرات (ماء 💧)" },
                ].map((c) => (
                  <button
                    key={c.cnt}
                    type="button"
                    onClick={() => setDailyTargetCount(c.cnt)}
                    className={cn(
                      "rounded-lg px-2.5 py-1 text-xs font-bold transition border",
                      dailyTargetCount === c.cnt
                        ? "border-amber-500/50 bg-amber-500/20 text-amber-300"
                        : "border-white/5 bg-white/[0.02] text-zinc-400 hover:text-zinc-200"
                    )}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Time Estimate & Time Block */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-white/5 pt-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-zinc-300">الوقت التقديري الإجمالي</Label>
                <div className="flex flex-wrap gap-1.5">
                  {[15, 30, 45, 60, 90, 120].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setTimeEstimateMinutes(mins)}
                      className={cn(
                        "rounded-lg px-2.5 py-1 font-mono text-xs transition border",
                        timeEstimateMinutes === mins
                          ? "border-amber-500/50 bg-amber-500/20 text-amber-300 font-bold"
                          : "border-white/5 bg-white/[0.02] text-zinc-400 hover:text-zinc-200"
                      )}
                    >
                      {mins}د
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-zinc-300">فترة اليوم المفضلة</Label>
                <select
                  value={timeBlock}
                  onChange={(e) => setTimeBlock(e.target.value as PriorityTimeBlock)}
                  className="w-full h-9 rounded-xl border border-white/10 bg-[#12121a] px-2.5 text-xs text-zinc-200 outline-none focus:border-amber-400"
                >
                  <option value="morning">☀️ الصباح الباكر</option>
                  <option value="afternoon">🌤️ فترة الظهيرة</option>
                  <option value="evening">🌙 فترة المساء</option>
                  <option value="anytime">⚡ أي وقت (مرن)</option>
                </select>
              </div>
            </div>

            {/* Frequency */}
            <div className="space-y-1.5 border-t border-white/5 pt-3">
              <Label className="text-xs font-bold text-zinc-300">نمط التكرار الأسبوعي</Label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: "daily", label: "يومياً" },
                  { id: "weekdays", label: "أيام العمل" },
                  { id: "custom_days", label: "أيام محددة" },
                  { id: "weekly_count", label: "مرات بالأسبوع" },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFrequency(f.id as PriorityFrequency)}
                    className={cn(
                      "rounded-xl border py-2 text-xs font-bold transition text-center",
                      frequency === f.id
                        ? "border-amber-500/50 bg-amber-500/15 text-amber-300"
                        : "border-white/5 bg-white/[0.02] text-zinc-400 hover:text-zinc-200"
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {/* Custom Days Picker */}
              {frequency === "custom_days" && (
                <div className="pt-2">
                  <span className="text-[0.68rem] text-zinc-400 block mb-1.5">
                    اختر الأيام التي تطبق فيها هذه الأولوية:
                  </span>
                  <div className="grid grid-cols-7 gap-1">
                    {EGYPTIAN_WEEK_DAYS.map((d) => {
                      const selected = targetDays.includes(d.index);
                      return (
                        <button
                          key={d.index}
                          type="button"
                          onClick={() => toggleDaySelection(d.index)}
                          className={cn(
                            "rounded-lg py-1.5 text-xs font-bold transition text-center border",
                            selected
                              ? "border-amber-500/50 bg-amber-500/20 text-amber-300"
                              : "border-white/5 bg-white/[0.02] text-zinc-500"
                          )}
                        >
                          {d.short}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Weekly Count Picker */}
              {frequency === "weekly_count" && (
                <div className="pt-2 flex items-center gap-3">
                  <span className="text-xs text-zinc-400">كم مرة في الأسبوع؟</span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setWeeklyTargetCount(cnt)}
                        className={cn(
                          "size-8 rounded-lg font-mono text-xs font-bold transition border",
                          weeklyTargetCount === cnt
                            ? "border-amber-500/50 bg-amber-500/20 text-amber-300"
                            : "border-white/5 bg-white/[0.02] text-zinc-400"
                        )}
                      >
                        {cnt}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>



            {/* Submit */}
            <div className="flex items-center justify-end gap-2 border-t border-white/5 pt-3 mt-1">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setDialogOpen(false)}
                className="text-xs text-zinc-400 hover:text-white"
              >
                إلغاء
              </Button>
              <Button
                type="submit"
                className="bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs h-9 px-4 shadow-sm"
              >
                {editingItem ? "حفظ التعديلات" : "إضافة الأولوية"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
