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
  PriorityGoalItem,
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
    sublabel: "مهمة تدعم الأهداف الكبرى (Should-do)",
    color: "text-sky-400",
    badgeStyle: "bg-sky-500/15 text-sky-300 border-sky-500/30",
    icon: "⚡",
    bgRing: "border-sky-500/30",
  },
  could: {
    label: "أولوية مرنة",
    sublabel: "إذا اتسع الوقت والطاقة (Could-do)",
    color: "text-emerald-400",
    badgeStyle: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    icon: "🌿",
    bgRing: "border-emerald-500/30",
  },
};

const TIME_BLOCKS: Record<
  PriorityTimeBlock,
  { label: string; icon: any; color: string }
> = {
  morning: { label: "الصباح الباكر", icon: Sunrise, color: "text-amber-300" },
  afternoon: { label: "فترة الظهيرة", icon: Sun, color: "text-orange-300" },
  evening: { label: "فترة المساء", icon: Moon, color: "text-indigo-300" },
  anytime: { label: "أي وقت (مرن)", icon: Sparkles, color: "text-violet-300" },
};

function formatMinutes(mins: number): string {
  if (mins < 60) return `${mins} دقيقة`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (m === 0) return `${h} ${h === 1 ? "ساعة" : "ساعات"}`;
  return `${h} س و ${m} د`;
}

