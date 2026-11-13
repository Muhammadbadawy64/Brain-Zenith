"use client";

import { useMemo, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sun,
  Moon,
  Sunrise,
  Check,
  Target,
  BookOpen,
  Brain,
  Compass,
  ArrowLeft,
  PartyPopper,
  Sparkles,
  ListTodo,
  Clock,
  CalendarClock,
  Flame,
  Briefcase,
  RotateCcw,
  SlidersHorizontal,
  Settings2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useBrain } from "@/components/store";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { ARABIC_MONTHS, celebrate } from "@/components/ui-extras";
import { cn } from "@/lib/utils";
import { isFixedScheduleSlot } from "@/lib/actions";
import type { CheckinStatus, PriorityLevel, PriorityTimeBlock, WeeklyScheduleSlot } from "@/lib/types";

const WEEKDAYS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

const SLOT_COLOR_CLASSES: Record<string, { bg: string; text: string; border: string }> = {
  emerald: { bg: "bg-emerald-500/15", text: "text-emerald-300", border: "border-emerald-500/30" },
  sky: { bg: "bg-sky-500/15", text: "text-sky-300", border: "border-sky-500/30" },
  violet: { bg: "bg-violet-500/15", text: "text-violet-300", border: "border-violet-500/30" },
  amber: { bg: "bg-amber-500/15", text: "text-amber-300", border: "border-amber-500/30" },
  fuchsia: { bg: "bg-fuchsia-500/15", text: "text-fuchsia-300", border: "border-fuchsia-500/30" },
  rose: { bg: "bg-rose-500/15", text: "text-rose-300", border: "border-rose-500/30" },
  teal: { bg: "bg-teal-500/15", text: "text-teal-300", border: "border-teal-500/30" },
  indigo: { bg: "bg-indigo-500/15", text: "text-indigo-300", border: "border-indigo-500/30" },
};

function formatHour12(hour: number): string {
  if (hour === 0) return "12:00 ص";
  if (hour < 12) return `${hour}:00 ص`;
  if (hour === 12) return "12:00 م";
  return `${hour - 12}:00 م`;
}

const COURSE_DOT: Record<string, string> = {
  emerald: "bg-emerald-400",
  sky: "bg-sky-400",
  violet: "bg-violet-400",
  amber: "bg-amber-400",
  fuchsia: "bg-fuchsia-400",
  rose: "bg-rose-400",
};

const REFLECTIONS = [
  "إيه أصغر خطوة النهارده تقرّبك من رسالتك؟ لو عملتها، الباقي هيبان أسهل.",
  "الرسالة مش حاجة بعيدة — هي مجموع الخطوات الصغيرة اللي بتعملها كل يوم.",
  "لو يومك بيتكلم، هيقول إيه عن الإنسان اللي بتحاول تبقى عليه؟",
  "مش لازم تنجز كل حاجة — إنجاز حاجة واحدة بوعي أحسن من عشرة بتشتيت.",
  "اسأل نفسك: الحاجة اللي بعملها دلوقتي، بتخدمني على المدى الطويل ولا بس بتريّح لحظتها؟",
  "التقدّم مش دايمًا هيّن، بس بيبان لما بتبص ورا وبتلاقي نفسك مش زي امبارح.",
  "ركّز على اللي في إيدك دلوقتي — المستقبل بيتبني من الحاضر، مش من القلق عليه.",
];

