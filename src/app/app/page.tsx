"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Sparkles,
  Puzzle,
  Flame,
  Wand2,
  Target,
  Radar,
  Award,
  ChevronLeft,
  Check,
  Compass,
  Home,
  FlaskConical,
  BookOpen,
  Quote,
} from "lucide-react";
import { BrainMark } from "@/components/logo";
import { useBrain } from "@/components/store";
import {
  GlassCard,
  StatCard,
  ProgressRing,
  Sparkline,
  SectionLabel,
  fmtDate,
  GradientButton,
} from "@/components/ui-extras";
import { WeeklyFocusWidget } from "@/components/weekly-focus";
import { ActivityHeatGrid } from "@/components/heatmap";
import {
  clarityScore,
  clarityLevel,
  clarityBreakdown,
  focusForThisWeek,
  identityProgress,
  solvedPerMonth,
  problemPatterns,
  incubatorPulse,
  labPulse,
  findIntersections,
  intersectionLabel,
} from "@/lib/derive";
import { startOfWeek, today } from "@/lib/db";
import { BrainState } from "@/lib/types";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type Mission = {
  icon: React.ElementType;
  kicker: string;
  title: string;
  desc: string;
  href: string;
  cta: string;
};

const QUICK_ADD = [
  { href: "/passion", label: "اهتمام جديد", icon: Flame, hint: "أضف شغفك القادم" },
  { href: "/problems", label: "مشكلة بتواجهك", icon: Puzzle, hint: "سجّلها كخامة رسالتك" },
  { href: "/goals", label: "هدف", icon: Target, hint: "اقرب خطوة" },
  { href: "/review", label: "مراجعة الأسبوع", icon: Radar, hint: "راجع أسبوعك" },
];

