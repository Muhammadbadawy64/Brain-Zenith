"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Flame, Plus, Sparkles, ChevronLeft, ArrowUpRight, Lightbulb, Merge, Bluetooth, Map as MapIcon, Radar, Snowflake } from "lucide-react";
import { useBrain } from "@/components/store";
import { INTEREST_CATALOG } from "@/lib/db";
import {
  findIntersections,
  intersectionLabel,
  intersectionSuggestion,
  clusterStrength,
  normalizeAr,
} from "@/lib/derive";
import { InterestMap, VennView } from "@/components/interest-map";
import { IkigaiView } from "@/components/ikigai";
import {
  GlassCard,
  PageHeader,
  SectionLabel,
  EmptyState,
  GradientButton,
  celebrate,
} from "@/components/ui-extras";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { ParkDialog } from "@/components/park-dialog";
import { AiIntersectionPanel } from "@/components/passion/ai-intersection";

export default function PassionPage() {
  const { state, actions } = useBrain();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("عام");
  const [enthusiasm, setEnthusiasm] = useState(7);
  const [drawMode, setDrawMode] = useState(false);
  const [parkSource, setParkSource] = useState<string | null>(null);
  const parkInterest =
    (parkSource && state.interests.find((i) => i.id === parkSource)) || undefined;
  const [view, setView] = useState<"map" | "ikigai">(() => {
    if (typeof window === "undefined") return "map";
    try {
      return localStorage.getItem("brainos.passion.view") === "ikigai" ? "ikigai" : "map";
    } catch {
      return "map";
    }
  });

  const switchView = (v: "map" | "ikigai") => {
    setView(v);
    try {
      localStorage.setItem("brainos.passion.view", v);
    } catch {
      /* ignore */
    }
  };

  const clusters = useMemo(() => findIntersections(state), [state]);

  const mergeSuggestions = useMemo(() => {
    const seen = new Map<string, string[]>();
    for (const interest of state.interests) {
      const key = normalizeAr(interest.name);
      if (!key) continue;
      const list = seen.get(key) ?? [];
      if (!seen.has(key)) seen.set(key, list);
      list.push(interest.id);
    }
    return [...seen.entries()]
      .filter(([, ids]) => ids.length > 1)
      .map(([, ids]) => ids);
  }, [state.interests]);

  const addInterest = () => {
    const cat = INTEREST_CATALOG.find((c) => c.name === name);
    actions.addInterest({
      name: name.trim() || "شغف جديد",
      category: category || cat?.category || "عام",
      color: cat?.color ?? "#8b5cf6",
      enthusiasm,
    });
    setOpen(false);
    setName("");
    setEnthusiasm(7);
    celebrate("message");
  };

  const sorted = [...state.interests].sort(
    (a, b) => b.enthusiasm + b.timeInvestedHrs * 0.2 - (a.enthusiasm + a.timeInvestedHrs * 0.2)
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        icon={<Flame className="size-6" />}
        title="محرك الشغف (Passion Engine)"
        subtitle="جهازك الخاص ليكشف تقاطع اهتماماتك — المكان اللي شغفك بيتقاطع فيه = نقطة تميزك."
        actions={
          <GradientButton onClick={() => setOpen(true)} className="gap-1.5">
            <Plus className="size-4" />
            اهتمام جديد
          </GradientButton>
        }
      />

      {state.interests.length === 0 ? (
        <EmptyState
          icon={<Flame className="size-7" />}
          title="ابدأ بإضافة أول شغف"
          description="كل اهتمام عندك = عقدة نيرة (Node). لما يبقى عندك 2+ اهتمامات بمهارات مشتركة، المحرك هيحسبلك نقاط التقاطع ويقترح تخصصك الفريد."
          action={
            <GradientButton onClick={() => setOpen(true)} className="gap-1.5">
              <Plus className="size-4" />
              أضف أول شغف
            </GradientButton>
          }
        />
      ) : (
        <>
          {mergeSuggestions.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <GlassCard className="border-amber-400/25">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Merge className="size-4 text-amber-300" />
                    <div>
                      <div className="text-sm font-black">اهتمامات مكررة (حسب الاسم بعد تجريد «ال»)</div>
                      <p className="text-xs text-zinc-400">دمجها هيجمع المهارات وساعات الاستثمار تلقائيًا.</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {mergeSuggestions.map((ids) => {
                      const keep = state.interests.find((i) => i.id === ids[0]);
                      return (
                        <button
                          key={ids.join("|")}
                          type="button"
                          className="flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 text-xs transition hover:bg-amber-500/20"
                          onClick={() => {
                            for (const removeId of ids.slice(1)) {
                              actions.mergeInterests(ids[0], removeId);
                            }
                            celebrate("message");
                          }}
                        >
                          دمج {keep?.name}
                          <span className="font-feature-latin text-amber-200">{ids.length}×</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </GlassCard>
            </motion.div>
          )}

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
<GlassCard className="overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <SectionLabel className="mb-0">
                      <Sparkles className="size-4 text-violet-300" />
                      {view === "map" ? "خريطة الاهتمامات — حجم العقدة = حماس + وقت الاستثمار" : "عدسة الإيكيجاي — 4 دوائر بتحدد تقاطعك"}
                    </SectionLabel>
                    <div className="flex items-center gap-1">
                      {([
                        { k: "map" as const, label: "خريطة الشغف", icon: MapIcon },
                        { k: "ikigai" as const, label: "عدسة الإيكيجاي", icon: Radar },
                      ]).map((t) => (
                        <button
                          key={t.k}
                          type="button"
                          onClick={() => switchView(t.k)}
                          className={cn(
                            "flex items-center gap-1 rounded-md border px-2 py-1 text-[0.6rem] font-bold transition",
                            view === t.k
                              ? "border-violet-400/50 bg-violet-500/15 text-violet-200"
                              : "border-white/10 text-zinc-500 hover:text-zinc-300"
                          )}
                        >
                          <t.icon className="size-3" />
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  {view === "map" && (
                    <button
                      type="button"
                      onClick={() => setDrawMode((v) => !v)}
                      className={cn(
                        "flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition",
                        drawMode
                          ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-200"
                          : "border-white/10 text-zinc-400 hover:border-cyan-400/30 hover:text-cyan-200"
                      )}
                    >
                      <Bluetooth className="size-3.5" />
                      {drawMode ? "إيقاف رسم الروابط" : "ارسم رابطة بأيدك"}
                    </button>
                  )}
                </div>
                {view === "map" ? (
                  <InterestMap
                    brain={state}
                    drawMode={drawMode}
                    onToggleLink={(a, b) => {
                      actions.toggleInterestLink(a, b);
                      celebrate("message");
                    }}
                  />
                ) : (
                  <div className="p-4">
                    <IkigaiView brain={state} clusters={clusters} />
                  </div>
                )}
              </GlassCard>
          </motion.div>


          <div className="mb-4">
            <AiIntersectionPanel />
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <div className="flex flex-col gap-4 xl:col-span-2">
              <SectionLabel>
                <Lightbulb className="size-4 text-amber-300" />
                كاشف التقاطعات (Intersection Finder) — بيشتغل على بياناتك الحقيقية
              </SectionLabel>
              <AnimatePresence mode="popLayout">
                {clusters.length === 0 ? (
                  <EmptyState
                    icon={<Lightbulb className="size-6" />}
                    title="مفيش تقاطعات بعد"
                    description="أضف المهارات المشتركة بين اهتماماتك (مثلاً: التصوير والطب يتبادلوا مهارة «التواصل البصري») والمحرك هيلاقي نقطة التقاطع لوحده."
                    example={{
                      label: "مثال: جرب مهارة مشتركة",
                      text: "هضيف مهارة «التواصل البصري» لجميع اهتماماتك عشان تشوف التقاطع شغال",
                    }}
                    onLoadExample={() => {
                      const skillId = actions.addSkill({
                        name: "التواصل البصري",
                        type: "evergreen",
                        level: 2,
                        proof: ["تجربة تفاعلية"],
                      })!;
                      for (const interest of state.interests) {
                        actions.toggleInterestSkill(interest.id, skillId);
                      }
                    }}
                  />
                ) : (
                  clusters.map((cluster, i) => {
                    const strength = clusterStrength(cluster, state);
                    return (
                    <motion.div
                      key={cluster.id}
                      layout
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                    >
                      <GlassCard hover className="relative overflow-hidden border-fuchsia-400/20">
                        <div
                          aria-hidden
                          className="absolute -left-8 -top-10 size-32 rounded-full bg-fuchsia-500/15 blur-2xl"
                        />
                        <div className="relative flex flex-col gap-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-lg bg-brain-gradient/20 px-2 py-1 text-xs font-black text-fuchsia-200 ring-1 ring-fuchsia-400/25">
                              نقطة تقاطع محتملة
                            </span>
                            <span className="font-feature-latin text-xs font-bold text-zinc-500">
                              score {cluster.score}
                            </span>
                          </div>
                          <div className="w-full">
                            <div className="mb-1 flex items-center justify-between text-[0.65rem] font-bold text-zinc-400">
                              <span>قوة الرابطة</span>
                              <span className="font-feature-latin tabular-nums text-cyan-300">
                                {strength}/100
                              </span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-white/5">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${strength}%` }}
                                transition={{ delay: 0.15, duration: 0.6 }}
                                className="h-full rounded-full bg-gradient-to-l from-cyan-400 via-fuchsia-500 to-violet-500"
                              />
                            </div>
                          </div>
                          <div className="text-lg font-black">
                            {intersectionLabel(cluster, state)}
                          </div>
                          <p className="text-sm leading-relaxed text-zinc-300">
                            {intersectionSuggestion(cluster, state)}
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {cluster.skillIds.map((sid) => {
                              const skill = state.skills.find((s) => s.id === sid);
                              if (!skill) return null;
                              return (
                                <Badge
                                  key={sid}
                                  variant="outline"
                                  className="bg-violet-500/10 text-violet-200"
                                >
                                  {skill.name}
                                </Badge>
                              );
                            })}
                          </div>
                          <div className="mt-1 flex flex-wrap gap-2">
                            <Button
                              size="sm"
                              className="gap-1 bg-brain-gradient text-white font-bold hover:opacity-90"
                              onClick={() => {
                                actions.promoteCluster(cluster);
                                celebrate("message");
                              }}
                            >
                              <ArrowUpRight className="size-4 rtl:-scale-x-100" />
                              حوّلها لتخصص وابدأ رسالة
                            </Button>
                            {cluster.interestIds.map((iid) => {
                              const interest = state.interests.find((i) => i.id === iid);
                              return (
                                <Link
                                  key={iid}
                                  href={`/passion/${iid}`}
                                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-zinc-400 transition hover:border-violet-400/40 hover:text-violet-300"
                                >
                                  {interest?.name}
                                  <ChevronLeft className="size-3" />
                                </Link>
                              );
                            })}
                          </div>
                        </div>
                      </GlassCard>
                    </motion.div>
                    );
                  })
                )}
              </AnimatePresence>
            </div>

            <div className="flex flex-col gap-4">
              <GlassCard>
                <SectionLabel>مخطط فين لأقوى 3 اهتمامات</SectionLabel>
                {state.interests.length >= 2 ? (
                  <VennView brain={state} clusters={clusters} />
                ) : (
                  <div className="py-6 text-center text-sm text-zinc-500">
                    أضف اهتمام تاني عشان يظهر مخطط فين.
                  </div>
                )}
              </GlassCard>

              <GlassCard>
                <SectionLabel>قائمة الاهتمامات</SectionLabel>
                <div className="space-y-2">
                  {sorted.map((interest) => (
                    <div key={interest.id} className="flex items-center gap-2">
                      <Link
                        href={`/passion/${interest.id}`}
                        className="group flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-white/8 bg-white/[0.02] p-3 transition hover:border-violet-400/30"
                      >
                        <span
                          className="size-3 shrink-0 rounded-full"
                          style={{ background: interest.color }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-bold">{interest.name}</div>
                          <div className="font-feature-latin text-[0.65rem] text-zinc-500">
                            حماس {interest.enthusiasm}/10 · {interest.timeInvestedHrs} ساعة ·{" "}
                            {interest.relatedSkillIds.length} مهارة
                          </div>
                        </div>
                        <ChevronLeft className="size-4 shrink-0 text-zinc-600 transition group-hover:-translate-x-0.5 group-hover:text-violet-300" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => setParkSource(interest.id)}
                        aria-label="شيله للحضانة"
                        title="شيله للحضانة"
                        className="grid size-9 shrink-0 place-items-center rounded-lg border border-white/10 text-amber-300/70 transition hover:border-amber-400/40 hover:bg-amber-500/10 hover:text-amber-300"
                      >
                        <Snowflake className="size-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </GlassCard>
            </div>
          </div>
        </>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">أضف شغف جديد</DialogTitle>
            <DialogDescription>
              اسمه بأي حاجة بتحس إنها بتمثلك — مهما كانت بعيدة عن شغلك.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-1.5">
              {INTEREST_CATALOG.map((item) => (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => {
                    setName(item.name);
                    setCategory(item.category);
                  }}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition",
                    name === item.name
                      ? "border-violet-400/50 bg-violet-500/20 text-white"
                      : "border-white/10 text-zinc-400 hover:border-violet-400/30"
                  )}
                >
                  <span className="size-2 rounded-full" style={{ background: item.color }} />
                  {item.name}
                </button>
              ))}
            </div>
            <div>
              <Label>اسم الشغف</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="مثلاً: الطب" />
            </div>
            <div>
              <Label>التصنيف</Label>
              <Input value={category} onChange={(e) => setCategory(e.target.value)} />
            </div>
            <div>
              <div className="mb-2 flex items-center justify-between">
                <Label>حماسك</Label>
                <span className="font-feature-latin text-sm font-bold tabular-nums text-fuchsia-300">
                  {enthusiasm}/10
                </span>
              </div>
              <Slider
                value={[enthusiasm]}
                min={1}
                max={10}
                onValueChange={(v) => setEnthusiasm(Array.isArray(v) ? (v[0] ?? 7) : v)}
              />
            </div>
          </div>
          <DialogFooter>
            <GradientButton onClick={addInterest} className="gap-1.5">
              <Plus className="size-4" />
              إضافة
            </GradientButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ParkDialog open={!!parkSource} onOpenChange={(o) => !o && setParkSource(null)} source={parkInterest} />
    </div>
  );
}
