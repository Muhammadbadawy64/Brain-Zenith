"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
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
  Flame,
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
import { ARABIC_MONTHS, celebrate } from "@/components/ui-extras";
import { cn } from "@/lib/utils";
import type { CheckinStatus } from "@/lib/types";

const WEEKDAYS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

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
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5">
      <div className="mb-2.5 flex items-center gap-2">
        <span className="grid size-7 place-items-center rounded-lg bg-white/5 text-violet-300">{icon}</span>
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

  const todayLessons = useMemo(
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

  const todayPriorities = useMemo(() => {
    const dayOfWeek = now.getDay();
    const list = (state.priorities ?? []).filter((p) => {
      if (p.archived) return false;
      if (p.frequency === "daily") return true;
      if (p.frequency === "weekdays") return dayOfWeek !== 5; // الجمعة إجازة
      if (p.frequency === "custom_days" && p.targetDays) return p.targetDays.includes(dayOfWeek);
      if (p.frequency === "weekly_count") return true;
      return true;
    });

    return list.sort((a, b) => {
      const aDone = (a.completedDates ?? []).includes(td) ? 1 : 0;
      const bDone = (b.completedDates ?? []).includes(td) ? 1 : 0;
      if (aDone !== bDone) return aDone - bDone;
      const weight = { must: 0, should: 1, could: 2 };
      return (weight[a.level] ?? 1) - (weight[b.level] ?? 1);
    });
  }, [state.priorities, now, td]);

  const totalLessons = todayLessons.length;
  const doneLessons = todayLessons.filter((l) => l.completed).length;
  const pendingGoals = activeGoals.filter((g) => !(g.checkins ?? []).some((c) => c.date === td)).length;
  const donePrioritiesCount = todayPriorities.filter((p) => {
    const target = p.dailyTargetCount || 1;
    const count = p.dailyCompletions?.[td] ?? 0;
    return (p.completedDates ?? []).includes(td) || (target > 1 && count >= target);
  }).length;
  const pendingPrioritiesCount = todayPriorities.length - donePrioritiesCount;

  const allClear =
    (totalLessons > 0 || todayPriorities.length > 0 || activeGoals.length > 0) &&
    doneLessons === totalLessons &&
    pendingPrioritiesCount === 0 &&
    pendingGoals === 0 &&
    !focusProblem;

  const go = (href: string) => {
    onOpenChange(false);
    router.push(href);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] max-w-lg overflow-y-auto thin-scrollbar bg-[#0d0d12]">
        <DialogHeader>
          <div className="flex items-center gap-3">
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
        </DialogHeader>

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
          <div className="flex flex-col gap-3">
            {/* 0. Today's Priorities */}
            {todayPriorities.length > 0 ? (
              <SectionCard
                icon={<ListTodo className="size-3.5 text-amber-400" />}
                title="أولوياتك لليوم"
                count={pendingPrioritiesCount}
              >
                <div className="flex flex-col gap-1.5">
                  {todayPriorities.map((p) => {
                    const isCompleted = (p.completedDates ?? []).includes(td);
                    const target = p.dailyTargetCount || 1;
                    const count = p.dailyCompletions?.[td] ?? (isCompleted ? target : 0);
                    const done = isCompleted || (target > 1 && count >= target);
                    const levelLabel =
                      p.level === "must" ? "🔥 حاسمة" : p.level === "should" ? "⚡ مساندة" : "🌿 مرنة";
                    const levelStyle =
                      p.level === "must"
                        ? "text-amber-300 border-amber-500/30 bg-amber-500/10"
                        : p.level === "should"
                        ? "text-sky-300 border-sky-500/30 bg-sky-500/10"
                        : "text-emerald-300 border-emerald-500/30 bg-emerald-500/10";
                    const timeBlockLabel =
                      p.timeBlock === "morning"
                        ? "☀️ صباحاً"
                        : p.timeBlock === "afternoon"
                        ? "🌤️ ظهراً"
                        : p.timeBlock === "evening"
                        ? "🌙 مساءً"
                        : null;

                    return (
                      <div
                        key={p.id}
                        className={cn(
                          "flex items-center gap-2.5 rounded-xl border border-white/5 bg-white/[0.02] px-2.5 py-2 transition",
                          done && "opacity-60 bg-white/[0.01]"
                        )}
                      >
                        <button
                          type="button"
                          aria-label={done ? "إلغاء الإنجاز" : "علّم كمنجز"}
                          onClick={() => {
                            actions.togglePriorityForDate(p.id, td);
                            if (!done) celebrate("streak");
                          }}
                          className={cn(
                            "grid size-5 shrink-0 place-items-center rounded-md border transition",
                            done
                              ? "border-transparent bg-emerald-500 text-white"
                              : "border-white/25 text-transparent hover:border-amber-400/50"
                          )}
                        >
                          <Check className="size-3.5" />
                        </button>
                        <div className="min-w-0 flex-1">
                          <span
                            className={cn(
                              "block truncate text-[0.78rem] font-bold",
                              done ? "text-zinc-500 line-through" : "text-zinc-100"
                            )}
                          >
                            {p.title}
                          </span>
                          {p.linkedTitle && (
                            <span className="block truncate text-[0.62rem] text-amber-300/80 font-medium">
                              🎯 {p.linkedTitle}
                            </span>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          {target > 1 && (
                            <button
                              type="button"
                              title="تسجيل تكرار"
                              onClick={() => {
                                actions.recordPriorityProgress(p.id, td, 1);
                                if (count + 1 >= target) celebrate("streak");
                              }}
                              className="rounded-md border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[0.65rem] font-bold text-amber-300 hover:bg-amber-500/20 active:scale-95 transition"
                            >
                              {count}/{target} +
                            </button>
                          )}
                          <span className={cn("rounded-md border px-1.5 py-0.5 text-[0.6rem] font-bold", levelStyle)}>
                            {levelLabel}
                          </span>
                          {p.timeEstimateMinutes > 0 && (
                            <span className="flex items-center gap-1 text-[0.6rem] text-zinc-400 font-mono">
                              <Clock className="size-2.5" />
                              <span>{p.timeEstimateMinutes}د</span>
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
                      {donePrioritiesCount} من {todayPriorities.length} أولويات مكتملة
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
            )}

            {/* 1. Today's lessons */}
            {totalLessons > 0 && (
              <SectionCard
                icon={<BookOpen className="size-3.5" />}
                title="دروس اليوم"
                count={totalLessons - doneLessons}
              >
                <div className="flex flex-col gap-1.5">
                  {todayLessons.map((l) => {
                    const course = coursesById.get(l.courseId);
                    return (
                      <div
                        key={l.id}
                        className="flex items-center gap-2.5 rounded-xl border border-white/5 bg-white/[0.02] px-2.5 py-2"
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
                        <span
                          className={cn(
                            "min-w-0 flex-1 truncate text-[0.78rem] font-bold",
                            l.completed ? "text-zinc-500 line-through" : "text-zinc-200"
                          )}
                        >
                          {l.title}
                        </span>
                        {course && (
                          <span className="flex shrink-0 items-center gap-1.5 text-[0.6rem] text-zinc-500">
                            <span className={cn("size-2 rounded-full", COURSE_DOT[course.color] ?? "bg-violet-400")} />
                            <span className="max-w-24 truncate">{course.title}</span>
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </SectionCard>
            )}

            {/* 2. Today's goals */}
            {activeGoals.length > 0 && (
              <SectionCard icon={<Target className="size-3.5" />} title="أهداف اليوم" count={pendingGoals}>
                <div className="flex flex-col gap-1.5">
                  {activeGoals.slice(0, 5).map((g) => {
                    const checkin = (g.checkins ?? []).find((c) => c.date === td);
                    return (
                      <div
                        key={g.id}
                        className="flex flex-wrap items-center gap-2 rounded-xl border border-white/5 bg-white/[0.02] px-2.5 py-2"
                      >
                        <span className="min-w-0 flex-1 truncate text-[0.78rem] font-bold text-zinc-200">
                          {g.title}
                        </span>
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
            {focusProblem && (
              <SectionCard icon={<Brain className="size-3.5" />} title="مشكلة التركيز">
                <button
                  type="button"
                  onClick={() => go("/problems")}
                  className="group flex w-full items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2.5 text-start transition hover:border-violet-400/30 hover:bg-white/[0.04]"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brain-gradient text-white">
                    <Brain className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.8rem] font-black text-zinc-100">{focusProblem.title}</span>
                    <span className="block truncate text-[0.65rem] text-zinc-500">
                      {focusProblem.area || "قيد الحل"} — خد خطوة صغيرة النهارده
                    </span>
                  </span>
                  <ArrowLeft className="size-4 shrink-0 text-zinc-500 transition group-hover:text-violet-300" />
                </button>
              </SectionCard>
            )}

            {/* 4. Compass reflection */}
            <SectionCard icon={<Compass className="size-3.5" />} title="ومضة البوصلة">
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
