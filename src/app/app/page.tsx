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
  BrainCircuit,
  Check,
  Compass,
  History,
  Home,
  FlaskConical,
  BookOpen,
} from "lucide-react";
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

function relativeTime(iso: string): string {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "لحظات";
  if (mins < 60) return `منذ ${mins} دقيقة`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `منذ ${hours} ساعة`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "منذ يوم";
  if (days < 7) return `منذ ${days} أيام`;
  const weeks = Math.floor(days / 7);
  if (weeks === 1) return "منذ أسبوع";
  if (weeks < 5) return `منذ ${weeks} أسابيع`;
  return fmtDate(iso);
}

function buildFeed(s: BrainState) {
  type E = {
    id: string;
    ts: number;
    icon: string;
    title: React.ReactNode;
    href: string;
  };
  const items: E[] = [];
  for (const p of s.problems) {
    if (p.createdAt) {
      items.push({ id: `p-${p.id}`, ts: new Date(p.createdAt).getTime(), icon: "problem", title: `سجّلت مشكلة: ${p.title}`, href: "/problems" });
    }
    if (p.status === "solved" && p.solvedAt) {
      items.push({ id: `ps-${p.id}`, ts: new Date(p.solvedAt).getTime(), icon: "solved", title: `حلّيت مشكلة: ${p.title}`, href: "/problems" });
    }
  }
  for (const c of s.contentItems) {
    if (c.publishedAt) {
      items.push({ id: `cp-${c.id}`, ts: new Date(c.publishedAt).getTime(), icon: "published", title: `نشرت: ${c.title}`, href: "/studio" });
    } else if (c.createdAt) {
      items.push({ id: `cc-${c.id}`, ts: new Date(c.createdAt).getTime(), icon: "content", title: `أضفت محتوى للمكتبة: ${c.title}`, href: "/studio" });
    }
  }
  if (s.weeklyReviews.length) {
    const r = [...s.weeklyReviews].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
    items.push({ id: `w-${r.id}`, ts: new Date(r.createdAt).getTime(), icon: "review", title: "ختمت مراجعة الأسبوع", href: "/review" });
  }
  for (const g of s.goals) {
    if (g.createdAt) items.push({ id: `g-${g.id}`, ts: new Date(g.createdAt).getTime(), icon: "goal", title: `حدّدت هدف: ${g.title}`, href: "/goals" });
  }
  for (const sk of s.skills) {
    if (sk.createdAt) items.push({ id: `sk-${sk.id}`, ts: new Date(sk.createdAt).getTime(), icon: "skill", title: `أضفت مهارة: ${sk.name}`, href: "/skills" });
  }
  for (const n of s.notes) {
    if (n.createdAt) items.push({ id: `n-${n.id}`, ts: new Date(n.createdAt).getTime(), icon: "note", title: `كتبت مذكرة في مكتبتك`, href: "/library" });
  }
  return items.sort((a, b) => b.ts - a.ts).slice(0, 8);
}

