"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Trophy,
  AlertTriangle,
  GraduationCap,
  Sparkles,
  CalendarCheck,
  Check,
  Flame,
  RotateCcw,
  Eye,
  CircleDot,
  FileText,
  FileDown,
  ClipboardCopy,
  LayoutDashboard,
  Brain,
  Plus,
  Trash2,
  Edit3,
  BookText,
  Target,
  Smile,
  Zap,
  CheckCircle2,
  Calendar,
  Layers,
} from "lucide-react";
import { useBrain } from "@/components/store";
import { startOfWeek, addDays, today } from "@/lib/db";
import { weeklyReviewStreak, clarityBreakdown } from "@/lib/derive";
import { CheckinStatus, WeeklyReview } from "@/lib/types";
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
import { cn } from "@/lib/utils";

const MOOD_OPTIONS: { value: number; emoji: string; label: string; desc: string }[] = [
  { value: 5, emoji: "😄", label: "متحمس ومتحفز", desc: "طاقة عالية وإنجاز مستمر" },
  { value: 4, emoji: "🙂", label: "راضي وماشي كويس", desc: "أسبوع متزن ومطمئن" },
  { value: 3, emoji: "😐", label: "عادي وهادئ", desc: "لا إنجاز خارق ولا إحباط" },
  { value: 2, emoji: "😔", label: "مجهد ومشتت", desc: "احتياج للراحة وإعادة الترتيب" },
  { value: 1, emoji: "😣", label: "تحت ضغط عالي", desc: "مطبات كثيرة وعطلات" },
];

