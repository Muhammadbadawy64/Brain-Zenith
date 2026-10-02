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
  CalendarClock
} from "lucide-react";
import { useBrain } from "@/components/store";
import { startOfWeek, today } from "@/lib/db";
import { weekDays, focusHealth } from "@/lib/derive";
import { GlassCard, SectionLabel, celebrate, fmtDate } from "@/components/ui-extras";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { FocusSource } from "@/lib/types";

const DAY_LABELS = ["سبت", "أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة"];

const SOURCE_META: Record<string, { label: string; tone: string; icon: any }> = {
  goal: { label: "هدف", tone: "bg-amber-500/15 text-amber-200 border-amber-400/20", icon: Target },
  problem: { label: "مشكلة", tone: "bg-rose-500/15 text-rose-200 border-rose-400/20", icon: Puzzle },
  growth: { label: "المهارات", tone: "bg-fuchsia-500/15 text-fuchsia-200 border-fuchsia-400/20", icon: GraduationCap },
  wheel: { label: "عجلة الحياة", tone: "bg-emerald-500/15 text-emerald-200 border-emerald-400/20", icon: PieChart },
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
  const [showAdd, setShowAdd] = useState(false);
  const [showDismissed, setShowDismissed] = useState(false);

  const handleAdd = (title: string, source: FocusSource, sourceId?: string) => {
    if (!title.trim()) return;
    actions.addFocus(weekStart, title.trim(), source, sourceId);
    setCustomTitle("");
    setShowAdd(false);
  };

      const suggestions = useMemo(() => {
    const s: { title: string; source: FocusSource; sourceId?: string }[] = [];
    if (customSource === "problem") {
      const activeProbs = state.problems.filter(p => p.status !== "solved");
      for (const p of activeProbs.slice(0, 4)) {
         s.push({ title: `حل: ${p.title}`, source: "problem" });
      }
    } else if (customSource === "goal") {
      const activeGoals = state.goals.filter(g => !g.archived);
      for (const g of activeGoals.slice(0, 4)) {
         s.push({ title: `تقدم في: ${g.title}`, source: "goal" });
      }
    } else if (customSource === "growth") {
      for (const sk of state.skills.slice(0, 4)) {
         s.push({ title: `تطوير مهارة: ${sk.name}`, source: "growth", sourceId: sk.id });
      }
    } else if (customSource === "studio") {
      const activeContent = state.contentItems.filter(c => c.status !== "published");
      for (const c of activeContent.slice(0, 4)) {
         s.push({ title: `نشر: ${c.title}`, source: "studio" });
      }
    } else if (customSource === "wheel") {
      if (state.lifeWheel && state.lifeWheel.length > 0) {
        const latest = state.lifeWheel[state.lifeWheel.length - 1];
        if (latest.values) {
          const sorted = Object.entries(latest.values).sort((a, b) => a[1] - b[1]);
          for (const [roleId] of sorted.slice(0, 3)) {
             const role = state.roles?.find(r => r.id === roleId);
             if (!role) continue;
             const linked = state.problems.filter(p => p.status !== "solved" && p.area === role.name);
             if (linked.length > 0) {
               for (const p of linked.slice(0, 2)) {
                  s.push({ title: `حل مشكلة: ${p.title} (في جانب ${role.name})`, source: "wheel", sourceId: p.id });
               }
             } else {
               s.push({ title: `تحسين: ${role.name}`, source: "wheel" });
             }
          }
        }
      }
    }
    return s;
  }, [state, customSource]);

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
          
          {suggestions.length > 0 && (
             <div className="mt-1 pt-3 border-t border-white/5">
               <div className="text-[0.6rem] font-bold text-zinc-500 mb-1.5">مقترحات من لوحتك (اضغط للإضافة):</div>
               <div className="flex flex-col gap-1">
                  {suggestions.map((s, i) => (
                    <button key={i} onClick={() => handleAdd(s.title, s.source, s.sourceId)} className="text-right text-xs text-zinc-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-md px-2 py-1.5 transition flex items-center gap-2">
                      <Plus className="size-3 text-emerald-400/70" /> {s.title}
                    </button>
                  ))}
               </div>
             </div>
          )}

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
                  <span className="flex-1 truncate text-sm font-bold text-zinc-100">{f.title}</span>
                  <Badge className={cn("border text-[0.58rem] shrink-0", SOURCE_META[f.source]?.tone)}>
                    {SOURCE_META[f.source]?.label}
                  </Badge>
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

    </GlassCard>
  );
}
