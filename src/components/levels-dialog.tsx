"use client";

import { useMemo } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useBrain } from "@/components/store";
import { getUserLevelInfo, ZENITH_LEVELS } from "@/lib/gamification";
import { Award, Check, Lock, Zap, Compass, Rocket, Crown, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const LEVEL_ICONS: Record<number, React.ComponentType<{ className?: string }>> = {
  1: Compass,
  2: Zap,
  3: Rocket,
  4: Crown,
  5: Sparkles,
};

const XP_SOURCES = [
  { label: "إنجاز مهمة في الجدول", xp: "+15 XP" },
  { label: "خطوة للنسخة الأفضل", xp: "+25 XP" },
  { label: "حل مشكلة في البنك", xp: "+20 XP" },
  { label: "إتمام المراجعة الأسبوعية", xp: "+30 XP" },
];

export function LevelsCard() {
  const { state } = useBrain();
  const xp = state.xp || 0;
  const levelInfo = useMemo(() => getUserLevelInfo(xp), [xp]);
  const CurrentIcon = LEVEL_ICONS[levelInfo.level] || Award;

  return (
    <div className="flex flex-col gap-4 text-start" dir="rtl">
      {/* Minimal Rank Summary */}
      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.05] text-zinc-200">
              <CurrentIcon className="size-5 text-violet-300" />
            </div>
            <div className="flex flex-col">
              <span className="text-[0.65rem] font-medium text-zinc-400">
                المستوى {levelInfo.level} من {ZENITH_LEVELS.length}
              </span>
              <span className="text-sm font-black text-white">
                {levelInfo.title}
              </span>
            </div>
          </div>

          <div className="text-left">
            <div className="font-mono text-sm font-black text-white tabular-nums">
              {levelInfo.currentXp} <span className="text-[0.65rem] font-semibold text-zinc-400">XP</span>
            </div>
            <div className="text-[0.65rem] text-zinc-400">
              {levelInfo.xpToNext > 0 ? `باقي ${levelInfo.xpToNext} للترقية` : "أعلى رتبة"}
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-col gap-1">
          <div className="flex items-center justify-between text-[0.65rem] text-zinc-400">
            <span>التقدم نحو المستوى التالي</span>
            <span className="font-mono tabular-nums text-zinc-300">{levelInfo.progressPercent}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-500 to-sky-400 transition-all duration-500"
              style={{ width: `${levelInfo.progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Clean Levels List */}
      <div className="flex flex-col gap-1.5">
        <span className="text-[0.7rem] font-bold text-zinc-400">مسار المستويات</span>
        <div className="divide-y divide-white/5 overflow-hidden rounded-xl border border-white/10 bg-white/[0.02]">
          {ZENITH_LEVELS.map((lvl) => {
            const isCurrent = lvl.level === levelInfo.level;
            const isCompleted = xp >= lvl.nextXp && lvl.level < ZENITH_LEVELS.length;
            const LvlIcon = LEVEL_ICONS[lvl.level] || Award;

            return (
              <div
                key={lvl.level}
                className={cn(
                  "flex items-center justify-between px-3 py-2.5 text-xs transition",
                  isCurrent ? "bg-violet-500/10" : !isCompleted && "opacity-60"
                )}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={cn(
                      "grid size-7 place-items-center rounded-lg border text-xs",
                      isCurrent
                        ? "border-violet-400/40 bg-violet-500/15 text-violet-300"
                        : isCompleted
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                        : "border-white/10 bg-white/[0.03] text-zinc-500"
                    )}
                  >
                    {isCompleted ? (
                      <Check className="size-3.5" />
                    ) : isCurrent ? (
                      <LvlIcon className="size-3.5" />
                    ) : (
                      <Lock className="size-3" />
                    )}
                  </span>
                  <div className="flex flex-col">
                    <span className={cn("font-bold", isCurrent ? "text-white" : "text-zinc-300")}>
                      {lvl.level}. {lvl.title}
                    </span>
                    <span className="font-mono text-[0.62rem] text-zinc-500 tabular-nums">
                      {lvl.level === 5 ? "3,500+ XP" : `${lvl.minXp} – ${lvl.nextXp} XP`}
                    </span>
                  </div>
                </div>

                <span
                  className={cn(
                    "rounded-md px-2 py-0.5 text-[0.62rem] font-bold",
                    isCurrent
                      ? "bg-violet-500/20 text-violet-200"
                      : isCompleted
                      ? "text-emerald-400"
                      : "text-zinc-500"
                  )}
                >
                  {isCurrent ? "الحالي" : isCompleted ? "مكتمل" : "قادم"}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Compact XP Sources */}
      <div className="flex flex-col gap-1.5">
        <span className="text-[0.7rem] font-bold text-zinc-400">مصادر النقاط</span>
        <div className="grid grid-cols-2 gap-1.5 text-[0.68rem]">
          {XP_SOURCES.map((src) => (
            <div
              key={src.label}
              className="flex items-center justify-between gap-2 rounded-lg border border-white/5 bg-white/[0.02] px-2.5 py-2"
            >
              <span className="truncate text-zinc-300">{src.label}</span>
              <span className="shrink-0 font-mono font-bold text-zinc-200 tabular-nums">{src.xp}</span>
            </div>
          ))}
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
      <DialogContent className="max-w-md bg-[#0d0d12] border-white/10 text-start max-h-[88vh] overflow-y-auto thin-scrollbar" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-base font-black text-white flex items-center gap-2">
            <Award className="size-4 text-violet-300" />
            <span>المستوى ونقاط الخبرة</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-zinc-400">
            ملخص مستواك الحالي والنقاط المكتسبة من إنجاز مهامك اليومية.
          </DialogDescription>
        </DialogHeader>

        <LevelsCard />

        <DialogFooter>
          <Button
            size="sm"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="text-xs font-bold border-white/10"
          >
            إغلاق
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
