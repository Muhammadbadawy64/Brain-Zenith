"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Flame,
  Calendar,
  Plus,
  ArrowLeft,
  CheckCircle2,
  TrendingUp,
  Trophy,
  History,
  Trash2,
  Award,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useBrain } from "@/components/store";
import { calculateStreak, STREAK_TIERS, StreakTier } from "@/lib/streak";
import { celebrate } from "@/components/ui-extras";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { AccomplishmentsArchiveDialog } from "@/components/accomplishments-archive-dialog";
import { TierBadgeIcon } from "@/components/tier-icon";
import { LevelsCard } from "@/components/levels-dialog";

/**
 * Compact, high-fidelity animated blazing flame with multi-layered particles and realistic flicker.
 */
function BlazingFlameVisual({
  tier,
  isAchievedToday,
  currentStreak,
}: {
  tier: StreakTier;
  isAchievedToday: boolean;
  currentStreak: number;
}) {
  const embers = [
    { id: 1, x: -10, delay: 0.1, duration: 1.6, size: 3 },
    { id: 2, x: 8, delay: 0.4, duration: 1.8, size: 3.5 },
    { id: 3, x: -4, delay: 0.7, duration: 1.5, size: 2.5 },
    { id: 4, x: 6, delay: 1.1, duration: 2.0, size: 3 },
  ];

  if (!isAchievedToday) {
    return (
      <div className="relative mx-auto my-1 flex size-20 items-center justify-center">
        {/* Soft dormant ember glow */}
        <motion.div
          animate={{ scale: [1, 1.15, 1], opacity: [0.2, 0.4, 0.2] }}
          transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
          className="absolute inset-1 rounded-full blur-xl"
          style={{
            backgroundColor: currentStreak > 0 ? "rgba(249, 115, 22, 0.25)" : "rgba(113, 113, 122, 0.15)",
          }}
        />

        {/* Charcoal / Obsidian Hearth */}
        <div className="relative flex size-16 items-center justify-center rounded-2xl border border-white/10 bg-gradient-to-b from-zinc-800/90 to-zinc-950/95 shadow-inner">
          <motion.div
            animate={{ scale: [0.9, 1.1, 0.9], opacity: [0.3, 0.65, 0.3] }}
            transition={{ repeat: Infinity, duration: 2.4, ease: "easeInOut" }}
            className="absolute size-9 rounded-full bg-orange-600/20 blur-md"
          />

          <Flame className="size-8 text-zinc-500/80 transition-colors" />

          <motion.span
            animate={{ opacity: [0.2, 1, 0.2], y: [0, -3, 0] }}
            transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
            className="absolute bottom-1.5 text-[0.6rem]"
          >
            🔥
          </motion.span>
        </div>

        <span className="absolute -bottom-1.5 rounded-full border border-zinc-700/60 bg-zinc-900/95 px-2 py-0.2 text-[0.6rem] font-bold text-zinc-400 font-mono shadow-sm">
          {currentStreak > 0 ? "في الانتظار ⏳" : "خامدة 💨"}
        </span>
      </div>
    );
  }

  return (
    <div className="relative mx-auto my-1 flex size-20 items-center justify-center">
      {/* 1. Deep Radial Ambient Aura */}
      <motion.div
        animate={{
          scale: [1, 1.2, 1.05, 1.18, 1],
          opacity: [0.5, 0.8, 0.55, 0.85, 0.5],
        }}
        transition={{ repeat: Infinity, duration: 2.5, ease: "easeInOut" }}
        className="absolute inset-0 rounded-full blur-xl"
        style={{ backgroundColor: tier.glowColor }}
      />

      {/* 2. Rising Floating Ember Sparks */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        {embers.map((e) => (
          <motion.div
            key={e.id}
            initial={{ y: 8, x: e.x, opacity: 0, scale: 0.5 }}
            animate={{
              y: [-5, -35],
              x: [e.x, e.x + (e.id % 2 === 0 ? 5 : -5)],
              opacity: [0, 0.85, 0],
              scale: [0.6, 1.1, 0.2],
            }}
            transition={{
              repeat: Infinity,
              duration: e.duration,
              delay: e.delay,
              ease: "easeOut",
            }}
            className="absolute rounded-full bg-white shadow-[0_0_6px_#ffffff]"
            style={{
              width: e.size,
              height: e.size,
              backgroundColor: tier.level >= 2 ? "#e0f2fe" : "#fef08a",
            }}
          />
        ))}
      </div>

      {/* 3. Outer Swaying Flame Silhouette */}
      <motion.div
        animate={{
          scaleY: [1, 1.07, 0.97, 1.05, 1],
          scaleX: [1, 0.97, 1.03, 0.98, 1],
          rotate: [-1.2, 1.5, -1.5, 1.2, -1.2],
        }}
        transition={{ repeat: Infinity, duration: 1.4, ease: "easeInOut" }}
        className={cn(
          "relative flex size-16 items-center justify-center rounded-2xl bg-gradient-to-tr shadow-xl transition-all",
          tier.flameGradient
        )}
        style={{
          boxShadow: `0 0 30px ${tier.glowColor}`,
        }}
      >
        {/* 4. Mid Hot Flame Layer */}
        <motion.div
          animate={{
            scale: [0.95, 1.1, 0.92, 1.06, 0.95],
            opacity: [0.8, 1, 0.85, 1, 0.8],
          }}
          transition={{ repeat: Infinity, duration: 1.1, ease: "easeInOut" }}
          className="absolute inset-1.5 rounded-xl bg-white/20 blur-[1.5px]"
        />

        {/* 5. Center High-Intensity Flame Icon */}
        <motion.div
          animate={{
            y: [-0.5, -2.5, 0, -2, -0.5],
            scale: [1, 1.05, 0.98, 1.03, 1],
          }}
          transition={{ repeat: Infinity, duration: 0.9, ease: "easeInOut" }}
          className="relative z-10"
        >
          <Flame className="size-9 text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)] fill-white/30" />
        </motion.div>

        {/* 6. Rotating Sparkle Badge */}
        <motion.span
          animate={{ rotate: 360, scale: [1, 1.2, 1] }}
          transition={{
            rotate: { duration: 10, repeat: Infinity, ease: "linear" },
            scale: { duration: 2, repeat: Infinity, ease: "easeInOut" },
          }}
          className="absolute -top-1 -right-1 text-xs filter drop-shadow"
        >
          ✨
        </motion.span>
      </motion.div>

      {/* Active Pill Badge */}
      <span className="absolute -bottom-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/20 px-2 py-0.2 text-[0.6rem] font-black text-emerald-300 font-mono shadow-sm">
        مشتعلة 🔥
      </span>
    </div>
  );
}

export function StreakDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { state, actions } = useBrain();
  const router = useRouter();
  const [quickTitle, setQuickTitle] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"streak" | "levels">("streak");

  const streak = calculateStreak(state);
  const { tier, isAchievedToday, currentStreak, bestStreak, todayAccomplishments } = streak;

  const nextTier = STREAK_TIERS.find((t) => t.level === tier.level + 1);
  const daysToNextTier = nextTier ? Math.max(0, nextTier.minDays - currentStreak) : 0;

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    setIsSubmitting(true);
    try {
      actions.addStreakLog(quickTitle.trim());
      setQuickTitle("");
      celebrate("streak");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoToFullPage = () => {
    onOpenChange(false);
    router.push("/streak");
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md max-w-[92vw] max-h-[88vh] flex flex-col p-0 overflow-hidden rounded-2xl border border-white/10 bg-[#0d0d12]/98 backdrop-blur-2xl shadow-[0_0_60px_rgba(0,0,0,0.9)] text-start">
          {/* Top visual banner with ambient glow */}
          <div className="relative shrink-0 overflow-hidden px-5 pt-4 pb-2 text-center">
            {/* Ambient Background Glow */}
            <div
              className="pointer-events-none absolute inset-x-0 -top-16 h-36 rounded-full blur-2xl transition-all duration-700"
              style={{
                backgroundColor: isAchievedToday ? tier.glowColor : "rgba(113, 113, 122, 0.1)",
              }}
            />

            {/* Compact Blazing Flame Animation */}
            <BlazingFlameVisual
              tier={tier}
              isAchievedToday={isAchievedToday}
              currentStreak={currentStreak}
            />

            <DialogTitle className="mt-1 text-base sm:text-lg font-black text-white">
              {isAchievedToday ? (
                <span className="flex items-center justify-center gap-1.5">
                  <TierBadgeIcon level={tier.level} size="sm" />
                  <span>اليوم {currentStreak} على التوالي!</span>
                </span>
              ) : currentStreak > 0 ? (
                <span className="text-zinc-200">
                  شعلتك في الانتظار ({currentStreak} يوم متصل)
                </span>
              ) : (
                <span className="text-zinc-200">أشعل شعلتك الأولى اليوم</span>
              )}
            </DialogTitle>

            <DialogDescription className="mt-0.5 text-xs text-zinc-400 max-w-sm mx-auto leading-relaxed line-clamp-2">
              {isAchievedToday ? (
                <span>أحسنت! حافظت على زخمك وأنجزت مهاماً جعلت الشعلة تتوهج.</span>
              ) : (
                <span>الشعلة بانتظار أول إنجاز لك اليوم (درس، مشكلة، هدف، تدوينة) لتشتعل!</span>
              )}
            </DialogDescription>

            {/* Tier & Record Badges */}
            <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[0.68rem] font-bold shadow-sm",
                  isAchievedToday
                    ? cn(tier.bgBadge, tier.textBadge, tier.borderBadge)
                    : "bg-zinc-800 text-zinc-400 border-zinc-700"
                )}
              >
                <TierBadgeIcon level={tier.level} size="xs" />
                <span>{tier.name}</span>
                <span className="font-mono text-[0.6rem]">({tier.enName})</span>
              </span>

              {bestStreak > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 text-[0.68rem] font-bold text-amber-300">
                  <Trophy className="size-3 text-amber-400" />
                  <span>القياسي: {bestStreak} يوم</span>
                </span>
              )}
            </div>
          </div>

          {/* Scrollable Content Body */}
          <div className="flex-1 overflow-y-auto thin-scrollbar border-t border-white/8 bg-black/40 p-4 sm:p-5 flex flex-col gap-3">
            {/* Unified Progress Tabs: Streak vs XP/Levels */}
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1">
              <button
                type="button"
                onClick={() => setActiveTab("streak")}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold transition cursor-pointer",
                  activeTab === "streak"
                    ? "bg-white/10 text-white shadow-sm"
                    : "text-zinc-400 hover:text-zinc-200"
                )}
              >
                <Flame className="size-3.5 text-amber-400" />
                <span>الشعلة واليوم</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("levels")}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold transition cursor-pointer",
                  activeTab === "levels"
                    ? "bg-white/10 text-white shadow-sm"
                    : "text-zinc-400 hover:text-zinc-200"
                )}
              >
                <Award className="size-3.5 text-violet-300" />
                <span>المستوى والنقاط</span>
              </button>
            </div>

            {activeTab === "levels" ? (
              <LevelsCard />
            ) : (
              <>
            {/* Next Level Progression */}
            {nextTier && currentStreak > 0 && (
              <div className="rounded-xl border border-white/5 bg-white/[0.02] p-2.5 text-start">
                <div className="flex items-center justify-between text-[0.7rem] font-bold text-zinc-300">
                  <span className="flex items-center gap-1 text-zinc-300">
                    <TrendingUp className="size-3 text-sky-400" />
                    المستوى القادم: {nextTier.name}
                  </span>
                  <span className="text-[0.65rem] text-sky-300 font-mono">
                    باقي {daysToNextTier} {daysToNextTier === 1 ? "يوم" : "أيام"}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/5">
                  <div
                    className="h-full bg-gradient-to-r from-sky-400 via-indigo-500 to-purple-500 transition-all duration-500"
                    style={{
                      width: `${Math.min(100, Math.round((currentStreak / nextTier.minDays) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {/* Today Accomplishments List */}
            <div className="flex flex-col gap-1.5 text-start">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                  <CheckCircle2 className="size-3.5 text-emerald-400" />
                  <span>إنجازات اليوم فقط</span>
                  <Badge variant="outline" className="border-emerald-500/30 bg-emerald-500/10 text-emerald-300 text-[0.6rem] font-mono px-1.5 py-0">
                    {todayAccomplishments.length}
                  </Badge>
                </span>
                <span className="text-[0.62rem] text-zinc-500">
                  (تتجدد تلقائياً كل ليلة)
                </span>
              </div>

              {todayAccomplishments.length === 0 ? (
                <div className="rounded-xl border border-white/5 bg-white/[0.01] p-2.5 text-center text-[0.7rem] text-zinc-500 leading-relaxed">
                  لم تسجل إنجازاً لليوم حتى الآن — أنجز درساً أو حل مشكلة لإشعالها!
                </div>
              ) : (
                <div className="max-h-28 overflow-y-auto thin-scrollbar space-y-1.5 pr-1">
                  {todayAccomplishments.map((item) => (
                    <div
                      key={item.id}
                      className="group flex items-start justify-between gap-2 rounded-lg border border-white/5 bg-white/[0.02] p-2 text-xs text-zinc-200 transition hover:bg-white/[0.04]"
                    >
                      <div className="flex items-start gap-2 flex-1 min-w-0">
                        <CheckCircle2 className="size-3.5 shrink-0 mt-0.5 text-emerald-400" />
                        <div className="flex-1 min-w-0">
                          <p className="break-words whitespace-normal text-xs font-medium leading-relaxed text-zinc-200">
                            {item.title}
                          </p>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[0.62rem] text-zinc-400">
                            <span className="rounded bg-white/5 px-1 py-0.2">
                              {item.categoryLabel}
                            </span>
                            <span>• {item.source}</span>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        title="حذف والتراجع عن الإنجاز"
                        onClick={() => actions.deleteAccomplishment(item.id)}
                        className="rounded p-1 text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition opacity-80 group-hover:opacity-100"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Win Logging Form */}
            <form onSubmit={handleQuickAdd} className="flex flex-col gap-1.5 text-start pt-1">
              <span className="text-xs font-bold text-zinc-300">
                {isAchievedToday ? "أضف إنجازاً إضافياً لليوم:" : "سجّل إنجازاً سريعاً لإشعالها الآن:"}
              </span>
              <div className="flex items-center gap-1.5">
                <Input
                  value={quickTitle}
                  onChange={(e) => setQuickTitle(e.target.value)}
                  placeholder="مثال: قراءة 20 دقيقة، تلخيص، تمرين..."
                  className="h-8 text-xs bg-black/50 border-white/10 placeholder:text-zinc-500"
                />
                <Button
                  type="submit"
                  disabled={!quickTitle.trim() || isSubmitting}
                  className="h-8 px-3 gap-1 bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs shrink-0 shadow-md shadow-amber-500/20"
                >
                  <Plus className="size-3.5" />
                  <span>إشعال</span>
                </Button>
              </div>
            </form>

            {/* Footer Navigation Actions */}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/8 mt-auto">
              <Button
                type="button"
                variant="outline"
                onClick={() => setArchiveOpen(true)}
                className="justify-between border-white/10 text-xs text-zinc-300 hover:text-white hover:bg-white/5 h-8 px-2.5"
              >
                <span className="flex items-center gap-1 text-[0.7rem]">
                  <History className="size-3.5 text-sky-400" />
                  <span>الأرشيف الشامل</span>
                </span>
                <span className="text-[0.6rem] font-mono text-sky-400">فتح</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={handleGoToFullPage}
                className="justify-between border-white/10 text-xs text-zinc-300 hover:text-white hover:bg-white/5 h-8 px-2.5"
              >
                <span className="flex items-center gap-1 text-[0.7rem]">
                  <Calendar className="size-3.5 text-amber-400" />
                  <span>صفحة الاستمرارية</span>
                </span>
                <ArrowLeft className="size-3" />
              </Button>
            </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Embedded Archive Dialog */}
      <AccomplishmentsArchiveDialog open={archiveOpen} onOpenChange={setArchiveOpen} />
    </>
  );
}
