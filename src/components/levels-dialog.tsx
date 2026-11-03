"use client";

import { useMemo } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useBrain } from "@/components/store";
import { getUserLevelInfo, ZENITH_LEVELS } from "@/lib/gamification";
import { Flame, Sparkles, Award, Zap, CheckCircle2, ChevronLeft, Target } from "lucide-react";
import { cn } from "@/lib/utils";

export function LevelsCard() {
  const { state } = useBrain();
  const xp = state.xp || 0;
  const levelInfo = useMemo(() => getUserLevelInfo(xp), [xp]);

  return (
    <div className="flex flex-col gap-5 text-right" dir="rtl">
      {/* Current Rank Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-purple-500/30 bg-gradient-to-br from-purple-950/40 via-[#13111f] to-amber-950/20 p-5 shadow-xl">
        <div className="pointer-events-none absolute -top-12 -left-12 size-36 rounded-full bg-purple-500/20 blur-3xl" />
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <span className="grid size-14 place-items-center rounded-2xl bg-purple-500/20 border border-purple-500/40 text-3xl shadow-inner shadow-purple-500/30">
              {levelInfo.badge}
            </span>
            <div className="flex flex-col">
              <span className="text-[0.68rem] text-purple-300 font-bold uppercase tracking-wider">
                رتبتك الحالية في Zenith
              </span>
              <div className="flex items-center gap-2">
                <span className="text-xl font-black text-white">
                  المستوى {levelInfo.level}: {levelInfo.title}
                </span>
                <span className="rounded-full bg-amber-400/15 border border-amber-400/30 px-2 py-0.5 text-xs font-mono font-bold text-amber-300">
                  {levelInfo.currentXp} XP
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:items-end justify-center">
            {levelInfo.xpToNext > 0 ? (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-200">
                🎯 باقي <strong className="font-mono text-amber-300 font-extrabold text-sm">{levelInfo.xpToNext}</strong> نقطة للترقية للمستوى التالي!
              </div>
            ) : (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-200">
                👑 وصلت لأعلى مستوى في المنظومة!
              </div>
            )}
          </div>
        </div>

        {/* Progress Bar towards next level */}
        <div className="mt-4 flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[0.68rem] font-bold text-zinc-400">
            <span>التقدم للمستوى القادم:</span>
            <span className="font-mono text-purple-300">{levelInfo.progressPercent}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-black/60 p-0.5 border border-white/5 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-purple-500 via-fuchsia-500 to-amber-400 transition-all duration-700 shadow-md shadow-purple-500/50"
              style={{ width: `${levelInfo.progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Levels Roadmap */}
      <div className="flex flex-col gap-2.5">
        <span className="text-xs font-black text-zinc-300 flex items-center gap-1.5">
          <Award className="size-4 text-purple-400" />
          <span>خريطة مستويات ورتب Brain Zenith:</span>
        </span>

        <div className="grid grid-cols-1 gap-2">
          {ZENITH_LEVELS.map((lvl) => {
            const isCurrent = lvl.level === levelInfo.level;
            const isCompleted = xp >= lvl.nextXp && lvl.level < ZENITH_LEVELS.length;
            const isLocked = xp < lvl.minXp;

            return (
              <div
                key={lvl.level}
                className={cn(
                  "flex items-center justify-between p-3 rounded-xl border transition",
                  isCurrent
                    ? "border-purple-500/50 bg-purple-500/15 shadow-md shadow-purple-950/40"
                    : isCompleted
                    ? "border-emerald-500/20 bg-emerald-500/5 opacity-80"
                    : "border-white/5 bg-white/[0.01] opacity-50"
                )}
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{lvl.badge}</span>
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-zinc-200">
                        المستوى {lvl.level}: {lvl.title}
                      </span>
                      {isCurrent && (
                        <span className="rounded-full bg-purple-500/30 border border-purple-400/40 px-2 py-0.2 text-[0.6rem] font-bold text-purple-200">
                          مستواك الحالي 🎯
                        </span>
                      )}
                      {isCompleted && (
                        <span className="rounded-full bg-emerald-500/20 text-emerald-300 text-[0.6rem] font-bold px-1.5">
                          تم اجتيازه ✔️
                        </span>
                      )}
                    </div>
                    <span className="text-[0.62rem] text-zinc-400 font-mono">
                      {lvl.level === 5 ? `3,500+ XP` : `${lvl.minXp} - ${lvl.nextXp} XP`}
                    </span>
                  </div>
                </div>

                <div className="text-left font-mono text-xs font-bold">
                  {isCurrent ? (
                    <span className="text-amber-300">{levelInfo.progressPercent}%</span>
                  ) : isCompleted ? (
                    <span className="text-emerald-400">مكتمل</span>
                  ) : (
                    <span className="text-zinc-600">مغلق</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* How to Earn Points Guide */}
      <div className="rounded-xl border border-white/10 bg-black/40 p-3.5 space-y-2">
        <span className="text-xs font-black text-amber-300 flex items-center gap-1.5">
          <Zap className="size-3.5 text-amber-400" />
          <span>كيف تكسب نقاط الخبرة (XP) وتصعد في المستويات؟</span>
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          <div className="flex items-center justify-between p-2 rounded-lg bg-white/[0.02] border border-white/5">
            <span className="text-zinc-300 text-[0.72rem]">إنجاز مهمة في الجدول الأسبوعي</span>
            <span className="font-mono font-bold text-emerald-400 text-xs">+15 XP</span>
          </div>
          <div className="flex items-center justify-between p-2 rounded-lg bg-white/[0.02] border border-white/5">
            <span className="text-zinc-300 text-[0.72rem]">إثبات خطوة/عادة للنسخة الأفضل</span>
            <span className="font-mono font-bold text-purple-400 text-xs">+25 XP</span>
          </div>
          <div className="flex items-center justify-between p-2 rounded-lg bg-white/[0.02] border border-white/5">
            <span className="text-zinc-300 text-[0.72rem]">حل مشكلة في بنك المشاكل</span>
            <span className="font-mono font-bold text-sky-400 text-xs">+20 XP</span>
          </div>
          <div className="flex items-center justify-between p-2 rounded-lg bg-white/[0.02] border border-white/5">
            <span className="text-zinc-300 text-[0.72rem]">إتمام المراجعة الأسبوعية</span>
            <span className="font-mono font-bold text-amber-400 text-xs">+30 XP</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ZenithLevelsDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl bg-[#0e0d16] border-white/10 text-right max-h-[88vh] overflow-y-auto thin-scrollbar" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-base font-black text-white flex items-center gap-2">
            <Flame className="size-5 text-amber-400" />
            <span>نظام المستويات ونقاط الخبرة (Zenith Gamification)</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-zinc-400">
            كل مهمة وعادة وحل مشكلة يضيف لنقاطك ويرفعك لمستويات عليا لتعزيز استمراريتك وتحفيزك المستمر.
          </DialogDescription>
        </DialogHeader>

        <LevelsCard />

        <DialogFooter>
          <Button
            size="sm"
            onClick={() => onOpenChange(false)}
            className="text-xs font-bold"
          >
            إغلاق
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
