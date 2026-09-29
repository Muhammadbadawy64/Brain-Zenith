"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Theater,
  Trophy,
  AlertTriangle,
  GraduationCap,
  Sparkles,
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  Check,
  Flame,
  RotateCcw,
  Eye,
  CircleDot,
  FileText,
  FileDown,
  ClipboardCopy,
} from "lucide-react";
import { useBrain } from "@/components/store";
import { startOfWeek, addDays } from "@/lib/db";
import { weeklyReviewStreak, clarityBreakdown } from "@/lib/derive";
import { CheckinStatus, WeeklyReview } from "@/lib/types";
import { LifeWheel } from "@/components/life-wheel";
import {
  GlassCard,
  PageHeader,
  GradientButton,
  TagInput,
  celebrate,
  fmtDay,
  fmtDate,
} from "@/components/ui-extras";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const STEPS = [
  { key: "wins", label: "الانتصارات", icon: Trophy },
  { key: "struggles", label: "المطبات + المزاج", icon: AlertTriangle },
  { key: "lessons", label: "الدروس", icon: GraduationCap },
  { key: "self", label: "عن نفسك", icon: Sparkles },
  { key: "next", label: "التركيز الجاي", icon: CalendarCheck },
] as const;

const WHEEL_STEP = { key: "wheel", label: "دردشة العجلة", icon: CircleDot };

const MOOD_OPTIONS: { value: number; emoji: string; label: string }[] = [
  { value: 5, emoji: "😄", label: "متحمس" },
  { value: 4, emoji: "🙂", label: "تمام" },
  { value: 3, emoji: "😐", label: "عادي" },
  { value: 2, emoji: "😔", label: "متعبه" },
  { value: 1, emoji: "😣", label: "تحت الضغط" },
];

