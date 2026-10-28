"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Flame,
  Sparkles,
  Calendar,
  Plus,
  ArrowLeft,
  CheckCircle2,
  TrendingUp,
  X,
  Target,
  Trophy,
  History,
  Clock,
  Layers,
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

/**
 * High-fidelity animated blazing flame with multi-layered particles and realistic flicker.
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
  // Ember particles that rise upwards
  const embers = [
    { id: 1, x: -14, delay: 0.1, duration: 1.8, size: 4 },
    { id: 2, x: 12, delay: 0.5, duration: 2.1, size: 5 },
    { id: 3, x: -6, delay: 0.9, duration: 1.6, size: 3 },
    { id: 4, x: 8, delay: 1.3, duration: 2.4, size: 4 },
    { id: 5, x: 0, delay: 1.7, duration: 1.9, size: 5 },
  ];

  if (!isAchievedToday) {
    return (
      <div className="relative mx-auto my-2 flex size-32 items-center justify-center">
        {/* Soft dormant ember glow */}
        <motion.div
          animate={{ scale: [1, 1.15, 1], opacity: [0.25, 0.45, 0.25] }}
          transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
          className="absolute inset-2 rounded-full blur-2xl"
          style={{
            backgroundColor: currentStreak > 0 ? "rgba(249, 115, 22, 0.3)" : "rgba(113, 113, 122, 0.2)",
          }}
        />

        {/* Charcoal / Obsidian Hearth */}
        <div className="relative flex size-24 items-center justify-center rounded-3xl border border-white/10 bg-gradient-to-b from-zinc-800/90 to-zinc-950/95 shadow-inner">
          {/* Subtle smoldering ember core */}
          <motion.div
            animate={{ scale: [0.9, 1.1, 0.9], opacity: [0.4, 0.75, 0.4] }}
            transition={{ repeat: Infinity, duration: 2.4, ease: "easeInOut" }}
            className="absolute size-12 rounded-full bg-orange-600/20 blur-md"
          />

          <Flame className="size-12 text-zinc-500/80 transition-colors" />

          {/* Ember spark hint */}
          <motion.span
            animate={{ opacity: [0.2, 1, 0.2], y: [0, -6, 0] }}
            transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
            className="absolute bottom-3 text-xs"
          >
            🔥
          </motion.span>
        </div>

        <span className="absolute -bottom-2 rounded-full border border-zinc-700/60 bg-zinc-900/90 px-2.5 py-0.5 text-[0.65rem] font-bold text-zinc-400 font-mono shadow-sm">
          {currentStreak > 0 ? "في الانتظار ⏳" : "خامدة 💨"}
        </span>
      </div>
    );
  }

  return (
    <div className="relative mx-auto my-2 flex size-32 items-center justify-center">
      {/* 1. Deep Radial Ambient Aura */}
      <motion.div
        animate={{
          scale: [1, 1.25, 1.05, 1.2, 1],
          opacity: [0.55, 0.85, 0.6, 0.9, 0.55],
        }}
        transition={{ repeat: Infinity, duration: 2.5, ease: "easeInOut" }}
        className="absolute inset-0 rounded-full blur-2xl"
        style={{ backgroundColor: tier.glowColor }}
      />

      {/* 2. Rising Floating Ember Sparks */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        {embers.map((e) => (
          <motion.div
            key={e.id}
            initial={{ y: 15, x: e.x, opacity: 0, scale: 0.5 }}
            animate={{
              y: [-10, -55],
              x: [e.x, e.x + (e.id % 2 === 0 ? 8 : -8)],
              opacity: [0, 0.9, 0],
              scale: [0.6, 1.2, 0.3],
            }}
            transition={{
              repeat: Infinity,
              duration: e.duration,
              delay: e.delay,
              ease: "easeOut",
            }}
            className="absolute rounded-full bg-white shadow-[0_0_8px_#ffffff]"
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
          scaleY: [1, 1.08, 0.96, 1.05, 1],
          scaleX: [1, 0.96, 1.04, 0.98, 1],
          rotate: [-1.5, 2, -2, 1.5, -1.5],
        }}
        transition={{ repeat: Infinity, duration: 1.4, ease: "easeInOut" }}
        className={cn(
          "relative flex size-24 items-center justify-center rounded-3xl bg-gradient-to-tr shadow-2xl transition-all",
          tier.flameGradient
        )}
        style={{
          boxShadow: `0 0 45px ${tier.glowColor}`,
        }}
      >
        {/* 4. Mid Hot Flame Layer */}
        <motion.div
          animate={{
            scale: [0.95, 1.12, 0.92, 1.08, 0.95],
            opacity: [0.8, 1, 0.85, 1, 0.8],
          }}
          transition={{ repeat: Infinity, duration: 1.1, ease: "easeInOut" }}
          className="absolute inset-2 rounded-2xl bg-white/20 blur-[2px]"
        />

        {/* 5. Center High-Intensity Flame Icon */}
        <motion.div
          animate={{
            y: [-1, -4, 0, -3, -1],
            scale: [1, 1.06, 0.98, 1.04, 1],
          }}
          transition={{ repeat: Infinity, duration: 0.9, ease: "easeInOut" }}
          className="relative z-10"
        >
          <Flame className="size-14 text-white drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)] fill-white/30" />
        </motion.div>

        {/* 6. Rotating Sparkle Badge */}
        <motion.span
          animate={{ rotate: 360, scale: [1, 1.25, 1] }}
          transition={{
            rotate: { duration: 10, repeat: Infinity, ease: "linear" },
            scale: { duration: 2, repeat: Infinity, ease: "easeInOut" },
          }}
          className="absolute -top-1.5 -right-1.5 text-sm filter drop-shadow"
        >
          ✨
        </motion.span>
      </motion.div>

      {/* Active Pill Badge */}
      <span className="absolute -bottom-2 rounded-full border border-emerald-500/40 bg-emerald-500/20 px-2.5 py-0.5 text-[0.65rem] font-black text-emerald-300 font-mono shadow-sm">
        مشتعلة بقوة 🔥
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
        <DialogContent className="sm:max-w-xl max-w-[95vw] w-full overflow-hidden rounded-3xl border border-white/10 bg-[#0d0d12]/98 p-0 backdrop-blur-2xl shadow-[0_0_80px_rgba(0,0,0,0.9)] text-start">
          {/* Top visual banner with ambient glow */}
          <div className="relative overflow-hidden px-6 pt-7 pb-4 text-center">
            {/* Ambient Background Glow */}
            <div
              className="pointer-events-none absolute inset-x-0 -top-24 h-52 rounded-full blur-3xl transition-all duration-700"
              style={{
                backgroundColor: isAchievedToday ? tier.glowColor : "rgba(113, 113, 122, 0.12)",
              }}
            />

            {/* Blazing Flame Animation */}
            <BlazingFlameVisual
              tier={tier}
              isAchievedToday={isAchievedToday}
              currentStreak={currentStreak}
            />

            <DialogTitle className="mt-2 text-xl sm:text-2xl font-black text-white">
              {isAchievedToday ? (
                <span className="flex items-center justify-center gap-2">
                  <span>{tier.icon}</span>
                  <span>اليوم {currentStreak} على التوالي!</span>
                </span>
              ) : currentStreak > 0 ? (
                <span className="text-zinc-200">
                  شعلتك في الانتظار ({currentStreak} يوم سابق متصل)
                </span>
              ) : (
                <span className="text-zinc-200">أشعل شعلتك الأولى اليوم</span>
              )}
            </DialogTitle>

            <DialogDescription className="mt-1.5 text-xs sm:text-sm text-zinc-400 max-w-md mx-auto leading-relaxed">
              {isAchievedToday ? (
                <span>أحسنت! حافظت على زخمك وأنجزت مهاماً حقيقية جعلت الشعلة تتوهج.</span>
              ) : (
                <span>الشعلة تنتظر أول إنجاز لك اليوم (درس، مشكلة، هدف، تدوينة) لتشتعل وتواصل السلسلة!</span>
              )}
            </DialogDescription>

            {/* Tier & Record Badges */}
            <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold shadow-sm",
                  isAchievedToday
                    ? cn(tier.bgBadge, tier.textBadge, tier.borderBadge)
                    : "bg-zinc-800 text-zinc-400 border-zinc-700"
                )}
              >
                <span>{tier.name}</span>
                <span className="font-mono text-[0.65rem]">({tier.enName})</span>
              </span>

              {bestStreak > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-300">
                  <Trophy className="size-3 text-amber-400" />
                  <span>الرقم القياسي: {bestStreak} يوم</span>
                </span>
              )}
            </div>
          </div>

          {/* Content Body */}
          <div className="flex flex-col gap-4 border-t border-white/8 bg-black/40 p-5 sm:p-6">
            {/* Next Level Progression */}
            {nextTier && currentStreak > 0 && (
              <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-3.5 text-start">
                <div className="flex items-center justify-between text-xs font-bold text-zinc-300">
                  <span className="flex items-center gap-1.5 text-xs text-zinc-300">
                    <TrendingUp className="size-3.5 text-sky-400" />
                    المستوى القادم: {nextTier.name}
                  </span>
                  <span className="text-[0.7rem] text-sky-300 font-mono">
                    باقي {daysToNextTier} {daysToNextTier === 1 ? "يوم" : "أيام"}
                  </span>
                </div>
                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white/5">
                  <div
                    className="h-full bg-gradient-to-r from-sky-400 via-indigo-500 to-purple-500 transition-all duration-500"
                    style={{
                      width: `${Math.min(100, Math.round((currentStreak / nextTier.minDays) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {/* Today Accomplishments List (Only Today's, Scrollable, No Word Cutting) */}
            <div className="flex flex-col gap-2 text-start">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                  <CheckCircle2 className="size-3.5 text-emerald-400" />
                  <span>إنجازات اليوم فقط</span>
                  <Badge variant="outline" className="border-emerald-500/30 bg-emerald-500/10 text-emerald-300 text-[0.65rem] font-mono">
                    {todayAccomplishments.length}
                  </Badge>
                </span>
                <span className="text-[0.65rem] text-zinc-500">
                  (تتجدد تلقائياً كل يوم بدون تراكم)
                </span>
              </div>

              {todayAccomplishments.length === 0 ? (
                <div className="rounded-xl border border-white/5 bg-white/[0.01] p-3 text-center text-xs text-zinc-500">
                  لم تسجل أي إنجاز حتى الآن اليوم — أنجز درساً أو حل مشكلة أو سجّل إنجازاً بالأسفل لإشعالها!
                </div>
              ) : (
                <div className="max-h-40 overflow-y-auto thin-scrollbar space-y-2 pr-1">
                  {todayAccomplishments.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start gap-2.5 rounded-xl border border-white/5 bg-white/[0.02] p-2.5 text-xs text-zinc-200 transition hover:bg-white/[0.04]"
                    >
                      <CheckCircle2 className="size-4 shrink-0 mt-0.5 text-emerald-400" />
                      <div className="flex-1 min-w-0">
                        <p className="break-words whitespace-normal text-xs font-semibold leading-relaxed text-zinc-200">
                          {item.title}
                        </p>
                        <div className="mt-1 flex items-center gap-2 text-[0.65rem] text-zinc-400">
                          <span className="rounded bg-white/5 px-1.5 py-0.5 font-medium">
                            {item.categoryLabel}
                          </span>
                          <span>• {item.source}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Win Logging Form */}
            <form onSubmit={handleQuickAdd} className="flex flex-col gap-2 text-start pt-1">
              <span className="text-xs font-bold text-zinc-300">
                {isAchievedToday ? "أضف إنجازاً إضافياً لليوم:" : "سجّل إنجازاً سريعاً لإشعال الشعلة الآن:"}
              </span>
              <div className="flex items-center gap-2">
                <Input
                  value={quickTitle}
                  onChange={(e) => setQuickTitle(e.target.value)}
                  placeholder="مثال: قراءة 20 دقيقة، تلخيص مقال، تمرين رياضي..."
                  className="h-10 text-xs bg-black/50 border-white/10 placeholder:text-zinc-500"
                />
                <Button
                  type="submit"
                  disabled={!quickTitle.trim() || isSubmitting}
                  className="h-10 px-4 gap-1.5 bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs shrink-0 shadow-lg shadow-amber-500/20"
                >
                  <Plus className="size-4" />
                  <span>إشعال</span>
                </Button>
              </div>
            </form>

            {/* Footer Navigation Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-white/8">
              <Button
                type="button"
                variant="outline"
                onClick={() => setArchiveOpen(true)}
                className="justify-between border-white/10 text-xs text-zinc-300 hover:text-white hover:bg-white/5 h-10"
              >
                <span className="flex items-center gap-1.5">
                  <History className="size-4 text-sky-400" />
                  <span>سجل الإنجازات الشامل</span>
                </span>
                <span className="text-[0.65rem] font-mono text-sky-400">فتح الأرشيف</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={handleGoToFullPage}
                className="justify-between border-white/10 text-xs text-zinc-300 hover:text-white hover:bg-white/5 h-10"
              >
                <span className="flex items-center gap-1.5">
                  <Calendar className="size-4 text-amber-400" />
                  <span>صفحة الاستمرارية الكاملة</span>
                </span>
                <ArrowLeft className="size-4" />
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Embedded Archive Dialog */}
      <AccomplishmentsArchiveDialog open={archiveOpen} onOpenChange={setArchiveOpen} />
    </>
  );
}