function localToday(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function dayOfYear(d: Date): number {
  const start = new Date(d.getFullYear(), 0, 0);
  return Math.floor((d.getTime() - start.getTime()) / 86400000);
}

function greetingFor(hour: number) {
  if (hour < 12) return { text: "صباح الهمة والتركيز ☀️", Icon: Sunrise };
  if (hour < 17) return { text: "نهارك سعيد وإنجاز 🌤️", Icon: Sun };
  return { text: "مساء الإنجاز 🌙", Icon: Moon };
}

const STATUS_OPTIONS: { status: CheckinStatus; label: string; active: string }[] = [
  { status: "done", label: "تم", active: "bg-emerald-500 border-emerald-400/50 text-white" },
  { status: "partial", label: "جزئي", active: "bg-amber-500 border-amber-400/50 text-white" },
  { status: "missed", label: "فاتك", active: "bg-rose-500 border-rose-400/50 text-white" },
];

interface BriefSectionConfig {
  showPriorities: boolean;
  showSchedule: boolean;
  showLessons: boolean;
  showGoals: boolean;
  showProblem: boolean;
  showReflection: boolean;
  hideAlreadySlottedLessons: boolean;
}

const DEFAULT_BRIEF_CONFIG: BriefSectionConfig = {
  showPriorities: true,
  showSchedule: true,
  showLessons: true,
  showGoals: true,
  showProblem: true,
  showReflection: true,
  hideAlreadySlottedLessons: true,
};

const BRIEF_STORAGE_KEY = "bz_today_brief_config_v1";

function SectionCard({
  icon,
  title,
  count,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  count?: number;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 overflow-hidden">
      <div className="mb-2.5 flex items-center gap-2">
        <span className="grid size-7 place-items-center rounded-lg bg-white/5 text-violet-300 shrink-0">{icon}</span>
        <span className="text-[0.8rem] font-black text-zinc-100">{title}</span>
        {count !== undefined && count > 0 && (
          <span className="rounded-full bg-violet-500/20 px-1.5 py-0.5 font-feature-latin text-[0.6rem] font-black tabular-nums text-violet-200">
            {count}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}

export function TodayBriefDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { state, actions } = useBrain();
  const router = useRouter();

  const [showConfig, setShowConfig] = useState(false);
  const [config, setConfig] = useState<BriefSectionConfig>(() => {
    if (typeof window === "undefined") return DEFAULT_BRIEF_CONFIG;
    try {
      const stored = localStorage.getItem(BRIEF_STORAGE_KEY);
      if (stored) return { ...DEFAULT_BRIEF_CONFIG, ...JSON.parse(stored) };
    } catch {
      // ignore
    }
    return DEFAULT_BRIEF_CONFIG;
  });

  const updateConfig = (key: keyof BriefSectionConfig, val: boolean) => {
    setConfig((prev) => {
      const next = { ...prev, [key]: val };
      try {
        localStorage.setItem(BRIEF_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const resetConfig = () => {
    setConfig(DEFAULT_BRIEF_CONFIG);
    try {
      localStorage.setItem(BRIEF_STORAGE_KEY, JSON.stringify(DEFAULT_BRIEF_CONFIG));
    } catch {
      // ignore
    }
  };

  const td = localToday();
  const now = new Date();
  const { text: greetText, Icon: GreetIcon } = greetingFor(now.getHours());
  const dateLabel = `${WEEKDAYS[now.getDay()]} ${now.getDate()} ${ARABIC_MONTHS[now.getMonth()]}`;
  const reflection = REFLECTIONS[dayOfYear(now) % REFLECTIONS.length];

  const coursesById = useMemo(() => {
    const map = new Map<string, { color: string; title: string }>();
    for (const c of state.courses ?? []) map.set(c.id, { color: c.color, title: c.title });
    return map;
  }, [state.courses]);

  const rawTodayLessons = useMemo(
    () => (state.lessons ?? []).filter((l) => l.scheduledDate === td).sort((a, b) => a.order - b.order),
    [state.lessons, td]
  );

  const activeGoals = useMemo(
    () => (state.goals ?? []).filter((g) => !g.archived),
    [state.goals]
  );

  const focusProblem = useMemo(
    () => (state.problems ?? []).find((p) => p.status === "solving"),
    [state.problems]
  );

  const todayScheduleSlots = useMemo(() => {
    const slots: Array<{
      weekKey: string;
      hour: number;
      slot: WeeklyScheduleSlot;
    }> = [];

    const allSchedules = state.weeklySchedules ?? {};
    Object.entries(allSchedules).forEach(([weekKey, wk]) => {
      const daySlots = wk.slots?.[td];
      if (!daySlots) return;
      Object.entries(daySlots).forEach(([hStr, sVal]) => {
        const h = parseInt(hStr, 10);
        const arr = Array.isArray(sVal) ? sVal : sVal ? [sVal as any] : [];
        arr.forEach((slot) => {
          if (slot && slot.title) {
            slots.push({ weekKey, hour: h, slot });
          }
        });
      });
    });

    return slots.sort((a, b) => a.hour - b.hour);
  }, [state.weeklySchedules, td]);

  // Lessons deduplication against today's weekly schedule slots
  const slottedLessonKeysToday = useMemo(() => {
    const set = new Set<string>();
    todayScheduleSlots.forEach(({ slot }) => {
      if (slot.linkedId) set.add(slot.linkedId);
      if (slot.title) set.add(slot.title.trim().toLowerCase());
    });
    return set;
  }, [todayScheduleSlots]);

  const todayLessons = useMemo(() => {
    if (!config.hideAlreadySlottedLessons) return rawTodayLessons;
    return rawTodayLessons.filter(
      (l) => !slottedLessonKeysToday.has(l.id) && !slottedLessonKeysToday.has(l.title.trim().toLowerCase())
    );
  }, [rawTodayLessons, config.hideAlreadySlottedLessons, slottedLessonKeysToday]);

  const hiddenLessonsCount = rawTodayLessons.length - todayLessons.length;

  const todayPriorityItems = useMemo(() => {
    const dayOfWeek = now.getDay();
    const items: Array<{
      id: string;
      priorityId: string;
      priorityTitle: string;
      priorityLevel: PriorityLevel;
      goalId?: string;
      title: string;
      target: number;
      count: number;
      done: boolean;
      timeEstimateMinutes: number;
      timeBlock?: PriorityTimeBlock;
    }> = [];

    (state.priorities ?? []).forEach((p) => {
      if (p.archived) return;
      const goals = p.goals ?? [];
      if (goals.length > 0) {
        goals.forEach((g) => {
          let scheduled = false;
          if (g.frequency === "daily") scheduled = true;
          else if (g.frequency === "weekdays") scheduled = dayOfWeek !== 5;
          else if (g.frequency === "custom_days" && g.targetDays) scheduled = g.targetDays.includes(dayOfWeek);
          else if (g.frequency === "weekly_count") scheduled = true;
          else scheduled = true;

          if (scheduled) {
            const isCompleted = (g.completedDates ?? []).includes(td);
            const target = g.dailyTargetCount || 1;
            const count = g.dailyCompletions?.[td] ?? (isCompleted ? target : 0);
            const done = isCompleted || (target > 1 && count >= target);
            items.push({
              id: `${p.id}-${g.id}`,
              priorityId: p.id,
              priorityTitle: p.title,
              priorityLevel: p.level,
              goalId: g.id,
              title: g.title,
              target,
              count,
              done,
              timeEstimateMinutes: g.timeEstimateMinutes || 0,
              timeBlock: g.timeBlock,
            });
          }
        });
      } else {
        let scheduled = false;
        if (p.frequency === "daily") scheduled = true;
        else if (p.frequency === "weekdays") scheduled = dayOfWeek !== 5;
        else if (p.frequency === "custom_days" && p.targetDays) scheduled = p.targetDays.includes(dayOfWeek);
        else if (p.frequency === "weekly_count") scheduled = true;
        else scheduled = true;

        if (scheduled) {
          const isCompleted = (p.completedDates ?? []).includes(td);
          const target = p.dailyTargetCount || 1;
          const count = p.dailyCompletions?.[td] ?? (isCompleted ? target : 0);
          const done = isCompleted || (target > 1 && count >= target);
          items.push({
            id: p.id,
            priorityId: p.id,
            priorityTitle: p.title,
            priorityLevel: p.level,
            goalId: undefined,
            title: p.linkedTitle ? `${p.title} · ${p.linkedTitle}` : p.title,
            target,
            count,
            done,
            timeEstimateMinutes: p.timeEstimateMinutes || 0,
            timeBlock: p.timeBlock,
          });
        }
      }
    });

    return items.sort((a, b) => {
      if (a.done !== b.done) return (a.done ? 1 : 0) - (b.done ? 1 : 0);
      const weight: Record<string, number> = { must: 0, should: 1, could: 2 };
      return (weight[a.priorityLevel] ?? 1) - (weight[b.priorityLevel] ?? 1);
    });
  }, [state.priorities, now, td]);

  const actionableScheduleSlots = useMemo(() => {
    return todayScheduleSlots.filter((s) => !isFixedScheduleSlot(s.slot));
  }, [todayScheduleSlots]);

  const fixedScheduleSlots = useMemo(() => {
    return todayScheduleSlots.filter((s) => isFixedScheduleSlot(s.slot));
  }, [todayScheduleSlots]);

  const totalLessons = todayLessons.length;
  const doneLessons = todayLessons.filter((l) => l.completed).length;
  const pendingGoals = activeGoals.filter((g) => !(g.checkins ?? []).some((c) => c.date === td)).length;
  const donePrioritiesCount = todayPriorityItems.filter((item) => item.done).length;
  const pendingPrioritiesCount = todayPriorityItems.length - donePrioritiesCount;

  const doneScheduleSlotsCount = actionableScheduleSlots.filter((s) => s.slot.completed).length;
  const pendingScheduleSlotsCount = actionableScheduleSlots.length - doneScheduleSlotsCount;

  const hasAnyActiveSections =
    (config.showPriorities && todayPriorityItems.length > 0) ||
    (config.showSchedule && actionableScheduleSlots.length > 0) ||
    (config.showLessons && totalLessons > 0) ||
    (config.showGoals && activeGoals.length > 0) ||
    (config.showProblem && !!focusProblem);

  const allClear =
    hasAnyActiveSections &&
    (!config.showPriorities || pendingPrioritiesCount === 0) &&
    (!config.showSchedule || pendingScheduleSlotsCount === 0) &&
    (!config.showLessons || doneLessons === totalLessons) &&
    (!config.showGoals || pendingGoals === 0) &&
    (!config.showProblem || !focusProblem);

  const go = (href: string) => {
    onOpenChange(false);
    router.push(href);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] w-full max-w-[calc(100vw-2rem)] sm:max-w-xl overflow-y-auto overflow-x-hidden thin-scrollbar bg-[#0d0d12]">
        <DialogHeader>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brain-gradient text-white shadow-[0_8px_24px_-8px_rgba(217,70,239,0.6)]">
                <GreetIcon className="size-5" />
              </span>
              <div className="min-w-0">
                <DialogTitle className="text-base font-black text-zinc-50">{greetText}</DialogTitle>
                <DialogDescription className="font-feature-latin text-[0.7rem] text-zinc-400">
                  {dateLabel} · موجز يومك
                </DialogDescription>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowConfig((prev) => !prev)}
              className={cn(
                "h-8 px-2.5 text-xs gap-1.5 rounded-xl border-white/10 shrink-0 transition",
                showConfig
                  ? "bg-purple-600/20 text-purple-200 border-purple-500/40"
                  : "bg-white/[0.03] text-zinc-300 hover:bg-white/[0.08]"
              )}
            >
              <SlidersHorizontal className="size-3.5 text-purple-400" />
              <span className="hidden sm:inline">ضبط الموجز</span>
              {showConfig ? <ChevronUp className="size-3 text-zinc-400" /> : <ChevronDown className="size-3 text-zinc-400" />}
            </Button>
          </div>
        </DialogHeader>

        {/* Collapsible Settings Panel */}
        <AnimatePresence>
          {showConfig && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="rounded-2xl border border-purple-500/20 bg-purple-950/20 p-3.5 my-1 flex flex-col gap-3">
                <div className="flex items-center justify-between border-b border-white/5 pb-2">
                  <div className="flex items-center gap-2">
                    <Settings2 className="size-4 text-purple-400" />
                    <span className="text-xs font-bold text-zinc-200">تخصيص أقسام ومحتوى الموجز</span>
                  </div>
                  <button
                    type="button"
                    onClick={resetConfig}
                    className="flex items-center gap-1 text-[0.62rem] text-zinc-400 hover:text-purple-300 transition"
                  >
                    <RotateCcw className="size-2.5" />
                    <span>الوضع الافتراضي</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label className="flex items-center justify-between gap-2 p-2 rounded-xl bg-white/[0.02] border border-white/5 cursor-pointer hover:bg-white/[0.04] transition">
                    <span className="flex items-center gap-1.5 text-xs text-zinc-200">
                      <ListTodo className="size-3.5 text-amber-400" />
                      <span>أولويات اليوم</span>
                    </span>
                    <Switch
                      size="sm"
                      checked={config.showPriorities}
                      onCheckedChange={(checked) => updateConfig("showPriorities", checked)}
                    />
                  </label>

                  <label className="flex items-center justify-between gap-2 p-2 rounded-xl bg-white/[0.02] border border-white/5 cursor-pointer hover:bg-white/[0.04] transition">
                    <span className="flex items-center gap-1.5 text-xs text-zinc-200">
                      <CalendarClock className="size-3.5 text-purple-400" />
                      <span>مهام جدول اليوم</span>
                    </span>
                    <Switch
                      size="sm"
                      checked={config.showSchedule}
                      onCheckedChange={(checked) => updateConfig("showSchedule", checked)}
                    />
                  </label>

                  <label className="flex items-center justify-between gap-2 p-2 rounded-xl bg-white/[0.02] border border-white/5 cursor-pointer hover:bg-white/[0.04] transition">
                    <span className="flex items-center gap-1.5 text-xs text-zinc-200">
                      <BookOpen className="size-3.5 text-sky-400" />
                      <span>دروس اليوم</span>
                    </span>
                    <Switch
                      size="sm"
                      checked={config.showLessons}
                      onCheckedChange={(checked) => updateConfig("showLessons", checked)}
                    />
                  </label>

                  <label className="flex items-center justify-between gap-2 p-2 rounded-xl bg-white/[0.02] border border-white/5 cursor-pointer hover:bg-white/[0.04] transition">
                    <span className="flex items-center gap-1.5 text-xs text-zinc-200">
                      <Target className="size-3.5 text-emerald-400" />
                      <span>أهداف اليوم</span>
                    </span>
                    <Switch
                      size="sm"
                      checked={config.showGoals}
                      onCheckedChange={(checked) => updateConfig("showGoals", checked)}
                    />
                  </label>

                  <label className="flex items-center justify-between gap-2 p-2 rounded-xl bg-white/[0.02] border border-white/5 cursor-pointer hover:bg-white/[0.04] transition">
                    <span className="flex items-center gap-1.5 text-xs text-zinc-200">
                      <Brain className="size-3.5 text-pink-400" />
                      <span>مشكلة التركيز</span>
                    </span>
                    <Switch
                      size="sm"
                      checked={config.showProblem}
                      onCheckedChange={(checked) => updateConfig("showProblem", checked)}
                    />
                  </label>

                  <label className="flex items-center justify-between gap-2 p-2 rounded-xl bg-white/[0.02] border border-white/5 cursor-pointer hover:bg-white/[0.04] transition">
                    <span className="flex items-center gap-1.5 text-xs text-zinc-200">
                      <Compass className="size-3.5 text-violet-400" />
                      <span>ومضة البوصلة</span>
                    </span>
                    <Switch
                      size="sm"
                      checked={config.showReflection}
                      onCheckedChange={(checked) => updateConfig("showReflection", checked)}
                    />
                  </label>
                </div>

                {/* Deduplication option */}
                <div className="pt-2 border-t border-white/5">
                  <label className="flex items-start justify-between gap-3 p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20 cursor-pointer hover:bg-purple-500/15 transition">
                    <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                      <span className="text-xs font-bold text-purple-200 flex items-center gap-1.5">
                        <Sparkles className="size-3 text-purple-400" />
                        <span>إخفاء الدروس المجدولة مسبقاً في الجدول</span>
                      </span>
                      <span className="text-[0.65rem] text-zinc-400 leading-normal">
                        إذا تم جدولة الدرس في جدول اليوم الأسبوعي، لن يتكرر ظهوره في قسم &quot;دروس اليوم&quot; ليبقى الموجز منظماً بدون تكرار.
                      </span>
                    </div>
                    <Switch
                      size="sm"
                      checked={config.hideAlreadySlottedLessons}
                      onCheckedChange={(checked) => updateConfig("hideAlreadySlottedLessons", checked)}
                    />
                  </label>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {allClear ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center gap-3 rounded-2xl border border-emerald-400/20 bg-emerald-500/5 px-5 py-10 text-center"
          >
            <span className="grid size-14 place-items-center rounded-full bg-emerald-500/15 text-emerald-300">
              <PartyPopper className="size-7" />
            </span>
            <div className="text-sm font-black text-emerald-200">أنجزت كل ما خططت له لليوم! 🚀</div>
            <div className="max-w-xs text-xs leading-relaxed text-zinc-400">
              خلصت دروسك وسجّلت أهدافك — خد لحظة تفتخر فيها بنفسك، وارتاح وأنت مطمّن.
            </div>
          </motion.div>
        ) : (
          <div className="flex flex-col gap-3 min-w-0">
            {/* 0. Today's Priorities */}
            {config.showPriorities && (
              todayPriorityItems.length > 0 ? (
                <SectionCard
                  icon={<ListTodo className="size-3.5 text-amber-400" />}
                  title="أولوياتك لليوم"
                  count={pendingPrioritiesCount}
                >
                  <div className="flex flex-col gap-1.5">
                    {todayPriorityItems.map((item) => {
                      const levelLabel =
                        item.priorityLevel === "must" ? "🔥 حاسمة" : item.priorityLevel === "should" ? "⚡ مساندة" : "🌿 مرنة";
                      const levelStyle =
                        item.priorityLevel === "must"
                          ? "text-amber-300 border-amber-500/30 bg-amber-500/10"
                          : item.priorityLevel === "should"
                          ? "text-sky-300 border-sky-500/30 bg-sky-500/10"
                          : "text-emerald-300 border-emerald-500/30 bg-emerald-500/10";
                      const timeBlockLabel =
                        item.timeBlock === "morning"
                          ? "☀️ صباحاً"
                          : item.timeBlock === "afternoon"
                          ? "🌤️ ظهراً"
                          : item.timeBlock === "evening"
                          ? "🌙 مساءً"
                          : null;

                      return (
                        <div
                          key={item.id}
                          className={cn(
                            "flex items-center gap-2.5 rounded-xl border border-white/5 bg-white/[0.02] px-2.5 py-2 transition overflow-hidden",
                            item.done && "opacity-60 bg-white/[0.01]"
                          )}
                        >
                          <button
                            type="button"
                            aria-label={item.done ? "إلغاء الإنجاز" : "علّم كمنجز"}
                            onClick={() => {
                              if (item.goalId) {
                                actions.togglePriorityGoalForDate(item.priorityId, item.goalId, td);
                              } else {
                                actions.togglePriorityForDate(item.priorityId, td);
                              }
                              if (!item.done) celebrate("streak");
                            }}
                            className={cn(
                              "grid size-5 shrink-0 place-items-center rounded-md border transition",
                              item.done
                                ? "border-transparent bg-emerald-500 text-white"
                                : "border-white/25 text-transparent hover:border-amber-400/50"
                            )}
                          >
                            <Check className="size-3.5" />
                          </button>
                          <div className="min-w-0 flex-1 overflow-hidden">
                            <span
                              className={cn(
                                "block text-[0.78rem] font-bold line-clamp-2 break-words leading-snug",
                                item.done ? "text-zinc-500 line-through" : "text-zinc-100"
                              )}
                              title={item.title}
                            >
                              {item.title}
                            </span>
                            {item.goalId && (
                              <span className="block truncate text-[0.62rem] text-amber-300/80 font-medium mt-0.5" title={item.priorityTitle}>
                                🎯 {item.priorityTitle}
                              </span>
                            )}
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            {item.target > 1 && (
                              <button
                                type="button"
                                title="تسجيل تكرار"
                                onClick={() => {
                                  if (item.goalId) {
                                    actions.recordPriorityGoalProgress(item.priorityId, item.goalId, td, 1);
                                  } else {
                                    actions.recordPriorityProgress(item.priorityId, td, 1);
                                  }
                                  if (item.count + 1 >= item.target) celebrate("streak");
                                }}
                                className="rounded-md border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[0.65rem] font-bold text-amber-300 hover:bg-amber-500/20 active:scale-95 transition"
                              >
                                {item.count}/{item.target} +
                              </button>
                            )}
                            <span className={cn("rounded-md border px-1.5 py-0.5 text-[0.6rem] font-bold", levelStyle)}>
                              {levelLabel}
                            </span>
                            {item.timeEstimateMinutes > 0 && (
                              <span className="flex items-center gap-1 text-[0.6rem] text-zinc-400 font-mono">
                                <Clock className="size-2.5" />
                                <span>{item.timeEstimateMinutes}د</span>
                              </span>
                            )}
                            {timeBlockLabel && (
                              <span className="hidden sm:inline text-[0.6rem] text-zinc-500">
                                {timeBlockLabel}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                    <div className="flex items-center justify-between border-t border-white/5 pt-2 mt-1">
                      <span className="text-[0.65rem] text-zinc-500 font-mono">
                        {donePrioritiesCount} من {todayPriorityItems.length} أهداف ومسارات مكتملة
                      </span>
                      <button
                        type="button"
                        onClick={() => go("/priorities")}
                        className="text-[0.65rem] font-bold text-amber-300 hover:text-amber-200 hover:underline"
                      >
                        إدارة الأولويات ←
                      </button>
                    </div>
                  </div>
                </SectionCard>
              ) : (
                <div className="flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.02] p-2.5">
                  <div className="flex items-center gap-2">
                    <ListTodo className="size-4 text-amber-400" />
                    <span className="text-xs text-zinc-300">لم ترتب أولوياتك بعد لليوم</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => go("/priorities")}
                    className="text-xs font-bold text-amber-400 hover:text-amber-300 hover:underline"
                  >
                    رتّب أولوياتك ←
                  </button>
                </div>
              )
            )}

            {/* 0.5 Today's Scheduled Tasks */}
            {config.showSchedule && todayScheduleSlots.length > 0 && (
              <SectionCard
                icon={<CalendarClock className="size-3.5 text-purple-400" />}
                title="مهام جدول اليوم"
                count={pendingScheduleSlotsCount}
              >
                <div className="flex flex-col gap-2">
                  {/* Fixed structural blocks (work, routine) displayed as structural anchor chips */}
                  {fixedScheduleSlots.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-xl border border-white/5 bg-white/[0.01]">
                      <span className="text-[0.62rem] font-bold text-zinc-400 flex items-center gap-1">
                        <Briefcase className="size-3 text-sky-400" />
                        <span>ثوابت اليوم:</span>
                      </span>
                      {fixedScheduleSlots.map((fs) => (
                        <span
                          key={fs.slot.id}
                          className="inline-flex items-center gap-1 text-[0.62rem] font-bold px-2 py-0.5 rounded-lg bg-sky-500/10 text-sky-200 border border-sky-500/20 max-w-full overflow-hidden"
                        >
                          <span className="truncate max-w-[140px] sm:max-w-[200px]" title={fs.slot.title}>{fs.slot.title}</span>
                          <span className="text-[0.55rem] text-sky-300/80 font-mono shrink-0">
                            ({fs.slot.timeLabel || formatHour12(fs.hour)})
                          </span>
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Actionable schedule tasks */}
                  {actionableScheduleSlots.map((item) => {
                    const sColor = item.slot.color || "violet";
                    const colorStyle = SLOT_COLOR_CLASSES[sColor] || SLOT_COLOR_CLASSES.violet;

                    return (
                      <div
                        key={item.slot.id}
                        className={cn(
                          "flex items-center gap-2.5 rounded-xl border px-2.5 py-2 transition overflow-hidden",
                          item.slot.completed
                            ? "border-emerald-500/20 bg-emerald-950/10 opacity-70"
                            : "border-white/5 bg-white/[0.02]"
                        )}
                      >
                        <button
                          type="button"
                          aria-label={item.slot.completed ? "إلغاء الإنجاز" : "علّم كمنجز"}
                          onClick={() => {
                            actions.toggleScheduleSlotCompleted(item.weekKey, td, item.hour, item.slot.id);
                            if (!item.slot.completed) celebrate("streak");
                          }}
                          className={cn(
                            "grid size-5 shrink-0 place-items-center rounded-md border transition",
                            item.slot.completed
                              ? "border-transparent bg-emerald-500 text-white"
                              : "border-white/25 text-transparent hover:border-purple-400/50"
                          )}
                        >
                          <Check className="size-3.5" />
                        </button>

                        <div className="min-w-0 flex-1 overflow-hidden">
                          <span
                            className={cn(
                              "block text-[0.78rem] font-bold line-clamp-2 break-words leading-snug",
                              item.slot.completed ? "text-zinc-500 line-through" : "text-zinc-100"
                            )}
                            title={item.slot.title}
                          >
                            {item.slot.title}
                          </span>
                          {item.slot.notes && (
                            <span className="block text-[0.62rem] text-zinc-500 line-clamp-2 break-words leading-snug mt-0.5" title={item.slot.notes}>
                              {item.slot.notes}
                            </span>
                          )}
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <span className={cn("rounded-md border px-1.5 py-0.5 text-[0.62rem] font-mono font-bold shrink-0", colorStyle.bg, colorStyle.text, colorStyle.border)}>
                            {item.slot.timeLabel || formatHour12(item.hour)}
                          </span>
                        </div>
                      </div>
                    );
                  })}

                  <div className="flex items-center justify-between border-t border-white/5 pt-2 mt-1">
                    <span className="text-[0.65rem] text-zinc-500 font-mono">
                      {doneScheduleSlotsCount} من {actionableScheduleSlots.length} مهام مجدولة مكتملة
                    </span>
                    <button
                      type="button"
                      onClick={() => go("/schedule")}
                      className="text-[0.65rem] font-bold text-purple-300 hover:text-purple-200 hover:underline"
                    >
                      افتح الجدول الأسبوعي ←
                    </button>
                  </div>
                </div>
              </SectionCard>
            )}

            {/* 1. Today's lessons */}
            {config.showLessons && (
              todayLessons.length > 0 ? (
                <SectionCard
                  icon={<BookOpen className="size-3.5 text-sky-400" />}
                  title="دروس اليوم"
                  count={totalLessons - doneLessons}
                >
                  <div className="flex flex-col gap-1.5">
                    {todayLessons.map((l) => {
                      const course = coursesById.get(l.courseId);
                      return (
                        <div
                          key={l.id}
                          className="flex items-center gap-2.5 rounded-xl border border-white/5 bg-white/[0.02] px-2.5 py-2 overflow-hidden"
                        >
                          <button
                            type="button"
                            aria-label={l.completed ? "إلغاء الإكمال" : "علّم كمكتمل"}
                            onClick={() => {
                              actions.toggleLessonComplete(l.id);
                              if (!l.completed) celebrate("streak");
                            }}
                            className={cn(
                              "grid size-5 shrink-0 place-items-center rounded-md border transition",
                              l.completed
                                ? "border-transparent bg-emerald-500 text-white"
                                : "border-white/25 text-transparent hover:border-violet-400/50"
                            )}
                          >
                            <Check className="size-3.5" />
                          </button>
                          <div className="min-w-0 flex-1 overflow-hidden">
                            <span
                              className={cn(
                                "block text-[0.78rem] font-bold line-clamp-2 break-words leading-snug",
                                l.completed ? "text-zinc-500 line-through" : "text-zinc-200"
                              )}
                              title={l.title}
                            >
                              {l.title}
                            </span>
                          </div>
                          {course && (
                            <span className="flex shrink-0 items-center gap-1.5 text-[0.6rem] text-zinc-500 max-w-[110px] sm:max-w-[140px]">
                              <span className={cn("size-2 rounded-full shrink-0", COURSE_DOT[course.color] ?? "bg-violet-400")} />
                              <span className="truncate">{course.title}</span>
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  {hiddenLessonsCount > 0 && (
                    <div className="mt-2 pt-1.5 border-t border-white/5 text-[0.65rem] text-zinc-500 flex items-center justify-between">
                      <span>💡 تم إخفاء {hiddenLessonsCount} درس لأنها مجدولة بالفعل بجدول اليوم</span>
                      <button
                        type="button"
                        onClick={() => updateConfig("hideAlreadySlottedLessons", false)}
                        className="text-purple-400 hover:underline"
                      >
                        إظهار الكل
                      </button>
                    </div>
                  )}
                </SectionCard>
              ) : hiddenLessonsCount > 0 ? (
                <div className="rounded-xl border border-white/5 bg-white/[0.02] p-2.5 flex items-center justify-between text-xs text-zinc-400">
                  <div className="flex items-center gap-2">
                    <BookOpen className="size-4 text-sky-400" />
                    <span>جميع دروس اليوم ({hiddenLessonsCount}) مدرجة بالفعل في جدولك الأسبوعي</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateConfig("hideAlreadySlottedLessons", false)}
                    className="text-xs font-bold text-sky-400 hover:underline shrink-0"
                  >
                    إظهارها هنا أيضاً
                  </button>
                </div>
              ) : null
            )}

            {/* 2. Today's goals */}
            {config.showGoals && activeGoals.length > 0 && (
              <SectionCard icon={<Target className="size-3.5 text-emerald-400" />} title="أهداف اليوم" count={pendingGoals}>
                <div className="flex flex-col gap-1.5">
                  {activeGoals.slice(0, 5).map((g) => {
                    const checkin = (g.checkins ?? []).find((c) => c.date === td);
                    return (
                      <div
                        key={g.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-white/5 bg-white/[0.02] px-2.5 py-2 overflow-hidden"
                      >
                        <div className="min-w-0 flex-1 overflow-hidden">
                          <span className="block text-[0.78rem] font-bold text-zinc-200 line-clamp-2 break-words leading-snug" title={g.title}>
                            {g.title}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          {STATUS_OPTIONS.map((opt) => {
                            const active = checkin?.status === opt.status;
                            return (
                              <button
                                key={opt.status}
                                type="button"
                                onClick={() => {
                                  actions.checkinGoal(g.id, {
                                    date: td,
                                    status: active ? null : opt.status,
                                    reflection: checkin?.reflection ?? "",
                                  });
                                  if (!active && opt.status === "done") celebrate("message");
                                }}
                                className={cn(
                                  "rounded-lg border px-2 py-1 text-[0.65rem] font-bold transition",
                                  active
                                    ? opt.active
                                    : "border-white/10 bg-white/[0.02] text-zinc-400 hover:border-violet-400/30 hover:text-zinc-200"
                                )}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </SectionCard>
            )}

            {/* 3. Focus problem */}
            {config.showProblem && focusProblem && (
              <SectionCard icon={<Brain className="size-3.5 text-pink-400" />} title="مشكلة التركيز">
                <button
                  type="button"
                  onClick={() => go("/problems")}
                  className="group flex w-full items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2.5 text-start transition hover:border-violet-400/30 hover:bg-white/[0.04] overflow-hidden"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brain-gradient text-white">
                    <Brain className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1 overflow-hidden">
                    <span className="block text-[0.8rem] font-black text-zinc-100 line-clamp-2 break-words leading-snug">{focusProblem.title}</span>
                    <span className="block truncate text-[0.65rem] text-zinc-500 mt-0.5">
                      {focusProblem.area || "قيد الحل"} — خد خطوة صغيرة النهارده
                    </span>
                  </div>
                  <ArrowLeft className="size-4 shrink-0 text-zinc-500 transition group-hover:text-violet-300" />
                </button>
              </SectionCard>
            )}

            {/* 4. Compass reflection */}
            {config.showReflection && (
              <SectionCard icon={<Compass className="size-3.5 text-violet-400" />} title="ومضة البوصلة">
                <p className="text-[0.72rem] leading-relaxed text-zinc-400">{reflection}</p>
                <button
                  type="button"
                  onClick={() => go("/compass")}
                  className="mt-2 flex items-center gap-1 text-[0.65rem] font-bold text-violet-300 transition hover:text-violet-200"
                >
                  افتح البوصلة
                  <ArrowLeft className="size-3" />
                </button>
              </SectionCard>
            )}
          </div>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
          <Button
            variant="ghost"
            className="gap-1.5 text-zinc-400"
            onClick={() => go("/planner")}
          >
            <Sparkles className="size-4" />
            افتح مخطط الدراسة
          </Button>
          <Button variant="outline" className="gap-1.5" onClick={() => onOpenChange(false)}>
            تمام
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
