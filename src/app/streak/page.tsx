"use client";

import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Flame,
  Sparkles,
  Trophy,
  Calendar,
  ChevronRight,
  ChevronLeft,
  Plus,
  CheckCircle2,
  TrendingUp,
  Award,
  Zap,
  Layers,
  Clock,
  Target,
  Puzzle,
  BookOpen,
  Clapperboard,
  Radar,
  CalendarDays,
  History,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useBrain } from "@/components/store";
import {
  calculateStreak,
  calculatePeakWeek,
  getMonthConsistency,
  STREAK_TIERS,
  DailyAccomplishment,
  AR_WEEKDAYS,
} from "@/lib/streak";
import {
  GlassCard,
  PageHeader,
  StatCard,
  SectionLabel,
  celebrate,
} from "@/components/ui-extras";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { StreakDialog } from "@/components/streak-dialog";
import { AccomplishmentsArchiveDialog } from "@/components/accomplishments-archive-dialog";
import { TierBadgeIcon, TierEmblem } from "@/components/tier-icon";

type StreakTab = "overview" | "peak" | "calendar" | "tiers";

export default function StreakPage() {
  const { state, actions } = useBrain();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<StreakTab>("overview");

  // Month navigation state
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());

  // Selected day for inspection
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  // Quick manual win form
  const [manualTitle, setManualTitle] = useState("");
  const [manualCategory, setManualCategory] = useState<
    "planner" | "schedule" | "problem" | "goal" | "journal" | "studio" | "review" | "manual"
  >("manual");

  // Computations
  const streak = useMemo(() => calculateStreak(state), [state]);
  const peakWeek = useMemo(() => calculatePeakWeek(state), [state]);
  const monthData = useMemo(
    () => getMonthConsistency(state, viewYear, viewMonth),
    [state, viewYear, viewMonth]
  );

  const { tier, isAchievedToday, currentStreak, bestStreak, totalActiveDays, todayAccomplishments } =
    streak;

  const nextTier = STREAK_TIERS.find((t) => t.level === tier.level + 1);
  const daysToNextTier = nextTier ? Math.max(0, nextTier.minDays - currentStreak) : 0;

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitle.trim()) return;
    actions.addStreakLog(manualTitle.trim(), undefined, manualCategory);
    setManualTitle("");
    celebrate("streak");
  };

  const inspectedAccomplishments = useMemo(() => {
    if (!selectedDate) return [];
    return streak.accomplishmentsByDate.get(selectedDate) ?? [];
  }, [selectedDate, streak.accomplishmentsByDate]);

  return (
    <div className="flex flex-col gap-6">
      {/* Platform Native Header */}
      <PageHeader
        icon={<Flame className="size-6 text-amber-400" />}
        title="شعلة الاستمرارية وأسبوع الذروة"
        subtitle="محرك الزخم لمتعدد الشغف: حافظ على شعلتك مشتعلة بأي إنجاز يومي، واكتشف أسبوع الذروة الأفضل في تاريخك."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              onClick={() => setArchiveOpen(true)}
              variant="outline"
              className="gap-2 border-white/10 hover:bg-white/5 text-zinc-300 hover:text-white font-bold text-xs h-9 px-3.5 shadow-sm"
            >
              <History className="size-4 text-sky-400" />
              <span>سجل الإنجازات الشامل</span>
            </Button>
            <Button
              onClick={() => setDialogOpen(true)}
              className="gap-2 bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs h-9 px-3.5 shadow-md shadow-amber-500/20"
            >
              <Flame className="size-4" />
              <span>نافذة الشعلة</span>
            </Button>
          </div>
        }
      />

      {/* Top 4 Stat Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 sm:gap-4">
        <StatCard
          icon={<Flame className={cn("size-5", isAchievedToday ? "text-amber-400 animate-pulse" : "text-zinc-500")} />}
          label="السلسلة الحالية"
          value={currentStreak}
          sub={
            isAchievedToday ? (
              <span className="text-emerald-400 font-bold">مشتعلة اليوم 🔥</span>
            ) : currentStreak > 0 ? (
              <span className="text-amber-400 font-bold">في الانتظار ⏳</span>
            ) : (
              <span className="text-zinc-500">خامدة</span>
            )
          }
          accent="amber"
        />

        <StatCard
          icon={<Trophy className="size-5 text-amber-400" />}
          label="الرقم القياسي التاريخي"
          value={bestStreak}
          sub={<span className="text-zinc-400">أطول سلسلة متتالية</span>}
          accent="violet"
        />

        <StatCard
          icon={<CalendarDays className="size-5 text-sky-400" />}
          label="إجمالي الأيام المنجزة"
          value={totalActiveDays}
          sub={<span className="text-zinc-400">يوماً سجلت فيه إنجازات</span>}
          accent="fuchsia"
        />

        <StatCard
          icon={<Zap className="size-5 text-teal-400" />}
          label="التزام هذا الشهر"
          value={`${monthData.consistencyPercentage}%`}
          sub={<span className="text-zinc-400">{monthData.activeDays} من {monthData.elapsedDays} يوماً</span>}
          accent="teal"
        />
      </div>

      {/* Navigation Tabs Bar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-white/5 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("overview")}
          className={cn(
            "flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition",
            activeTab === "overview"
              ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-[0_0_15px_rgba(245,158,11,0.15)]"
              : "bg-white/[0.02] text-zinc-400 hover:text-white border border-white/8 hover:bg-white/5"
          )}
        >
          <Flame className="size-3.5" />
          <span>الشعلة وإنجازات اليوم</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("peak")}
          className={cn(
            "flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition",
            activeTab === "peak"
              ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-[0_0_15px_rgba(245,158,11,0.15)]"
              : "bg-white/[0.02] text-zinc-400 hover:text-white border border-white/8 hover:bg-white/5"
          )}
        >
          <Trophy className="size-3.5" />
          <span>أسبوع الذروة الأفضل</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("calendar")}
          className={cn(
            "flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition",
            activeTab === "calendar"
              ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-[0_0_15px_rgba(245,158,11,0.15)]"
              : "bg-white/[0.02] text-zinc-400 hover:text-white border border-white/8 hover:bg-white/5"
          )}
        >
          <Calendar className="size-3.5" />
          <span>التقويم الشهري للاستمرارية</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("tiers")}
          className={cn(
            "flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition",
            activeTab === "tiers"
              ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-[0_0_15px_rgba(245,158,11,0.15)]"
              : "bg-white/[0.02] text-zinc-400 hover:text-white border border-white/8 hover:bg-white/5"
          )}
        >
          <Layers className="size-3.5" />
          <span>مستويات الشعلة</span>
        </button>
      </div>

      {/* TAB 1: OVERVIEW & TODAY */}
      {activeTab === "overview" && (
        <div className="flex flex-col gap-6">
          <GlassCard className="relative overflow-hidden p-6 sm:p-7">
            {/* Ambient Background Glow */}
            <div
              className="pointer-events-none absolute -top-24 right-1/4 h-64 w-64 rounded-full blur-[100px] transition-all duration-700"
              style={{
                backgroundColor: isAchievedToday ? tier.glowColor : "rgba(113, 113, 122, 0.1)",
              }}
            />

            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              {/* Flame Visual & Info */}
              <div className="flex items-center gap-4 sm:gap-5">
                <div className="relative flex size-20 sm:size-24 shrink-0 items-center justify-center">
                  {isAchievedToday ? (
                    <motion.div
                      initial={{ scale: 0.9 }}
                      animate={{ scale: [1, 1.06, 1] }}
                      transition={{ repeat: Infinity, duration: 2.2, ease: "easeInOut" }}
                      className={cn(
                        "relative flex size-16 sm:size-20 items-center justify-center rounded-2xl bg-gradient-to-tr shadow-2xl transition-all",
                        tier.flameGradient
                      )}
                      style={{
                        boxShadow: `0 0 35px ${tier.glowColor}`,
                      }}
                    >
                      <Flame className="size-9 sm:size-11 text-white drop-shadow-md" />
                      <motion.span
                        animate={{ rotate: 360 }}
                        transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
                        className="absolute -top-1 -right-1 text-xs"
                      >
                        ✨
                      </motion.span>
                    </motion.div>
                  ) : (
                    <div className="relative flex size-16 sm:size-20 items-center justify-center rounded-2xl border border-zinc-700/60 bg-zinc-900/90 shadow-inner">
                      <Flame className="size-9 sm:size-11 text-zinc-600 animate-pulse" />
                      <span className="absolute bottom-1 text-[0.55rem] font-bold text-zinc-500 font-mono">
                        خامدة
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[0.7rem] font-bold",
                        isAchievedToday
                          ? cn(tier.bgBadge, tier.textBadge, tier.borderBadge)
                          : "bg-zinc-800 text-zinc-400 border-zinc-700"
                      )}
                    >
                      <TierBadgeIcon level={tier.level} size="xs" />
                      <span>{tier.name}</span>
                    </span>
                    <span className="text-[0.65rem] text-zinc-500 font-mono">({tier.enName})</span>
                  </div>

                  <h3 className="text-xl sm:text-2xl font-black text-white">
                    {currentStreak > 0 ? (
                      <span>
                        {currentStreak} {currentStreak === 1 ? "يوم" : "أيام"}{" "}
                        <span className="text-zinc-400 text-sm font-normal">استمرارية متتالية</span>
                      </span>
                    ) : (
                      <span>أشعل شعلتك الأولى اليوم</span>
                    )}
                  </h3>

                  <p className="max-w-md text-xs leading-relaxed text-zinc-400">
                    {isAchievedToday ? (
                      <span className="text-emerald-300 font-medium">
                        ✓ شعلة اليوم مشتعلة! تم تسجيل {todayAccomplishments.length} إنجازات حتى الآن.
                      </span>
                    ) : currentStreak > 0 ? (
                      <span className="text-amber-300/90">
                        ⏳ الشعلة في وضع الانتظار — أنجز أي مهمة قبل نهاية اليوم لتستمر سلسلتك!
                      </span>
                    ) : (
                      <span>
                        أي مهمة تنجزها (درس، مشكلة، هدف، تدوين) ستوقد أول شرارة في سلسلتك.
                      </span>
                    )}
                  </p>
                </div>
              </div>

              {/* Progress to Next Tier */}
              {nextTier && currentStreak > 0 && (
                <div className="flex flex-col gap-2 rounded-xl border border-white/5 bg-white/[0.02] p-3.5 sm:w-64 shrink-0">
                  <div className="flex items-center justify-between text-[0.7rem] font-bold text-zinc-300">
                    <span className="flex items-center gap-1 text-zinc-400">
                      <TrendingUp className="size-3 text-sky-400" />
                      المستوى القادم: {nextTier.name}
                    </span>
                    <span className="text-sky-300 font-mono">
                      باقي {daysToNextTier} {daysToNextTier === 1 ? "يوم" : "أيام"}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/5">
                    <div
                      className="h-full bg-gradient-to-r from-sky-400 to-indigo-500 transition-all duration-500"
                      style={{
                        width: `${Math.min(100, Math.round((currentStreak / nextTier.minDays) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Quick Logging Input */}
            <form
              onSubmit={handleManualSubmit}
              className="mt-6 flex flex-col gap-2 rounded-xl border border-white/8 bg-black/30 p-2.5 sm:flex-row sm:items-center"
            >
              <div className="flex flex-1 items-center gap-2">
                <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-amber-500/10 text-amber-400">
                  <Zap className="size-3" />
                </span>
                <Input
                  value={manualTitle}
                  onChange={(e) => setManualTitle(e.target.value)}
                  placeholder="سجّل إنجازاً يدوياً سريعاً (مثال: قراءة 20 صفحة، تمرين، تلخيص بودكاست...)"
                  className="h-8 border-none bg-transparent text-xs text-white placeholder:text-zinc-500 focus-visible:ring-0"
                />
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={manualCategory}
                  onChange={(e) => setManualCategory(e.target.value as any)}
                  className="h-8 rounded-lg border border-white/10 bg-[#12121a] px-2 text-xs text-zinc-300 outline-none"
                >
                  <option value="manual">⚡ إنجاز عام</option>
                  <option value="planner">📚 مخطط الدراسة</option>
                  <option value="schedule">📅 الجدول الأسبوعي</option>
                  <option value="problem">🧩 بنك المشاكل</option>
                  <option value="goal">🎯 هدف شخصي</option>
                  <option value="journal">✍️ تدوين ويوميات</option>
                  <option value="studio">🎬 الاستوديو</option>
                </select>

                <Button
                  type="submit"
                  disabled={!manualTitle.trim()}
                  size="sm"
                  className="h-8 px-3 gap-1 bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs shrink-0 shadow-md shadow-amber-500/20"
                >
                  <Plus className="size-3" />
                  <span>إشعال الإنجاز</span>
                </Button>
              </div>
            </form>
          </GlassCard>

          {/* Today's Accomplishments Card */}
          <GlassCard className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 pb-3">
              <SectionLabel className="mb-0">
                <CheckCircle2 className="size-4 text-emerald-400" />
                سجل إنجازات اليوم ({todayAccomplishments.length})
              </SectionLabel>
              <div className="flex items-center gap-2">
                <span className="text-[0.65rem] text-zinc-500 hidden sm:inline">
                  تتجدد تلقائياً كل يوم بدون تراكم
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setArchiveOpen(true)}
                  className="h-7 px-2.5 text-xs text-sky-400 hover:text-sky-300 hover:bg-sky-500/10 gap-1.5 font-bold"
                >
                  <History className="size-3.5" />
                  <span>عرض الأرشيف الشامل</span>
                </Button>
              </div>
            </div>

            {todayAccomplishments.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-8 text-center">
                <span className="grid size-10 place-items-center rounded-xl bg-white/5 text-zinc-500">
                  <Flame className="size-4" />
                </span>
                <span className="text-xs font-bold text-zinc-300">لم يتم تسجيل أي إنجاز لليوم بعد</span>
                <span className="max-w-xs text-[0.65rem] text-zinc-500">
                  حل مشكلة، أتمم درساً في مخطط الدراسة، أو استخدم شريط الإنجاز السريع أعلاه لتشعل الشعلة فوراً.
                </span>
              </div>
            ) : (
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {todayAccomplishments.map((item) => (
                  <div
                    key={item.id}
                    className="group flex items-start justify-between gap-2.5 rounded-xl border border-white/5 bg-white/[0.02] p-3 text-xs text-zinc-200 transition hover:bg-white/[0.04]"
                  >
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <CheckCircle2 className="size-4 shrink-0 mt-0.5 text-emerald-400" />
                      <div className="min-w-0 flex-1">
                        <p className="break-words whitespace-normal text-xs font-semibold leading-relaxed text-zinc-100">
                          {item.title}
                        </p>
                        <span className="text-[0.65rem] text-zinc-400 block mt-0.5">
                          {item.source}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 mt-0.5">
                      <Badge className="bg-white/10 text-zinc-300 text-[0.62rem] font-normal">
                        {item.categoryLabel}
                      </Badge>
                      <button
                        type="button"
                        title="حذف والتراجع عن الإنجاز من السجل"
                        onClick={() => {
                          actions.deleteAccomplishment(item.id);
                          toast.success("تم الحذف والتراجع عن الإنجاز");
                        }}
                        className="rounded-lg p-1 text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition opacity-80 group-hover:opacity-100"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
        </div>
      )}

      {/* TAB 2: PEAK PERFORMANCE WEEK */}
      {activeTab === "peak" && (
        <GlassCard className="flex flex-col gap-5 p-5 sm:p-6 border-amber-500/20 bg-gradient-to-br from-amber-500/[0.03] to-transparent">
          <div className="flex items-center justify-between border-b border-white/5 pb-3">
            <SectionLabel className="mb-0 text-amber-300">
              <Trophy className="size-4 text-amber-400" />
              تحليل أسبوع الذروة الأفضل (Peak Performance Week)
            </SectionLabel>
            {peakWeek?.isCurrentWeek && (
              <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30">
                الأسبوع الحالي هو الذروة! 🔥
              </Badge>
            )}
          </div>

          {peakWeek ? (
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-white/5 pb-3">
                <div>
                  <span className="text-xs text-zinc-400">الفترة الزمنية للأسبوع:</span>
                  <h3 className="text-base font-black text-white">
                    {peakWeek.weekStart} إلى {peakWeek.weekEnd}
                  </h3>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-center">
                    <span className="block text-[0.62rem] text-zinc-500">إجمالي الإنجازات</span>
                    <span className="text-lg font-black text-amber-400 font-mono">
                      {peakWeek.totalAccomplishments}
                    </span>
                  </div>
                  <div className="text-center">
                    <span className="block text-[0.62rem] text-zinc-500">الأيام النشطة</span>
                    <span className="text-lg font-black text-sky-400 font-mono">
                      {peakWeek.activeDaysCount} / 7
                    </span>
                  </div>
                </div>
              </div>

              {/* Narrative Insight */}
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-xs leading-relaxed text-amber-200/90">
                <Sparkles className="mt-0.5 size-4 shrink-0 text-amber-400" />
                <span>{peakWeek.insight}</span>
              </div>

              {/* Category Breakdown */}
              <div className="flex flex-col gap-2.5">
                <span className="text-xs font-bold text-zinc-300">
                  توزيع تركيزك ومجالات اهتمامك في أسبوع الذروة:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {peakWeek.categoryBreakdown.map((cat) => (
                    <div
                      key={cat.category}
                      className="flex flex-col gap-1.5 rounded-xl border border-white/5 bg-white/[0.02] p-3"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1.5 font-bold text-zinc-200">
                          <span
                            className="size-2 rounded-full"
                            style={{ backgroundColor: cat.color }}
                          />
                          {cat.label}
                        </span>
                        <span className="text-zinc-400 font-mono text-[0.7rem]">
                          {cat.count} ({cat.percentage}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/5">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${cat.percentage}%`,
                            backgroundColor: cat.color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 py-10 text-center">
              <span className="grid size-12 place-items-center rounded-2xl bg-white/5 text-zinc-500">
                <Trophy className="size-5" />
              </span>
              <span className="text-sm font-bold text-zinc-300">أسبوع الذروة لم يتحدد بعد</span>
              <span className="max-w-xs text-xs text-zinc-500 leading-relaxed">
                سجّل إنجازاتك اليومية بانتظام، وسيقوم النظام فوراً بتحليل أسابيعك واكتشاف أسبوعك الأفضل تاريخياً.
              </span>
            </div>
          )}
        </GlassCard>
      )}

      {/* TAB 3: MONTHLY CONSISTENCY CALENDAR */}
      {activeTab === "calendar" && (
        <GlassCard className="flex flex-col gap-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 pb-3">
            <div className="flex items-center gap-2">
              <SectionLabel className="mb-0">
                <Calendar className="size-4 text-sky-400" />
                تقويم الاستمرارية الشهري
              </SectionLabel>
              <Badge variant="outline" className="text-xs text-sky-300 border-sky-500/30 font-mono">
                {monthData.activeDays} من {monthData.elapsedDays} يوم منجز ({monthData.consistencyPercentage}%)
              </Badge>
            </div>

            {/* Month Navigator */}
            <div className="flex items-center gap-2">
              <button
                onClick={handlePrevMonth}
                className="grid size-8 place-items-center rounded-lg border border-white/10 text-zinc-400 transition hover:bg-white/5 hover:text-white"
                title="الشهر السابق"
              >
                <ChevronRight className="size-4" />
              </button>
              <span className="text-sm font-black text-white min-w-28 text-center font-feature-latin">
                {monthData.monthName} {monthData.year}
              </span>
              <button
                onClick={handleNextMonth}
                className="grid size-8 place-items-center rounded-lg border border-white/10 text-zinc-400 transition hover:bg-white/5 hover:text-white"
                title="الشهر التالي"
              >
                <ChevronLeft className="size-4" />
              </button>
            </div>
          </div>

          {/* Color Legend */}
          <div className="flex flex-wrap items-center gap-3 text-[0.68rem] text-zinc-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-3 rounded bg-emerald-600/40 border border-emerald-400/70" />
              <span>أخضر غامق: يوم كامل</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-3 rounded bg-emerald-400/15 border border-emerald-400/35" />
              <span>أخضر فاتح: الحد الأدنى (1-2)</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-3 rounded bg-amber-500/25 border border-amber-400/50" />
              <span>أصفر كهرماني: إتمام جزئي للجدول</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-3 rounded bg-rose-500/15 border border-rose-500/40" />
              <span>أحمر: يوم فائت</span>
            </span>
          </div>

          {/* Calendar Grid */}
          <div className="flex flex-col gap-1.5">
            {/* Weekday Headers */}
            <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center text-xs font-bold text-zinc-500">
              {AR_WEEKDAYS.map((wd) => (
                <div key={wd} className="py-1">
                  {wd}
                </div>
              ))}
            </div>

            {/* Days Grid */}
            <div className="grid grid-cols-7 gap-1 sm:gap-2">
              {/* Empty Offset cells */}
              {Array.from({ length: monthData.firstWeekdayOffset }).map((_, i) => (
                <div key={`offset-${i}`} className="h-14 sm:h-20 rounded-xl bg-transparent" />
              ))}

              {/* Month Days */}
              {monthData.days.map((day) => {
                const isSelected = selectedDate === day.date;
                const level = day.completionLevel;
                return (
                  <button
                    key={day.date}
                    type="button"
                    onClick={() => setSelectedDate(isSelected ? null : day.date)}
                    className={cn(
                      "group relative flex h-14 sm:h-20 flex-col justify-between rounded-xl border p-1.5 sm:p-2 text-start transition-all",
                      day.isToday && "ring-2 ring-amber-400/80 shadow-[0_0_15px_rgba(251,191,36,0.2)]",
                      level === "full"
                        ? "border-emerald-400/60 bg-emerald-600/25 hover:border-emerald-300/80 hover:bg-emerald-600/35 shadow-inner shadow-emerald-500/10"
                        : level === "minimum"
                        ? "border-emerald-400/25 bg-emerald-400/[0.08] hover:border-emerald-400/45 hover:bg-emerald-400/[0.14]"
                        : level === "partial"
                        ? "border-amber-400/40 bg-amber-500/[0.12] hover:border-amber-400/60 hover:bg-amber-500/[0.18]"
                        : level === "missed"
                        ? "border-rose-500/30 bg-rose-500/[0.08] hover:border-rose-400/50 hover:bg-rose-500/[0.14]"
                        : level === "future"
                        ? "border-white/5 bg-white/[0.01] opacity-40 cursor-default"
                        : "border-white/10 bg-white/[0.02] hover:border-white/25 hover:bg-white/[0.05]",
                      isSelected && "ring-2 ring-sky-400 border-sky-400"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={cn(
                          "text-xs sm:text-sm font-bold font-mono",
                          day.isToday
                            ? "text-amber-300 font-black"
                            : level === "full"
                            ? "text-emerald-200 font-black"
                            : level === "minimum"
                            ? "text-emerald-300/90"
                            : level === "partial"
                            ? "text-amber-300"
                            : level === "missed"
                            ? "text-rose-300"
                            : level === "future"
                            ? "text-zinc-600"
                            : "text-zinc-400"
                        )}
                      >
                        {day.dayNumber}
                      </span>

                      {day.isAchieved && (
                        <span
                          className={cn(
                            "flex size-4 sm:size-5 items-center justify-center rounded-full",
                            level === "full"
                              ? "bg-emerald-400/30 text-emerald-200"
                              : level === "partial"
                              ? "bg-amber-500/20 text-amber-300"
                              : "bg-emerald-500/15 text-emerald-300/80"
                          )}
                        >
                          <Flame
                            className={cn(
                              "size-2.5 sm:size-3",
                              level === "full"
                                ? "fill-emerald-300 text-emerald-300"
                                : level === "partial"
                                ? "fill-amber-400/80 text-amber-400"
                                : "fill-emerald-400/70 text-emerald-400/80"
                            )}
                          />
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-[0.62rem]">
                      {day.isAchieved ? (
                        <span
                          className={cn(
                            "font-mono font-bold",
                            level === "full"
                              ? "text-emerald-200"
                              : level === "partial"
                              ? "text-amber-300/90"
                              : "text-emerald-300/80"
                          )}
                        >
                          {day.count} {day.count === 1 ? "إنجاز" : "إنجازات"}
                        </span>
                      ) : level === "missed" ? (
                        <span className="text-rose-400/85 font-bold">فائت</span>
                      ) : level === "pending" ? (
                        <span className="text-zinc-400">في الانتظار</span>
                      ) : null}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Day Inspector */}
          <AnimatePresence>
            {selectedDate && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-3 overflow-hidden rounded-2xl border border-sky-500/30 bg-sky-500/5 p-4"
              >
                <div className="flex items-center justify-between border-b border-sky-500/20 pb-2">
                  <span className="flex items-center gap-2 text-sm font-black text-sky-200">
                    <Clock className="size-4 text-sky-400" />
                    تفاصيل إنجازات يوم ({selectedDate}):
                  </span>
                  <button
                    onClick={() => setSelectedDate(null)}
                    className="text-xs text-zinc-400 hover:text-white"
                  >
                    إغلاق ✕
                  </button>
                </div>

                {inspectedAccomplishments.length === 0 ? (
                  <div className="py-4 text-center text-xs text-zinc-400">
                    لم يتم تسجيل أي إنجاز في هذا اليوم.
                  </div>
                ) : (
                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {inspectedAccomplishments.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-zinc-200"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <CheckCircle2 className="size-4 shrink-0 text-emerald-400" />
                          <span className="truncate">{item.title}</span>
                        </div>
                        <Badge className="bg-white/10 text-zinc-400 text-[0.62rem] shrink-0">
                          {item.categoryLabel}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </GlassCard>
      )}

      {/* TAB 4: STREAK TIERS ROADMAP */}
      {activeTab === "tiers" && (
        <GlassCard className="flex flex-col gap-4 p-5 sm:p-6">
          <SectionLabel className="mb-0 text-zinc-200">
            <Layers className="size-4 text-violet-400" />
            خريطة تطور ألوان الشعلة (Streak Tiers)
          </SectionLabel>
          <span className="text-xs text-zinc-400">
            كلما استمرت سلسلتك لأيام متتالية دون انقطاع، تتطور الشعلة وتزداد توهجاً وقوة:
          </span>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
            {STREAK_TIERS.map((t) => {
              const isCurrent = t.level === tier.level;
              return (
                <div
                  key={t.level}
                  className={cn(
                    "flex flex-col justify-between gap-3 rounded-2xl border p-4 transition",
                    isCurrent
                      ? "border-amber-500/50 bg-amber-500/10 ring-2 ring-amber-500/30 shadow-[0_0_20px_rgba(245,158,11,0.15)]"
                      : "border-white/5 bg-white/[0.015] hover:bg-white/[0.03]"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <TierEmblem level={t.level} size="lg" />
                    {isCurrent && (
                      <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/40 text-[0.65rem]">
                        مستواك الحالي
                      </Badge>
                    )}
                  </div>

                  <div>
                    <h4 className="text-sm font-black text-white">{t.name}</h4>
                    <span className="text-[0.65rem] text-zinc-500 font-mono">{t.enName}</span>
                    <p className="mt-1 text-xs text-zinc-400 leading-relaxed">
                      {t.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-white/5 pt-2 text-[0.68rem] font-bold text-zinc-400">
                    <span>المدة المطلوبة:</span>
                    <span className="font-mono text-zinc-300">
                      {t.minDays === 0
                        ? "0 يوم"
                        : t.maxDays > 1000
                        ? "+100 يوم"
                        : `${t.minDays} - ${t.maxDays} يوم`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </GlassCard>
      )}

      {/* Streak Dialog Modal */}
      <StreakDialog open={dialogOpen} onOpenChange={setDialogOpen} />

      {/* Accomplishments Comprehensive Archive Dialog */}
      <AccomplishmentsArchiveDialog open={archiveOpen} onOpenChange={setArchiveOpen} />
    </div>
  );
}