export default function WeeklyReviewPage() {
  const { state, actions } = useBrain();
  const week = startOfWeek(new Date());
  const weekEnd = addDays(week, 6);
  const weekLabel = `${fmtDay(week)} – ${fmtDay(weekEnd)}`;
  const streak = weeklyReviewStreak(state.weeklyReviews);

  const thisWeekReview = useMemo(
    () => state.weeklyReviews.find((r) => r.weekStart === week),
    [state.weeklyReviews, week]
  );
  const weekDone = !!thisWeekReview;

  const [isEditing, setIsEditing] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiSummary, setAiSummary] = useState<string>("");

  // Review Form State
  const [wins, setWins] = useState<string[]>([]);
  const [struggles, setStruggles] = useState<string[]>([]);
  const [lessons, setLessons] = useState<string[]>([]);
  const [selfDiscovery, setSelfDiscovery] = useState("");
  const [nextWeekFocus, setNextWeekFocus] = useState("");
  const [mood, setMood] = useState<number | undefined>(undefined);

  // Initialize or reset form from existing review or draft
  useEffect(() => {
    if (thisWeekReview && !isEditing) {
      setWins(thisWeekReview.wins || []);
      setStruggles(thisWeekReview.struggles || []);
      setLessons(thisWeekReview.lessons || []);
      setSelfDiscovery(thisWeekReview.selfDiscovery || "");
      setNextWeekFocus(thisWeekReview.nextWeekFocus || "");
      setMood(thisWeekReview.mood);
    } else if (state.reviewDraft && state.reviewDraft.weekStart === week) {
      setWins(state.reviewDraft.wins || []);
      setStruggles(state.reviewDraft.struggles || []);
      setLessons(state.reviewDraft.lessons || []);
      setSelfDiscovery(state.reviewDraft.self || "");
      setNextWeekFocus(state.reviewDraft.next || "");
      setMood(state.reviewDraft.mood);
    }
  }, [thisWeekReview, isEditing, state.reviewDraft, week]);

  // Aggregate live activity from the user's brain for this week
  const activityData = useMemo(() => {
    const td = today();
    const inRange = (iso?: string) => !!iso && iso.slice(0, 10) >= week && iso.slice(0, 10) <= td;

    // Solved problems
    const solved = state.problems.filter((p) => p.status === "solved" && inRange(p.solvedAt));
    // Active / solving problems
    const activeProbs = state.problems.filter((p) => p.status === "active" || p.status === "solving");
    // Journal entries in this week
    const journals = (state.journal || []).filter(
      (j) => j.date >= week && j.date <= weekEnd && j.content.trim()
    );
    // Published content
    const published = state.contentItems.filter((c) => c.status === "published" && inRange(c.publishedAt));
    // Finished books
    const finishedBooks = (state.books ?? []).filter((b) => inRange(b.finishedAt));
    // Goals checked in as done
    const doneGoals: string[] = [];
    for (const g of state.goals) {
      for (const c of g.checkins) {
        if (c.date >= week && c.date <= weekEnd && c.status === "done") {
          doneGoals.push(g.title);
        }
      }
    }

    return {
      solvedProblems: solved.map((p) => p.title),
      activeProblems: activeProbs.map((p) => p.title),
      journalSnippets: journals.map((j) => `${j.date}: ${j.content.slice(0, 300)}`),
      publishedContent: published.map((c) => c.title),
      readBooks: finishedBooks.map((b) => b.title),
      completedGoals: [...new Set(doneGoals)],
      totalActivityCount:
        solved.length + activeProbs.length + journals.length + published.length + finishedBooks.length,
    };
  }, [state, week, weekEnd]);

  // AI-Powered Generation
  const generateWithAi = async () => {
    setIsGeneratingAi(true);
    try {
      const res = await fetch("/api/ai/weekly-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          weekLabel,
          journalSnippets: activityData.journalSnippets,
          solvedProblems: activityData.solvedProblems,
          activeProblems: activityData.activeProblems,
          completedGoals: activityData.completedGoals,
          publishedContent: activityData.publishedContent,
          readBooks: activityData.readBooks,
        }),
      });

      const data = await res.json();
      if (data.summary) setAiSummary(data.summary);
      if (Array.isArray(data.wins) && data.wins.length > 0) {
        setWins((prev) => [...new Set([...prev, ...data.wins])]);
      }
      if (Array.isArray(data.struggles) && data.struggles.length > 0) {
        setStruggles((prev) => [...new Set([...prev, ...data.struggles])]);
      }
      if (Array.isArray(data.lessons) && data.lessons.length > 0) {
        setLessons((prev) => [...new Set([...prev, ...data.lessons])]);
      }
      if (data.selfDiscovery) setSelfDiscovery(data.selfDiscovery);
      if (data.suggestedFocus) setNextWeekFocus(data.suggestedFocus);
      if (data.moodScore && !mood) setMood(data.moodScore);

      celebrate("solve");
    } catch (err: any) {
      alert("حدث خطأ أثناء التوليد بالذكاء الاصطناعي: " + err.message);
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const addSuggestion = (key: "wins" | "struggles", text: string) => {
    if (key === "wins") {
      setWins((prev) => (prev.includes(text) ? prev : [...prev, text]));
    } else {
      setStruggles((prev) => (prev.includes(text) ? prev : [...prev, text]));
    }
    celebrate("message");
  };

  const handleSave = () => {
    actions.addWeeklyReview({
      weekStart: week,
      wins,
      struggles,
      lessons,
      selfDiscovery,
      nextWeekFocus: nextWeekFocus.trim(),
      mood,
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
    };
    const moodObj = r.mood ? MOOD_OPTIONS.find((m) => m.value === r.mood) : null;
    const L: string[] = [
      `# مراجعة أسبوع: ${weekLabel}`,
      moodObj ? `المزاج العام: ${moodObj.emoji} ${moodObj.label}` : "",
      "",
    ];
    if (aiSummary) L.push(`> ${aiSummary}`, "");
    if (r.wins?.length) L.push("## 🏆 الانتصارات والإنجازات", ...r.wins.map((w) => `- ${w}`), "");
    if (r.struggles?.length) L.push("## ⚡ المطبات والتحديات", ...r.struggles.map((s) => `- ${s}`), "");
    if (r.lessons?.length) L.push("## 💎 الدروس المستفادة", ...r.lessons.map((l) => `- ${l}`), "");
    if (r.selfDiscovery) L.push("## 💡 اكتشاف عن نفسي", r.selfDiscovery, "");
    if (r.nextWeekFocus) L.push("## 🎯 بوصلة الأسبوع القادم", r.nextWeekFocus, "");
    return L.filter(Boolean).join("\n");
  }, [thisWeekReview, wins, struggles, lessons, selfDiscovery, nextWeekFocus, mood, weekLabel, aiSummary]);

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
      {/* Top Breadcrumb & Return to Hub */}
      <div className="flex items-center justify-between text-xs text-zinc-400">
        <Link
          href="/app"
          className="group inline-flex items-center gap-1.5 rounded-lg border border-white/5 bg-white/[0.02] px-3 py-1.5 text-zinc-400 transition hover:border-emerald-500/30 hover:bg-emerald-500/10 hover:text-emerald-300"
        >
          <LayoutDashboard className="size-3.5 text-emerald-400 transition group-hover:-translate-x-0.5" />
          <span>الرجوع للمركز القيادي</span>
        </Link>

        <div className="flex items-center gap-2">
          {streak > 0 && (
            <Badge variant="outline" className="gap-1 border-amber-500/30 bg-amber-500/10 text-amber-300">
              <Flame className="size-3.5" />
              <span className="font-feature-latin font-bold">{streak}</span>
              <span>أسابيع متتالية</span>
            </Badge>
          )}
          <Badge variant="outline" className="border-white/10 bg-white/[0.02] text-zinc-300">
            {weekLabel}
          </Badge>
        </div>
      </div>

      {/* Main Page Header */}
      <PageHeader
        icon={<CalendarCheck className="size-6 text-fuchsia-400" />}
        title="المراجعة الأسبوعية (Weekly Ritual)"
        subtitle="وقفتك الاستراتيجية كل أسبوع — بتجمع حصادك، بتفرز دروسك، وبتحدد بوصلة واحدة محكمة للأسبوع الجديد عشان متتشتتش."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/app">
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 border-emerald-500/30 bg-emerald-500/10 font-bold text-emerald-300 hover:bg-emerald-500/20"
              >
                <LayoutDashboard className="size-4" />
                <span>المركز</span>
              </Button>
            </Link>
          </div>
        }
      />

      {/* Live Weekly Activity Snapshot */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <GlassCard className="flex flex-col gap-1 p-3.5">
          <span className="text-[0.7rem] font-medium text-zinc-400">مشاكل تم حلها</span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-black text-emerald-300 tabular-nums">
              {activityData.solvedProblems.length}
            </span>
            <span className="text-[0.65rem] text-zinc-500">مشكلة</span>
          </div>
        </GlassCard>

        <GlassCard className="flex flex-col gap-1 p-3.5">
          <span className="text-[0.7rem] font-medium text-zinc-400">يوميات هذا الأسبوع</span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-black text-violet-300 tabular-nums">
              {activityData.journalSnippets.length}
            </span>
            <span className="text-[0.65rem] text-zinc-500">تدوينة</span>
          </div>
        </GlassCard>

        <GlassCard className="flex flex-col gap-1 p-3.5">
          <span className="text-[0.7rem] font-medium text-zinc-400">أهداف تم إنجازها</span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-black text-cyan-300 tabular-nums">
              {activityData.completedGoals.length}
            </span>
            <span className="text-[0.65rem] text-zinc-500">هدف</span>
          </div>
        </GlassCard>

        <GlassCard className="flex flex-col gap-1 p-3.5">
          <span className="text-[0.7rem] font-medium text-zinc-400">محتوى وقراءات</span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-black text-amber-300 tabular-nums">
              {activityData.publishedContent.length + activityData.readBooks.length}
            </span>
            <span className="text-[0.65rem] text-zinc-500">عنصر</span>
          </div>
        </GlassCard>
      </div>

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
                  <h2 className="text-lg font-black text-white">مراجعة هذا الأسبوع مكتملة ✓</h2>
                  {thisWeekReview.mood && (
                    <span className="text-lg" title={MOOD_OPTIONS.find((m) => m.value === thisWeekReview.mood)?.label}>
                      {MOOD_OPTIONS.find((m) => m.value === thisWeekReview.mood)?.emoji}
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-400">
                  {weekLabel} · تم حفظها وتثبيت بوصلتها في لوحة التحكم
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setIsEditing(true)}
                className="gap-1.5 border-white/10 text-xs font-bold hover:bg-white/10"
              >
                <Edit3 className="size-3.5" />
                <span>تعديل المراجعة</span>
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={copyReport}
                className="gap-1.5 border-white/10 text-xs font-bold hover:bg-white/10"
              >
                <ClipboardCopy className="size-3.5" />
                <span>{copied ? "تم النسخ" : "نسخ ملخص"}</span>
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={downloadReport}
                className="gap-1.5 border-white/10 text-xs font-bold hover:bg-white/10"
              >
                <FileDown className="size-3.5" />
                <span>تصدير .md</span>
              </Button>
            </div>
          </div>

          {/* Active Compass Banner */}
          {thisWeekReview.nextWeekFocus && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-fuchsia-500/30 bg-fuchsia-500/10 p-4">
              <div className="flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-fuchsia-500/20 text-fuchsia-300">
                  <Target className="size-5" />
                </span>
                <div>
                  <span className="text-[0.68rem] font-bold uppercase tracking-wider text-fuchsia-300">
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
              <div className="mb-2 flex items-center gap-2 text-sm font-black text-emerald-300">
                <Trophy className="size-4" />
                <span>الانتصارات والإنجازات ({thisWeekReview.wins.length})</span>
              </div>
              {thisWeekReview.wins.length === 0 ? (
                <p className="text-xs text-zinc-500">لم تسجل انتصارات محددة.</p>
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
              <div className="mb-2 flex items-center gap-2 text-sm font-black text-amber-300">
                <AlertTriangle className="size-4" />
                <span>المطبات والتحديات ({thisWeekReview.struggles.length})</span>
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
              <div className="mb-2 flex items-center gap-2 text-sm font-black text-cyan-300">
                <GraduationCap className="size-4" />
                <span>الدروس المستفادة ({thisWeekReview.lessons.length})</span>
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
              <div className="mb-2 flex items-center gap-2 text-sm font-black text-violet-300">
                <Sparkles className="size-4" />
                <span>اكتشاف عن نفسك</span>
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
          {/* AI Generation Banner */}
          <GlassCard className="relative overflow-hidden border-fuchsia-500/30 bg-gradient-to-r from-fuchsia-500/10 via-violet-500/10 to-transparent p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brain-gradient text-white shadow-lg">
                  <Brain className="size-5" />
                </span>
                <div>
                  <div className="text-sm font-black text-white">
                    توليد المراجعة بالذكاء الاصطناعي بنقرة واحدة ✨
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-300 leading-relaxed max-w-lg">
                    الـ AI هيفحص يوميات الأسبوع، والمشاكل اللي حليتها، وأهدافك، ويكتبلك مسودة
                    المراجعة تلقائياً عشان تراجعها وتعدلها في ثواني!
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
                <span>{isGeneratingAi ? "جاري التوليد والتحليل..." : "ولّد المراجعة بالـ AI"}</span>
              </GradientButton>
            </div>

            {aiSummary && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs leading-relaxed text-zinc-200"
              >
                <span className="font-bold text-fuchsia-300">ملخص الـ AI للأسبوع: </span>
                {aiSummary}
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
              <SectionLabel className="text-emerald-300">
                <Trophy className="size-4" />
                <span>الانتصارات والإنجازات (Wins)</span>
              </SectionLabel>
              <p className="text-xs text-zinc-400">
                اكتب أي إنجاز حتى لو صغير، أو اضغط على اقتراحات السيستم:
              </p>

              {/* Suggestions */}
              {activityData.solvedProblems.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {activityData.solvedProblems.map((prob) => (
                    <button
                      key={prob}
                      type="button"
                      onClick={() => addSuggestion("wins", `حل مشكلة: ${prob}`)}
                      className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[0.65rem] font-bold text-emerald-300 transition hover:bg-emerald-500/20"
                    >
                      <span>+ حليت: {prob}</span>
                    </button>
                  ))}
                </div>
              )}

              <TagInput
                value={wins}
                onChange={setWins}
                placeholder="اكتب انتصار ثم اضغط Enter..."
              />
            </GlassCard>

            {/* Struggles */}
            <GlassCard className="flex flex-col gap-3 p-5 border-amber-500/20">
              <SectionLabel className="text-amber-300">
                <AlertTriangle className="size-4" />
                <span>المطبات والتحديات (Struggles)</span>
              </SectionLabel>
              <p className="text-xs text-zinc-400">
                إيه اللي عرقلك أو أخد من طاقتك؟ عشان تتفاداه الأسبوع الجاي:
              </p>

              {/* Suggestions */}
              {activityData.activeProblems.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {activityData.activeProblems.slice(0, 3).map((prob) => (
                    <button
                      key={prob}
                      type="button"
                      onClick={() => addSuggestion("struggles", `معطل في: ${prob}`)}
                      className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[0.65rem] font-bold text-amber-300 transition hover:bg-amber-500/20"
                    >
                      <span>+ عطلة: {prob}</span>
                    </button>
                  ))}
                </div>
              )}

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
              <SectionLabel className="text-cyan-300">
                <GraduationCap className="size-4" />
                <span>الدروس والحكم المستفادة (Lessons)</span>
              </SectionLabel>
              <p className="text-xs text-zinc-400">
                الدرس اللي اتعلمته بيفضل في رصيدك ومش هيضيع منك:
              </p>
              <TagInput
                value={lessons}
                onChange={setLessons}
                placeholder="اكتب درس ثم اضغط Enter..."
              />
            </GlassCard>

            {/* Self Discovery */}
            <GlassCard className="flex flex-col gap-3 p-5 border-violet-500/20">
              <SectionLabel className="text-violet-300">
                <Sparkles className="size-4" />
                <span>اكتشاف عن نفسك (Self-Discovery)</span>
              </SectionLabel>
              <p className="text-xs text-zinc-400">
                اكتشفت إيه عن طاقتك، تركيزك، أو أسلوب تفكيرك؟
              </p>
              <Textarea
                rows={3}
                value={selfDiscovery}
                onChange={(e) => setSelfDiscovery(e.target.value)}
                placeholder="مثلاً: بكون في قمة طاقتي في ساعات الصباح الباكر، أو بزهق بسرعة لما المهام تطول عن ساعة..."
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
              placeholder="مثلاً: إطلاق النسخة الأولى من المشروع / إنهاء دورة التصميم بالكامل"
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
                disabled={!nextWeekFocus.trim() && wins.length === 0}
                className="gap-2 font-bold px-6 py-2.5 shadow-xl"
              >
                <Check className="size-4" />
                <span>حفظ المراجعة الأسبوعية وتثبيت البوصلة ✓</span>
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
              <h3 className="text-sm font-black text-zinc-200">أرشيف المراجعات السابقة</h3>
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
                  className={cn(
                    "flex flex-col justify-between gap-3 p-4 transition",
                    isThisWeek ? "border-emerald-500/40 bg-emerald-500/[0.04]" : "hover:border-white/20"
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

                    <div className="flex flex-wrap gap-1 text-[0.62rem] text-zinc-400">
                      <span className="rounded bg-white/5 px-1.5 py-0.5">
                        {r.wins?.length || 0} انتصار
                      </span>
                      <span className="rounded bg-white/5 px-1.5 py-0.5">
                        {r.lessons?.length || 0} درس
                      </span>
                    </div>

                    {r.selfDiscovery && (
                      <p className="line-clamp-2 text-[0.68rem] text-zinc-400">
                        💡 {r.selfDiscovery}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between border-t border-white/5 pt-2 text-xs">
                    <span className="text-[0.62rem] text-zinc-500 font-mono">
                      {fmtDate(r.createdAt)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setDeleteTargetId(r.id)}
                      className="text-zinc-600 transition hover:text-rose-400"
                      title="حذف هذه المراجعة"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        </div>
      )}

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
    </div>
  );
}