function useCountUp(target: number, duration = 800): string {
  const [display, setDisplay] = useState(0);
  const prev = useRef(0);
  useEffect(() => {
    const from = prev.current;
    const start = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const val = Math.round(from + (target - from) * eased);
      setDisplay(val);
      if (p < 1) raf = requestAnimationFrame(tick);
      else prev.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return display.toLocaleString("en-US");
}

export default function Dashboard() {
  const { state } = useBrain();
  const router = useRouter();

  const score = useMemo(() => clarityScore(state), [state]);
  const level = clarityLevel(score);
  const progress = useMemo(() => identityProgress(state), [state]);
  const focus = useMemo(() => focusForThisWeek(state), [state]);
  const spike = useMemo(() => solvedPerMonth(state, 8).map((p) => p.count), [state]);
  const patterns = useMemo(() => problemPatterns(state), [state]);
  const activeProblems = state.problems.filter((p) => p.status !== "solved").length;
  const solvedCount = state.problems.filter((p) => p.status === "solved").length;
  const published = state.contentItems.filter((c) => c.status === "published").length;
  const hasMsg = state.message.draft.trim().length > 0;
  const dataPoints = state.interests.length + state.problems.length + state.skills.length + state.goals.length + state.notes.length;

  const activeNum = useCountUp(activeProblems);
  const solvedNum = useCountUp(solvedCount);
  const publishedNum = useCountUp(published);

  const weekHeat = useMemo(() => {
    const activities: Record<string, { review: boolean; goal: boolean; problem: boolean; growth: boolean }> = {};
    const getWeek = (ws: string) => {
      if (!activities[ws]) activities[ws] = { review: false, goal: false, problem: false, growth: false };
      return activities[ws];
    };
    for (const r of state.weeklyReviews) getWeek(r.weekStart).review = true;
    for (const g of state.goals) for (const c of g.checkins) getWeek(startOfWeek(new Date(c.date + "T00:00:00"))).goal = true;
    for (const p of state.problems) if (p.status === "solved" && p.solvedAt) getWeek(startOfWeek(new Date(p.solvedAt + "T00:00:00"))).problem = true;
    for (const f of state.focus) if (f.source === "growth" && f.days.length > 0) getWeek(f.weekKey).growth = true;
    return activities;
  }, [state]);

  const pulse = useMemo(() => incubatorPulse(state), [state]);
  const lPulse = useMemo(() => labPulse(state), [state]);

  const td = today();
  const didToday =
    state.problems.some((p) => p.status === "solved" && (p.solvedAt ?? "").slice(0, 10) === td) ||
    state.contentItems.some((c) => c.status === "published" && (c.publishedAt ?? "").slice(0, 10) === td) ||
    state.weeklyReviews.some((r) => r.weekStart <= td);
  const dailyKey = `brainos.daily.${td}`;
  const [manualToday, setManualToday] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return localStorage.getItem(dailyKey) === "1";
    } catch {
      return false;
    }
  });
  const markToday = () => {
    const next = !manualToday;
    setManualToday(next);
    try {
      if (next) localStorage.setItem(dailyKey, "1");
      else localStorage.removeItem(dailyKey);
    } catch {
      /* ignore */
    }
  };
  const doneToday = didToday || manualToday;

  const mission = useMemo(() => {
    const picks: Mission[] = [];
    const weak = [...clarityBreakdown(state)].sort(
      (a, b) => (a.max ? a.earned / a.max : 1) - (b.max ? b.earned / b.max : 1)
    )[0];
    if (weak && weak.earned < weak.max) {
      picks.push({
        icon: Sparkles,
        kicker: "وضوح الرسالة",
        title: `ارفع «${weak.label}»`,
        desc: weak.tip,
        href: "/message",
        cta: "الحتة الضعيفة في رسالتك",
      });
    }
    const cluster = findIntersections(state)[0];
    if (cluster) {
      picks.push({
        icon: Radar,
        kicker: "خامة جديدة",
        title: `اكتب على تقاطع: ${intersectionLabel(cluster, state)}`,
        desc: "دقيقتين على نقطة التقاء اهتمامين بتطلّع فكرة فريدة.",
        href: "/passion",
        cta: "خامة محتوى",
      });
    }
    const prob = state.problems.find((p) => p.status !== "solved");
    if (prob) {
      picks.push({
        icon: Puzzle,
        kicker: "مشكلة حيّة",
        title: `شقّ صغير من «${prob.title}»`,
        desc: "خطوة صغيرة + درس سطّرته = دليل جديد على جدار رسالتك.",
        href: "/problems",
        cta: "اعمل خطوة",
      });
    }
    const book = (state.books ?? [])[0];
    if (book) {
      picks.push({
        icon: BookOpen,
        kicker: "مكتبتك",
        title: `افتح «${book.title}» ٥ دقايق`,
        desc: "٥ دقايق بالمكتبة = استثمار هادئ في رسالتك.",
        href: "/books",
        cta: "افتح الكتاب",
      });
    }
    const parked = state.parkedItems.find((p) => p.status === "incubating");
    if (parked) {
      picks.push({
        icon: Flame,
        kicker: "الحضانة",
        title: `ادفي «${parked.name}»`,
        desc: "زيارة دقيقة بتدفّي الحتة اللي بتهدا فيك.",
        href: "/incubator",
        cta: "زُره",
      });
    }
    picks.push({
      icon: Target,
      kicker: "الاتجاه",
      title: "ثبّت خطوة ناحية حلمك",
      desc: "افتح البوصلة أو المراجعة واكتب خطوة الأسبوع — المكتوب بيحصل.",
      href: "/compass",
      cta: "خطوة الأسبوع",
    });
    const dayNum = td.split("-").reduce((a, b) => a + Number(b), 0);
    return picks[dayNum % picks.length];
  }, [state, td]);

  const missionKey = `brainos.mission.${td}`;
  const [missionDone, setMissionDone] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return localStorage.getItem(missionKey) === "1";
    } catch {
      return false;
    }
  });
  const [msgExpanded, setMsgExpanded] = useState(false);
  const toggleMission = () => {
    const next = !missionDone;
    setMissionDone(next);
    try {
      if (next) localStorage.setItem(missionKey, "1");
      else localStorage.removeItem(missionKey);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    if (!state.onboarded) router.replace("/onboarding");
  }, [state.onboarded, router]);

  if (!state.onboarded) return null;

  const identityPct = progress.targetCount
    ? Math.round((progress.finalCount / progress.targetCount) * 100)
    : 0;

  const actions = clarityBreakdown(state)
    .filter((p) => p.earned < p.max)
    .sort((a, b) => b.max - b.earned - (a.max - a.earned))
    .slice(0, 3);

  return (
    <div className="flex flex-col gap-6">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-2 text-sm text-zinc-500">
          <Award className="size-4 text-amber-400" />
          <span className="font-feature-latin">{fmtDate(new Date().toISOString())}</span>
        </div>
        <h1 className="mt-1 text-2xl font-black sm:text-3xl">
          أهلاً، <span className="text-brain-gradient">{state.user.name || "متعدد الشغف"}</span> 👋
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          أنت مش لقب شغلانة — أنت نقطة التقاء اهتماماتك.
        </p>
      </motion.div>

      {/* 2-Column Responsive Bento: Daily Action (Right) + Focused Message (Left) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
        {/* Right Card: مهمة اليوم (Daily Execution) */}
        <GlassCard className="relative overflow-hidden border-fuchsia-400/25 flex flex-col justify-between h-full p-4 sm:p-5">
          <div aria-hidden className="absolute -end-12 -top-14 size-44 rounded-full bg-fuchsia-500/15 blur-3xl pointer-events-none" />
          
          <div className="relative flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brain-gradient text-white shadow-lg shadow-fuchsia-500/20">
                  <mission.icon className="size-4.5" />
                </span>
                <div>
                  <div className="text-[0.7rem] font-bold tracking-wide text-fuchsia-300">
                    مهمة اليوم · {mission.kicker}
                  </div>
                  <div className="font-black text-sm sm:text-base text-zinc-100 mt-0.5">
                    {mission.title}
                  </div>
                </div>
              </div>

              {missionDone && (
                <span className="rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-[0.62rem] font-bold px-2 py-0.5 shrink-0 flex items-center gap-1">
                  <Check className="size-3 stroke-[3]" />
                  <span>تمت اليوم</span>
                </span>
              )}
            </div>

            <p className="text-xs sm:text-sm leading-relaxed text-zinc-300/90 pr-0.5">
              {mission.desc}
            </p>
          </div>

          <div className="relative mt-4 flex items-center justify-between gap-2 pt-3 border-t border-white/5">
            <button
              type="button"
              onClick={toggleMission}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition cursor-pointer",
                missionDone
                  ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300 shadow-sm shadow-emerald-950/40"
                  : "border-white/10 bg-white/5 text-zinc-300 hover:border-emerald-400/30 hover:text-white"
              )}
            >
              <Check className={cn("size-3.5", missionDone && "text-emerald-300 stroke-[3]")} />
              {missionDone ? "تمت بنجاح ✓" : "سلّمتها"}
            </button>

            <Link
              href={mission.href}
              className="inline-flex items-center gap-1 rounded-lg bg-brain-gradient px-3 py-1.5 text-xs font-bold text-white transition hover:opacity-90 shadow-sm shadow-purple-900/30"
            >
              <span>{mission.cta}</span>
              <ChevronLeft className="size-3.5" />
            </Link>
          </div>
        </GlassCard>

        {/* Left Card: رسالتك المركزة (Identity & Reflection) */}
        {hasMsg ? (
          <GlassCard className="relative overflow-hidden border-violet-400/25 flex flex-col justify-between h-full p-4 sm:p-5">
            <div
              aria-hidden
              className="absolute -start-10 -top-14 size-44 rounded-full bg-brain-gradient/15 blur-3xl pointer-events-none"
            />
            
            <div className="relative flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-violet-500/20 border border-violet-400/25 text-violet-300 shadow-md shadow-violet-900/20">
                    <Wand2 className="size-4.5 text-violet-300" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[0.7rem] font-bold tracking-wide text-fuchsia-300 truncate">
                      {state.message.title ? `رسالتك: ${state.message.title}` : "رسالتك المركّزة (Message)"}
                    </div>
                  </div>
                </div>

                <Link
                  href="/message"
                  className="group flex shrink-0 items-center gap-1 text-xs font-bold text-violet-300 hover:text-violet-200 transition"
                >
                  <span>صقل الرسالة</span>
                  <ChevronLeft className="size-3.5 transition group-hover:-translate-x-0.5" />
                </Link>
              </div>

              <div className="relative rounded-xl border border-white/5 bg-white/[0.02] p-3 sm:p-3.5 flex flex-col justify-between mt-0.5 group">
                <Quote className="absolute top-2 left-2 size-6 text-white/5 rotate-180 pointer-events-none group-hover:text-white/10 transition" />
                <p className={cn(
                  "text-xs sm:text-[0.82rem] leading-relaxed text-zinc-200 font-medium transition-all",
                  !msgExpanded && "line-clamp-3 sm:line-clamp-4"
                )}>
                  «{state.message.draft}»
                </p>
                {state.message.draft.length > 120 && (
                  <button
                    type="button"
                    onClick={() => setMsgExpanded(!msgExpanded)}
                    className="text-[0.68rem] font-bold text-violet-300 hover:text-violet-200 mt-2 self-start cursor-pointer hover:underline flex items-center gap-1"
                  >
                    <span>{msgExpanded ? "طيّ النص ▲" : "قراءة الرسالة كاملة ▼"}</span>
                  </button>
                )}
              </div>
            </div>

            <div className="relative mt-3 flex items-center justify-between text-[0.68rem] text-zinc-400 pt-2.5 border-t border-white/5">
              <span className="flex items-center gap-1.5 text-zinc-400 truncate">
                <Sparkles className="size-3 text-fuchsia-400 shrink-0" />
                <span className="truncate">بوصلتك التوجيهية في كل نشاط</span>
              </span>
              <Link href="/message" className="shrink-0 text-violet-300 hover:underline">
                تحديث وتعديل ←
              </Link>
            </div>
          </GlassCard>
        ) : (
          <GlassCard className="border-dashed flex flex-col justify-between h-full p-4 sm:p-5">
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <Wand2 className="size-4 text-zinc-400" />
                <span className="text-xs text-zinc-400 font-bold">رسالتك المركزة</span>
              </div>
              <div className="font-bold text-sm text-zinc-200">اكتشف رسالتك من تقاطع اهتماماتك</div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                حدد من تخدم وما الأثر الذي تتركه ليتحول شغفك المتعدد إلى اتجاه واضح.
              </p>
            </div>
            <div className="mt-4 pt-2 border-t border-white/5 flex justify-end">
              <Link href="/message">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-brain-gradient px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:opacity-90 transition">
                  <Flame className="size-3.5" />
                  <span>صياغة أول مسودة</span>
                </span>
              </Link>
            </div>
          </GlassCard>
        )}
      </div>

      {dataPoints < 3 && (
        <GlassCard className="border-violet-400/25">
          <SectionLabel>
            <Sparkles className="size-4 text-fuchsia-300" />
            خلّي دماغك تشتغل في ٣ خطوات
          </SectionLabel>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              { n: "١", t: "انزل شغفك على الخريطة", d: "حط الاهتمامات اللي بتشعلك من غير ترتيب.", href: "/passion", a: "خريطة الشغف" },
              { n: "٢", t: "سجّل أول مشكلة", d: "المشكلة اللي عشتها = الخامة الخام لرسالتك.", href: "/problems", a: "بنك المشاكل" },
              { n: "٣", t: "حُط مسودة رسالة", d: "سطر واحد بيقول بتخدم مين وليه.", href: "/message", a: "الرسالة" },
            ].map((s) => (
              <Link
                key={s.n}
                href={s.href}
                className="group flex flex-col gap-2 rounded-xl border border-white/8 bg-white/[0.02] p-4 transition hover:border-violet-400/30 hover:bg-white/[0.05]"
              >
                <span className="font-feature-latin text-2xl font-black text-brain-gradient">{s.n}</span>
                <span className="text-sm font-bold">{s.t}</span>
                <span className="text-xs leading-relaxed text-zinc-500">{s.d}</span>
                <span className="mt-1 text-xs font-bold text-fuchsia-300">{s.a} ←</span>
              </Link>
            ))}
          </div>
        </GlassCard>
      )}

      <WeeklyFocusWidget />

          <GlassCard className="border-indigo-500/30 bg-indigo-500/5 mt-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex flex-col gap-1">
                <SectionLabel className="text-indigo-400"><Compass className="size-4" /> البوصلة (أنا توهت!)</SectionLabel>
                <span className="text-xs text-zinc-400">حاسس بتشتت أو إنك فقدت الشغف؟ خد نفس عميق وجاوب على الـ 9 أسئلة دول عشان ترتب أفكارك وتستعيد وضوحك.</span>
              </div>
              <Link href="/compass" className="w-full sm:w-auto">
                <GradientButton className="w-full py-2.5 px-6 font-bold shadow-lg shadow-indigo-500/20">
                  أبدأ جلسة استعادة التركيز
                </GradientButton>
              </Link>
            </div>
          </GlassCard>


      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          icon={<Sparkles className="size-5" />}
          label="التقدم نحو شخصيتك (Persona)"
          value={`${progress.finalCount}/${progress.targetCount || "–"}`}
          sub={
            <div className="flex items-center gap-2">
              <Progress value={identityPct} className="h-1.5 flex-1 bg-white/10" />
              <span className="font-feature-latin text-[0.65rem] tabular-nums">{identityPct}%</span>
            </div>
          }
          accent="violet"
        />
        <StatCard
          icon={<Puzzle className="size-5" />}
          label="مشاكل نشطة (Active problems)"
          value={activeNum}
          sub={
            <div className="flex items-center gap-2">
              <div className="w-20">
                <Sparkline data={spike} height={26} />
              </div>
              <span className="text-[0.65rem] text-zinc-500">
                <span className="font-feature-latin tabular-nums">{solvedNum}</span> محلولة
              </span>
            </div>
          }
          accent="fuchsia"
        />
        <StatCard
          icon={<Wand2 className="size-5" />}
          label="منشورات (Brand evidence)"
          value={publishedNum}
          sub={
            <Link href="/studio" className="text-[0.65rem] text-violet-300 hover:underline">
              محتوى بيتكلم عنك ←
            </Link>
          }
          accent="teal"
        />
      </div>

      {/* 1. إيقاعك الأسبوعي — آخر 12 أسبوع (بطاقة مخصصة بعرض كامل) */}
      <GlassCard className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <SectionLabel className="mb-0">
            <Flame className="size-4 text-amber-400" />
            <span>إيقاعك الأسبوعي — آخر 12 أسبوع</span>
          </SectionLabel>
          <span className="text-[0.68rem] text-zinc-500 font-medium">
            مراجعة · تسجيل أهداف · حل مشاكل · تطور شخصي
          </span>
        </div>
        <div className="w-full overflow-x-auto pb-1 no-scrollbar">
          <ActivityHeatGrid activities={weekHeat} weeks={12} />
        </div>
      </GlassCard>

      {/* 2. شبكة متوازنة تنفيذية بدون أي فراغات ميتة (Executive Balanced Grid) */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
        {/* Right (in RTL): بطاقة مقياس وضوح الرسالة */}
        <GlassCard className="flex flex-col items-center gap-4 text-center p-5 lg:col-span-5 self-start">
          <div className="w-full flex items-center justify-between border-b border-white/5 pb-2.5">
            <SectionLabel className="mb-0 text-xs text-zinc-400">
              <Sparkles className="size-3.5 text-fuchsia-400" />
              <span>مقياس وضوح الرسالة</span>
            </SectionLabel>
            <span className="text-[0.68rem] font-bold text-fuchsia-300 font-mono">
              {score}%
            </span>
          </div>

          <ProgressRing value={score} color={level.color} label="من 100" />

          <div>
            <div className="text-base font-black" style={{ color: level.color }}>
              {level.label}
            </div>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-zinc-400">{level.hint}</p>
          </div>

          <div className="w-full space-y-2" dir="rtl">
            {actions.map((p) => (
              <Link
                key={p.key}
                href="/message"
                className="flex items-start justify-between gap-2 rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2 text-right text-xs leading-relaxed text-zinc-300 transition hover:border-violet-400/30 hover:bg-white/[0.06]"
              >
                <span>💡 {p.tip}</span>
                <Badge variant="outline" className="shrink-0 bg-fuchsia-500/10 text-fuchsia-300 border-fuchsia-500/30 font-bold">
                  +{p.max - p.earned} نقطة
                </Badge>
              </Link>
            ))}
          </div>

          {actions.length === 0 && (
            <p className="text-xs font-bold text-emerald-300">الوضوح مكتمل بنسبة 100%! استمر في تعزيز أدلتك.</p>
          )}

          <Link
            href="/message"
            className="inline-flex items-center gap-1.5 rounded-lg border border-fuchsia-400/30 bg-fuchsia-500/10 px-4 py-2 text-xs font-bold text-fuchsia-300 transition hover:bg-fuchsia-500/20 hover:border-fuchsia-400/50 mt-1"
          >
            <span>ارفع وضوح رسالتك</span>
            <ChevronLeft className="size-3.5" />
          </Link>
        </GlassCard>

        {/* Left (in RTL): نبض المنظومة، بانر خامة الرسالة، والبداية السريعة */}
        <div className="flex flex-col gap-4 lg:col-span-7">
          {/* A. نبض الحضانة والمختبر متجاوران في بطاقتين متناسقتين */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* نبض الحضانة */}
            <GlassCard className="flex flex-col justify-between gap-3 p-4 border-amber-400/20 hover:border-amber-400/30 transition">
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Home className="size-4 text-amber-300" />
                    <span className="text-xs font-black text-white">نبض الحضانة</span>
                  </div>
                  <Link href="/incubator" className="text-[0.68rem] font-bold text-amber-300 hover:underline">
                    الحضانة ←
                  </Link>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                  {pulse.count === 0 ? (
                    "الحضانة هادئة — كل شغفك نشط ومتحرك."
                  ) : (
                    <>
                      <span className="font-feature-latin font-bold tabular-nums text-amber-300">{pulse.count}</span> عناصر دافئة
                      {pulse.warmest && (
                        <>
                          {" · "}الأدفى: <span className="font-bold text-amber-200">{pulse.warmest.name}</span>{" "}
                          <span className="font-feature-latin tabular-nums">({pulse.warmest.value}%)</span>
                        </>
                      )}
                    </>
                  )}
                </p>
              </div>
              <div className="border-t border-white/5 pt-2 text-[0.62rem] text-zinc-500">
                آخر زيارة:{" "}
                <span className="font-feature-latin font-bold text-zinc-400">
                  {pulse.lastVisitDays === null ? "–" : pulse.lastVisitDays === 0 ? "اليوم" : `منذ ${pulse.lastVisitDays} يوم`}
                </span>
              </div>
            </GlassCard>

            {/* نبض المختبر */}
            <GlassCard className="flex flex-col justify-between gap-3 p-4 border-violet-400/20 hover:border-violet-400/30 transition">
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FlaskConical className="size-4 text-violet-300" />
                    <span className="text-xs font-black text-white">نبض المختبر</span>
                  </div>
                  <Link href="/experiments" className="text-[0.68rem] font-bold text-violet-300 hover:underline">
                    المختبر ←
                  </Link>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                  {lPulse.active === 0 && lPulse.promoted === 0 ? (
                    "المختبر متاح — جرب شغفك 30 يوماً قبل أن تحكم عليه."
                  ) : (
                    <>
                      <span className="font-feature-latin font-bold tabular-nums text-violet-300">{lPulse.active}</span> تجارب شغالة
                      {" · "}الترقية:{" "}
                      <span className="font-feature-latin font-bold tabular-nums text-fuchsia-300">{lPulse.promoteRate}%</span>
                    </>
                  )}
                </p>
              </div>
              <div className="border-t border-white/5 pt-2 text-[0.62rem] text-zinc-500">
                اترفّع {lPulse.promoted} · اتحضّن {lPulse.parked} · اتساب {lPulse.released}
              </div>
            </GlassCard>
          </div>

          {/* B. بانر ذكي ومحكم: خامة رسالتك أو النمط المكتشف */}
          {patterns.length > 0 ? (
            <GlassCard className="p-4 border-amber-400/30 bg-amber-500/5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-amber-500/20 text-amber-300">
                    <BrainMark className="size-5" />
                  </div>
                  <div>
                    <div className="text-xs font-black text-amber-300">براند بيتولد من هنا</div>
                    <p className="mt-0.5 text-xs leading-relaxed text-zinc-300">
                      لاحظنا نمطاً واعداً: معظم مشاكلك المحلولة في جانب{" "}
                      <Badge variant="outline" className="mx-1 bg-amber-500/15 text-amber-200 border-amber-500/30 font-bold">
                        {patterns[0].area}
                      </Badge>
                      — هذا حجر أساس قوي لرسالتك.
                    </p>
                  </div>
                </div>
                <Link href="/problems" className="shrink-0 text-xs font-bold text-amber-300 hover:underline">
                  استكشف المشاكل ←
                </Link>
              </div>
            </GlassCard>
          ) : (
            <GlassCard className="p-4 border-violet-500/20 bg-gradient-to-l from-violet-500/10 via-fuchsia-500/5 to-transparent">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <BrainMark className="size-9 rounded-xl shrink-0" iconClassName="size-5" />
                  <div>
                    <div className="text-xs font-black text-white">مشاكلك = خامة رسالتك الحقيقية</div>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      حل 3 مشاكل واقعية في نفس المجال، وسيتحول حلها تلقائياً إلى ركائز وقوة لرسالتك.
                    </p>
                  </div>
                </div>
                <Link
                  href="/problems"
                  className="shrink-0 text-xs font-bold text-violet-300 hover:text-violet-200 transition"
                >
                  بنك المشاكل ←
                </Link>
              </div>
            </GlassCard>
          )}

          {/* C. بداية سريعة (Quick Actions) */}
          <GlassCard className="p-4">
            <SectionLabel className="mb-2.5 text-xs text-zinc-300">
              <Sparkles className="size-3.5 text-fuchsia-400" />
              <span>إجراءات سريعة ومباشرة (Quick Actions)</span>
            </SectionLabel>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {QUICK_ADD.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="group flex flex-col items-start gap-1.5 rounded-xl border border-white/5 bg-white/[0.02] p-2.5 transition hover:border-violet-400/30 hover:bg-white/[0.05]"
                  >
                    <div className="grid size-7 place-items-center rounded-lg bg-violet-500/15 text-violet-300 transition group-hover:bg-brain-gradient group-hover:text-white">
                      <Icon className="size-3.5" />
                    </div>
                    <span className="text-xs font-bold text-zinc-200 group-hover:text-white">{item.label}</span>
                    <span className="text-[0.62rem] text-zinc-500">{item.hint}</span>
                  </Link>
                );
              })}
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