const FEED_MARK: Record<string, string> = {
  problem: "•",
  solved: "✓",
  published: "✓",
  content: "▤",
  review: "★",
  goal: "◆",
  skill: "▲",
  note: "▣",
};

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
  const feed = useMemo(() => buildFeed(state), [state]);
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
      href: "/focus",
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
          أهلاً، <span className="text-brain-gradient">{state.user.name || "صرصار"}</span> 👋
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          أنت مش لقب شغلانة — أنت نقطة التقاء اهتماماتك.
        </p>
      </motion.div>

      <GlassCard className="relative overflow-hidden border-fuchsia-400/25">
        <div aria-hidden className="absolute -end-12 -top-14 size-44 rounded-full bg-fuchsia-500/15 blur-3xl" />
        <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brain-gradient text-white shadow-lg shadow-fuchsia-500/20">
              <mission.icon className="size-5" />
            </span>
            <div className="min-w-0">
              <div className="text-xs font-bold tracking-wide text-fuchsia-300">
                مهمة اليوم · {mission.kicker}
              </div>
              <div className="mt-1 truncate font-black sm:text-lg">{mission.title}</div>
              <p className="mt-0.5 text-sm leading-relaxed text-zinc-400">{mission.desc}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
            <button
              onClick={toggleMission}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold transition",
                missionDone
                  ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                  : "border-white/10 bg-white/5 text-zinc-300 hover:border-emerald-400/30"
              )}
            >
              <Check className={cn("size-4", missionDone && "text-emerald-300")} />
              {missionDone ? "تمت اليوم ✓" : "سلّمتها"}
            </button>
            <Link
              href={mission.href}
              className="inline-flex items-center gap-1 rounded-lg bg-brain-gradient px-3 py-2 text-xs font-bold text-white transition hover:opacity-90"
            >
              {mission.cta}
              <ChevronLeft className="size-4" />
            </Link>
          </div>
        </div>
      </GlassCard>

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

      {hasMsg ? (
        <GlassCard className="relative overflow-hidden border-violet-400/20">
          <div
            aria-hidden
            className="absolute -left-10 -top-16 size-48 rounded-full bg-brain-gradient/20 blur-3xl animate-pulse-glow"
          />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-brain-gradient text-white">
                <Wand2 className="size-5" />
              </div>
              <div>
                <div className="text-xs font-bold tracking-wide text-fuchsia-300">
                  {state.message.title ? `رسالتك: ${state.message.title}` : "رسالتك المركّزة (Message)"}
                </div>
                <p className="mt-1 max-w-xl text-lg font-bold leading-relaxed">
                  «{state.message.draft}»
                </p>
              </div>
            </div>
            <Link
              href="/message"
              className="group flex shrink-0 items-center gap-1 self-end text-sm font-bold text-violet-300 hover:text-violet-200 sm:self-auto"
            >
              صقل الرسالة
              <ChevronLeft className="size-4 transition group-hover:-translate-x-0.5" />
            </Link>
          </div>
        </GlassCard>
      ) : (
        <GlassCard className="border-dashed">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-sm text-zinc-400">لسه مفيش رسالة مركزة</div>
              <div className="font-bold">اكتشف رسالتك من تقاطع اهتماماتك</div>
            </div>
            <Link href="/passion">
              <span className="inline-flex items-center gap-2 rounded-lg bg-brain-gradient px-4 py-2 text-sm font-bold text-white">
                <Flame className="size-4" />
                ابدأ من محرك الشغف
              </span>
            </Link>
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

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <GlassCard className="flex flex-col items-center gap-3 text-center lg:col-span-2">
          <ProgressRing value={score} color={level.color} label="من 100" />
          <div>
            <div className="font-bold" style={{ color: level.color }}>
              {level.label}
            </div>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-zinc-400">{level.hint}</p>
          </div>
          <div className="w-full space-y-2" dir="rtl">
            {actions.map((p) => (
              <Link
                key={p.key}
                href="/message"
                className="flex items-start justify-between gap-2 rounded-lg bg-white/[0.03] px-3 py-2 text-right text-xs leading-relaxed text-zinc-400 transition hover:bg-white/[0.06]"
              >
                <span>💡 {p.tip}</span>
                <Badge variant="outline" className="shrink-0 bg-fuchsia-500/10 text-fuchsia-300">
                  +{p.max - p.earned} نقطة
                </Badge>
              </Link>
            ))}
          </div>
          {actions.length === 0 && (
            <p className="text-xs font-bold text-emerald-300">الوضوح مكتمل! خليك منتظم.</p>
          )}
          <Link href="/message" className="text-sm font-bold text-fuchsia-300 hover:underline">
            ارفع وضوح رسالتك
          </Link>
        </GlassCard>

        <div className="flex flex-col gap-4 lg:col-span-3">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <GlassCard className="sm:col-span-2">
              <div className="mb-3 flex items-center justify-between">
                <SectionLabel className="mb-0">
                  <Flame className="size-4 text-amber-300" />
                  إيقاعك الأسبوعي — آخر 12 أسبوع
                </SectionLabel>
                <span className="text-[0.62rem] text-zinc-600">
                  مراجعة · تسجيل أهداف · حل مشاكل · تطور شخصي
                </span>
              </div>
              <ActivityHeatGrid activities={weekHeat} weeks={12} />
            </GlassCard>

            <GlassCard>
              <SectionLabel>
                <History className="size-4 text-cyan-300" />
                آخر نشاط (Action feed)
              </SectionLabel>
              <div className="flex flex-col gap-2.5">
                {feed.length === 0 && (
                  <p className="text-xs leading-relaxed text-zinc-500">
                    مفيش نشاط لسه — أول خطوة: اضف اهتمام أو سجّل مشكلة.
                  </p>
                )}
                {feed.map((e) => (
                  <Link
                    key={e.id}
                    href={e.href}
                    className="group flex items-center gap-2.5 rounded-lg px-2 py-1.5 transition hover:bg-white/[0.04]"
                  >
                    <span
                      className={cn(
                        "grid size-7 shrink-0 place-items-center rounded-lg text-[0.65rem] font-black",
                        e.icon === "solved" || e.icon === "published"
                          ? "bg-emerald-500/15 text-emerald-300"
                          : e.icon === "review"
                            ? "bg-amber-500/15 text-amber-300"
                            : "bg-violet-500/15 text-violet-300"
                      )}
                    >
                      {FEED_MARK[e.icon] ?? "•"}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-xs font-medium text-zinc-300 group-hover:text-white">
                      {e.title}
                    </span>
                    <span className="shrink-0 text-[0.62rem] text-zinc-600">{relativeTime(new Date(e.ts).toISOString())}</span>
                  </Link>
                ))}
              </div>
            </GlassCard>

            {patterns.length > 0 ? (
              <GlassCard className="border-amber-400/20">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-bold text-amber-300">براند بيتولد من هنا</div>
                    <p className="mt-1 text-sm leading-relaxed text-zinc-400">
                      لاحظنا نمط: معظم مشاكلك المحلولة في{" "}
                      <Badge variant="outline" className="mx-0.5 bg-amber-500/10 text-amber-200">
                        {patterns[0].area}
                      </Badge>
                      . ده ممكن يكون جزء من رسالتك.
                    </p>
                  </div>
                  <Link href="/problems" className="shrink-0 text-xs font-bold text-amber-300 hover:underline">
                    استكشف ←
                  </Link>
                </div>
              </GlassCard>
            ) : (
              <GlassCard>
                <div className="flex items-center gap-3">
                  <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-500/15 text-amber-300">
                    <BrainCircuit className="size-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold">مشاكلك = خامة رسالتك</div>
                    <p className="text-xs text-zinc-400">
                      حُل 3 مشاكل في نفس المجال وهتلاقي رسالة بتنولد تلقائيًا.
                    </p>
                  </div>
                </div>
              </GlassCard>
            )}
          </div>

          <GlassCard className="sm:col-span-2">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <Home className="size-4 text-amber-300" />
                  <span className="text-sm font-black">نبض الحضانة</span>
                </div>
                <p className="mt-1 text-xs text-zinc-400">
                  {pulse.count === 0 ? (
                    "الحضانة فاضية — كل شغفك شغال ودمه عالي."
                  ) : (
                    <>
                      <span className="font-feature-latin font-bold tabular-nums text-amber-300">{pulse.count}</span>{" "}
                      عنصر دافي
                      {pulse.warmest && (
                        <>
                          {" · "}الأدفى: <span className="font-bold text-amber-200">{pulse.warmest.name}</span>{" "}
                          <span className="font-feature-latin tabular-nums">({pulse.warmest.value}%)</span>
                        </>
                      )}
                      {" · "}آخر زيارة:
                      <span className="font-feature-latin tabular-nums">
                        {" "}{pulse.lastVisitDays === null ? "–" : pulse.lastVisitDays === 0 ? "النهاردة" : `${pulse.lastVisitDays} يوم`}
                      </span>
                    </>
                  )}
                </p>
              </div>
              <Link href="/incubator" className="shrink-0 text-xs font-bold text-amber-300 hover:underline">
                الحضانة ←
              </Link>
            </div>
          </GlassCard>

          <GlassCard className="sm:col-span-2">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <FlaskConical className="size-4 text-violet-300" />
                  <span className="text-sm font-black">نبض المختبر</span>
                </div>
                <p className="mt-1 text-xs text-zinc-400">
                  {lPulse.active === 0 && lPulse.promoted === 0 ? (
                    "المختبر فاضي — جرب شغفك 30 يوم قبل ما تحكم عليه."
                  ) : (
                    <>
                      <span className="font-feature-latin font-bold tabular-nums text-violet-300">{lPulse.active}</span>{" "}
                      تجربة شغالة · اترفّع {lPulse.promoted} · اتحضّن {lPulse.parked} · اتساب{" "}
                      {lPulse.released}
                      {" · "}نسبة الترقية{" "}
                      <span className="font-feature-latin font-bold tabular-nums text-fuchsia-300">{lPulse.promoteRate}%</span>
                    </>
                  )}
                </p>
              </div>
              <Link href="/experiments" className="shrink-0 text-xs font-bold text-violet-300 hover:underline">
                المختبر ←
              </Link>
            </div>
          </GlassCard>

          <GlassCard>
            <SectionLabel>
              <Sparkles className="size-4 text-fuchsia-300" />
              بداية سريعة (Quick add)
            </SectionLabel>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {QUICK_ADD.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="group flex flex-col items-start gap-2 rounded-xl border border-white/8 bg-white/[0.02] p-3 transition hover:border-violet-400/30 hover:bg-white/[0.05]"
                  >
                    <div className="grid size-8 place-items-center rounded-lg bg-violet-500/15 text-violet-300 transition group-hover:bg-brain-gradient group-hover:text-white">
                      <Icon className="size-4" />
                    </div>
                    <span className="text-xs font-bold">{item.label}</span>
                    <span className="text-[0.65rem] text-zinc-500">{item.hint}</span>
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
