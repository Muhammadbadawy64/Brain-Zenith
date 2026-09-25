"use client";

import { useEffect, useMemo, useState } from "react";
import { Crown, Flame, Swords, Trophy, RotateCcw, X, Sparkles, TrendingDown } from "lucide-react";
import { useBrain } from "@/components/store";
import {
  duelForDay,
  topValues,
  bottomValues,
  valueStats,
  valuesHierarchyReady,
  valueTraitSuggestions,
} from "@/lib/derive";
import { GlassCard, PageHeader, SectionLabel, celebrate, fmtDate } from "@/components/ui-extras";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export default function ValuesPage() {
  const { state, actions } = useBrain();
  const [lastPick, setLastPick] = useState<"a" | "b" | null>(null);

  const day = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const duel = useMemo(() => duelForDay(state, day), [state, day]);
  const stats = useMemo(() => valueStats(state), [state]);
  const top = useMemo(() => topValues(state, 4), [state]);
  const bottom = useMemo(() => bottomValues(state, 3), [state]);
  const ready = valuesHierarchyReady(state);

  useEffect(() => {
    const isFriday = new Date(day + "T00:00:00").getDay() === 5;
    if (!isFriday && !state.valueDuels.some((d) => d.date === day)) {
      actions.openValueDuel(day);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.valueDuels, day]);

  const isFriday = new Date(day + "T00:00:00").getDay() === 5;
  const valueName = (id: string) => state.values.find((v) => v.id === id)?.name ?? "?";

  const pick = (side: "a" | "b") => {
    if (!duel || duel.pick || duel.skipped) return;
    actions.resolveValueDuel(duel.id, side);
    setLastPick(side);
    celebrate("solve");
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        icon={<Crown className="size-6" />}
        title="لوحة القيم (Values Finder)"
        subtitle="قيمك مش كلمات عايمين — بتترتب من جوه بالاختيار. مواجهة يومية بين قيمتين، وإنت بتختار اللي «متجذرة أكتر» جواك."
      />

      {ready && (
        <div className="flex items-start gap-3 rounded-xl border border-fuchsia-400/30 bg-fuchsia-500/[0.08] p-4">
          <Sparkles className="mt-0.5 size-5 shrink-0 text-fuchsia-300" />
          <div>
            <div className="text-sm font-black text-fuchsia-200">
              نظامك المفاهيمي اكتمل — جذورك الأربعة هي:{""}
              <span className="mr-1.5 inline-flex flex-wrap gap-1">
                {top.map((v) => (
                  <Badge key={v.id} className="bg-fuchsia-500/20 text-fuchsia-100">
                    {v.name}
                  </Badge>
                ))}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
              أعلى 4 قيم في ترتيبك الجوّاني. بتظهر كشيبس في غرفة الرسالة، وبيخدموا كمرجع لاقتراحات التطور في شخصيتك
              — والوضوح بياخد +10.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <GlassCard className="lg:col-span-2">
          <SectionLabel>
            <Swords className="size-4 text-amber-300" />
            مواجهة اليوم
          </SectionLabel>
          <div className="mt-3 flex items-center gap-2">
            <span className="text-[0.68rem] text-zinc-500">{fmtDate(day)}</span>
            <span className="flex items-center gap-1 rounded-full bg-white/[0.04] px-2 py-0.5 text-[0.62rem] font-bold text-zinc-400">
              <span className="size-1.5 rounded-full bg-amber-400" />
              المتجذرة تكسب +2 · الخاسرة -1
            </span>
            <span className="flex items-center gap-1 rounded-full bg-white/[0.04] px-2 py-0.5 font-feature-latin text-[0.62rem] font-bold tabular-nums text-zinc-400">
              {stats.resolved}/24 كاملة للنظام
            </span>
          </div>

          {isFriday ? (
            <div className="mt-4 flex flex-col items-center gap-2 rounded-2xl border border-white/8 bg-white/[0.02] py-10 text-center">
              <RotateCcw className="size-8 text-zinc-600" />
              <p className="text-sm font-bold text-zinc-300">قيمك بتسترّح الجمعة</p>
              <p className="max-w-sm text-xs leading-relaxed text-zinc-500">
                العجلة بتدور السبت للخميس. راجع أسبوع المواجهات تحت، أو شوف لوحتك اللي بتترتب جوه.
              </p>
            </div>
          ) : !duel ? (
            <div className="mt-4 rounded-2xl border border-white/8 bg-white/[0.02] p-6 text-center">
              <p className="text-sm font-bold text-zinc-300">المواجهة النهارده هتتفتح — بص التاني</p>
            </div>
          ) : duel.pick ? (
            <div className="mt-4 flex flex-col items-center gap-3 rounded-2xl border border-white/8 bg-white/[0.02] p-6 text-center">
              <Trophy className="size-8 text-emerald-300" />
              <p className="text-sm font-bold text-zinc-200">
                «{valueName(duel.pick === "a" ? duel.a : duel.b)}» اتسجلت أكتر تجذرًا
                <span className="mr-1 text-emerald-300">+2</span>
              </p>
              <p className="text-xs text-zinc-500">مواجهة بكرة بتختار اتنين لسه ما اتحارموش كتير.</p>
            </div>
          ) : isFriday ? null : (
            <div className="mt-4 flex flex-col items-center gap-3">
              <p className="text-center text-xs leading-relaxed text-zinc-400">
                مفيش صح أو غلط. بس اسأل نفسك: لو اتاخد مني النهارده، هيبقى الشهر الجاي وحش ولا بحاله؟
              </p>
              <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
                {(["a", "b"] as const).map((side) => {
                  const id = duel[side];
                  const v = state.values.find((x) => x.id === id);
                  const isWinner = lastPick === side;
                  return (
                    <button
                      key={side}
                      onClick={() => pick(side)}
                      disabled={!!lastPick}
                      className={cn(
                        "group relative flex flex-col items-center gap-2 rounded-2xl border p-6 transition",
                        isWinner
                          ? "border-emerald-400/50 bg-emerald-500/10"
                          : "border-violet-400/20 bg-violet-500/[0.06] hover:border-violet-400/50 hover:bg-violet-500/[0.12]"
                      )}
                    >
                      {isWinner && (
                        <span className="absolute -top-2 right-3 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[0.62rem] font-black text-emerald-300">
                          +2
                        </span>
                      )}
                      <span className="text-3xl font-black" style={{ color: isWinner ? "#34d399" : "#c4b5fd" }}>
                        {v?.name}
                      </span>
                      <span className="text-[0.62rem] text-zinc-500">اضغط لو دي جواك أكتر</span>
                    </button>
                  );
                })}
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  actions.skipValueDuel(duel.id);
                  setLastPick(null);
                }}
                className="text-[0.65rem] text-zinc-500"
              >
                <X className="size-3.5" />
                لسه حاسس إن الاثنين مش همي...
              </Button>
            </div>
          )}

          {lastPick && !duel?.pick && (
            <p className="mt-3 text-[0.65rem] text-zinc-500">اتاخد القرار ✓ — راجع غدًا.</p>
          )}
        </GlassCard>

        <div className="flex flex-col gap-4">
          <GlassCard>
            <SectionLabel>
              <Crown className="size-4 text-amber-300" />
              جذورك
            </SectionLabel>
            <div className="mt-2 flex flex-col gap-2">
              {top.map((v, i) => (
                <div
                  key={v.id}
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-xl border px-3 py-2",
                    i === 0 ? "border-amber-400/30 bg-amber-500/[0.07]" : "border-white/8 bg-white/[0.02]"
                  )}
                >
                  <span className="flex items-center gap-2 text-sm font-bold">
                    <span className={cn("grid size-6 place-items-center rounded-md text-[0.65rem] font-black", i === 0 ? "bg-amber-500/15 text-amber-200" : "bg-violet-500/15 text-violet-200")}>
                      {i + 1}
                    </span>
                    {v.name}
                  </span>
                  <span className="font-feature-latin text-sm font-black tabular-nums text-zinc-300">{v.weight}</span>
                </div>
              ))}
              {stats.resolved === 0 && (
                <p className="text-[0.65rem] text-zinc-500">افتح المواجهة — الترتيب هيبدأ يتكون من أول اختيار.</p>
              )}
            </div>
          </GlassCard>

          <GlassCard>
            <SectionLabel>
              <TrendingDown className="size-4 text-zinc-500" />
              مش جذورك (لسه)
            </SectionLabel>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {bottom.map((v) => (
                <Badge key={v.id} variant="outline" className="bg-white/[0.02] text-[0.65rem] text-zinc-400">
                  {v.name} · <span className="font-feature-latin font-bold tabular-nums">{v.weight}</span>
                </Badge>
              ))}
            </div>
          </GlassCard>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <GlassCard className="lg:col-span-2">
          <SectionLabel>
            <Flame className="size-4 text-orange-300" />
            لوحة القيم الكاملة (مرتبة)
          </SectionLabel>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {[...state.values]
              .sort((a, b) => b.weight - a.weight || a.duels - b.duels)
              .map((v) => (
                <div key={v.id} className="flex items-center justify-between gap-2 rounded-lg border border-white/8 bg-white/[0.02] px-3 py-1.5">
                  <span className="truncate text-xs font-bold text-zinc-300">{v.name}</span>
                  <span className="flex items-center gap-2">
                    <span className="font-feature-latin text-[0.62rem] text-zinc-600">{v.duels} مواجهة</span>
                    <span className="w-14">
                      <div className="h-1 overflow-hidden rounded-full bg-white/[0.06]">
                        <div
                          className="h-full rounded-full bg-brain-gradient"
                          style={{ width: `${Math.min(100, (v.weight / 24) * 100)}%` }}
                        />
                      </div>
                    </span>
                    <span className="font-feature-latin text-xs font-black tabular-nums text-zinc-300">{v.weight}</span>
                  </span>
                </div>
              ))}
          </div>
        </GlassCard>

        <GlassCard>
          <SectionLabel>
            <Sparkles className="size-4 text-fuchsia-300" />
            جذورك بتتفارك في كل حتة
          </SectionLabel>
          <div className="mt-2 flex flex-col gap-2">
            {ready &&
              valueTraitSuggestions(state).slice(0, 3).map((t) => (
                <div key={t} className="rounded-lg border border-fuchsia-400/15 bg-fuchsia-500/[0.06] px-3 py-2 text-xs leading-relaxed text-zinc-300">
                  <span className="font-bold text-fuchsia-200">{t}</span> — جرّب تزرعه سلوك في الأسبوع ده (هيظهر كاقتراح تطور في صفحة الشخصية).
                </div>
              ))}
            {!ready && (
              <p className="text-xs leading-relaxed text-zinc-500">
                لما نظامك المفاهيمي يكتمل (24 مواجهة)، اقتراحات بيئة التطور الخاصة بيك هتاخد من جذورك مش من طبعك بس.
              </p>
            )}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