function formatTimerSeconds(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function PrioritiesPage() {
  const { state, actions } = useBrain();
  const [activeTab, setActiveTab] = useState<"today" | "week" | "all">("today");
  const [showArchived, setShowArchived] = useState(false);

  // 1. Priority Container Dialog State (اسم الأولوية + الأهمية)
  const [priorityDialogOpen, setPriorityDialogOpen] = useState(false);
  const [editingPriority, setEditingPriority] = useState<PriorityItem | null>(null);
  const [pTitle, setPTitle] = useState("");
  const [pDescription, setPDescription] = useState("");
  const [pLevel, setPLevel] = useState<PriorityLevel>("must");

  // 2. Goal Dialog State (الهدف المرتبط بالأولوية: التكرار، الوقت، الأيام)
  const [goalDialogOpen, setGoalDialogOpen] = useState(false);
  const [targetPriorityId, setTargetPriorityId] = useState<string>("");
  const [editingGoal, setEditingGoal] = useState<PriorityGoalItem | null>(null);
  const [gTitle, setGTitle] = useState("");
  const [gDailyTargetCount, setGDailyTargetCount] = useState(1);
  const [gTimeEstimateMinutes, setGTimeEstimateMinutes] = useState(30);
  const [gTimeBlock, setGTimeBlock] = useState<PriorityTimeBlock>("morning");
  const [gFrequency, setGFrequency] = useState<PriorityFrequency>("daily");
  const [gTargetDays, setGTargetDays] = useState<number[]>([6, 0, 1, 2, 3, 4, 5]);
  const [gWeeklyTargetCount, setGWeeklyTargetCount] = useState(3);

  // Quick inline priority add
  const [inlinePriorityTitle, setInlinePriorityTitle] = useState("");

  // 3. Focus Timer Dialog State
  const [timerGoal, setTimerGoal] = useState<{ priorityId: string; goal: PriorityGoalItem } | null>(null);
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
            if (timerGoal) {
              const loggedMins = Math.max(1, Math.round(timerTotalDuration / 60));
              actions.logPriorityGoalTime(timerGoal.priorityId, timerGoal.goal.id, td, loggedMins);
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
  }, [timerIsRunning, timerGoal, timerTotalDuration, td, actions]);

  const openTimerForGoal = (priorityId: string, goal: PriorityGoalItem, defaultMinutes = 25) => {
    setTimerGoal({ priorityId, goal });
    const secs = defaultMinutes * 60;
    setTimerTotalDuration(secs);
    setTimerSecondsRemaining(secs);
    setTimerIsRunning(false);
    setTimerDialogOpen(true);
  };

  const handleStopAndCreditTimer = () => {
    if (!timerGoal) return;
    const elapsedSeconds = timerTotalDuration - timerSecondsRemaining;
    const elapsedMinutes = Math.round(elapsedSeconds / 60);
    if (elapsedMinutes >= 1) {
      actions.logPriorityGoalTime(timerGoal.priorityId, timerGoal.goal.id, td, elapsedMinutes);
      celebrate("streak");
      toast.success(`تم تسجيل ${elapsedMinutes} دقيقة مقضية في «${timerGoal.goal.title}» 👍`);
    }
    setTimerIsRunning(false);
    setTimerDialogOpen(false);
  };

  // Safe priorities list
  const allPriorities = useMemo(() => {
    return (state.priorities ?? []).map((p) => {
      // Ensure goals array exists and is migrated
      const goals = p.goals && p.goals.length > 0 ? p.goals : [];
      return { ...p, goals };
    });
  }, [state.priorities]);

  const activePriorities = useMemo(() => {
    return allPriorities.filter((p) => !p.archived);
  }, [allPriorities]);

  // Priorities scheduled for Today (contain at least one goal today or priority itself)
  const todayPriorities = useMemo(() => {
    return activePriorities.map((p) => {
      const scheduledGoals = (p.goals || []).filter((g) => {
        if (g.frequency === "daily") return true;
        if (g.frequency === "weekdays") return currentDayOfWeek !== 5; // الجمعة
        if (g.frequency === "custom_days" && g.targetDays) return g.targetDays.includes(currentDayOfWeek);
        if (g.frequency === "weekly_count") return true;
        return true;
      });
      return { priority: p, scheduledGoals };
    });
  }, [activePriorities, currentDayOfWeek]);

  // Today Overall Stats
  const { totalGoalsToday, doneGoalsToday, plannedMinutesToday, loggedMinutesToday } = useMemo(() => {
    let totG = 0;
    let doneG = 0;
    let plannedM = 0;
    let loggedM = 0;

    for (const item of todayPriorities) {
      for (const g of item.scheduledGoals) {
        totG += 1;
        const target = g.dailyTargetCount || 1;
        const count = g.dailyCompletions?.[td] ?? ((g.completedDates ?? []).includes(td) ? target : 0);
        const isDone = count >= target;
        if (isDone) doneG += 1;

        plannedM += g.timeEstimateMinutes || 30;
        const spent = g.timeSpentMinutes?.[td] || (isDone ? g.timeEstimateMinutes : 0);
        loggedM += spent;
      }
    }

    return {
      totalGoalsToday: totG,
      doneGoalsToday: doneG,
      plannedMinutesToday: plannedM,
      loggedMinutesToday: loggedM,
    };
  }, [todayPriorities, td]);

  // -------------------------------------------------------------
  // Priority Dialog Handlers
  // -------------------------------------------------------------
  const openNewPriorityDialog = () => {
    setEditingPriority(null);
    setPTitle("");
    setPDescription("");
    setPLevel("must");
    setPriorityDialogOpen(true);
  };

  const openEditPriorityDialog = (p: PriorityItem) => {
    setEditingPriority(p);
    setPTitle(p.title);
    setPDescription(p.description || "");
    setPLevel(p.level);
    setPriorityDialogOpen(true);
  };

  const handleSavePriority = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pTitle.trim()) return;

    if (editingPriority) {
      actions.updatePriority(editingPriority.id, {
        title: pTitle.trim(),
        description: pDescription.trim() || undefined,
        level: pLevel,
      });
      toast.success("تم تحديث الأولوية بنجاح");
    } else {
      actions.addPriority({
        title: pTitle.trim(),
        description: pDescription.trim() || undefined,
        level: pLevel,
      });
      celebrate("streak");
      toast.success("تمت إضافة الأولوية بنجاح! يمكنك الآن إضافة الأهداف التابعة لها");
    }
    setPriorityDialogOpen(false);
  };

  // -------------------------------------------------------------
  // Goal Dialog Handlers (تحت الأولوية)
  // -------------------------------------------------------------
  const openAddGoalDialog = (priorityId: string) => {
    setTargetPriorityId(priorityId);
    setEditingGoal(null);
    setGTitle("");
    setGDailyTargetCount(1);
    setGTimeEstimateMinutes(30);
    setGTimeBlock("morning");
    setGFrequency("daily");
    setGTargetDays([6, 0, 1, 2, 3, 4, 5]);
    setGWeeklyTargetCount(3);
    setGoalDialogOpen(true);
  };

  const openEditGoalDialog = (priorityId: string, goal: PriorityGoalItem) => {
    setTargetPriorityId(priorityId);
    setEditingGoal(goal);
    setGTitle(goal.title);
    setGDailyTargetCount(goal.dailyTargetCount || 1);
    setGTimeEstimateMinutes(goal.timeEstimateMinutes || 30);
    setGTimeBlock(goal.timeBlock || "anytime");
    setGFrequency(goal.frequency || "daily");
    setGTargetDays(goal.targetDays || [6, 0, 1, 2, 3, 4, 5]);
    setGWeeklyTargetCount(goal.weeklyTargetCount || 3);
    setGoalDialogOpen(true);
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gTitle.trim() || !targetPriorityId) return;

    if (editingGoal) {
      actions.updatePriorityGoal(targetPriorityId, editingGoal.id, {
        title: gTitle.trim(),
        dailyTargetCount: gDailyTargetCount,
        timeEstimateMinutes: gTimeEstimateMinutes,
        timeBlock: gTimeBlock,
        frequency: gFrequency,
        targetDays: gTargetDays,
        weeklyTargetCount: gWeeklyTargetCount,
      });
      toast.success("تم تحديث الهدف بنجاح");
    } else {
      actions.addPriorityGoal(targetPriorityId, {
        title: gTitle.trim(),
        dailyTargetCount: gDailyTargetCount,
        timeEstimateMinutes: gTimeEstimateMinutes,
        timeBlock: gTimeBlock,
        frequency: gFrequency,
        targetDays: gTargetDays,
        weeklyTargetCount: gWeeklyTargetCount,
      });
      celebrate("streak");
      toast.success("تمت إضافة الهدف التابع للأولوية بنجاح! 🎯");
    }
    setGoalDialogOpen(false);
  };

  const toggleDaySelection = (dayIdx: number) => {
    setGTargetDays((prev) =>
      prev.includes(dayIdx) ? prev.filter((d) => d !== dayIdx) : [...prev, dayIdx]
    );
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 sm:p-6 lg:p-8">
      {/* Page Header */}
      <PageHeader
        icon={<ListTodo className="size-6 text-amber-300" />}
        title="أولوياتي اليومية والأسبوعية"
        subtitle="رتّب مجالات أولوياتك الكبرى، وأدر الأهداف والأنشطة اليومية المندرجة تحت كل أولوية بوضوح تام، مع متابعة التكرار ودقائق التركيز بدون تشتت."
        actions={
          <GradientButton onClick={openNewPriorityDialog} className="gap-2">
            <Plus className="size-4" />
            <span>أولوية جديدة</span>
          </GradientButton>
        }
      />

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <StatCard
          icon={<CheckCircle2 className="size-5 text-teal-400" />}
          label="أهداف اليوم المكتملة"
          value={`${doneGoalsToday} / ${totalGoalsToday}`}
          sub={
            totalGoalsToday > 0 ? (
              <span className="text-zinc-400 font-mono">
                {Math.round((doneGoalsToday / totalGoalsToday) * 100)}% منجز
              </span>
            ) : (
              <span className="text-zinc-500">لا توجد أهداف مجدولة اليوم</span>
            )
          }
          accent="teal"
        />

        <StatCard
          icon={<Clock className="size-5 text-violet-400" />}
          label="الوقت المنجز اليوم"
          value={`${loggedMinutesToday} د`}
          sub={<span className="text-zinc-400">من {plannedMinutesToday} دقيقة مقدرة</span>}
          accent="violet"
        />

        <StatCard
          icon={<Flame className="size-5 text-amber-400" />}
          label="مجالات الأولويات"
          value={activePriorities.length}
          sub={<span className="text-amber-300 font-bold">نشطة ومتابعة</span>}
          accent="amber"
        />

        <StatCard
          icon={<Target className="size-5 text-fuchsia-400" />}
          label="إجمالي الأهداف التابعة"
          value={activePriorities.reduce((acc, p) => acc + (p.goals?.length || 0), 0)}
          sub={<span className="text-zinc-400">نشاط يومي مجدول</span>}
          accent="violet"
        />
      </div>

      {/* Tabs Navigation */}
      <div className="flex flex-wrap items-center gap-2 border-b border-white/5 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("today")}
          className={cn(
            "flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition",
            activeTab === "today"
              ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-[0_0_15px_rgba(245,158,11,0.15)]"
              : "bg-white/[0.02] text-zinc-400 hover:text-white border border-white/8 hover:bg-white/5"
          )}
        >
          <Sun className="size-4" />
          <span>أولويات اليوم ({todayPriorities.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("week")}
          className={cn(
            "flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition",
            activeTab === "week"
              ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-[0_0_15px_rgba(245,158,11,0.15)]"
              : "bg-white/[0.02] text-zinc-400 hover:text-white border border-white/8 hover:bg-white/5"
          )}
        >
          <CalendarDays className="size-4" />
          <span>توزيع الإيقاع الأسبوعي</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("all")}
          className={cn(
            "flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition",
            activeTab === "all"
              ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-[0_0_15px_rgba(245,158,11,0.15)]"
              : "bg-white/[0.02] text-zinc-400 hover:text-white border border-white/8 hover:bg-white/5"
          )}
        >
          <Layers className="size-4" />
          <span>جميع الأولويات والأهداف ({allPriorities.length})</span>
        </button>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* TAB 1: TODAY'S PRIORITIES & LINKED GOALS UNDER THEM */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "today" && (
        <div className="flex flex-col gap-6">
          {/* Quick inline priority bar */}
          <GlassCard className="p-3 border-amber-500/20 bg-amber-500/[0.03]">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!inlinePriorityTitle.trim()) return;
                actions.addPriority({ title: inlinePriorityTitle.trim(), level: "must" });
                setInlinePriorityTitle("");
                celebrate("streak");
                toast.success("تمت إضافة أولوية جديدة لليوم!");
              }}
              className="flex items-center gap-2"
            >
              <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-amber-500/15 text-amber-400">
                <Flame className="size-3.5" />
              </span>
              <Input
                value={inlinePriorityTitle}
                onChange={(e) => setInlinePriorityTitle(e.target.value)}
                placeholder="أضف أولوية جديدة سريعة (مثال: الجانب الديني، الصحة، تطوير العمل، التعلم...)"
                className="h-9 border-none bg-transparent text-xs text-white placeholder:text-zinc-500 focus-visible:ring-0"
              />
              <Button
                type="submit"
                disabled={!inlinePriorityTitle.trim()}
                size="sm"
                className="h-8 px-3 gap-1 bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs shrink-0 shadow-sm"
              >
                <Plus className="size-3.5" />
                <span>إضافة أولوية</span>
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
                ابدأ بتحديد أولوية حاسمة واحدة على الأقل لليوم لتمنح طاقتك وجهة واضحة وتضع تحتها أهدافك ومهامك اليومية.
              </p>
              <Button
                onClick={openNewPriorityDialog}
                className="mt-2 gap-2 bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs h-9 px-4"
              >
                <Plus className="size-4" />
                <span>أضف أولوية جديدة</span>
              </Button>
            </GlassCard>
          ) : (
            <div className="flex flex-col gap-5">
              {todayPriorities.map(({ priority: p, scheduledGoals }) => {
                const cfg = LEVEL_CONFIG[p.level];
                const totalGoalsCount = scheduledGoals.length;
                const completedGoalsCount = scheduledGoals.filter((g) => {
                  const target = g.dailyTargetCount || 1;
                  const c = g.dailyCompletions?.[td] ?? ((g.completedDates ?? []).includes(td) ? target : 0);
                  return c >= target;
                }).length;
                const allDone = totalGoalsCount > 0 && completedGoalsCount === totalGoalsCount;

                return (
                  <motion.div
                    key={p.id}
                    layout
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn(
                      "rounded-2xl border p-4 sm:p-5 transition-all flex flex-col gap-3.5 bg-black/40",
                      allDone
                        ? "border-emerald-500/30 bg-emerald-500/[0.02]"
                        : cn("border-white/10 hover:border-white/20", cfg.bgRing)
                    )}
                  >
                    {/* 1. Header of the Priority Container */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 pb-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="grid size-8 place-items-center rounded-xl bg-white/5 text-amber-400 shrink-0">
                          <Flame className="size-4 text-amber-400" />
                        </span>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-base sm:text-lg font-black text-white truncate">{p.title}</h3>
                            <span className={cn("rounded-md border px-2 py-0.5 text-[0.62rem] font-bold", cfg.badgeStyle)}>
                              {cfg.icon} {cfg.label}
                            </span>
                          </div>
                          {p.description && (
                            <p className="text-xs text-zinc-400 mt-0.5">{p.description}</p>
                          )}
                        </div>
                      </div>

                      {/* Right actions: Summary & Add Goal button */}
                      <div className="flex items-center gap-2">
                        {totalGoalsCount > 0 && (
                          <span className="font-mono text-xs text-zinc-400 bg-white/5 px-2.5 py-1 rounded-lg border border-white/5">
                            {completedGoalsCount} / {totalGoalsCount} أهداف مكتملة
                          </span>
                        )}

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openAddGoalDialog(p.id)}
                          className="h-8 gap-1.5 border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 text-xs font-bold"
                        >
                          <Plus className="size-3.5" />
                          <span>إضافة هدف</span>
                        </Button>

                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditPriorityDialog(p)}
                          className="size-8 p-0 text-zinc-500 hover:text-white"
                        >
                          <Edit3 className="size-3.5" />
                        </Button>

                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => actions.deletePriority(p.id)}
                          className="size-8 p-0 text-zinc-500 hover:text-rose-400"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </div>

                    {/* 2. Linked Goals List (المعروضة تحت الأولوية مباشرة) */}
                    <div className="flex flex-col gap-2 pt-1">
                      {scheduledGoals.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-white/10 bg-white/[0.01] p-4 text-center">
                          <p className="text-xs text-zinc-400">
                            لا توجد أهداف أو أنشطة مضافة تحت هذه الأولوية لليوم.
                          </p>
                          <button
                            type="button"
                            onClick={() => openAddGoalDialog(p.id)}
                            className="mt-1 text-xs font-bold text-amber-400 hover:underline"
                          >
                            + اضغط هنا لإضافة أول هدف (مثال: الصلوات الخمس، قراءة 20 صفحة، تمرين...)
                          </button>
                        </div>
                      ) : (
                        scheduledGoals.map((g) => {
                          const target = g.dailyTargetCount || 1;
                          const currentReps = g.dailyCompletions?.[td] ?? ((g.completedDates ?? []).includes(td) ? target : 0);
                          const isDone = currentReps >= target;
                          const spentMins = g.timeSpentMinutes?.[td] || (isDone ? g.timeEstimateMinutes : 0);
                          const tb = TIME_BLOCKS[g.timeBlock || "anytime"];
                          const TbIcon = tb.icon;

                          return (
                            <div
                              key={g.id}
                              className={cn(
                                "group flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-xl border p-3 transition",
                                isDone
                                  ? "border-emerald-500/30 bg-emerald-500/[0.04] opacity-85"
                                  : "border-white/5 bg-white/[0.02] hover:bg-white/[0.04]"
                              )}
                            >
                              {/* Left: Check / Reps Stepper + Title & Details */}
                              <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1 w-full">
                                {/* Single Rep Checkbox */}
                                {target === 1 ? (
                                  <button
                                    type="button"
                                    aria-label={isDone ? "إلغاء الإنجاز" : "علّم كمنجز"}
                                    onClick={() => {
                                      actions.togglePriorityGoalForDate(p.id, g.id, td);
                                      if (!isDone) celebrate("streak");
                                    }}
                                    className={cn(
                                      "grid size-6 shrink-0 place-items-center rounded-lg border transition mt-0.5 sm:mt-0",
                                      isDone
                                        ? "border-emerald-400 bg-emerald-500 text-white shadow-[0_0_10px_rgba(16,185,129,0.4)]"
                                        : "border-white/20 bg-white/5 text-transparent hover:border-amber-400"
                                    )}
                                  >
                                    <Check className="size-3.5 stroke-[3]" />
                                  </button>
                                ) : (
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      disabled={currentReps <= 0}
                                      onClick={() => actions.recordPriorityGoalProgress(p.id, g.id, td, -1)}
                                      className="grid size-6 place-items-center rounded-md border border-white/10 bg-white/5 text-zinc-400 hover:text-white disabled:opacity-30"
                                    >
                                      <Minus className="size-3" />
                                    </button>
                                    <span className="font-mono text-xs font-bold text-amber-300 px-1">
                                      {currentReps}/{target}
                                    </span>
                                    <button
                                      type="button"
                                      disabled={currentReps >= target}
                                      onClick={() => {
                                        actions.recordPriorityGoalProgress(p.id, g.id, td, 1);
                                        if (currentReps + 1 >= target) celebrate("streak");
                                      }}
                                      className="grid size-6 place-items-center rounded-md border border-white/10 bg-white/5 text-zinc-400 hover:text-white disabled:opacity-30"
                                    >
                                      <Plus className="size-3" />
                                    </button>
                                  </div>
                                )}

                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span
                                      className={cn(
                                        "text-sm font-bold transition",
                                        isDone ? "text-zinc-500 line-through" : "text-zinc-100"
                                      )}
                                    >
                                      {g.title}
                                    </span>

                                    {target > 1 && (
                                      <div className="flex items-center gap-1">
                                        {Array.from({ length: target }).map((_, idx) => (
                                          <button
                                            key={idx}
                                            type="button"
                                            onClick={() => {
                                              const newCount = idx + 1;
                                              const delta = newCount - currentReps;
                                              actions.recordPriorityGoalProgress(p.id, g.id, td, delta);
                                              if (newCount === target) celebrate("streak");
                                            }}
                                            className={cn(
                                              "size-5 rounded font-mono text-[0.6rem] font-bold border transition",
                                              idx < currentReps
                                                ? "border-emerald-500/50 bg-emerald-500/20 text-emerald-300"
                                                : "border-white/10 bg-white/[0.02] text-zinc-500 hover:text-zinc-200"
                                            )}
                                          >
                                            {idx + 1}
                                          </button>
                                        ))}
                                      </div>
                                    )}
                                  </div>

                                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[0.65rem] text-zinc-400">
                                    <span className="flex items-center gap-1 font-mono text-sky-300">
                                      <Clock className="size-2.5 text-sky-400" />
                                      <span>{g.timeEstimateMinutes}د مقدرة</span>
                                    </span>

                                    {spentMins > 0 && (
                                      <span className="font-mono font-bold text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.2 rounded">
                                        أنجزت: {spentMins}د ✓
                                      </span>
                                    )}

                                    <span className="flex items-center gap-1">
                                      <TbIcon className={cn("size-2.5", tb.color)} />
                                      <span>{tb.label}</span>
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* Right: Timer & Goal Actions */}
                              <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => openTimerForGoal(p.id, g, Math.min(60, g.timeEstimateMinutes || 25))}
                                  className="h-7 text-xs gap-1 border-white/10 hover:border-amber-400/40 hover:bg-amber-500/10 text-zinc-300 px-2"
                                >
                                  <Timer className="size-3 text-amber-400" />
                                  <span>مؤقت / وقت</span>
                                </Button>

                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => openEditGoalDialog(p.id, g)}
                                  className="size-7 p-0 text-zinc-500 hover:text-white"
                                >
                                  <Edit3 className="size-3" />
                                </Button>

                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => actions.deletePriorityGoal(p.id, g.id)}
                                  className="size-7 p-0 text-zinc-500 hover:text-rose-400"
                                >
                                  <Trash2 className="size-3" />
                                </Button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB 2: WEEKLY DISTRIBUTION */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "week" && (
        <div className="flex flex-col gap-4">
          <span className="text-xs text-zinc-400">
            خريطة توزيع أولوياتك وأهدافها على مدار الأسبوع لضمان توازن طاقتك:
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3">
            {EGYPTIAN_WEEK_DAYS.map((day) => {
              const isTodayDay = day.index === currentDayOfWeek;
              const scheduledForDay: { pTitle: string; level: PriorityLevel; goal: PriorityGoalItem }[] = [];

              for (const p of activePriorities) {
                for (const g of p.goals || []) {
                  let matches = false;
                  if (g.frequency === "daily") matches = true;
                  else if (g.frequency === "weekdays") matches = day.index !== 5;
                  else if (g.frequency === "custom_days" && g.targetDays) matches = g.targetDays.includes(day.index);
                  else if (g.frequency === "weekly_count") matches = true;

                  if (matches) {
                    scheduledForDay.push({ pTitle: p.title, level: p.level, goal: g });
                  }
                }
              }

              return (
                <div
                  key={day.index}
                  className={cn(
                    "flex flex-col justify-between rounded-xl border p-3 transition",
                    isTodayDay
                      ? "border-amber-500/50 bg-amber-500/[0.04] shadow-[0_0_15px_rgba(245,158,11,0.1)]"
                      : "border-white/5 bg-white/[0.02]"
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between border-b border-white/5 pb-2">
                      <span className={cn("text-xs font-black", isTodayDay ? "text-amber-300" : "text-zinc-200")}>
                        {day.name}
                      </span>
                      {isTodayDay && (
                        <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/40 text-[0.6rem] px-1.5 py-0 font-bold">
                          اليوم 🔥
                        </Badge>
                      )}
                    </div>

                    <div className="mt-2.5 flex flex-col gap-1.5">
                      {scheduledForDay.length === 0 ? (
                        <span className="text-[0.68rem] text-zinc-600 py-3 text-center block">
                          راحة / مرن
                        </span>
                      ) : (
                        scheduledForDay.map(({ pTitle, level, goal }) => (
                          <div
                            key={goal.id}
                            className="rounded-lg border border-white/5 bg-white/[0.02] p-1.5 text-start"
                          >
                            <span className="block text-[0.6rem] text-amber-400 font-bold truncate">
                              {pTitle}
                            </span>
                            <div className="flex items-center justify-between gap-1 text-[0.72rem] font-bold text-zinc-200 truncate mt-0.5">
                              <span className="truncate">{goal.title}</span>
                              {(goal.dailyTargetCount || 1) > 1 && (
                                <span className="font-mono text-[0.6rem] text-amber-300 bg-amber-500/10 px-1 rounded shrink-0">
                                  ×{goal.dailyTargetCount}
                                </span>
                              )}
                            </div>
                            <span className="text-[0.58rem] text-zinc-500 font-mono block mt-0.5">
                              {goal.timeEstimateMinutes}د · {TIME_BLOCKS[goal.timeBlock || "anytime"].label}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="border-t border-white/5 pt-2 mt-2 text-[0.62rem] text-zinc-500 font-mono text-center">
                    {scheduledForDay.length} أهداف مجدولة
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB 3: ALL PRIORITIES & GOALS ARCHIVE */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "all" && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-white/5 pb-2">
            <span className="text-xs text-zinc-400">
              جميع الأولويات والأهداف المسجلة ({allPriorities.length}):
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {allPriorities
              .filter((p) => showArchived || !p.archived)
              .map((p) => {
                const cfg = LEVEL_CONFIG[p.level];
                return (
                  <GlassCard key={p.id} className={cn("p-4 flex flex-col justify-between gap-3 border", cfg.bgRing)}>
                    <div>
                      <div className="flex items-start justify-between gap-2 border-b border-white/5 pb-2.5">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-black text-white">{p.title}</h4>
                            <span className={cn("rounded-md border px-2 py-0.5 text-[0.62rem] font-bold", cfg.badgeStyle)}>
                              {cfg.icon} {cfg.label}
                            </span>
                          </div>
                          {p.description && <p className="text-xs text-zinc-400 mt-1">{p.description}</p>}
                        </div>

                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openAddGoalDialog(p.id)}
                            className="h-7 px-2 text-xs text-amber-400 hover:bg-amber-500/10 font-bold"
                          >
                            <Plus className="size-3" />
                            <span>هدف</span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditPriorityDialog(p)}
                            className="size-7 p-0 text-zinc-500 hover:text-white"
                          >
                            <Edit3 className="size-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => actions.archivePriority(p.id)}
                            className="size-7 p-0 text-zinc-500 hover:text-amber-300"
                          >
                            {p.archived ? <RotateCcw className="size-3" /> : <Archive className="size-3" />}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => actions.deletePriority(p.id)}
                            className="size-7 p-0 text-zinc-500 hover:text-rose-400"
                          >
                            <Trash2 className="size-3" />
                          </Button>
                        </div>
                      </div>

                      {/* Goals list */}
                      <div className="mt-2.5 flex flex-col gap-1.5">
                        <span className="text-[0.65rem] text-zinc-400 font-bold">الأهداف المندرجة تحتها:</span>
                        {(p.goals || []).length === 0 ? (
                          <span className="text-xs text-zinc-500 italic">لا توجد أهداف مضافة بعد</span>
                        ) : (
                          p.goals.map((g) => (
                            <div
                              key={g.id}
                              className="flex items-center justify-between rounded-lg border border-white/5 bg-white/[0.02] px-2.5 py-1.5 text-xs text-zinc-300"
                            >
                              <div className="flex items-center gap-1.5 truncate">
                                <Target className="size-3 text-amber-400 shrink-0" />
                                <span className="truncate">{g.title}</span>
                                {(g.dailyTargetCount || 1) > 1 && (
                                  <span className="font-mono text-[0.6rem] text-amber-300 bg-amber-500/10 px-1 rounded">
                                    ×{g.dailyTargetCount}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2 text-[0.62rem] text-zinc-500 font-mono">
                                <span>{g.timeEstimateMinutes}د</span>
                                <button
                                  type="button"
                                  onClick={() => actions.deletePriorityGoal(p.id, g.id)}
                                  className="text-zinc-500 hover:text-rose-400"
                                >
                                  <Trash2 className="size-3" />
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </GlassCard>
                );
              })}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL 1: ADD / EDIT PRIORITY CONTAINER (مجال الأولوية) */}
      {/* ------------------------------------------------------------- */}
      <Dialog open={priorityDialogOpen} onOpenChange={setPriorityDialogOpen}>
        <DialogContent className="max-w-md bg-[#0d0d12] border-white/10 text-white">
          <DialogHeader>
            <DialogTitle className="text-base font-black flex items-center gap-2">
              <Flame className="size-5 text-amber-400" />
              <span>{editingPriority ? "تعديل الأولوية" : "إضافة أولوية جديدة"}</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              عرّف مجال الأولوية الكبرى (مثل: الجانب الديني، الصحة، تطوير العمل، التعلم) لتضع أهدافك اليومية تحته.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSavePriority} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-zinc-300">اسم الأولوية *</Label>
              <Input
                value={pTitle}
                onChange={(e) => setPTitle(e.target.value)}
                placeholder="مثال: الصلوات والجانب الروحي، اللياقة والصحة، العمل على المشروع..."
                className="bg-white/[0.03] border-white/10 focus-visible:border-amber-400"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-zinc-300">درجة الأهمية والحسم</Label>
              <div className="grid grid-cols-3 gap-2">
                {(["must", "should", "could"] as const).map((lvl) => {
                  const cfg = LEVEL_CONFIG[lvl];
                  const selected = pLevel === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setPLevel(lvl)}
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

            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-zinc-300">وصف أو نية (اختياري)</Label>
              <Textarea
                value={pDescription}
                onChange={(e) => setPDescription(e.target.value)}
                placeholder="لماذا تمثل هذه الأولوية محوراً أساسياً في يومك وأسبوعك؟"
                rows={2}
                className="bg-white/[0.03] border-white/10 focus-visible:border-amber-400 text-xs"
              />
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-white/5 pt-3">
              <Button type="button" variant="ghost" onClick={() => setPriorityDialogOpen(false)}>
                إلغاء
              </Button>
              <Button type="submit" className="bg-amber-500 hover:bg-amber-400 text-black font-bold">
                {editingPriority ? "حفظ التعديلات" : "حفظ الأولوية"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ------------------------------------------------------------- */}
      {/* MODAL 2: ADD / EDIT LINKED GOAL (الهدف المرتبط بالأولوية) */}
      {/* ------------------------------------------------------------- */}
      <Dialog open={goalDialogOpen} onOpenChange={setGoalDialogOpen}>
        <DialogContent className="max-w-md bg-[#0d0d12] border-white/10 text-white">
          <DialogHeader>
            <DialogTitle className="text-base font-black flex items-center gap-2">
              <Target className="size-5 text-amber-400" />
              <span>{editingGoal ? "تعديل الهدف المرتبط" : "إضافة هدف مرتبط بالأولوية"}</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              حدد النشاط أو الهدف اليومي (مثل: الصلوات الخمس، قراءة 20 صفحة...) مع تكراره ووقته المفضل.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveGoal} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-zinc-300">اسم الهدف أو النشاط *</Label>
              <Input
                value={gTitle}
                onChange={(e) => setGTitle(e.target.value)}
                placeholder="مثال: الصلوات الخمس، قراءة 20 صفحة، تمرين الجيم..."
                className="bg-white/[0.03] border-white/10 focus-visible:border-amber-400"
                required
              />
            </div>

            {/* Daily Target Count - neutral naming as requested */}
            <div className="space-y-1.5 border-t border-white/5 pt-3">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold text-zinc-300">
                  عدد مرات التكرار في اليوم الواحد
                </Label>
                <span className="text-[0.65rem] text-amber-300 font-mono font-bold">
                  {gDailyTargetCount === 1 ? "مرة واحدة باليوم" : `${gDailyTargetCount} مرات باليوم`}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { cnt: 1, label: "مرة واحدة" },
                  { cnt: 2, label: "مرتان" },
                  { cnt: 3, label: "3 مرات" },
                  { cnt: 4, label: "4 مرات" },
                  { cnt: 5, label: "5 مرات" },
                  { cnt: 8, label: "8 مرات" },
                ].map((c) => (
                  <button
                    key={c.cnt}
                    type="button"
                    onClick={() => setGDailyTargetCount(c.cnt)}
                    className={cn(
                      "rounded-lg px-2.5 py-1 text-xs font-bold transition border",
                      gDailyTargetCount === c.cnt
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
                  {[15, 25, 30, 45, 60, 90].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setGTimeEstimateMinutes(mins)}
                      className={cn(
                        "rounded-lg px-2.5 py-1 font-mono text-xs transition border",
                        gTimeEstimateMinutes === mins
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
                  value={gTimeBlock}
                  onChange={(e) => setGTimeBlock(e.target.value as PriorityTimeBlock)}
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
                    onClick={() => setGFrequency(f.id as PriorityFrequency)}
                    className={cn(
                      "rounded-xl border py-2 text-xs font-bold transition text-center",
                      gFrequency === f.id
                        ? "border-amber-500/50 bg-amber-500/15 text-amber-300"
                        : "border-white/5 bg-white/[0.02] text-zinc-400 hover:text-zinc-200"
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {gFrequency === "custom_days" && (
                <div className="pt-2">
                  <span className="text-[0.68rem] text-zinc-400 block mb-1.5">
                    اختر الأيام التي تطبق فيها هذا الهدف:
                  </span>
                  <div className="grid grid-cols-7 gap-1">
                    {EGYPTIAN_WEEK_DAYS.map((d) => {
                      const selected = gTargetDays.includes(d.index);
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

              {gFrequency === "weekly_count" && (
                <div className="pt-2 flex items-center gap-3">
                  <span className="text-xs text-zinc-400">كم مرة في الأسبوع؟</span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setGWeeklyTargetCount(cnt)}
                        className={cn(
                          "size-8 rounded-lg font-mono text-xs font-bold transition border",
                          gWeeklyTargetCount === cnt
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

            <div className="flex items-center justify-end gap-2 border-t border-white/5 pt-3">
              <Button type="button" variant="ghost" onClick={() => setGoalDialogOpen(false)}>
                إلغاء
              </Button>
              <Button type="submit" className="bg-amber-500 hover:bg-amber-400 text-black font-bold">
                {editingGoal ? "حفظ التعديلات" : "إضافة الهدف"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ------------------------------------------------------------- */}
      {/* MODAL 3: FOCUS TIMER & TIME LOGGING DIALOG */}
      {/* ------------------------------------------------------------- */}
      <Dialog open={timerDialogOpen} onOpenChange={setTimerDialogOpen}>
        <DialogContent className="max-w-sm bg-[#0d0d12] border-white/10 text-white text-center">
          <DialogHeader>
            <DialogTitle className="text-base font-black flex items-center justify-center gap-2">
              <Timer className="size-5 text-amber-400" />
              <span>مؤقت التركيز وتسجيل الوقت</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              {timerGoal?.goal.title}
            </DialogDescription>
          </DialogHeader>

          <div className="py-6 flex flex-col items-center justify-center gap-4">
            <div className="relative flex size-40 items-center justify-center rounded-full border border-amber-500/30 bg-amber-500/5 shadow-[0_0_30px_rgba(245,158,11,0.15)]">
              <span className="font-mono text-3xl font-black text-amber-300 tracking-wider">
                {formatTimerSeconds(timerSecondsRemaining)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                onClick={() => setTimerIsRunning(!timerIsRunning)}
                className={cn(
                  "gap-1.5 font-bold px-4",
                  timerIsRunning ? "bg-amber-500 hover:bg-amber-400 text-black" : "bg-emerald-500 hover:bg-emerald-400 text-white"
                )}
              >
                {timerIsRunning ? <Pause className="size-4" /> : <Play className="size-4" />}
                <span>{timerIsRunning ? "إيقاف مؤقت" : "بدء الجلسة"}</span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={handleStopAndCreditTimer}
                className="gap-1 border-white/10 hover:border-amber-400/40 text-xs"
              >
                <Check className="size-3.5 text-emerald-400" />
                <span>إنهاء وتسجيل</span>
              </Button>
            </div>

            {/* Quick direct log chips */}
            <div className="flex flex-col gap-1.5 w-full pt-2 border-t border-white/5">
              <span className="text-[0.65rem] text-zinc-400">أو سجّل وقتاً قضيته بالفعل بدون مؤقت:</span>
              <div className="flex items-center justify-center gap-1.5">
                {[10, 15, 25, 30, 45, 60].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => {
                      if (!timerGoal) return;
                      actions.logPriorityGoalTime(timerGoal.priorityId, timerGoal.goal.id, td, mins);
                      celebrate("streak");
                      toast.success(`تمت إضافة ${mins} دقيقة للهدف بنجاح!`);
                      setTimerDialogOpen(false);
                    }}
                    className="rounded-lg border border-white/10 bg-white/5 px-2 py-1 font-mono text-[0.65rem] font-bold text-zinc-300 hover:border-amber-400 hover:text-amber-200 transition"
                  >
                    +{mins}د
                  </button>
                ))}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