const CHECKIN_ACTIONS: { status: CheckinStatus; label: string; cls: string }[] = [
  { status: "done", label: "تم ✓", cls: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30" },
  { status: "partial", label: "جزئي", cls: "bg-amber-500/15 text-amber-300 border-amber-400/30" },
  { status: "missed", label: "فاتني", cls: "bg-rose-500/15 text-rose-300 border-rose-400/30" },
];

const emptyVals = { wins: [] as string[], struggles: [] as string[], lessons: [] as string[], self: "", next: "" };

export default function WeeklyReviewPage() {
  const { state } = useBrain();
  const week = startOfWeek(new Date());
  const weekEnd = addDays(week, 6);
  const weekLabel = `${fmtDay(week)} – ${fmtDay(weekEnd)}`;
  const streak = weeklyReviewStreak(state.weeklyReviews);
  const weekDone = state.weeklyReviews.some((r) => r.weekStart === week);
  const hasAny = state.weeklyReviews.length > 0;
  const [started, setStarted] = useState(false);
  const [viewDoneReview, setViewDoneReview] = useState(false);

  const thisWeekReview = state.weeklyReviews.find((r) => r.weekStart === week);

  const report = useMemo(() => {
    const td = new Date().toISOString().slice(0, 10);
    const inRange = (iso?: string) => !!iso && iso.slice(0, 10) >= week && iso.slice(0, 10) <= td;
    const solved = state.problems
      .filter((p) => p.status === "solved" && inRange(p.solvedAt))
      .map((p) => `حليت: ${p.title}`);
    const published = state.contentItems
      .filter((c) => c.status === "published" && inRange(c.publishedAt))
      .map((c) => `نشرت: ${c.title}`);
    const finished = (state.books ?? []).filter((b) => inRange(b.finishedAt));
    const lessons = [
      ...finished.flatMap((b) => (b.keyTakeaways ?? []).slice(0, 2)),
      ...state.skills.filter((s) => s.history?.some((h) => h.date >= week)).map((s) => `مهارة «${s.name}» اتغذّت بأدلة`),
    ];
    const doneGoals: string[] = [];
    const stalled: string[] = [];
    for (const g of state.goals) {
      for (const c of g.checkins) {
        if (c.date < week || c.date > weekEnd) continue;
        if (c.status === "done") doneGoals.push(`أنهيت: ${g.title}`);
        else stalled.push(`فتّر في: ${g.title}`);
      }
    }
    const warm = state.parkedItems
      .filter((p) => p.status === "incubating")
      .slice(0, 3)
      .map((p) => `الحضانة بتتشرا: ${p.name}`);
    const weak = [...clarityBreakdown(state)].sort(
      (a, b) => (a.max ? a.earned / a.max : 1) - (b.max ? b.earned / b.max : 1)
    )[0];
    return {
      wins: [...solved, ...published, ...doneGoals],
      lessons,
      struggles: [...stalled, ...warm],
      focus: weak ? weak.tip : "",
      hasAny: solved.length + published.length + lessons.length + doneGoals.length + stalled.length + warm.length > 0,
    };
  }, [state, week]);

  const reportText = useMemo(() => {
    const L: string[] = [`# مراجعة ${weekLabel}`, ""];
    if (report.wins.length) L.push("## الانتصارات", ...report.wins.map((w) => `- ${w}`), "");
    if (report.lessons.length) L.push("## الدروس", ...report.lessons.map((s) => `- ${s}`), "");
    if (report.struggles.length) L.push("## المطبات", ...report.struggles.map((s) => `- ${s}`), "");
    if (report.focus) L.push("## اقتراح التركيز الجاي", `- ${report.focus}`);
    return L.join("\n");
  }, [report, weekLabel]);

  const copyReport = async () => {
    try {
      await navigator.clipboard.writeText(reportText);
      celebrate("message");
    } catch {
      /* ignore */
    }
  };

  const downloadReport = () => {
    const blob = new Blob([reportText], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `brainzenith-week-${week}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  let body: React.ReactNode;
  if (weekDone && thisWeekReview) {
    body = (
      <GlassCard className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-emerald-500/15 text-emerald-300">
              <Check className="size-5" />
            </span>
            <div>
              <div className="font-black">مراجعة الأسبوع ده اتعملت ✓</div>
              <div className="text-xs text-zinc-500">
                {weekLabel} · {thisWeekReview.wins.length} انتصار ·{" "}
                {thisWeekReview.mood ? MOOD_OPTIONS.find((m) => m.value === thisWeekReview.mood)?.emoji : "–"}
              </div>
            </div>
            <Button size="sm" variant="outline" className="gap-1" onClick={() => setViewDoneReview((v) => !v)}>
              <Eye className="size-3.5" />
              {viewDoneReview ? "إخفاء" : "راجعها"}
            </Button>
          </div>
        </div>
        {viewDoneReview && <ReviewCard review={thisWeekReview} className="mt-4 border-t border-white/5 pt-4" />}
      </GlassCard>
    );
  } else if (hasAny || started) {
    body = <Ritual week={week} weekLabel={weekLabel} />;
  } else {
    body = (
      <GlassCard className="p-6">
        <div className="mb-5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="grid size-9 place-items-center rounded-xl bg-fuchsia-500/15 text-fuchsia-300">
              <Theater className="size-5" />
            </span>
            <div>
              <div className="font-black">إخراج أسبوعك في ٥ مشاهد</div>
              <div className="text-xs text-zinc-500">{weekLabel}</div>
            </div>
          </div>
          <StepperBar step={0} />
        </div>
        <p className="mb-4 text-sm leading-relaxed text-zinc-400">
          مسرح من خمسة مشاهد: انتصاراتك ومزاجك، الدروس، اكتشافاتك الذاتية، وتركيز الأسبوع الجاي. في أي
          وقت تقدر تخرج وتيجي تاني — هنكمل من آخر مشهد.
        </p>
        <GradientButton onClick={() => setStarted(true)} className="gap-1.5">
          <Theater className="size-4" />
          ابدأ المسرح
        </GradientButton>
      </GlassCard>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        icon={<Theater className="size-6" />}
        title="المراجعة الأسبوعية (Weekly Ritual)"
        subtitle="ده مصدر الـ breakthroughs — مرة كل أسبوع، تدخّل مع نفسك كإخراج مسرحي: مين اللي طلّع النور، مين علّق، وليه."
        actions={
          streak > 0 ? (
            <Badge variant="outline" className="gap-1 bg-amber-500/10 text-amber-300">
              <Flame className="size-3.5" />
              <span className="font-feature-latin">{streak}</span> أسبوع متتالي
            </Badge>
          ) : undefined
        }
      />

      {body}

      {report.hasAny && (
        <GlassCard className="border-emerald-400/20">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileText className="size-4 text-emerald-300" />
              <span className="text-sm font-black">تقرير أسبوعك الآلي</span>
              <span className="text-[0.62rem] text-zinc-500">
                اتكتب من أحداثك المسجلة — نسخ، صدّر، ولا استخدم كبوابة لمراجعة الأسبوع.
              </span>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" className="gap-1" onClick={copyReport}>
                <ClipboardCopy className="size-3.5" />
                نسخ
              </Button>
              <Button size="sm" variant="outline" className="gap-1" onClick={downloadReport}>
                <FileDown className="size-3.5" />
                صدّر .md
              </Button>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <ReportBlock tone="border-emerald-400/20" icon={<Check className="size-3.5 text-emerald-300" />} title="انتصارات" items={report.wins} />
            <ReportBlock tone="border-amber-400/20" icon={<AlertTriangle className="size-3.5 text-amber-300" />} title="مطبات" items={report.struggles} />
            <ReportBlock tone="border-fuchsia-400/20" icon={<GraduationCap className="size-3.5 text-fuchsia-300" />} title="دروس" items={[...report.lessons, ...(report.focus ? [`اقتراح التركيز: ${report.focus}`] : [])]} />
          </div>
        </GlassCard>
      )}

      {hasAny && (
        <div>
          <div className="mb-3 flex items-center gap-2">
            <Theater className="size-4 text-zinc-500" />
            <span className="text-sm font-black">أرشيف المراجعات</span>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {[...state.weeklyReviews]
              .sort((a, b) => b.weekStart.localeCompare(a.weekStart))
              .map((r) => (
                <ReviewCard key={r.id} review={r} />
              ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Ritual({ week, weekLabel }: { week: string; weekLabel: string }) {
  const { state, actions } = useBrain();
  const hasDraft = !!state.reviewDraft && state.reviewDraft.weekStart === week;

  const [step, setStep] = useState(() =>
    hasDraft ? Math.min(state.reviewDraft!.step, STEPS.length - 1) : 0
  );
  const [vals, setVals] = useState(() =>
    hasDraft
      ? {
          wins: [...state.reviewDraft!.wins],
          struggles: [...state.reviewDraft!.struggles],
          lessons: [...state.reviewDraft!.lessons],
          self: state.reviewDraft!.self,
          next: state.reviewDraft!.next,
        }
      : { ...emptyVals }
  );
  const [mood, setMood] = useState<number | undefined>(() => (hasDraft ? state.reviewDraft!.mood : undefined));
  const [goalChecks, setGoalChecks] = useState<Record<string, CheckinStatus>>(() => {
    const init: Record<string, CheckinStatus> = {};
    if (hasDraft) for (const c of state.reviewDraft!.goalsCheckIn) init[c.goalId] = c.status;
    return init;
  });

  const activeGoals = state.goals.filter((g) => !g.archived);
  const solvedWeek = state.problems.filter((p) => p.status === "solved" && (p.solvedAt ?? "").slice(0, 10) >= week);
  const activeCount = state.problems.filter((p) => p.status === "active" || p.status === "solving").length;

  const wantWheel = (state.weeklyReviews.length + 1) % 4 === 0;
  const steps = wantWheel ? [...STEPS, WHEEL_STEP] : [...STEPS];

  const suggestions = {
    wins: [
      ...solvedWeek.map((p) => `حليت: ${p.title}`),
      ...state.contentItems
        .filter((c) => c.status === "published" && (c.publishedAt ?? "").slice(0, 10) >= week)
        .map((c) => `نشرت: ${c.title}`),
    ],
    struggles: activeCount > 0 ? state.problems.filter((p) => p.status !== "solved").slice(0, 3).map((p) => `لسه شغال على: ${p.title}`) : [],
  };

  const current = steps[step];
  const Icon = current.icon;
  const isLast = step === steps.length - 1;

  useEffect(() => {
    if (!hasDraft && step === 0) return;
    actions.saveReviewDraft({
      weekStart: week,
      step,
      mood,
      wins: vals.wins,
      struggles: vals.struggles,
      lessons: vals.lessons,
      self: vals.self,
      next: vals.next,
      goalsCheckIn: Object.entries(goalChecks).map(([goalId, status]) => ({ goalId, status })),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, vals, mood, goalChecks]);

  const addSuggestion = (key: "wins" | "struggles", text: string) => {
    setVals((v) => ({ ...v, [key]: v[key].includes(text) ? v[key] : [...v[key], text] }));
  };

  const reset = () => {
    actions.clearReviewDraft();
    setVals({ ...emptyVals });
    setStep(0);
    setMood(undefined);
    setGoalChecks({});
  };

  const next = () => {
    if (isLast) {
      actions.addWeeklyReview({
        wins: vals.wins,
        struggles: vals.struggles,
        lessons: vals.lessons,
        selfDiscovery: vals.self,
        nextWeekFocus: vals.next,
        mood,
        goalsCheckIn: Object.entries(goalChecks).map(([goalId, status]) => ({ goalId, status })),
      });
      celebrate("solve");
      reset();
      return;
    }
    setStep((s) => s + 1);
  };

  return (
    <GlassCard className="p-6">
      <div className="mb-5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="grid size-9 place-items-center rounded-xl bg-fuchsia-500/15 text-fuchsia-300">
            <Icon className="size-5" />
          </span>
          <div>
            <div className="text-sm font-black">
              المشهد {step + 1} من {steps.length}: {current.label}
            </div>
            <div className="font-feature-latin text-[0.62rem] text-zinc-500">{weekLabel}</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {hasDraft && step > 0 && (
            <Button size="sm" variant="ghost" className="gap-1 text-[0.65rem]" onClick={reset}>
              <RotateCcw className="size-3" />
              من الأول
            </Button>
          )}
          <StepperBar step={step} total={steps.length} />
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={current.key}
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -12 }}
          transition={{ duration: 0.18 }}
          className="flex flex-col gap-4"
        >
          {current.key === "wins" && (
            <>
              <p className="text-sm text-zinc-400">كسبت إيه الأسبوع ده — وهتصنّف حال أهدافك أول بأول.</p>
              {activeGoals.length > 0 && (
                <div className="flex flex-col gap-2 rounded-2xl border border-white/5 bg-white/[0.02] p-3">
                  <span className="text-[0.65rem] font-bold text-zinc-500">تسجيل الأهداف (اختياري لكن بيشغّل أرشفة الستريك):</span>
                  <div className="flex flex-col gap-1.5">
                    {activeGoals.map((g) => (
                      <div key={g.id} className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-bold">{g.title}</span>
                        <div className="flex shrink-0 gap-1">
                          {CHECKIN_ACTIONS.map((o) => (
                            <button
                              key={o.status}
                              onClick={() => setGoalChecks((c) => ({ ...c, [g.id]: c[g.id] === o.status ? c[g.id] : o.status }))}
                              className={cn(
                                "rounded-full border px-2 py-0.5 text-[0.6rem] font-bold transition",
                                goalChecks[g.id] === o.status ? o.cls : "border-white/10 bg-transparent text-zinc-600 hover:text-zinc-300"
                              )}
                            >
                              {o.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div className="flex flex-wrap gap-1.5">
                {suggestions.wins.length > 0 && (
                  <>
                    <span className="pt-1 text-[0.65rem] font-bold text-emerald-300">اقتراح من دماغك:</span>
                    {suggestions.wins.map((s) => (
                      <button
                        key={s}
                        onClick={() => addSuggestion("wins", s)}
                        className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-1 text-[0.65rem] font-bold text-emerald-200 transition hover:bg-emerald-500/20"
                      >
                        + {s}
                      </button>
                    ))}
                  </>
                )}
              </div>
              <TagInput value={vals.wins} onChange={(wins) => setVals((v) => ({ ...v, wins }))} placeholder="اكتب انتصار ثم Enter..." />
            </>
          )}

          {current.key === "struggles" && (
            <>
              <p className="text-sm text-zinc-400">النهارده فين؟ كلمة واحدة كفاية — عشان نعرف إحنا بنراجع مين.</p>
              <div className="flex flex-wrap gap-2">
                {MOOD_OPTIONS.map((m) => (
                  <button
                    key={m.value}
                    onClick={() => setMood(m.value)}
                    className={cn(
                      "flex flex-col items-center gap-1 rounded-2xl border px-4 py-3 transition",
                      mood === m.value
                        ? "border-fuchsia-400/40 bg-fuchsia-500/15 shadow-lg shadow-fuchsia-500/10"
                        : "border-white/10 bg-white/[0.02] hover:bg-white/[0.05]"
                    )}
                  >
                    <span className="text-xl">{m.emoji}</span>
                    <span className="text-[0.6rem] font-bold text-zinc-400">{m.label}</span>
                  </button>
                ))}
              </div>
              <p className="text-sm text-zinc-400">ايه اللي علّقك أو عملّك؟ متكتبهاش كفش — اكتبها كمشاهد.</p>
              {suggestions.struggles.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  <span className="pt-1 text-[0.65rem] font-bold text-amber-300">لسه شغال عليها:</span>
                  {suggestions.struggles.map((s) => (
                    <button
                      key={s}
                      onClick={() => addSuggestion("struggles", s)}
                      className="rounded-full border border-amber-400/30 bg-amber-500/10 px-2.5 py-1 text-[0.65rem] font-bold text-amber-200 transition hover:bg-amber-500/20"
                    >
                      + {s}
                    </button>
                  ))}
                </div>
              )}
              <TagInput
                value={vals.struggles}
                onChange={(struggles) => setVals((v) => ({ ...v, struggles }))}
                placeholder="اكتب المطب ثم Enter..."
              />
            </>
          )}

          {current.key === "lessons" && (
            <>
              <p className="text-sm text-zinc-400">الدرس اللي اتعلمته من الأسبوع ده — بيفضل معاك وهيضيف لمخزون المهارات.</p>
              <TagInput
                value={vals.lessons}
                onChange={(lessons) => setVals((v) => ({ ...v, lessons }))}
                placeholder="اكتب درس ثم Enter..."
              />
            </>
          )}

          {current.key === "self" && (
            <>
              <p className="text-sm text-zinc-400">اكتشفت عن نفسك إيه؟ (جملة واحدة من غير ما تتفلسف)</p>
              <Textarea rows={4} value={vals.self} onChange={(e) => setVals((v) => ({ ...v, self: e.target.value }))} placeholder="مثلاً: اكتشفت إني أفضل في الصبح، وبتعلم أسرع لما بشرّح لحد..." />
            </>
          )}

          {current.key === "next" && (
            <>
              <p className="text-sm text-zinc-400">التركيز الوحيد الأسبوع الجاي — هيظهر عندك في الداشبورد كبوصلة.</p>
              <Input value={vals.next} onChange={(e) => setVals((v) => ({ ...v, next: e.target.value }))} placeholder="مثلاً: أنشر أول ٣ بوستات تحت الركيزة الأولى" />
            </>
          )}

          {current.key === "wheel" && (
            <>
              <p className="text-sm text-zinc-400">
                دي مراجعتك الرابعة — فالعجلة بتتفتح. دقيقة تقيّم أدوارك من 0 لـ 10، وهيقرألك التغيير عن آخر مرة.
              </p>
              <LifeWheel compact />
              <p className="text-[0.68rem] leading-relaxed text-zinc-500">
                التقييم محفوظ لوحده في «عجلة الحياة». تقدر تكمّل وتخلّص المراجعة في أي وقت.
              </p>
            </>
          )}
        </motion.div>
      </AnimatePresence>

      <div className="mt-6 flex items-center justify-between">
        <Button size="sm" variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0} className="gap-1">
          <ArrowRight className="size-4 rtl:-scale-x-100" />
          سابق
        </Button>
        {(vals.wins.length + vals.lessons.length > 0 || vals.self.trim()) && current.key !== "next" && (
          <span className="text-[0.62rem] text-zinc-600">في سجلات كافية — تقدر تعدي.</span>
        )}
        <div className="flex items-center gap-2">
          <GradientButton onClick={next} className="gap-1.5">
            {isLast ? (
              <>
                <Check className="size-4" />
                احفظ المراجعة
              </>
            ) : (
              <>
                المضي قدمًا
                <ArrowLeft className="size-4 rtl:-scale-x-100" />
              </>
            )}
          </GradientButton>
        </div>
      </div>
    </GlassCard>
  );
}

function ReviewCard({ review, className }: { review: WeeklyReview; className?: string }) {
  const mood = review.mood ? MOOD_OPTIONS.find((m) => m.value === review.mood) : undefined;
  return (
    <GlassCard className={cn("p-4", className)}>
      <div className="mb-2 flex items-center justify-between">
        <span className="font-feature-latin text-[0.62rem] text-zinc-500">{fmtDate(review.createdAt)}</span>
        <span className="text-[0.62rem] text-zinc-600">
          {review.wins.length} انتصار · {review.lessons.length} درس {mood ? `· ${mood.emoji}` : ""}
        </span>
      </div>
      {review.wins.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1">
          {review.wins.slice(0, 3).map((w) => (
            <span key={w} className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[0.6rem] text-emerald-200">
              {w}
            </span>
          ))}
        </div>
      )}
      {review.goalsCheckIn && review.goalsCheckIn.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1">
          {review.goalsCheckIn.map((c) => (
            <span
              key={c.goalId}
              className={cn(
                "rounded-full px-2 py-0.5 text-[0.6rem]",
                c.status === "done" && "bg-emerald-500/10 text-emerald-200",
                c.status === "partial" && "bg-amber-500/10 text-amber-200",
                c.status === "missed" && "bg-rose-500/10 text-rose-300"
              )}
            >
              {c.status === "done" ? "✓" : c.status === "partial" ? "◐" : "✗"}
            </span>
          ))}
        </div>
      )}
      {review.selfDiscovery && <p className="text-xs leading-relaxed text-zinc-400">💡 {review.selfDiscovery}</p>}
      {review.nextWeekFocus && <p className="mt-1 text-xs font-bold text-fuchsia-300">→ {review.nextWeekFocus}</p>}
    </GlassCard>
  );
}

function ReportBlock({
  icon,
  title,
  tone,
  items,
}: {
  icon: React.ReactNode;
  title: string;
  tone: string;
  items: string[];
}) {
  if (!items.length) return null;
  return (
    <div className={cn("rounded-xl border p-3", tone)}>
      <div className="mb-1.5 flex items-center gap-1.5 text-[0.7rem] font-bold text-zinc-300">
        {icon}
        {title}
      </div>
      <ul className="flex flex-col gap-0.5">
        {items.slice(0, 5).map((s) => (
          <li key={s} className="text-xs leading-relaxed text-zinc-400">
            - {s}
          </li>
        ))}
      </ul>
    </div>
  );
}

function StepperBar({ step, total = STEPS.length }: { step: number; total?: number }) {
  return (
    <div className="flex items-center gap-1">
      {STEPS.slice(0, total).map((s, i) => (
        <div key={s.key} className={cn("h-1.5 rounded-full transition-all", i <= step ? "bg-brain-gradient" : "bg-white/10", i === step && "w-6", i !== step && "w-3")} />
      ))}
    </div>
  );
}
