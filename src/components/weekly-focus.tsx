"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  BadgeCheck,
  Check,
  Compass,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Undo2,
  X,
  Target,
  Puzzle,
  PieChart,
  Video,
  GraduationCap,
  Plus,
  ChevronDown,
  CalendarClock
} from "lucide-react";
import { useBrain } from "@/components/store";
import { startOfWeek, today } from "@/lib/db";
import { weekDays, focusHealth } from "@/lib/derive";
import { GlassCard, SectionLabel, celebrate, fmtDate } from "@/components/ui-extras";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { FocusSource } from "@/lib/types";

const SUGGESTION_INLINE_LIMIT = 4;

const DAY_LABELS = ["سبت", "أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة"];

type WheelStrategy = "weakness" | "strength" | "opportunities" | "threats";

const SOURCE_META: Record<string, { label: string; tone: string; icon: any }> = {
  goal: { label: "هدف", tone: "bg-amber-500/15 text-amber-200 border-amber-400/20", icon: Target },
  problem: { label: "مشكلة", tone: "bg-rose-500/15 text-rose-200 border-rose-400/20", icon: Puzzle },
  growth: { label: "المهارات", tone: "bg-fuchsia-500/15 text-fuchsia-200 border-fuchsia-400/20", icon: GraduationCap },
  wheel: { label: "عجلة الحياة وSWOT", tone: "bg-emerald-500/15 text-emerald-200 border-emerald-400/20", icon: PieChart },
  studio: { label: "الاستوديو", tone: "bg-violet-500/15 text-violet-200 border-violet-400/20", icon: Video },
  review: { label: "مراجعة", tone: "bg-sky-500/15 text-sky-200 border-sky-400/20", icon: Compass },
  compass: { label: "بوصلة", tone: "bg-zinc-500/15 text-zinc-200 border-zinc-400/20", icon: Compass },
  lab: { label: "المختبر", tone: "bg-blue-500/15 text-blue-200 border-blue-400/20", icon: Compass },
};

