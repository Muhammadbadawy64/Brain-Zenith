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
  Info,
  Layers,
  Clock,
  Trash2,
  Target,
  Puzzle,
  BookOpen,
  Clapperboard,
  Radar,
  ArrowUpRight,
} from "lucide-react";
import { useBrain } from "@/components/store";
import {
  calculateStreak,
  calculatePeakWeek,
  getMonthConsistency,
  STREAK_TIERS,
  DailyAccomplishment,
  AR_WEEKDAYS,
  AR_MONTHS,
} from "@/lib/streak";
import {
  GlassCard,
  PageHeader,
  StatCard,
  GradientButton,
  celebrate,
  SectionLabel,
} from "@/components/ui-extras";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { StreakDialog } from "@/components/streak-dialog";

export default function StreakPage() {
  const { state, actions } = useBrain();
  const [dialogOpen, setDialogOpen] = useState(false);

  // Month navigation state
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());

  // Selected day for inspection
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  // Quick manual win form
  const [manualTitle, setManualTitle] = useState("");
  const [manualCategory, setManualCategory] = useState<
    "planner" | "problem" | "goal" | "journal" | "studio" | "review" | "manual"
  >("manual");

  // Calculations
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

  // Inspecting accomplishments for a day
  const inspectedAccomplishments = useMemo(() => {
    if (!selectedDate) return [];
    return streak.accomplishmentsByDate.get(selectedDate) ?? [];
  }, [selectedDate, streak.accomplishmentsByDate]);

  return (
    <div className="flex flex-col gap-6" dir="rtl">
      {/* Page Header */}
      <PageHeader
        icon={<Flame className="size-6 text-white" />}
        title="شعلة الإنجاز اليومي وأسبوع الذروة"
        subtitle="النظام التحفيزي لمتعدد الشغف: حافظ على شعلتك مشتعلة كل يوم بأي إنجاز، واكتشف أسبوع الذروة الأفضل في تاريخك."
        actions={
          <GradientButton onClick={() => setDialogOpen(true)} className="gap-2">
            <Flame className="size-4" />
            <span>نافذة الشعلة</span>
          </GradientButton>
        }
      />

      {/* Top Hero Flame Showcase */}
      <GlassCard className="relative overflow-hidden p-6 sm:p-8">
        {/* Dynamic Ambient Background Glow */}
        <div
          className="pointer-events-none absolute -top-24 right-1/4 h-72 w-72 rounded-full blur-[110px] transition-all duration-700"
          style={{
            backgroundColor: isAchievedToday ? tier.glowColor : "rgba(113, 113, 122, 0.12)",
          }}
        />

        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          {/* Flame & Main Stat */}
          <div className="flex items-center gap-5 sm:gap-6">
            <div className="relative flex size-24 sm:size-28 shrink-0 items-center justify-center">
              {isAchievedToday ? (
                <motion.div
                  initial={{ scale: 0.9 }}
                  animate={{ scale: [1, 1.07, 1] }}
                  transition={{ repeat: Infinity, duration: 2.2, ease: "easeInOut" }}
                  className={cn(
                    "relative flex size-20 sm:size-24 items-center justify-center rounded-3xl bg-gradient-to-tr shadow-2xl transition-all",
                    tier.flameGradient
                  )}
                  style={{
                    boxShadow: `0 0 45px ${tier.glowColor}`,
                  }}
                >
                  <Flame className="size-11 sm:size-14 text-white drop-shadow-md" />
                  <motion.span
                    animate={{ rotate: 360 }}
                    transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
                    className="absolute -top-1.5 -right-1.5 text-sm"
                  >
                    ✨
                  </motion.span>
                </motion.div>
              ) : (
                <div className="relative flex size-20 sm:size-24 items-center justify-center rounded-3xl border border-zinc-700/60 bg-zinc-900/90 shadow-inner">
                  <Flame className="size-11 sm:size-14 text-zinc-600 animate-pulse" />
                  <span className="absolute bottom-1.5 text-[0.62rem] font-bold text-zinc-500 font-mono">
                    خامدة
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-xs font-bold",
                    isAchievedToday
                      ? cn(tier.bgBadge, tier.textBadge, tier.borderBadge)
                      : "bg-zinc-800 text-zinc-400 border-zinc-700"
                  )}
                >
                  <span>{tier.icon}</span>
                  <span>{tier.name}</span>
                </span>
                <span className="text-xs text-zinc-500 font-mono">({tier.enName})</span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-black text-white">
                {currentStreak > 0 ? (
                  <span>
                    {currentStreak} {currentStreak === 1 ? "يوم" : "أيام"}{" "}
                    <span className="text-zinc-400 text-base font-normal">استمرارية متتالية</span>
                  </span>
                ) : (
                  <span>ابدأ سلسلتك اليوم!</span>
                )}
              </h2>

              <p className="max-w-lg text-xs leading-relaxed text-zinc-400">
                {isAchievedToday ? (
                  <span className="text-emerald-300 font-medium">
                    ✓ شعلتك مشتعلة بنجاح اليوم! تم تسجيل {todayAccomplishments.length} إنجازات.
                  </span>
                ) : currentStreak > 0 ? (
                  <span className="text-amber-300/90">
                    ⏳ الشعلة مطفية ورمادية اليوم. أنجز أي مهمة قبل منتصف الليل لتشتعل وتنقذ سلسلتك!
                  </span>
                ) : (
                  <span>
                    سجّل أي إنجاز (حل مشكلة، درس، كتاب، تدوينة) لتوليد أول شرارة وتبدأ العداد.
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* Quick Metrics & Progression */}
          <div className="flex flex-col gap-3 rounded-2xl border border-white/5 bg-white/[0.02] p-4 lg:w-72 shrink-0">
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-400">الرقم القياسي التاريخي:</span>
              <span className="flex items-center gap-1 font-bold text-amber-300 font-mono">
                <Trophy className="size-3 text-amber-400" />
                {bestStreak} يوم
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-400">إجمالي الأيام المنجزة:</span>
              <span className="font-bold text-zinc-200 font-mono">{totalActiveDays} يوم</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-400">نسبة الالتزام هذا الشهر:</span>
              <span className="font-bold text-sky-400 font-mono">
                {monthData.consistencyPercentage}%
              </span>
            </div>

            {nextTier && currentStreak > 0 && (
              <div className="mt-1 flex flex-col gap-1.5 border-t border-white/5 pt-2">
                <div className="flex items-center justify-between text-[0.68rem] text-zinc-400">
                  <span>للمستوى التالي ({nextTier.name})</span>
                  <span className="text-sky-300 font-mono">باقي {daysToNextTier} يوم</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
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
        </div>

        {/* Quick Accomplishment Input Bar */}
        <form
          onSubmit={handleManualSubmit}
          className="mt-6 flex flex-col gap-2 rounded-2xl border border-white/8 bg-black/40 p-3 sm:flex-row sm:items-center"
        >
          <div className="flex flex-1 items-center gap-2">
            <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-amber-500/10 text-amber-400">
              <Zap className="size-3.5" />
            </span>
            <Input
              value={manualTitle}
              onChange={(e) => setManualTitle(e.target.value)}
              placeholder="سجّل إنجازاً يدوياً سريعاً الآن (مثال: قراءة 20 صفحة، جلسة تدريب، تأمل...)"
              className="h-9 border-none bg-transparent text-xs text-white placeholder:text-zinc-500 focus-visible:ring-0"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={manualCategory}
              onChange={(e) => setManualCategory(e.target.value as any)}
              className="h-9 rounded-lg border border-white/10 bg-[#12121a] px-2.5 text-xs text-zinc-300 outline-none"
            >
              <option value="manual">⚡ إنجاز عام</option>
              <option value="planner">📚 مخطط الدراسة</option>
              <option value="problem">🧩 بنك المشاكل</option>
              <option value="goal">🎯 هدف شخصي</option>
              <option value="journal">✍️ تدوين ويوميات</option>
              <option value="studio">🎬 الاستوديو</option>
            </select>

            <Button
              type="submit"
              disabled={!manualTitle.trim()}
              size="sm"
              className="h-9 px-4 gap-1.5 bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs shrink-0 shadow-lg shadow-amber-500/20"
            >
              <Plus className="size-3.5" />
              <span>إشعال الإنجاز</span>
            </Button>
          </div>
        </form>
      </GlassCard>

      {/* Section 2: Peak Week Spotlight & Analysis */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Peak Week Card */}
        <GlassCard className="flex flex-col justify-between gap-4 p-5 lg:col-span-2 border-amber-500/20 bg-gradient-to-br from-amber-500/[0.04] to-transparent">
          <div>
            <div className="flex items-center justify-between">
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
              <div className="mt-4 flex flex-col gap-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/5 pb-3">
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

                {/* Insight Narrative */}
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-xs leading-relaxed text-amber-200/90">
                  <Sparkles className="mt-0.5 size-4 shrink-0 text-amber-400" />
                  <span>{peakWeek.insight}</span>
                </div>

                {/* Category Distribution */}
                <div className="flex flex-col gap-2">
                  <span className="text-[0.7rem] font-bold text-zinc-400">
                    توزيع تركيزك وشغفك في أسبوع الذروة:
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {peakWeek.categoryBreakdown.map((cat) => (
                      <div
                        key={cat.category}
                        className="flex flex-col gap-1 rounded-xl border border-white/5 bg-white/[0.02] p-2.5"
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
                <span className="text-sm font-bold text-zinc-300">
                  أسبوع الذروة لم يتحدد بعد
                </span>
                <span className="max-w-xs text-xs text-zinc-500 leading-relaxed">
                  سجّل إنجازاتك اليومية بانتظام، وسيقوم النظام فوراً بتحليل أسابيعك واكتشاف أسبوعك الأفضل تاريخياً.
                </span>
              </div>
            )}
          </div>
        </GlassCard>

        {/* Tiers Roadmap Card */}
        <GlassCard className="flex flex-col gap-3 p-5">
          <SectionLabel className="mb-0 text-zinc-200">
            <Layers className="size-4 text-violet-400" />
            خريطة تطور ألوان الشعلة
          </SectionLabel>
          <span className="text-[0.65rem] text-zinc-500">
            كلما استمرت سلسلتك لأيام متتالية، تطورت حرارة ولون الشعلة:
          </span>

          <div className="flex flex-col gap-2 overflow-y-auto max-h-72 thin-scrollbar pr-1">
            {STREAK_TIERS.map((t) => {
              const isCurrent = t.level === tier.level;
              return (
                <div
                  key={t.level}
                  className={cn(
                    "flex items-center gap-3 rounded-xl border p-2.5 transition",
                    isCurrent
                      ? "border-amber-500/40 bg-amber-500/10 ring-1 ring-amber-500/30"
                      : "border-white/5 bg-white/[0.015] hover:bg-white/[0.03]"
                  )}
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg text-lg">
                    {t.icon}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white truncate">{t.name}</span>
                      <span className="text-[0.65rem] font-mono text-zinc-400">
                        {t.minDays === 0
                          ? "0 يوم"
                          : t.maxDays > 1000
                          ? "+100 يوم"
                          : `${t.minDays} - ${t.maxDays} يوم`}
                      </span>
                    </div>
                    <span className="block text-[0.62rem] text-zinc-500 truncate">
                      {t.description}
                    </span>
                  </div>
                  {isCurrent && (
                    <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/40 text-[0.6rem] shrink-0">
                      مستواك
                    </Badge>
                  )}
                </div>
              );
            })}
          </div>
        </GlassCard>
      </div>

      {/* Section 3: Interactive Monthly Consistency Calendar */}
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

            {/* Actual Month Days */}
            {monthData.days.map((day) => {
              const isSelected = selectedDate === day.date;
              return (
                <button
                  key={day.date}
                  type="button"
                  onClick={() => setSelectedDate(isSelected ? null : day.date)}
                  className={cn(
                    "group relative flex h-14 sm:h-20 flex-col justify-between rounded-xl border p-1.5 sm:p-2 text-start transition-all",
                    day.isToday && "ring-2 ring-amber-400/80 shadow-[0_0_15px_rgba(251,191,36,0.2)]",
                    day.isAchieved
                      ? "border-emerald-500/30 bg-emerald-500/[0.08] hover:border-emerald-400/50 hover:bg-emerald-500/[0.12]"
                      : day.isFuture
                      ? "border-white/5 bg-white/[0.01] opacity-40 cursor-default"
                      : "border-white/5 bg-white/[0.015] hover:border-white/20 hover:bg-white/[0.04]",
                    isSelected && "ring-2 ring-sky-400 border-sky-400"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={cn(
                        "text-xs sm:text-sm font-bold font-mono",
                        day.isToday
                          ? "text-amber-300 font-black"
                          : day.isAchieved
                          ? "text-emerald-300"
                          : day.isFuture
                          ? "text-zinc-600"
                          : "text-zinc-400"
                      )}
                    >
                      {day.dayNumber}
                    </span>

                    {day.isAchieved && (
                      <span className="flex size-4 sm:size-5 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
                        <Flame className="size-2.5 sm:size-3 fill-emerald-400 text-emerald-400" />
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-[0.62rem]">
                    {day.isAchieved ? (
                      <span className="font-mono text-emerald-400/90 font-bold">
                        {day.count} {day.count === 1 ? "إنجاز" : "إنجازات"}
                      </span>
                    ) : !day.isFuture ? (
                      <span className="text-zinc-600">راحة/انقطاع</span>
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

      {/* Streak Dialog Modal */}
      <StreakDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </div>
  );
}
