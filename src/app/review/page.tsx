"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Trophy,
  AlertTriangle,
  GraduationCap,
  Sparkles,
  CalendarCheck,
  Check,
  Flame,
  Eye,
  FileDown,
  ClipboardCopy,
  Brain,
  Trash2,
  Edit3,
  BookText,
  Target,
  Smile,
  CheckCircle2,
  Calendar,
  Compass,
  Activity,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";
import { useBrain } from "@/components/store";
import { startOfWeek, addDays, today } from "@/lib/db";
import { weeklyReviewStreak } from "@/lib/derive";
import { getPrayerIndex, isFixedScheduleSlot } from "@/lib/actions";
import {
  WeeklyReview,
  WeeklyReviewStatsSummary,
  WeeklyScheduleSlot,
  PriorityLevel,
} from "@/lib/types";
import {
  GlassCard,
  PageHeader,
  GradientButton,
  TagInput,
  SectionLabel,
  celebrate,
  fmtDay,
  fmtDate,
} from "@/components/ui-extras";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/confirm";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const MOOD_OPTIONS: { value: number; emoji: string; label: string; desc: string }[] = [
  { value: 5, emoji: "😄", label: "متحمس ومتحفز", desc: "طاقة عالية وإنجاز مستمر" },
  { value: 4, emoji: "🙂", label: "راضي وماشي كويس", desc: "أسبوع متزن ومطمئن" },
  { value: 3, emoji: "😐", label: "عادي وهادئ", desc: "لا إنجاز خارق ولا إحباط" },
  { value: 2, emoji: "😔", label: "مجهد ومشتت", desc: "احتياج للراحة وإعادة الترتيب" },
  { value: 1, emoji: "😣", label: "تحت ضغط عالي", desc: "مطبات كثيرة وعطلات" },
];

const REASON_LABELS: Record<string, string> = {
  procrastination: "تسويف وتأجيل",
  low_energy: "طاقة منخفضة وإرهاق",
  time_underestimated: "سوء تقدير الوقت",
  emergency: "ظرف طارئ",
  other: "أسباب أخرى",
  unspecified: "غير محدد",
};

