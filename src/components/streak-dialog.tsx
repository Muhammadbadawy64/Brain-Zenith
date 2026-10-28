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
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useBrain } from "@/components/store";
import { calculateStreak, STREAK_TIERS } from "@/lib/streak";
import { celebrate } from "@/components/ui-extras";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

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
      celebrate("sparkle");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoToFullPage = () => {
    onOpenChange(false);
    router.push("/streak");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md overflow-hidden rounded-3xl border border-white/10 bg-[#0d0d12]/95 p-0 backdrop-blur-2xl shadow-[0_0_60px_rgba(0,0,0,0.85)]">
        {/* Top visual banner with ambient glow */}
        <div className="relative overflow-hidden px-6 pt-8 pb-5 text-center">
          {/* Ambient Glow */}
          <div
            className="pointer-events-none absolute inset-x-0 -top-20 h-48 rounded-full blur-3xl transition-all duration-700"
            style={{
              backgroundColor: isAchievedToday ? tier.glowColor : "rgba(113, 113, 122, 0.15)",
            }}
          />

          {/* Animated Flame Visual */}
          <div className="relative mx-auto mb-4 flex size-24 items-center justify-center">
            {isAchievedToday ? (
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: [1, 1.08, 1], opacity: 1 }}
                transition={{ repeat: Infinity, duration: 2.2, ease: "easeInOut" }}
                className={cn(
                  "relative flex size-20 items-center justify-center rounded-3xl bg-gradient-to-tr shadow-2xl transition-all",
                  tier.flameGradient
                )}
                style={{
                  boxShadow: `0 0 35px ${tier.glowColor}`,
                }}
              >
                <Flame className="size-11 text-white drop-shadow-md" />
                <motion.span
                  animate={{ rotate: 360 }}
                  transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
                  className="absolute -top-1 -right-1 text-xs"
                >
                  ✨
                </motion.span>
              </motion.div>
            ) : (
              <div className="relative flex size-20 items-center justify-center rounded-3xl border border-zinc-700/60 bg-zinc-900/90 shadow-inner">
                <Flame className="size-11 text-zinc-600 animate-pulse" />
                <span className="absolute bottom-1.5 text-[0.65rem] font-bold text-zinc-500 font-mono">
                  خامدة
                </span>
              </div>
            )}
          </div>

          <DialogTitle className="text-xl font-black text-white">
            {isAchievedToday ? (
              <span className="flex items-center justify-center gap-2">
                <span>{tier.icon}</span>
                <span>اليوم {currentStreak} على التوالي!</span>
              </span>
            ) : currentStreak > 0 ? (
              <span className="text-zinc-300">
                شعلتك في الانتظار ({currentStreak} يوم سابق)
              </span>
            ) : (
              <span className="text-zinc-300">أشعل شعلتك الأولى اليوم</span>
            )}
          </DialogTitle>

          <DialogDescription className="mt-1.5 text-xs text-zinc-400">
            {isAchievedToday ? (
              <span>أحسنت! أتممت شعلة اليوم بنجاح وحافظت على سلسلتك.</span>
            ) : (
              <span>الشعلة رمادية تنتظر أول إنجاز لك اليوم لتشتعل وتواصل الزخم!</span>
            )}
          </DialogDescription>

          {/* Tier Badge */}
          <div className="mt-3 flex items-center justify-center gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold",
                isAchievedToday
                  ? cn(tier.bgBadge, tier.textBadge, tier.borderBadge)
                  : "bg-zinc-800 text-zinc-400 border-zinc-700"
              )}
            >
              <span>{tier.name}</span>
              <span className="font-mono text-[0.65rem]">({tier.enName})</span>
            </span>
            {bestStreak > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/20 bg-amber-500/10 px-2.5 py-1 text-[0.68rem] font-bold text-amber-300">
                <Trophy className="size-3 text-amber-400" />
                <span>القياسي: {bestStreak} يوم</span>
              </span>
            )}
          </div>
        </div>

        {/* Content Body */}
        <div className="flex flex-col gap-4 border-t border-white/5 bg-black/30 p-5">
          {/* Next Level Progression */}
          {nextTier && currentStreak > 0 && (
            <div className="rounded-xl border border-white/5 bg-white/[0.02] p-3 text-start">
              <div className="flex items-center justify-between text-xs font-bold text-zinc-300">
                <span className="flex items-center gap-1 text-[0.7rem] text-zinc-400">
                  <TrendingUp className="size-3.5 text-sky-400" />
                  المستوى القادم: {nextTier.name}
                </span>
                <span className="text-[0.65rem] text-sky-300 font-mono">
                  باقي {daysToNextTier} {daysToNextTier === 1 ? "يوم" : "أيام"}
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/5">
                <div
                  className="h-full bg-gradient-to-r from-sky-400 to-indigo-500 transition-all duration-500"
                  style={{
                    width: `${Math.min(100, Math.round((currentStreak / nextTier.minDays) * 100))}%`,
                  }}
                />
              </div>
            </div>
          )}

          {/* Today Accomplishments List */}
          {todayAccomplishments.length > 0 && (
            <div className="flex flex-col gap-1.5 text-start">
              <span className="text-[0.7rem] font-black text-zinc-400">
                إنجازاتك اليوم ({todayAccomplishments.length}):
              </span>
              <div className="max-h-28 overflow-y-auto thin-scrollbar space-y-1.5 pr-1">
                {todayAccomplishments.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-2 rounded-lg border border-white/5 bg-white/[0.02] px-2.5 py-1.5 text-xs text-zinc-200"
                  >
                    <CheckCircle2 className="size-3.5 shrink-0 text-emerald-400" />
                    <span className="flex-1 truncate">{item.title}</span>
                    <span className="rounded bg-white/5 px-1.5 py-0.5 text-[0.6rem] text-zinc-400">
                      {item.categoryLabel}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quick Win Logging Form */}
          <form onSubmit={handleQuickAdd} className="flex flex-col gap-2">
            <span className="text-start text-[0.7rem] font-black text-zinc-400">
              {isAchievedToday ? "أضف إنجازاً إضافياً لليوم:" : "سجّل إنجازاً لإشعال الشعلة الآن:"}
            </span>
            <div className="flex items-center gap-2">
              <Input
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                placeholder="مثال: قرأت 20 صفحة، تمرين، تلخيص..."
                className="h-9 text-xs bg-black/40 border-white/10"
              />
              <Button
                type="submit"
                disabled={!quickTitle.trim() || isSubmitting}
                size="sm"
                className="h-9 px-3 gap-1 bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs shrink-0 shadow-lg shadow-amber-500/20"
              >
                <Plus className="size-3.5" />
                <span>إشعال</span>
              </Button>
            </div>
          </form>

          {/* Footer Action */}
          <div className="pt-2 border-t border-white/5">
            <Button
              type="button"
              variant="outline"
              onClick={handleGoToFullPage}
              className="w-full justify-between border-white/10 text-xs text-zinc-300 hover:text-white hover:bg-white/5 h-9"
            >
              <span className="flex items-center gap-1.5">
                <Calendar className="size-3.5 text-amber-400" />
                <span>التقويم الشهري وتحليل أسبوع الذروة</span>
              </span>
              <ArrowLeft className="size-3.5" />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