export function WeeklyFocusWidget() {
  const { state, actions } = useBrain();

  const weekStart = useMemo(() => startOfWeek(), []);
  const days = useMemo(() => weekDays(weekStart), [weekStart]);
  const aim = useMemo(() => state.focus.filter((f) => f.weekKey === weekStart), [state.focus, weekStart]);
  const active = aim.filter((f) => !f.dismissed);
  const dismissed = aim.filter((f) => f.dismissed);
  const health = useMemo(() => focusHealth(state, weekStart), [state, weekStart]);
  const nowDay = useMemo(() => today(), []);

  useEffect(() => {
    if (aim.length === 0) actions.generateWeekSlice(weekStart);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aim.length, weekStart]);

  const [customTitle, setCustomTitle] = useState("");
  const [customSource, setCustomSource] = useState<FocusSource>("goal");
  const [wheelStrategy, setWheelStrategy] = useState<WheelStrategy>("weakness");
  const [showAdd, setShowAdd] = useState(false);
  const [showDismissed, setShowDismissed] = useState(false);
  const [showMore, setShowMore] = useState(false);

  const handleAdd = (title: string, source: FocusSource, sourceId?: string) => {
    if (!title.trim()) return;
    actions.addFocus(weekStart, title.trim(), source, sourceId);
    setCustomTitle("");
    setShowAdd(false);
  };

  const allSuggestions = useMemo(() => {
    const s: { title: string; source: FocusSource; sourceId?: string }[] = [];
    if (customSource === "problem") {
      const activeProbs = state.problems.filter((p) => p.status !== "solved");
      for (const p of activeProbs) {
        s.push({ title: `حل: ${p.title}`, source: "problem", sourceId: p.id });
      }
    } else if (customSource === "goal") {
      const activeGoals = state.goals.filter((g) => !g.archived);
      for (const g of activeGoals) {
        s.push({ title: `تقدم في: ${g.title}`, source: "goal", sourceId: g.id });
      }
    } else if (customSource === "growth") {
      for (const sk of state.skills) {
        s.push({ title: `تطوير مهارة: ${sk.name}`, source: "growth", sourceId: sk.id });
      }
    } else if (customSource === "studio") {
      const activeContent = state.contentItems.filter((c) => c.status !== "published");
      for (const c of activeContent) {
        s.push({ title: `نشر: ${c.title}`, source: "studio", sourceId: c.id });
      }
    } else if (customSource === "wheel") {
      const latest = state.lifeWheel && state.lifeWheel.length > 0
        ? state.lifeWheel[state.lifeWheel.length - 1]
        : null;
      const values = latest?.values || {};

      if (wheelStrategy === "weakness") {
        // 1. Weakness / Gaps from Life Wheel roles (lowest scores first)
        const sortedLowest = Object.entries(values).sort((a, b) => a[1] - b[1]);
        for (const [roleId, score] of sortedLowest) {
          if (score > 6 && sortedLowest.length > 3) continue;
          const role = state.roles?.find((r) => r.id === roleId);
          if (!role) continue;
          const linked = state.problems.filter((p) => p.status !== "solved" && p.area === role.name);
          if (linked.length > 0) {
            for (const p of linked) {
              s.push({
                title: `سد فجوة: حل مشكلة «${p.title}» (في جانب ${role.name})`,
                source: "wheel",
                sourceId: p.id,
              });
            }
          } else {
            s.push({
              title: `علاج فجوة: تحسين وتطوير جانب ${role.name} (${score}/10)`,
              source: "wheel",
            });
          }
        }
        // 2. Items from SWOT weaknesses
        if (state.swot?.weaknesses) {
          for (const w of state.swot.weaknesses) {
            if (w.trim()) {
              s.push({
                title: `معالجة نقطة ضعف: ${w}`,
                source: "wheel",
              });
            }
          }
        }
      } else if (wheelStrategy === "strength") {
        // 1. Strengths from Life Wheel roles (highest scores >= 7 first)
        const sortedHighest = Object.entries(values).sort((a, b) => b[1] - a[1]);
        for (const [roleId, score] of sortedHighest) {
          if (score < 6) continue;
          const role = state.roles?.find((r) => r.id === roleId);
          if (!role) continue;
          s.push({
            title: `استثمار نقطة قوة: مضاعفة التميز في ${role.name} (${score}/10)`,
            source: "wheel",
          });
        }
        // 2. Items from SWOT strengths
        if (state.swot?.strengths) {
          for (const str of state.swot.strengths) {
            if (str.trim()) {
              s.push({
                title: `توظيف نقطة قوة: ${str}`,
                source: "wheel",
              });
            }
          }
        }
      } else if (wheelStrategy === "opportunities") {
        // Items from SWOT opportunities
        if (state.swot?.opportunities) {
          for (const opp of state.swot.opportunities) {
            if (opp.trim()) {
              s.push({
                title: `اقتناص فرصة: ${opp}`,
                source: "wheel",
              });
            }
          }
        }
      } else if (wheelStrategy === "threats") {
        // Items from SWOT threats
        if (state.swot?.threats) {
          for (const thr of state.swot.threats) {
            if (thr.trim()) {
              s.push({
                title: `تحصين وتفادي: ${thr}`,
                source: "wheel",
              });
            }
          }
        }
      }
    }
    return s;
  }, [state, customSource, wheelStrategy]);
  const suggestions = allSuggestions.slice(0, SUGGESTION_INLINE_LIMIT);
  const hasMore = allSuggestions.length > SUGGESTION_INLINE_LIMIT;

  return (
    <GlassCard className="flex flex-col gap-3 relative overflow-hidden border-emerald-400/20">
      <div aria-hidden className="absolute -end-12 -top-14 size-44 rounded-full bg-emerald-500/10 blur-3xl" />
      <div className="flex items-center justify-between gap-2 relative z-10">
        <SectionLabel className="mb-0">
          <CalendarClock className="size-4 text-emerald-300" />
          الإيقاع والتركيز الأسبوعي
          <span className="mr-1 text-[0.62rem] text-zinc-500">{fmtDate(weekStart)}</span>
        </SectionLabel>
        
        <div className="flex items-center gap-1.5">
          {dismissed.length > 0 && (
            <button onClick={() => setShowDismissed(!showDismissed)} className="text-[0.65rem] font-bold text-zinc-400 border border-white/10 bg-white/5 px-2 py-1 rounded-md hover:bg-white/10 flex items-center gap-1 transition">
              <RotateCcw className="size-3" /> {dismissed.length}
            </button>
          )}
          <button onClick={() => setShowAdd(!showAdd)} className="text-[0.65rem] font-bold text-emerald-300 border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 rounded-md hover:bg-emerald-500/20 flex items-center gap-1 transition">
            <Plus className="size-3" /> إضافة تركيز
          </button>
        </div>
      </div>

      <div className="mt-1 mb-2 relative z-10">
        <div className="mb-1 flex items-center justify-between text-[0.62rem] font-bold">
          <span className="text-zinc-400">إيقاع الإنجاز</span>
          <span className="font-feature-latin tabular-nums text-zinc-300">
            {health.done}/{health.total}
          </span>
        </div>
        <Progress value={health.pct} className="h-1.5" />
      </div>

      {showAdd && (
        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="flex flex-col gap-3 relative z-10 p-3 rounded-xl border border-white/10 bg-black/40">
          <input
            autoFocus
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
            placeholder="ايه التركيز اللي عايز تضيفه؟"
            className="bg-white/[0.02] border border-white/10 rounded-md px-3 py-1.5 text-sm outline-none focus:border-emerald-400/50"
          />
          <div className="flex flex-wrap gap-1.5">
            {(["goal", "problem", "growth", "wheel", "studio"] as FocusSource[]).map((src) => {
               const Meta = SOURCE_META[src];
               const Icon = Meta.icon;
               return (
                 <button
                   key={src}
                   onClick={() => setCustomSource(src)}
                   className={cn("flex items-center gap-1 px-2 py-1 rounded-md text-[0.65rem] font-bold border transition", customSource === src ? Meta.tone : "border-white/5 text-zinc-500 hover:bg-white/10")}
                 >
                   <Icon className="size-3" /> {Meta.label}
                 </button>
               )
            })}
          </div>

          {customSource === "wheel" && (
            <div className="flex flex-col gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.04] p-2.5">
              <div className="flex items-center justify-between text-[0.65rem] font-bold text-emerald-300">
                <span className="flex items-center gap-1.5">
                  <PieChart className="size-3.5 text-emerald-400" />
                  اختر اتجاه التركيز الاستراتيجي (عجلة الحياة & SWOT):
                </span>
                <Link
                  href="/wheel"
                  className="text-[0.62rem] text-violet-300 hover:text-violet-200 underline font-normal flex items-center gap-0.5"
                >
                  تعديل العجلة وSWOT ←
                </Link>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={() => setWheelStrategy("weakness")}
                  className={cn(
                    "flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-[0.65rem] font-bold border transition",
                    wheelStrategy === "weakness"
                      ? "border-rose-500/50 bg-rose-500/20 text-rose-200 shadow-sm"
                      : "border-white/5 bg-white/[0.02] text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
                  )}
                >
                  <span>⚠️</span>
                  <span>نقاط الضعف (فجوات)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setWheelStrategy("strength")}
                  className={cn(
                    "flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-[0.65rem] font-bold border transition",
                    wheelStrategy === "strength"
                      ? "border-emerald-500/50 bg-emerald-500/20 text-emerald-200 shadow-sm"
                      : "border-white/5 bg-white/[0.02] text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
                  )}
                >
                  <span>💎</span>
                  <span>نقاط القوة (ازدهار)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setWheelStrategy("opportunities")}
                  className={cn(
                    "flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-[0.65rem] font-bold border transition",
                    wheelStrategy === "opportunities"
                      ? "border-sky-500/50 bg-sky-500/20 text-sky-200 shadow-sm"
                      : "border-white/5 bg-white/[0.02] text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
                  )}
                >
                  <span>🚀</span>
                  <span>الفرص المتاحة</span>
                </button>

                <button
                  type="button"
                  onClick={() => setWheelStrategy("threats")}
                  className={cn(
                    "flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-[0.65rem] font-bold border transition",
                    wheelStrategy === "threats"
                      ? "border-amber-500/50 bg-amber-500/20 text-amber-200 shadow-sm"
                      : "border-white/5 bg-white/[0.02] text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
                  )}
                >
                  <span>🛡️</span>
                  <span>التهديدات والتحديات</span>
                </button>
              </div>
            </div>
          )}
          
          {suggestions.length > 0 ? (
             <div className="mt-1 pt-2 border-t border-white/5">
               <div className="text-[0.6rem] font-bold text-zinc-500 mb-1.5">
                 {customSource === "wheel"
                   ? wheelStrategy === "weakness"
                     ? "مقترحات سد الفجوات ونقاط الضعف (اضغط للإضافة):"
                     : wheelStrategy === "strength"
                     ? "مقترحات استثمار نقاط القوة ومضاعفة الأثر (اضغط للإضافة):"
                     : wheelStrategy === "opportunities"
                     ? "مقترحات اقتناص الفرص الاستراتيجية (اضغط للإضافة):"
                     : "مقترحات التحصين وتفادي التهديدات (اضغط للإضافة):"
                   : "مقترحات من لوحتك (اضغط للإضافة):"}
               </div>
               <div className="flex flex-col gap-1">
                  {suggestions.map((s, i) => (
                    <button key={i} onClick={() => handleAdd(s.title, s.source, s.sourceId)} className="text-right text-xs text-zinc-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-md px-2 py-1.5 transition flex items-center gap-2">
                      <Plus className="size-3 text-emerald-400/70" /> {s.title}
                    </button>
                  ))}
               </div>
               {hasMore && (
                 <button
                   onClick={() => setShowMore(true)}
                   className="mt-1.5 flex w-full items-center justify-center gap-1 rounded-md border border-white/10 bg-white/[0.02] px-2 py-1.5 text-[0.65rem] font-bold text-emerald-200 transition hover:bg-white/10"
                 >
                   <ChevronDown className="size-3" /> عرض المزيد ({allSuggestions.length})
                 </button>
               )}
             </div>
          ) : customSource === "wheel" ? (
            <div className="rounded-lg border border-white/5 bg-white/[0.01] p-3 text-center text-xs text-zinc-400 mt-1">
              <p className="text-zinc-300 font-bold mb-1">
                {wheelStrategy === "weakness"
                  ? "لا توجد نقاط ضعف أو فجوات مسجلة حالياً."
                  : wheelStrategy === "strength"
                  ? "لا توجد نقاط قوة مسجلة حالياً في العجلة أو SWOT."
                  : wheelStrategy === "opportunities"
                  ? "لم تسجل فرصاً في تحليل SWOT بعد."
                  : "لم تسجل تهديدات في تحليل SWOT بعد."}
              </p>
              <p className="text-[0.65rem] text-zinc-500 mb-2">
                سجّل تحليلك أو قيّم أدوارك لتتحول تلقائياً إلى تركيزات أسبوعية موجهة.
              </p>
              <Link
                href="/wheel"
                className="inline-flex items-center gap-1 rounded-md bg-emerald-500/20 px-2.5 py-1 text-[0.68rem] font-bold text-emerald-200 hover:bg-emerald-500/30"
              >
                فتح صفحة عجلة الحياة وSWOT ←
              </Link>
            </div>
          ) : null}

          <div className="flex justify-end gap-2 mt-1">
             <button onClick={() => setShowAdd(false)} className="text-xs text-zinc-500 hover:text-zinc-300">إلغاء</button>
             <button onClick={() => handleAdd(customTitle, customSource)} disabled={!customTitle.trim()} className="text-xs font-bold bg-emerald-500/20 text-emerald-200 px-3 py-1.5 rounded-md hover:bg-emerald-500/30 disabled:opacity-50">إضافة</button>
          </div>
        </motion.div>
      )}

      {showDismissed && dismissed.length > 0 && (
        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="mt-1 flex flex-col gap-1.5 relative z-10 p-3 rounded-xl border border-white/10 bg-black/40">
          <div className="flex items-center justify-between gap-2 text-[0.62rem] font-bold text-zinc-500 mb-1">
            <div className="flex items-center gap-1.5">
              <RotateCcw className="size-3.5" />
              التركيزات الملغية أو المسكوت عنها
            </div>
            <button onClick={() => setShowDismissed(false)} className="hover:text-zinc-300"><X className="size-3" /></button>
          </div>
          {dismissed.map((f) => (
            <div key={f.id} className="flex items-center gap-2 rounded-lg border border-white/5 bg-white/5 px-2.5 py-1.5">
              <button
                onClick={() => actions.reviveFocus(f.id)}
                title="استرجاع"
                className="grid size-5 place-items-center rounded-md text-emerald-400 hover:bg-emerald-500/20 transition"
              >
                <Undo2 className="size-3" />
              </button>
              <span className="flex-1 truncate text-xs text-zinc-400 line-through">{f.title}</span>
            </div>
          ))}
        </motion.div>
      )}

      <div className="flex flex-col gap-2 relative z-10">
        <AnimatePresence initial={false}>
          {active.map((f, i) => (
            <motion.div
              key={f.id}
              layout
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: 40 }}
              className={cn(
                "rounded-xl border p-2.5 transition",
                f.committed ? "border-emerald-400/40 bg-emerald-500/[0.07]" : "border-white/8 bg-white/[0.02]"
              )}
            >
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <button
                    onClick={() => {
                      actions.toggleFocusDay(f.id, nowDay);
                      if (!f.days.includes(nowDay)) celebrate("streak");
                    }}
                    title="خُط اليوم"
                    className={cn(
                      "grid size-7 shrink-0 place-items-center rounded-md border transition",
                      f.days.includes(nowDay)
                        ? "border-emerald-400/60 bg-emerald-500/25 text-emerald-200"
                        : "border-white/15 bg-white/[0.03] text-zinc-600 hover:text-zinc-300 hover:border-emerald-500/30"
                    )}
                  >
                    <Check className="size-4" />
                  </button>
                  <span className="flex-1 break-words whitespace-normal text-xs sm:text-sm font-bold leading-relaxed text-zinc-100">
                    {f.title}
                  </span>
                  {(() => {
                    if (f.source === "wheel") {
                      if (f.title.includes("فجوة") || f.title.includes("ضعف")) {
                        return (
                          <Badge className="border border-rose-500/30 bg-rose-500/15 text-rose-300 text-[0.58rem] shrink-0 font-bold">
                            ⚠️ فجوة / ضعف
                          </Badge>
                        );
                      }
                      if (f.title.includes("قوة")) {
                        return (
                          <Badge className="border border-emerald-500/30 bg-emerald-500/15 text-emerald-300 text-[0.58rem] shrink-0 font-bold">
                            💎 نقطة قوة
                          </Badge>
                        );
                      }
                      if (f.title.includes("فرصة")) {
                        return (
                          <Badge className="border border-sky-500/30 bg-sky-500/15 text-sky-300 text-[0.58rem] shrink-0 font-bold">
                            🚀 فرصة واعدة
                          </Badge>
                        );
                      }
                      if (f.title.includes("تهديد") || f.title.includes("تحصين")) {
                        return (
                          <Badge className="border border-amber-500/30 bg-amber-500/15 text-amber-300 text-[0.58rem] shrink-0 font-bold">
                            🛡️ وقاية / تهديد
                          </Badge>
                        );
                      }
                    }
                    return (
                      <Badge className={cn("border text-[0.58rem] shrink-0", SOURCE_META[f.source]?.tone)}>
                        {SOURCE_META[f.source]?.label}
                      </Badge>
                    );
                  })()}
                </div>

                <div className="flex items-center gap-2 justify-between sm:justify-end pl-1 sm:pl-0 mt-2 sm:mt-0">
                  <div className="flex items-center gap-1">
                    {days.map((d, i) => {
                      const checked = f.days.includes(d);
                      const clickable = d <= nowDay;
                      const isToday = d === nowDay;
                      return (
                        <button
                          key={d}
                          disabled={!clickable}
                          onClick={() => actions.toggleFocusDay(f.id, d)}
                          title={`${DAY_LABELS[i]} — خُط`}
                          className={cn(
                            "grid h-6 w-8 place-items-center rounded-md border text-[0.55rem] font-bold transition",
                            isToday && "border-dashed",
                            checked
                              ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-200"
                              : clickable
                                ? "border-white/10 bg-white/[0.02] text-zinc-500 hover:border-white/25 hover:text-zinc-200 hover:bg-emerald-500/10"
                                : "border-white/[0.04] bg-transparent text-zinc-700"
                          )}
                        >
                          {DAY_LABELS[i]}
                        </button>
                      );
                    })}
                  </div>
                  
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => actions.dismissFocus(f.id)}
                      title="إلغاء / إسكات"
                      className="grid size-6 place-items-center rounded-md text-zinc-600 transition hover:bg-white/[0.06] hover:text-rose-300"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
          {active.length === 0 && (
             <div className="text-center py-6 text-sm text-zinc-500 border border-dashed border-white/10 rounded-xl">
               مفيش حاجة بتركز عليها الأسبوع ده. دوس "إضافة تركيز" وابدأ!
             </div>
          )}
        </AnimatePresence>
      </div>

      <Dialog open={showMore} onOpenChange={setShowMore}>
        <DialogContent className="max-h-[calc(100dvh-3rem)] max-w-md gap-2 overflow-hidden">
          <DialogHeader>
            <DialogTitle>
              كل مقترحات «{SOURCE_META[customSource]?.label}»
              {customSource === "wheel" && (
                <span className="text-xs font-normal text-zinc-400 mr-2">
                  (
                  {wheelStrategy === "weakness"
                    ? "نقاط الضعف والفجوات"
                    : wheelStrategy === "strength"
                    ? "نقاط القوة والازدهار"
                    : wheelStrategy === "opportunities"
                    ? "الفرص المتاحة"
                    : "التهديدات والتحديات"}
                  )
                </span>
              )}
            </DialogTitle>
            <DialogDescription>
              اضغط على أي عنصر لإضافته للخطة الأسبوعية — هيضاف فورًا وتقدر تبدأ خطواته.
            </DialogDescription>
          </DialogHeader>
          <div className="thin-scrollbar max-h-[45vh] space-y-1 overflow-y-auto p-1">
            {allSuggestions.length === 0 ? (
              <p className="py-6 text-center text-xs text-zinc-500">مفيش عناصر متاحة في الفئة دي حاليًا.</p>
            ) : (
              allSuggestions.map((s, i) => (
                <button
                  key={i}
                  onClick={() => {
                    handleAdd(s.title, s.source, s.sourceId);
                    setShowMore(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg border border-white/8 bg-white/[0.02] px-3 py-2 text-right text-xs text-zinc-200 transition hover:border-emerald-400/30 hover:bg-white/[0.06] hover:text-white"
                >
                  <Plus className="size-3 shrink-0 text-emerald-400/70" /> {s.title}
                </button>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

    </GlassCard>
  );
}