export default function WeeklyReviewPage() {
  const { state, actions } = useBrain();
  const [weekOffset, setWeekOffset] = useState(0);
  const currentCalendarWeek = startOfWeek(new Date());
  const week = useMemo(
    () => addDays(currentCalendarWeek, weekOffset * 7),
    [currentCalendarWeek, weekOffset]
  );
  const weekEnd = addDays(week, 6);
  const weekLabel = `${fmtDay(week)} – ${fmtDay(weekEnd)}`;
  const lastWeekKey = addDays(currentCalendarWeek, -7);
  const isLastWeekUnreviewed = useMemo(
    () => !state.weeklyReviews.some((r) => r.weekStart === lastWeekKey),
    [state.weeklyReviews, lastWeekKey]
  );
  const streak = weeklyReviewStreak(state.weeklyReviews);

  const thisWeekReview = useMemo(
    () => state.weeklyReviews.find((r) => r.weekStart === week),
    [state.weeklyReviews, week]
  );
  const weekDone = !!thisWeekReview;

  const previousWeekReview = useMemo(() => {
    return (
      state.weeklyReviews
        .filter((r) => r.weekStart < week)
        .sort((a, b) => b.weekStart.localeCompare(a.weekStart))[0] || null
    );
  }, [state.weeklyReviews, week]);

  const [isEditing, setIsEditing] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [viewPastReview, setViewPastReview] = useState<WeeklyReview | null>(null);
  const [copied, setCopied] = useState(false);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);

  const [logModalOpen, setLogModalOpen] = useState(false);
  const [activeLogTab, setActiveLogTab] = useState<"journals" | "problems" | "goals" | "books" | "tasks">("tasks");

  // Review Form State (User's authentic voice)
  const [wins, setWins] = useState<string[]>(() => thisWeekReview?.wins || state.reviewDraft?.wins || []);
  const [struggles, setStruggles] = useState<string[]>(() => thisWeekReview?.struggles || state.reviewDraft?.struggles || []);
  const [lessons, setLessons] = useState<string[]>(() => thisWeekReview?.lessons || state.reviewDraft?.lessons || []);
  const [selfDiscovery, setSelfDiscovery] = useState<string>(() => thisWeekReview?.selfDiscovery || state.reviewDraft?.self || "");
  const [nextWeekFocus, setNextWeekFocus] = useState<string>(() => thisWeekReview?.nextWeekFocus || state.reviewDraft?.next || "");
  const [mood, setMood] = useState<number | undefined>(() => thisWeekReview?.mood ?? state.reviewDraft?.mood);
  const [aiPerspective, setAiPerspective] = useState<string>(() => thisWeekReview?.aiPerspective || "");

  const [aiSuggestions, setAiSuggestions] = useState<{
    wins: string[];
    struggles: string[];
    lessons: string[];
    selfDiscovery: string;
    focus: string;
  } | null>(null);

  const handleSwitchWeek = (nextOffset: number) => {
    const clampedOffset = Math.min(0, nextOffset);
    const targetWeek = addDays(currentCalendarWeek, clampedOffset * 7);
    const targetReview = state.weeklyReviews.find((r) => r.weekStart === targetWeek);
    setWeekOffset(clampedOffset);
    setIsEditing(false);
    setAiSuggestions(null);
    if (targetReview) {
      setWins(targetReview.wins || []);
      setStruggles(targetReview.struggles || []);
      setLessons(targetReview.lessons || []);
      setSelfDiscovery(targetReview.selfDiscovery || "");
      setNextWeekFocus(targetReview.nextWeekFocus || "");
      setMood(targetReview.mood);
      setAiPerspective(targetReview.aiPerspective || "");
    } else if (clampedOffset === 0 && state.reviewDraft) {
      setWins(state.reviewDraft.wins || []);
      setStruggles(state.reviewDraft.struggles || []);
      setLessons(state.reviewDraft.lessons || []);
      setSelfDiscovery(state.reviewDraft.self || "");
      setNextWeekFocus(state.reviewDraft.next || "");
      setMood(state.reviewDraft.mood);
      setAiPerspective("");
    } else {
      setWins([]);
      setStruggles([]);
      setLessons([]);
      setSelfDiscovery("");
      setNextWeekFocus("");
      setMood(undefined);
      setAiPerspective("");
    }
  };

  const startEditing = () => {
    if (thisWeekReview) {
      setWins(thisWeekReview.wins || []);
      setStruggles(thisWeekReview.struggles || []);
      setLessons(thisWeekReview.lessons || []);
      setSelfDiscovery(thisWeekReview.selfDiscovery || "");
      setNextWeekFocus(thisWeekReview.nextWeekFocus || "");
      setMood(thisWeekReview.mood);
      setAiPerspective(thisWeekReview.aiPerspective || "");
    }
    setIsEditing(true);
  };

  const addToWins = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    if (!wins.includes(clean)) {
      setWins((prev) => [...prev, clean]);
    }
    celebrate("message");
  };

  const addToStruggles = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    if (!struggles.includes(clean)) {
      setStruggles((prev) => [...prev, clean]);
    }
    celebrate("message");
  };

  const addToLessons = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    if (!lessons.includes(clean)) {
      setLessons((prev) => [...prev, clean]);
    }
    celebrate("message");
  };

  const appendToSelfDiscovery = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setSelfDiscovery((prev) => (prev ? `${prev}\n• ${clean}` : `• ${clean}`));
    celebrate("message");
  };

  // Comprehensive Live Weekly Harvest
  const weeklyHarvest = useMemo(() => {
    const weekDaysArr = Array.from({ length: 7 }, (_, i) => addDays(week, i));
    const weekDateSet = new Set(weekDaysArr);

    let totalScheduledSlots = 0;
    let completedSlots = 0;
    const completedLessons: string[] = [];
    const completedPassionTasks: string[] = [];
    const completedOtherTasks: string[] = [];

    const overdueTasks: Array<{
      id: string;
      title: string;
      date: string;
      reason: string;
      reasonLabel: string;
      note?: string;
    }> = [];

    const reasonCounts: Record<string, number> = {
      procrastination: 0,
      low_energy: 0,
      time_underestimated: 0,
      emergency: 0,
      other: 0,
      unspecified: 0,
    };

    const allSchedules = state.weeklySchedules || {};
    Object.values(allSchedules).forEach((wk) => {
      if (!wk.slots) return;
      Object.entries(wk.slots).forEach(([dateStr, hourSlots]) => {
        if (!weekDateSet.has(dateStr)) return;

        Object.values(hourSlots).forEach((slotVal) => {
          const arr: WeeklyScheduleSlot[] = Array.isArray(slotVal)
            ? (slotVal as WeeklyScheduleSlot[])
            : slotVal
            ? [slotVal as WeeklyScheduleSlot]
            : [];
          arr.forEach((s: WeeklyScheduleSlot) => {
            const isFixed = isFixedScheduleSlot(s);
            if (isFixed) return;

            totalScheduledSlots++;
            if (s.completed) {
              completedSlots++;
              if (s.linkedId || s.type === "study") {
                completedLessons.push(s.title);
              } else if (s.type === "passion") {
                completedPassionTasks.push(s.title);
              } else {
                completedOtherTasks.push(s.title);
              }
            } else {
              const reasonKey = s.missedReason || (s.dropped ? "other" : "unspecified");
              reasonCounts[reasonKey] = (reasonCounts[reasonKey] || 0) + 1;
              overdueTasks.push({
                id: s.id,
                title: s.title,
                date: dateStr,
                reason: reasonKey,
                reasonLabel: REASON_LABELS[reasonKey] || reasonKey,
                note: s.missedNote,
              });
            }
          });
        });
      });
    });

    // Daily Priorities consistency
    const priorityStats: Array<{
      id: string;
      title: string;
      level: PriorityLevel;
      daysCompleted: number;
      percentage: number;
    }> = [];

    (state.priorities || []).forEach((p) => {
      if (p.archived) return;
      const pTitle = (p.title || "").toLowerCase();
      const isPrayerOrSpiritual =
        pTitle.includes("ربنا") ||
        pTitle.includes("الله") ||
        pTitle.includes("صلاة") ||
        pTitle.includes("صلوات") ||
        pTitle.includes("دين") ||
        pTitle.includes("عبادة") ||
        p.dailyTargetCount === 5 ||
        (p.goals || []).some((g) => {
          const gt = (g.title || "").toLowerCase();
          return (
            gt.includes("صلاة") ||
            gt.includes("صلوات") ||
            gt.includes("ربنا") ||
            gt.includes("الله") ||
            gt.includes("عبادة") ||
            g.dailyTargetCount === 5
          );
        });

      // Gather all unique active dates in this week
      const activeDays = new Set<string>();

      weekDaysArr.forEach((dateStr) => {
        // 1. Direct priority completedDates
        if ((p.completedDates || []).includes(dateStr)) {
          activeDays.add(dateStr);
        }
        // 2. Direct priority dailyCompletions > 0
        if ((p.dailyCompletions?.[dateStr] || 0) > 0) {
          activeDays.add(dateStr);
        }
        // 3. Goal completedDates or dailyCompletions > 0
        (p.goals || []).forEach((g) => {
          if ((g.completedDates || []).includes(dateStr)) {
            activeDays.add(dateStr);
          }
          if ((g.dailyCompletions?.[dateStr] || 0) > 0) {
            activeDays.add(dateStr);
          }
        });
        // 4. If prayer / spiritual priority, also check schedule slots for prayer activity on this day
        if (isPrayerOrSpiritual) {
          Object.values(allSchedules).forEach((wk) => {
            const daySlots = wk.slots?.[dateStr];
            if (!daySlots) return;
            Object.values(daySlots).forEach((slotVal) => {
              const arr: WeeklyScheduleSlot[] = Array.isArray(slotVal)
                ? (slotVal as WeeklyScheduleSlot[])
                : slotVal
                ? [slotVal as WeeklyScheduleSlot]
                : [];
              arr.forEach((s) => {
                if (s.completed && (s.type === "prayer" || getPrayerIndex(s.title) !== null)) {
                  activeDays.add(dateStr);
                }
              });
            });
          });
        }
      });

      const daysCompleted = activeDays.size;
      if (daysCompleted > 0) {
        priorityStats.push({
          id: p.id,
          title: p.title,
          level: p.level,
          daysCompleted,
          percentage: Math.round((daysCompleted / 7) * 100),
        });
      }
    });

    priorityStats.sort((a, b) => b.daysCompleted - a.daysCompleted);

    const completionRate = totalScheduledSlots > 0 ? Math.round((completedSlots / totalScheduledSlots) * 100) : 0;

    return {
      totalScheduledSlots,
      completedSlots,
      completionRate,
      completedLessons: [...new Set(completedLessons)],
      completedPassionTasks: [...new Set(completedPassionTasks)],
      completedOtherTasks: [...new Set(completedOtherTasks)],
      overdueTasks,
      reasonCounts,
      priorityStats,
    };
  }, [state.weeklySchedules, state.priorities, week]);

  // Aggregate secondary live activity from the user's brain for this week
  const activityData = useMemo(() => {
    const td = today();
    const inRange = (iso?: string) => !!iso && iso.slice(0, 10) >= week && iso.slice(0, 10) <= td;

    const solved = state.problems.filter((p) => p.status === "solved" && inRange(p.solvedAt));
    const activeProbs = state.problems.filter((p) => p.status === "active" || p.status === "solving");
    const journals = (state.journal || [])
      .filter((j) => j.date >= week && j.date <= weekEnd && j.content.trim())
      .sort((a, b) => b.date.localeCompare(a.date));
    const published = state.contentItems.filter((c) => c.status === "published" && inRange(c.publishedAt));
    const finishedBooks = (state.books ?? []).filter((b) => inRange(b.finishedAt));

    const doneGoals: string[] = [];
    for (const g of state.goals) {
      for (const c of g.checkins) {
        if (c.date >= week && c.date <= weekEnd && c.status === "done") {
          doneGoals.push(g.title);
        }
      }
    }

    return {
      solvedList: solved,
      activeList: activeProbs,
      journalList: journals,
      publishedList: published,
      readBooksList: finishedBooks,
      solvedProblems: solved.map((p) => p.title),
      activeProblems: activeProbs.map((p) => p.title),
      journalSnippets: journals.map((j) => `${j.date}: ${j.content.slice(0, 300)}`),
      publishedContent: published.map((c) => c.title),
      readBooks: finishedBooks.map((b) => b.title),
      completedGoals: [...new Set(doneGoals)],
      totalActivityCount:
        solved.length +
        activeProbs.length +
        journals.length +
        published.length +
        finishedBooks.length +
        doneGoals.length +
        weeklyHarvest.completedSlots,
    };
  }, [state, week, weekEnd, weeklyHarvest.completedSlots]);

  // AI Strategic Advisor Perspective Call
  const generateWithAi = async () => {
    setIsGeneratingAi(true);
    try {
      const res = await fetch("/api/ai/weekly-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          weekLabel,
          completedScheduleTasks: [
            ...weeklyHarvest.completedLessons.map((l) => `درس: ${l}`),
            ...weeklyHarvest.completedPassionTasks.map((p) => `شغف: ${p}`),
            ...weeklyHarvest.completedOtherTasks.slice(0, 5),
          ],
          scheduleCompletionRate: `${weeklyHarvest.completedSlots} من ${weeklyHarvest.totalScheduledSlots} مهمة (${weeklyHarvest.completionRate}%)`,
          topPriorities: weeklyHarvest.priorityStats.map((p) => `${p.title} (${p.daysCompleted} من 7 أيام)`),
          overdueTasks: weeklyHarvest.overdueTasks.map((t) => ({
            title: t.title,
            reason: t.reasonLabel,
            note: t.note,
          })),
          journalSnippets: activityData.journalSnippets,
          solvedProblems: activityData.solvedProblems,
          activeProblems: activityData.activeProblems,
          completedGoals: activityData.completedGoals,
          publishedContent: activityData.publishedContent,
          readBooks: activityData.readBooks,
        }),
      });

      const data = await res.json();
      if (data.coachPerspective) setAiPerspective(data.coachPerspective);
      if (data.suggestedFocus && !nextWeekFocus) setNextWeekFocus(data.suggestedFocus);
      if (data.moodScore && !mood) setMood(data.moodScore);

      setAiSuggestions({
        wins: Array.isArray(data.suggestedWins) ? data.suggestedWins : [],
        struggles: Array.isArray(data.suggestedStruggles) ? data.suggestedStruggles : [],
        lessons: Array.isArray(data.suggestedLessons) ? data.suggestedLessons : [],
        selfDiscovery: data.suggestedSelfDiscovery || "",
        focus: data.suggestedFocus || "",
      });

      celebrate("solve");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "حدث خطأ غير معروف";
      alert("حدث خطأ أثناء الاتصال بالمستشار الذكي: " + msg);
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleSave = () => {
    const statsSummary: WeeklyReviewStatsSummary = {
      completedSlotsCount: weeklyHarvest.completedSlots,
      totalSlotsCount: weeklyHarvest.totalScheduledSlots,
      completedLessonsCount: weeklyHarvest.completedLessons.length,
      completedLessonsTitles: weeklyHarvest.completedLessons,
      topPriorities: weeklyHarvest.priorityStats.slice(0, 4).map((p) => ({
        title: p.title,
        daysCompleted: p.daysCompleted,
      })),
      overdueTasksCount: weeklyHarvest.overdueTasks.length,
      overdueReasonsBreakdown: weeklyHarvest.reasonCounts,
      overdueTasksDetails: weeklyHarvest.overdueTasks.map((t) => ({
        title: t.title,
        reason: t.reasonLabel,
        note: t.note,
        date: t.date,
      })),
    };

    actions.addWeeklyReview({
      weekStart: week,
      wins,
      struggles,
      lessons,
      selfDiscovery,
      nextWeekFocus: nextWeekFocus.trim(),
      mood,
      statsSummary,
      aiPerspective: aiPerspective || undefined,
    });
    setIsEditing(false);
    celebrate("solve");
  };

  const confirmDelete = () => {
    if (!deleteTargetId) return;
    actions.deleteWeeklyReview(deleteTargetId);
    setDeleteTargetId(null);
    celebrate("message");
  };

  // Generate clean Markdown report for copying/exporting
  const reportText = useMemo(() => {
    const r = thisWeekReview || {
      wins,
      struggles,
      lessons,
      selfDiscovery,
      nextWeekFocus,
      mood,
      aiPerspective,
    };
    const moodObj = r.mood ? MOOD_OPTIONS.find((m) => m.value === r.mood) : null;
    const L: string[] = [
      `# مراجعة أسبوع: ${weekLabel}`,
      moodObj ? `المزاج العام: ${moodObj.emoji} ${moodObj.label}` : "",
      `حصاد الجدول: ${weeklyHarvest.completedSlots} من ${weeklyHarvest.totalScheduledSlots} مهمة (${weeklyHarvest.completionRate}%)`,
      "",
    ];
    if (r.aiPerspective) L.push(`> 🤖 رأي وتقييم المستشار الذكي:\n> ${r.aiPerspective}`, "");
    if (r.wins?.length) L.push("## 🏆 الانتصارات والإنجازات الشخصية", ...r.wins.map((w) => `- ${w}`), "");
    if (r.struggles?.length) L.push("## ⚡ المطبات والتحديات", ...r.struggles.map((s) => `- ${s}`), "");
    if (r.lessons?.length) L.push("## 💎 الدروس المستفادة", ...r.lessons.map((l) => `- ${l}`), "");
    if (r.selfDiscovery) L.push("## 💡 اكتشاف عن نفسي", r.selfDiscovery, "");
    if (r.nextWeekFocus) L.push("## 🎯 بوصلة الأسبوع القادم", r.nextWeekFocus, "");
    return L.filter(Boolean).join("\n");
  }, [thisWeekReview, wins, struggles, lessons, selfDiscovery, nextWeekFocus, mood, weekLabel, aiPerspective, weeklyHarvest]);

  const copyReport = async () => {
    try {
      await navigator.clipboard.writeText(reportText);
      setCopied(true);
      celebrate("message");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  const downloadReport = () => {
    const blob = new Blob([reportText], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `brainzenith-review-${week}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Past reviews sorted descending
  const pastReviews = useMemo(() => {
    return [...state.weeklyReviews].sort((a, b) => b.weekStart.localeCompare(a.weekStart));
  }, [state.weeklyReviews]);

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      {/* Main Page Header */}
      <PageHeader
        icon={<CalendarCheck className="size-6 text-fuchsia-400" />}
        title="المراجعة الأسبوعية (Weekly Ritual)"
        subtitle="وقفتك الاستراتيجية كل أسبوع — بتجمع حصادك، بتفرز دروسك، وبتحدد بوصلة واحدة محكمة للأسبوع الجديد عشان متتشتتش."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {streak > 0 && (
              <Badge variant="outline" className="gap-1 border-amber-500/30 bg-amber-500/10 text-amber-300">
                <Flame className="size-3.5" />
                <span className="font-feature-latin font-bold">{streak}</span>
                <span>أسابيع متتالية</span>
              </Badge>
            )}
            <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] p-1">
              <button
                type="button"
                onClick={() => handleSwitchWeek(weekOffset - 1)}
                title="الأسبوع السابق"
                className="grid size-7 place-items-center rounded-lg text-zinc-300 hover:bg-white/10 hover:text-white transition cursor-pointer"
              >
                <ChevronRight className="size-4" />
              </button>
              <span className="px-2 text-xs font-bold text-zinc-200 whitespace-nowrap">
                {weekLabel}
              </span>
              <button
                type="button"
                disabled={weekOffset >= 0}
                onClick={() => handleSwitchWeek(weekOffset + 1)}
                title="الأسبوع التالي"
                className="grid size-7 place-items-center rounded-lg text-zinc-300 hover:bg-white/10 hover:text-white transition disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
              >
                <ChevronLeft className="size-4" />
              </button>
            </div>
            {weekOffset < 0 && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => handleSwitchWeek(0)}
                className="h-8 text-xs border-fuchsia-500/30 bg-fuchsia-500/10 text-fuchsia-200 hover:bg-fuchsia-500/20"
              >
                الأسبوع الحالي
              </Button>
            )}
          </div>
        }
      />

      {/* Alert Banner when Last Week is Unreviewed (especially on Saturday!) */}
      {weekOffset === 0 && isLastWeekUnreviewed && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-950/20 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs">
            <Calendar className="size-4 text-amber-400 shrink-0" />
            <span className="text-amber-100 font-bold">
              مراجعة الأسبوع الماضي ({fmtDay(lastWeekKey)} – {fmtDay(addDays(lastWeekKey, 6))}) لم تُسجّل بعد!
            </span>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => handleSwitchWeek(-1)}
            className="h-8 text-xs font-bold bg-amber-500 hover:bg-amber-400 text-black shrink-0"
          >
            فتح ومراجعة الأسبوع الماضي
          </Button>
        </div>
      )}

      {/* Closing the Loop: Previous Week's Compass Reminder */}
      {previousWeekReview?.nextWeekFocus && (
        <div className="rounded-2xl border border-fuchsia-500/30 bg-fuchsia-950/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md shadow-fuchsia-950/30">
          <div className="flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-fuchsia-500/20 text-fuchsia-300">
              <Compass className="size-5" />
            </span>
            <div>
              <span className="text-[0.62rem] font-bold text-fuchsia-300/80 uppercase">
                إغلاق دائرة الأسبوع السابق ({fmtDay(previousWeekReview.weekStart)})
              </span>
              <div className="text-sm font-black text-white">بوصلتك التي حددتها في مراجعة الأسبوع الماضي:</div>
              <p className="text-xs text-fuchsia-200 mt-0.5 font-bold">&quot;{previousWeekReview.nextWeekFocus}&quot;</p>
            </div>
          </div>
          <Badge variant="outline" className="self-start sm:self-auto border-fuchsia-400/30 bg-fuchsia-500/15 text-fuchsia-200 text-xs">
            بوصلة الأسبوع السابق 🎯
          </Badge>
        </div>
      )}

      {/* 1. Live Weekly Automatic Harvest Dashboard */}
      <GlassCard className="flex flex-col gap-3.5 p-4 border-violet-500/25 bg-violet-950/15">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 pb-2.5">
          <div className="flex items-center gap-2">
            <Activity className="size-4 text-violet-400" />
            <span className="text-xs font-black text-zinc-100">حصاد الأسبوع الحي (مسجل تلقائياً في مراجعتك):</span>
          </div>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setActiveLogTab("tasks");
              setLogModalOpen(true);
            }}
            className="h-7 text-xs font-bold text-violet-300 hover:bg-violet-500/15 gap-1.5"
          >
            <BookText className="size-3.5" />
            <span>عرض السجل المفصل ({activityData.totalActivityCount})</span>
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Pillar 1: Schedule Tasks */}
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/20 p-3 flex flex-col justify-between gap-2">
            <div>
              <div className="flex items-center justify-between text-xs text-emerald-300 font-bold mb-1">
                <span>🎯 مهام ودروس الجدول</span>
                <span className="font-mono">{weeklyHarvest.completionRate}%</span>
              </div>
              <div className="text-lg font-black text-white font-mono">
                {weeklyHarvest.completedSlots} من {weeklyHarvest.totalScheduledSlots}
              </div>
              <span className="text-[0.62rem] text-zinc-400 block mt-0.5">
                {weeklyHarvest.completedLessons.length > 0
                  ? `أتممت ${weeklyHarvest.completedLessons.length} دروس كورس بنجاح`
                  : "مهام مجدولة قابلة للإنجاز"}
              </span>
            </div>

            {weeklyHarvest.completedLessons.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-1 border-t border-white/5">
                {weeklyHarvest.completedLessons.slice(0, 2).map((lessonTitle) => (
                  <button
                    key={lessonTitle}
                    type="button"
                    onClick={() => addToWins(`إتمام درس: ${lessonTitle}`)}
                    className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[0.6rem] font-bold text-emerald-200 hover:bg-emerald-500/20 transition truncate max-w-full"
                    title={`انقر للإضافة إلى الانتصارات الشخصية`}
                  >
                    <span>+ {lessonTitle}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Pillar 2: Priorities Consistency */}
          <div className="rounded-xl border border-amber-500/20 bg-amber-950/20 p-3 flex flex-col justify-between gap-2">
            <div>
              <div className="flex items-center justify-between text-xs text-amber-300 font-bold mb-1">
                <span>🔥 ثبات الأولويات اليومية</span>
                <span className="font-mono">{weeklyHarvest.priorityStats.length} أولويات</span>
              </div>
              <div className="text-lg font-black text-white font-mono">
                {weeklyHarvest.priorityStats[0]
                  ? `${weeklyHarvest.priorityStats[0].daysCompleted} من 7 أيام`
                  : "0 أيام"}
              </div>
              <span className="text-[0.62rem] text-zinc-400 block mt-0.5 truncate">
                {weeklyHarvest.priorityStats[0]
                  ? `أعلى استمرارية: ${weeklyHarvest.priorityStats[0].title}`
                  : "لم تسجل أولويات بعد"}
              </span>
            </div>

            {weeklyHarvest.priorityStats.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-1 border-t border-white/5">
                {weeklyHarvest.priorityStats.slice(0, 2).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => addToWins(`التزام أولوية (${p.title}) لـ ${p.daysCompleted} أيام`)}
                    className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[0.6rem] font-bold text-amber-200 hover:bg-amber-500/20 transition truncate max-w-full"
                    title="انقر للإضافة إلى الانتصارات الشخصية"
                  >
                    <span>+ {p.title} ({p.daysCompleted}أيام)</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Pillar 3: Overdue & Struggles Radar */}
          <div className="rounded-xl border border-rose-500/20 bg-rose-950/20 p-3 flex flex-col justify-between gap-2">
            <div>
              <div className="flex items-center justify-between text-xs text-rose-300 font-bold mb-1">
                <span>🔍 رادار المهام المتعثرة</span>
                <span className="font-mono">{weeklyHarvest.overdueTasks.length} مهمة</span>
              </div>
              <div className="text-lg font-black text-white font-mono">
                {weeklyHarvest.overdueTasks.length} تعثرت / سقطت
              </div>
              <span className="text-[0.62rem] text-zinc-400 block mt-0.5">
                {weeklyHarvest.reasonCounts.procrastination > 0
                  ? `بينها ${weeklyHarvest.reasonCounts.procrastination} بتسويف، و ${weeklyHarvest.reasonCounts.low_energy} بإرهاق`
                  : "فرصة لفهم أسباب السقوط وضبط الأسبوع القادم"}
              </span>
            </div>

            {weeklyHarvest.overdueTasks.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-1 border-t border-white/5">
                {weeklyHarvest.overdueTasks.slice(0, 2).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => addToStruggles(`تعثر في (${t.title}) بسبب: ${t.reasonLabel}`)}
                    className="inline-flex items-center gap-1 rounded-md border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[0.6rem] font-bold text-rose-200 hover:bg-rose-500/20 transition truncate max-w-full"
                    title="انقر للإضافة إلى التحديات والمطبات"
                  >
                    <span>+ {t.title} ({t.reasonLabel})</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </GlassCard>

      {/* Case 1: Completed Review Showcase */}
      {weekDone && !isEditing ? (
        <GlassCard className="flex flex-col gap-5 p-6 border-emerald-500/30 bg-emerald-500/[0.02]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 pb-4">
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-2xl bg-emerald-500/15 text-emerald-300 shadow-sm">
                <CheckCircle2 className="size-6" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-black text-white">مراجعة هذا الأسبوع مكتملة وموثقة ✓</h2>
                  {thisWeekReview.mood && (
                    <span className="text-lg" title={MOOD_OPTIONS.find((m) => m.value === thisWeekReview.mood)?.label}>
                      {MOOD_OPTIONS.find((m) => m.value === thisWeekReview.mood)?.emoji}
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-400 mt-0.5">
                  حفظت بتاريخ {fmtDate(thisWeekReview.createdAt)} · وثقت حصادك الاستراتيجي بنجاح.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={copyReport}
                className="gap-1.5 border-white/10 text-xs"
              >
                {copied ? <Check className="size-3.5 text-emerald-400" /> : <ClipboardCopy className="size-3.5" />}
                <span>{copied ? "تم النسخ!" : "نسخ المراجعة"}</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={downloadReport}
                className="gap-1.5 border-white/10 text-xs"
              >
                <FileDown className="size-3.5" />
                <span>تصدير MD</span>
              </Button>
              <Button
                size="sm"
                onClick={startEditing}
                className="gap-1.5 bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-xs font-bold"
              >
                <Edit3 className="size-3.5" />
                <span>تعديل المراجعة</span>
              </Button>
            </div>
          </div>

          {/* AI Coach Perspective Showcase if saved */}
          {thisWeekReview.aiPerspective && (
            <div className="rounded-xl border border-purple-500/30 bg-purple-950/20 p-4 space-y-1">
              <span className="text-xs font-black text-purple-300 flex items-center gap-1.5">
                <Brain className="size-4 text-purple-400" />
                <span>🤖 رأي وتقييم المستشار الذكي للأسبوع:</span>
              </span>
              <p className="text-xs text-zinc-200 leading-relaxed font-sans pt-1">
                {thisWeekReview.aiPerspective}
              </p>
            </div>
          )}

          {/* Highlighted Compass */}
          {thisWeekReview.nextWeekFocus && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-fuchsia-500/40 bg-gradient-to-r from-fuchsia-500/15 via-violet-500/10 to-transparent p-4">
              <div className="flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brain-gradient text-white shadow-md">
                  <Target className="size-5" />
                </span>
                <div>
                  <span className="text-[0.65rem] font-bold text-fuchsia-300 uppercase tracking-wider">
                    بوصلة الأسبوع القادم (The One Thing)
                  </span>
                  <div className="text-base font-black text-white">
                    {thisWeekReview.nextWeekFocus}
                  </div>
                </div>
              </div>
              <Badge className="self-start sm:self-auto bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/40 text-xs font-bold">
                منورة في المركز 🎯
              </Badge>
            </div>
          )}

          {/* Review Details Grid */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Wins */}
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
              <div className="mb-2 flex items-center justify-between text-sm font-black text-emerald-300">
                <div className="flex items-center gap-2">
                  <Trophy className="size-4" />
                  <span>الانتصارات الشخصية ({thisWeekReview.wins.length})</span>
                </div>
                <span className="text-[0.62rem] font-normal text-emerald-400/80">✍️ بقلمك</span>
              </div>
              {thisWeekReview.wins.length === 0 ? (
                <p className="text-xs text-zinc-500">لم تسجل انتصارات إضافية (تم توثيق إنجازات الجدول بالأعلى تلقائياً).</p>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {thisWeekReview.wins.map((w, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs leading-relaxed text-zinc-200">
                      <span className="text-emerald-400">✓</span>
                      <span>{w}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Struggles */}
            <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
              <div className="mb-2 flex items-center justify-between text-sm font-black text-amber-300">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="size-4" />
                  <span>المطبات والتحديات ({thisWeekReview.struggles.length})</span>
                </div>
                <span className="text-[0.62rem] font-normal text-amber-400/80">✍️ بقلمك</span>
              </div>
              {thisWeekReview.struggles.length === 0 ? (
                <p className="text-xs text-zinc-500">أسبوع سلس بدون مطبات بارزة.</p>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {thisWeekReview.struggles.map((s, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs leading-relaxed text-zinc-300">
                      <span className="text-amber-400">•</span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Lessons */}
            <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-4">
              <div className="mb-2 flex items-center justify-between text-sm font-black text-cyan-300">
                <div className="flex items-center gap-2">
                  <GraduationCap className="size-4" />
                  <span>الدروس والحكم المستفادة ({thisWeekReview.lessons.length})</span>
                </div>
                <span className="text-[0.62rem] font-normal text-cyan-400/80">✍️ بقلمك</span>
              </div>
              {thisWeekReview.lessons.length === 0 ? (
                <p className="text-xs text-zinc-500">لا توجد دروس مدونة.</p>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {thisWeekReview.lessons.map((l, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs leading-relaxed text-zinc-200">
                      <span className="text-cyan-400">💎</span>
                      <span>{l}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Self Discovery */}
            <div className="rounded-xl border border-violet-500/20 bg-violet-500/5 p-4">
              <div className="mb-2 flex items-center justify-between text-sm font-black text-violet-300">
                <div className="flex items-center gap-2">
                  <Sparkles className="size-4" />
                  <span>اكتشاف عن نفسك</span>
                </div>
                <span className="text-[0.62rem] font-normal text-violet-400/80">✍️ بقلمك</span>
              </div>
              {thisWeekReview.selfDiscovery ? (
                <p className="text-xs leading-relaxed text-zinc-200">
                  💡 {thisWeekReview.selfDiscovery}
                </p>
              ) : (
                <p className="text-xs text-zinc-500">لم يدون اكتشاف ذاتي.</p>
              )}
            </div>
          </div>
        </GlassCard>
      ) : (
        /* Case 2: Unified Review Editor */
        <div className="flex flex-col gap-5">
          {/* AI Advisor Perspective Card */}
          <GlassCard className="relative overflow-hidden border-purple-500/30 bg-gradient-to-r from-purple-500/10 via-violet-500/10 to-transparent p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brain-gradient text-white shadow-lg">
                  <Brain className="size-5" />
                </span>
                <div>
                  <div className="text-sm font-black text-white">
                    استشارة المستشار الذكي للأسبوع 🤖
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-300 leading-relaxed max-w-lg">
                    يحلل أرقام أسبوعك، المهام المنجزة، والأسباب الموثقة لتعثر المهام ليقدم لك
                    تقييماً محايداً ونصائح استراتيجية كمرآة، بدون أن يكتب نيابة عنك.
                  </p>
                </div>
              </div>

              <GradientButton
                onClick={generateWithAi}
                disabled={isGeneratingAi}
                className="gap-2 shrink-0 shadow-lg font-bold"
              >
                {isGeneratingAi ? (
                  <div className="size-4 animate-spin rounded-full border-2 border-white/20 border-t-white" />
                ) : (
                  <Sparkles className="size-4 text-white" />
                )}
                <span>{isGeneratingAi ? "جاري قراءة وتحليل الأسبوع..." : "💡 استشارة المستشار الذكي"}</span>
              </GradientButton>
            </div>

            {aiPerspective && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 rounded-xl border border-purple-500/30 bg-purple-950/30 p-3.5 text-xs leading-relaxed text-zinc-200 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-purple-300 flex items-center gap-1.5">
                    <Brain className="size-3.5 text-purple-400" />
                    <span>🤖 رأي وتقييم المستشار الذكي:</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setAiPerspective("")}
                    className="text-[0.62rem] text-zinc-400 hover:text-white"
                  >
                    إغلاق
                  </button>
                </div>
                <p className="text-zinc-200">{aiPerspective}</p>

                {aiSuggestions && (
                  <div className="pt-2 border-t border-white/5 flex flex-wrap gap-2 text-[0.65rem]">
                    {aiSuggestions.focus && (
                      <button
                        type="button"
                        onClick={() => setNextWeekFocus(aiSuggestions.focus)}
                        className="rounded-md border border-fuchsia-500/30 bg-fuchsia-500/10 px-2 py-0.5 font-bold text-fuchsia-200 hover:bg-fuchsia-500/20"
                      >
                        🎯 اعتماد مقترح البوصلة: &quot;{aiSuggestions.focus}&quot;
                      </button>
                    )}
                    {aiSuggestions.lessons.length > 0 && (
                      <button
                        type="button"
                        onClick={() => addToLessons(aiSuggestions.lessons[0])}
                        className="rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 font-bold text-cyan-200 hover:bg-cyan-500/20"
                      >
                        💎 اقتباس الدرس: &quot;{aiSuggestions.lessons[0]}&quot;
                      </button>
                    )}
                  </div>
                )}
              </motion.div>
            )}
          </GlassCard>

          {/* Section 1: Mood */}
          <GlassCard className="flex flex-col gap-3 p-5">
            <SectionLabel className="text-zinc-200">
              <Smile className="size-4 text-amber-400" />
              <span>كيف تقيّم طاقتك ومزاجك العام هذا الأسبوع؟</span>
            </SectionLabel>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {MOOD_OPTIONS.map((m) => {
                const isSelected = mood === m.value;
                return (
                  <button
                    key={m.value}
                    type="button"
                    onClick={() => setMood(m.value)}
                    className={cn(
                      "flex flex-col items-center gap-1 rounded-2xl border p-3 text-center transition cursor-pointer",
                      isSelected
                        ? "border-amber-400 bg-amber-500/20 text-white ring-2 ring-amber-400/40 shadow-lg"
                        : "border-white/10 bg-white/[0.02] text-zinc-400 hover:border-white/20 hover:bg-white/[0.05]"
                    )}
                  >
                    <span className="text-2xl">{m.emoji}</span>
                    <span className="text-xs font-bold text-zinc-200">{m.label}</span>
                    <span className="text-[0.62rem] text-zinc-500 line-clamp-1">{m.desc}</span>
                  </button>
                );
              })}
            </div>
          </GlassCard>

          {/* Section 2: Harvest (Wins & Struggles) */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Wins */}
            <GlassCard className="flex flex-col gap-3 p-5 border-emerald-500/20">
              <div className="flex items-center justify-between">
                <SectionLabel className="text-emerald-300">
                  <Trophy className="size-4" />
                  <span>الانتصارات الشخصية (Wins)</span>
                </SectionLabel>
                <span className="text-[0.62rem] text-emerald-400/80 font-mono">✍️ بقلمك</span>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                مهام الجدول ودروسك مسجلة تلقائياً بالأعلى. هنا مساحتك لتدوين أي انتصار معنوي أو شخصي:
              </p>

              {/* Quick Add Buttons from harvest */}
              <div className="flex flex-wrap gap-1.5">
                {weeklyHarvest.completedLessons.slice(0, 3).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => addToWins(`درس: ${l}`)}
                    className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[0.62rem] font-bold text-emerald-300 hover:bg-emerald-500/20 transition"
                  >
                    <span>+ درس: {l}</span>
                  </button>
                ))}
                {activityData.solvedProblems.slice(0, 2).map((prob) => (
                  <button
                    key={prob}
                    type="button"
                    onClick={() => addToWins(`حل مشكلة: ${prob}`)}
                    className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[0.62rem] font-bold text-emerald-300 hover:bg-emerald-500/20 transition"
                  >
                    <span>+ حليت: {prob}</span>
                  </button>
                ))}
              </div>

              <TagInput
                value={wins}
                onChange={setWins}
                placeholder="اكتب انتصار ثم اضغط Enter..."
              />
            </GlassCard>

            {/* Struggles */}
            <GlassCard className="flex flex-col gap-3 p-5 border-amber-500/20">
              <div className="flex items-center justify-between">
                <SectionLabel className="text-amber-300">
                  <AlertTriangle className="size-4" />
                  <span>المطبات والتحديات (Struggles)</span>
                </SectionLabel>
                <span className="text-[0.62rem] text-amber-400/80 font-mono">✍️ بقلمك</span>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                إيه اللي عرقلك أو أخد من طاقتك؟ انقر لإضافة أسباب التعثر المسجلة في الجدول:
              </p>

              {/* Quick Add Buttons from Overdue Radar */}
              <div className="flex flex-wrap gap-1.5">
                {weeklyHarvest.overdueTasks.slice(0, 3).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => addToStruggles(`تعثرت في (${t.title}) بسبب: ${t.reasonLabel}`)}
                    className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[0.62rem] font-bold text-amber-300 hover:bg-amber-500/20 transition truncate max-w-full"
                  >
                    <span>+ {t.title} ({t.reasonLabel})</span>
                  </button>
                ))}
              </div>

              <TagInput
                value={struggles}
                onChange={setStruggles}
                placeholder="اكتب مطب ثم اضغط Enter..."
              />
            </GlassCard>
          </div>

          {/* Section 3: Lessons & Self-Discovery */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Lessons */}
            <GlassCard className="flex flex-col gap-3 p-5 border-cyan-500/20">
              <div className="flex items-center justify-between">
                <SectionLabel className="text-cyan-300">
                  <GraduationCap className="size-4" />
                  <span>الدروس والحكم المستفادة (Lessons)</span>
                </SectionLabel>
                <span className="text-[0.62rem] text-cyan-400/80 font-mono">✍️ بقلمك</span>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                الدرس اللي اتعلمته من أخطاء أو نجاحات الأسبوع بيفضل في رصيدك ومش هيضيع منك:
              </p>

              {aiSuggestions?.lessons && aiSuggestions.lessons.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {aiSuggestions.lessons.map((lsn, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => addToLessons(lsn)}
                      className="inline-flex items-center gap-1 rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[0.6rem] font-bold text-cyan-200 hover:bg-cyan-500/20 transition text-right"
                    >
                      <span>💡 {lsn}</span>
                    </button>
                  ))}
                </div>
              )}

              <TagInput
                value={lessons}
                onChange={setLessons}
                placeholder="اكتب درس ثم اضغط Enter..."
              />
            </GlassCard>

            {/* Self Discovery */}
            <GlassCard className="flex flex-col gap-3 p-5 border-violet-500/20">
              <div className="flex items-center justify-between">
                <SectionLabel className="text-violet-300">
                  <Sparkles className="size-4" />
                  <span>اكتشاف عن نفسك (Self-Discovery)</span>
                </SectionLabel>
                <span className="text-[0.62rem] text-violet-400/80 font-mono">✍️ بقلمك</span>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                اكتشفت إيه عن طاقتك، تركيزك، أو أسلوب تفكيرك بعد الشغل أو في الصباح؟
              </p>
              <Textarea
                rows={3}
                value={selfDiscovery}
                onChange={(e) => setSelfDiscovery(e.target.value)}
                placeholder="مثلاً: بكون في قمة طاقتي في الصباح، أو رجوعي من الشغل تعبان بيتطلب تفعيل وضع الحد الأدنى بدلاً من وضع مهام صعبة..."
                className="text-xs leading-relaxed"
              />
            </GlassCard>
          </div>

          {/* Section 4: Next Week's One Thing Focus */}
          <GlassCard className="flex flex-col gap-3 p-5 border-fuchsia-500/30 bg-fuchsia-500/[0.02]">
            <SectionLabel className="text-fuchsia-300">
              <Target className="size-4" />
              <span>بوصلة الأسبوع الجديد (The One Thing) 🎯</span>
            </SectionLabel>
            <p className="text-xs text-zinc-300 leading-relaxed">
              ده الشيء الوحيد الأكثر أهمية اللي لو أنجزته الأسبوع القادم هتعتبره أسبوعاً ناجحاً.
              سيتم تثبيته تلقائياً في أعلى لوحة التحكم (المركز) كبوصلة لك.
            </p>
            <Input
              value={nextWeekFocus}
              onChange={(e) => setNextWeekFocus(e.target.value)}
              placeholder="مثلاً: إنهاء كورس كذا / إطلاق أول فيديو / ضبط الروتين المسائي بعد الدوام"
              className="text-sm font-bold border-fuchsia-500/40 bg-fuchsia-500/10 text-white placeholder:text-zinc-500 focus:border-fuchsia-400"
            />
          </GlassCard>

          {/* Save & Reset Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            {isEditing && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsEditing(false)}
                className="border-white/10 text-xs"
              >
                إلغاء التعديل
              </Button>
            )}

            <div className="ms-auto flex items-center gap-2">
              <GradientButton
                onClick={handleSave}
                disabled={!nextWeekFocus.trim() && wins.length === 0 && weeklyHarvest.completedSlots === 0}
                className="gap-2 font-bold px-6 py-2.5 shadow-xl"
              >
                <Check className="size-4" />
                <span>حفظ المراجعة وتثبيت البوصلة في المركز ✓</span>
              </GradientButton>
            </div>
          </div>
        </div>
      )}

      {/* Past Reviews Archive Section */}
      {pastReviews.length > 0 && (
        <div className="flex flex-col gap-3 pt-4 border-t border-white/5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="size-4 text-zinc-400" />
              <h3 className="text-sm font-black text-zinc-200">سجل وأرشيف المراجعات الأسبوعية</h3>
              <span className="font-feature-latin text-xs text-zinc-500 font-mono">
                ({pastReviews.length})
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {pastReviews.map((r) => {
              const moodItem = r.mood ? MOOD_OPTIONS.find((m) => m.value === r.mood) : null;
              const isThisWeek = r.weekStart === week;
              return (
                <GlassCard
                  key={r.id}
                  onClick={() => setViewPastReview(r)}
                  className={cn(
                    "flex flex-col justify-between gap-3 p-4 transition cursor-pointer group",
                    isThisWeek ? "border-emerald-500/40 bg-emerald-500/[0.04]" : "hover:border-violet-500/40 hover:bg-white/[0.04]"
                  )}
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-zinc-300">
                        {fmtDay(r.weekStart)} – {fmtDay(addDays(r.weekStart, 6))}
                      </span>
                      {moodItem && <span className="text-base">{moodItem.emoji}</span>}
                    </div>

                    {r.nextWeekFocus && (
                      <p className="line-clamp-2 text-xs font-black text-fuchsia-300">
                        🎯 {r.nextWeekFocus}
                      </p>
                    )}

                    {r.statsSummary ? (
                      <div className="flex flex-wrap gap-1 text-[0.62rem] text-zinc-300 font-mono">
                        <span className="rounded bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 text-emerald-300">
                          ✓ {r.statsSummary.completedSlotsCount} مهمة
                        </span>
                        {r.statsSummary.completedLessonsCount > 0 && (
                          <span className="rounded bg-sky-500/10 border border-sky-500/20 px-1.5 py-0.5 text-sky-300">
                            📚 {r.statsSummary.completedLessonsCount} دروس
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-1 text-[0.62rem] text-zinc-400">
                        <span className="rounded bg-white/5 px-1.5 py-0.5">
                          {r.wins?.length || 0} انتصار
                        </span>
                        <span className="rounded bg-white/5 px-1.5 py-0.5">
                          {r.lessons?.length || 0} درس
                        </span>
                      </div>
                    )}

                    {r.lessons && r.lessons.length > 0 && (
                      <p className="line-clamp-2 text-[0.65rem] text-cyan-300/80">
                        💎 {r.lessons[0]}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between border-t border-white/5 pt-2 text-xs">
                    <span className="text-[0.62rem] text-zinc-500 font-mono">
                      {fmtDate(r.createdAt)}
                    </span>
                    <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => setViewPastReview(r)}
                        className="text-zinc-400 transition hover:text-white"
                        title="عرض المراجعة كاملة"
                      >
                        <Eye className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTargetId(r.id)}
                        className="text-zinc-600 transition hover:text-rose-400"
                        title="حذف هذه المراجعة"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        </div>
      )}

      {/* View Past Review Full Details Dialog */}
      <Dialog open={!!viewPastReview} onOpenChange={(o) => !o && setViewPastReview(null)}>
        <DialogContent className="max-w-2xl bg-[#0e0d16] border-white/10 text-right max-h-[88vh] overflow-y-auto" dir="rtl">
          {viewPastReview && (
            <>
              <DialogHeader>
                <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
                  <div>
                    <DialogTitle className="text-base font-black text-white">
                      مراجعة أسبوع: {fmtDay(viewPastReview.weekStart)} – {fmtDay(addDays(viewPastReview.weekStart, 6))}
                    </DialogTitle>
                    <DialogDescription className="text-xs text-zinc-400 font-mono">
                      حفظت بتاريخ: {fmtDate(viewPastReview.createdAt)}
                    </DialogDescription>
                  </div>
                  {viewPastReview.mood && (
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/5 border border-white/10">
                      <span className="text-lg">{MOOD_OPTIONS.find((m) => m.value === viewPastReview.mood)?.emoji}</span>
                      <span className="text-xs font-bold text-zinc-200">
                        {MOOD_OPTIONS.find((m) => m.value === viewPastReview.mood)?.label}
                      </span>
                    </div>
                  )}
                </div>
              </DialogHeader>

              <div className="flex flex-col gap-4 py-2">
                {/* Stats Summary if present */}
                {viewPastReview.statsSummary && (
                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/20 p-3 space-y-1.5">
                    <span className="text-xs font-black text-emerald-300">📊 الحصاد الرقمي للأسبوع:</span>
                    <div className="flex flex-wrap gap-2 text-xs text-zinc-200 font-mono">
                      <span className="bg-white/5 px-2 py-0.5 rounded">
                        المهام المنجزة: {viewPastReview.statsSummary.completedSlotsCount} من {viewPastReview.statsSummary.totalSlotsCount}
                      </span>
                      {viewPastReview.statsSummary.completedLessonsCount > 0 && (
                        <span className="bg-sky-500/10 px-2 py-0.5 rounded text-sky-200">
                          الدروس: {viewPastReview.statsSummary.completedLessonsCount}
                        </span>
                      )}
                      {viewPastReview.statsSummary.overdueTasksCount > 0 && (
                        <span className="bg-rose-500/10 px-2 py-0.5 rounded text-rose-200">
                          مهام تعثرت: {viewPastReview.statsSummary.overdueTasksCount}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* AI Perspective if present */}
                {viewPastReview.aiPerspective && (
                  <div className="rounded-xl border border-purple-500/25 bg-purple-950/20 p-3.5 space-y-1">
                    <span className="text-xs font-black text-purple-300 flex items-center gap-1.5">
                      <Brain className="size-3.5 text-purple-400" />
                      <span>🤖 تقييم ورأي المستشار الذكي للأسبوع:</span>
                    </span>
                    <p className="text-xs text-zinc-200 leading-relaxed font-sans pt-1">
                      {viewPastReview.aiPerspective}
                    </p>
                  </div>
                )}

                {/* Compass */}
                {viewPastReview.nextWeekFocus && (
                  <div className="rounded-xl border border-fuchsia-500/30 bg-fuchsia-950/25 p-3">
                    <span className="text-[0.62rem] font-bold text-fuchsia-300 uppercase block mb-0.5">
                      بوصلة الأسبوع الجديد
                    </span>
                    <div className="text-sm font-black text-white">
                      🎯 {viewPastReview.nextWeekFocus}
                    </div>
                  </div>
                )}

                {/* Wins */}
                {viewPastReview.wins?.length > 0 && (
                  <div className="rounded-xl border border-emerald-500/20 bg-white/[0.02] p-3 space-y-1.5">
                    <span className="text-xs font-black text-emerald-300">🏆 الانتصارات الشخصية:</span>
                    <ul className="flex flex-col gap-1 text-xs text-zinc-200">
                      {viewPastReview.wins.map((w, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="text-emerald-400">✓</span>
                          <span>{w}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Struggles */}
                {viewPastReview.struggles?.length > 0 && (
                  <div className="rounded-xl border border-amber-500/20 bg-white/[0.02] p-3 space-y-1.5">
                    <span className="text-xs font-black text-amber-300">⚡ المطبات والعقبات:</span>
                    <ul className="flex flex-col gap-1 text-xs text-zinc-300">
                      {viewPastReview.struggles.map((s, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="text-amber-400">•</span>
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Lessons */}
                {viewPastReview.lessons?.length > 0 && (
                  <div className="rounded-xl border border-cyan-500/20 bg-white/[0.02] p-3 space-y-1.5">
                    <span className="text-xs font-black text-cyan-300">💎 الدروس المستفادة:</span>
                    <ul className="flex flex-col gap-1 text-xs text-zinc-200">
                      {viewPastReview.lessons.map((l, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="text-cyan-400">💎</span>
                          <span>{l}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Self Discovery */}
                {viewPastReview.selfDiscovery && (
                  <div className="rounded-xl border border-violet-500/20 bg-white/[0.02] p-3 space-y-1">
                    <span className="text-xs font-black text-violet-300">💡 اكتشاف عن نفسي:</span>
                    <p className="text-xs text-zinc-200 leading-relaxed">
                      {viewPastReview.selfDiscovery}
                    </p>
                  </div>
                )}
              </div>

              <DialogFooter className="flex items-center justify-between border-t border-white/10 pt-3">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setViewPastReview(null)}
                  className="text-xs"
                >
                  إغلاق
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Review Confirm Dialog */}
      <ConfirmDialog
        open={deleteTargetId !== null}
        onOpenChange={(o) => !o && setDeleteTargetId(null)}
        title="حذف مراجعة الأسبوع؟"
        description="هل أنت متأكد من رغبتك في حذف هذه المراجعة من سجلك؟"
        confirmLabel="نعم، احذف المراجعة"
        tone="destructive"
        onConfirm={confirmDelete}
      />

      {/* Detailed Activity Modal */}
      <Dialog open={logModalOpen} onOpenChange={setLogModalOpen}>
        <DialogContent className="max-w-2xl bg-[#0e0d16] border-white/10 text-right max-h-[85vh] overflow-y-auto" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-white">
              سجل أحداث وحصاد الأسبوع التفصيلي
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              جميع التدوينات والمهام والمشاكل التي وثقتها خلال هذا الأسبوع.
            </DialogDescription>
          </DialogHeader>

          {/* Tabs */}
          <div className="flex flex-wrap gap-1.5 border-b border-white/10 pb-2.5">
            <Button
              size="sm"
              variant={activeLogTab === "tasks" ? "default" : "outline"}
              onClick={() => setActiveLogTab("tasks")}
              className="h-7 text-xs font-bold gap-1"
            >
              <span>مهام الجدول</span>
              <span className="font-feature-latin text-[0.62rem] font-mono">({weeklyHarvest.completedSlots})</span>
            </Button>
            <Button
              size="sm"
              variant={activeLogTab === "journals" ? "default" : "outline"}
              onClick={() => setActiveLogTab("journals")}
              className="h-7 text-xs font-bold gap-1"
            >
              <span>اليوميات</span>
              <span className="font-feature-latin text-[0.62rem] font-mono">({activityData.journalList.length})</span>
            </Button>
            <Button
              size="sm"
              variant={activeLogTab === "problems" ? "default" : "outline"}
              onClick={() => setActiveLogTab("problems")}
              className="h-7 text-xs font-bold gap-1"
            >
              <span>المشاكل</span>
              <span className="font-feature-latin text-[0.62rem] font-mono">({activityData.solvedList.length + activityData.activeList.length})</span>
            </Button>
            <Button
              size="sm"
              variant={activeLogTab === "goals" ? "default" : "outline"}
              onClick={() => setActiveLogTab("goals")}
              className="h-7 text-xs font-bold gap-1"
            >
              <span>الأهداف</span>
              <span className="font-feature-latin text-[0.62rem] font-mono">({activityData.completedGoals.length})</span>
            </Button>
            <Button
              size="sm"
              variant={activeLogTab === "books" ? "default" : "outline"}
              onClick={() => setActiveLogTab("books")}
              className="h-7 text-xs font-bold gap-1"
            >
              <span>محتوى وقراءات</span>
              <span className="font-feature-latin text-[0.62rem] font-mono">({activityData.readBooksList.length + activityData.publishedList.length})</span>
            </Button>
          </div>

          <div className="flex flex-col gap-2.5 py-2">
            {activeLogTab === "tasks" && (
              <div className="space-y-3">
                {weeklyHarvest.completedLessons.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-xs font-bold text-sky-400">الدروس المنجزة:</span>
                    {weeklyHarvest.completedLessons.map((l, i) => (
                      <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-sky-950/20 border border-sky-500/20 text-xs text-zinc-200">
                        <span>📚 {l}</span>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => addToWins(`إتمام درس: ${l}`)}
                          className="h-6 text-[0.62rem] text-sky-300 hover:bg-sky-500/10"
                        >
                          + أضف للانتصارات
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                {weeklyHarvest.overdueTasks.length > 0 && (
                  <div className="space-y-1.5 pt-2">
                    <span className="text-xs font-bold text-rose-400">المهام المتعثرة وأسبابها:</span>
                    {weeklyHarvest.overdueTasks.map((t) => (
                      <div key={t.id} className="flex items-center justify-between p-2 rounded-lg bg-rose-950/20 border border-rose-500/20 text-xs text-zinc-200">
                        <div>
                          <span className="font-bold text-white">{t.title}</span>
                          <span className="block text-[0.65rem] text-rose-300">السبب: {t.reasonLabel} {t.note ? `(${t.note})` : ""}</span>
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => addToStruggles(`تعثر في (${t.title}) بسبب: ${t.reasonLabel}`)}
                          className="h-6 text-[0.62rem] text-rose-300 hover:bg-rose-500/10"
                        >
                          + أضف للمطبات
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeLogTab === "journals" && (
              <>
                {activityData.journalList.length === 0 ? (
                  <div className="text-center py-8 text-xs text-zinc-500">
                    لم تدون يوميات في هذا الأسبوع بعد.
                  </div>
                ) : (
                  activityData.journalList.map((j) => (
                    <div key={j.id} className="rounded-xl border border-white/5 bg-white/[0.02] p-3.5 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-violet-300 font-mono">{fmtDay(j.date)}</span>
                        <div className="flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 text-[0.68rem] text-violet-300 hover:bg-violet-500/10"
                            onClick={() => appendToSelfDiscovery(`${j.date}: ${j.content.slice(0, 100)}`)}
                          >
                            💡 اقتبس في اكتشافاتي
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 text-[0.68rem] text-emerald-300 hover:bg-emerald-500/10"
                            onClick={() => addToLessons(j.content.slice(0, 80))}
                          >
                            ➕ أضف للدروس
                          </Button>
                        </div>
                      </div>
                      <p className="text-xs leading-relaxed text-zinc-300 whitespace-pre-wrap">
                        {j.content}
                      </p>
                    </div>
                  ))
                )}
              </>
            )}

            {activeLogTab === "problems" && (
              <>
                {activityData.solvedList.length === 0 && activityData.activeList.length === 0 ? (
                  <div className="text-center py-8 text-xs text-zinc-500">
                    لا توجد مشاكل مسجلة أو محلولة في هذا الأسبوع.
                  </div>
                ) : (
                  <>
                    {activityData.solvedList.length > 0 && (
                      <div className="space-y-2">
                        <div className="text-xs font-bold text-emerald-400">مشاكل تم حلها ({activityData.solvedList.length}):</div>
                        {activityData.solvedList.map((p) => (
                          <div key={p.id} className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.03] p-3 space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-white">✓ {p.title}</span>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-6 text-[0.68rem] text-emerald-300 hover:bg-emerald-500/15"
                                onClick={() => addToWins(`حل مشكلة: ${p.title}`)}
                              >
                                🏆 أضف للإنجازات
                              </Button>
                            </div>
                            {p.lessons && p.lessons.length > 0 && (
                              <div className="flex items-center justify-between text-[0.7rem] text-zinc-400 bg-white/[0.02] p-2 rounded-lg">
                                <span>الدرس: {p.lessons[0]}</span>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-5 text-[0.62rem] text-emerald-300 hover:underline"
                                  onClick={() => addToLessons(p.lessons[0])}
                                >
                                  اقتبس الدرس
                                </Button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {activityData.activeList.length > 0 && (
                      <div className="space-y-2 pt-2">
                        <div className="text-xs font-bold text-amber-400">مشاكل قيد الحل أو قيد التحدي ({activityData.activeList.length}):</div>
                        {activityData.activeList.map((p) => (
                          <div key={p.id} className="rounded-xl border border-white/5 bg-white/[0.02] p-3 flex items-center justify-between gap-2">
                            <span className="text-xs text-zinc-300">{p.title}</span>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-6 text-[0.68rem] text-amber-300 hover:bg-amber-500/15"
                              onClick={() => addToStruggles(`تحدي قيد الحل: ${p.title}`)}
                            >
                              ⚠️ أضف للتحديات
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </>
            )}

            {activeLogTab === "goals" && (
              <>
                {activityData.completedGoals.length === 0 ? (
                  <div className="text-center py-8 text-xs text-zinc-500">
                    لم تسجل أهدافاً مكتملة في هذا الأسبوع بعد.
                  </div>
                ) : (
                  activityData.completedGoals.map((g) => (
                    <div key={g} className="rounded-xl border border-cyan-500/20 bg-cyan-500/[0.03] p-3 flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">🎯 {g}</span>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 text-[0.68rem] text-cyan-300 hover:bg-cyan-500/15"
                        onClick={() => addToWins(`إنجاز هدف: ${g}`)}
                      >
                        🏆 أضف للإنجازات
                      </Button>
                    </div>
                  ))
                )}
              </>
            )}

            {activeLogTab === "books" && (
              <>
                {activityData.readBooksList.length === 0 && activityData.publishedList.length === 0 ? (
                  <div className="text-center py-8 text-xs text-zinc-500">
                    لا توجد كتب مكتملة أو محتوى منشور مسجل هذا الأسبوع.
                  </div>
                ) : (
                  <>
                    {activityData.readBooksList.map((b) => (
                      <div key={b.id} className="rounded-xl border border-amber-500/20 bg-amber-500/[0.03] p-3 flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white">📚 كتاب: {b.title}</span>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-6 text-[0.68rem] text-amber-300 hover:bg-amber-500/15"
                          onClick={() => addToWins(`قراءة كتاب: ${b.title}`)}
                        >
                          🏆 أضف للإنجازات
                        </Button>
                      </div>
                    ))}
                    {activityData.publishedList.map((c) => (
                      <div key={c.id} className="rounded-xl border border-fuchsia-500/20 bg-fuchsia-500/[0.03] p-3 flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white">✍️ نشر محتوى: {c.title}</span>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-6 text-[0.68rem] text-fuchsia-300 hover:bg-fuchsia-500/15"
                          onClick={() => addToWins(`نشر محتوى: ${c.title}`)}
                        >
                          🏆 أضف للإنجازات
                        </Button>
                      </div>
                    ))}
                  </>
                )}
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
