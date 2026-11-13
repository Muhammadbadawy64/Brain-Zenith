"use client";

import { useMemo, useState, useEffect } from "react";
import { toast } from "sonner";
import { motion } from "framer-motion";
import {
  Sparkles,
  UserRound,
  Crown,
  Plus,
  Target,
  Zap,
  ArrowBigRight,
  Camera,
  RefreshCcw,
  Diff,
  Check,
  X,
} from "lucide-react";
import { useBrain } from "@/components/store";
import { personaGapTraits, identityProgress as identityStats, snapshotDiff, valueTraitSuggestions } from "@/lib/derive";
import { IdentityEvent, IdentityKind } from "@/lib/types";
import {
  GlassCard,
  PageHeader,
  EmptyState,
  TagInput,
  Timeline,
  SectionLabel,
  ProgressRing,
  celebrate,
  fmtDate,
} from "@/components/ui-extras";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const TRAIT_SUGGESTIONS = [
  "منظم",
  "واثق",
  "ملتزم",
  "صبور",
  "جريء",
  "متسق",
  "صادق مع نفسه",
  "مبدع",
  "قارئ",
  "متحدث",
  "مفكر",
  "مؤثر",
  "صاحب مشروع",
];

const KIND_LABELS: Record<IdentityKind, string> = {
  first: "أول مرة",
  milestone: "معلم",
  content: "محتوى",
  habit: "عادة",
  other: "تاني",
};

export default function PersonaPage() {
  const { state, actions } = useBrain();
  const [addEvent, setAddEvent] = useState(false);
  const [evTitle, setEvTitle] = useState("");
  const [evKind, setEvKind] = useState<IdentityKind>("milestone");
  const [compareIdx, setCompareIdx] = useState(0);
  const [started, setStarted] = useState(false);
  const [newStepTrait, setNewStepTrait] = useState("");
  const [newStepAction, setNewStepAction] = useState("");
  const [newStepDay, setNewStepDay] = useState("");
  const [showAddStepModal, setShowAddStepModal] = useState(false);

  const [currentText, setCurrentText] = useState(() => state.user.currentPersona.text || "");
  const [targetText, setTargetText] = useState(() => state.user.targetPersona.text || "");

  // Debounced auto-save for persona text to prevent input scrambling/cursor jumps on space
  useEffect(() => {
    const timer = setTimeout(() => {
      if (currentText !== state.user.currentPersona.text) {
        actions.updatePersona("current", { text: currentText });
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [currentText, state.user.currentPersona.text, actions]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (targetText !== state.user.targetPersona.text) {
        actions.updatePersona("target", { text: targetText });
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [targetText, state.user.targetPersona.text, actions]);


  const gap = useMemo(() => personaGapTraits(state), [state]);
  const stats = useMemo(() => identityStats(state), [state]);
  const valueTraits = useMemo(() => valueTraitSuggestions(state), [state]);
  const allSuggestions = useMemo(() => [...TRAIT_SUGGESTIONS, ...valueTraits], [valueTraits]);
  const achieved = new Set(state.user.currentPersona.traits);

  const timeline = useMemo(() => {
    const events: IdentityEvent[] = [...state.identityTimeline].sort((a, b) =>
      b.date.localeCompare(a.date)
    );
    const published = state.contentItems.filter((c) => c.status === "published");
    const solved = state.problems.filter((p) => p.status === "solved");
    const derived: IdentityEvent[] = [
      ...published.map((c) => ({
        id: `pub_${c.id}`,
        date: c.publishedAt ?? c.createdAt,
        title: `نشرت محتوى: ${c.title}`,
        kind: "content" as IdentityKind,
      })),
      ...solved.map((p) => ({
        id: `sol_${p.id}`,
        date: p.solvedAt ?? p.createdAt,
        title: `حليت مشكلة: ${p.title}`,
        kind: "milestone" as IdentityKind,
      })),
    ];
    return [...events, ...derived].sort((a, b) => b.date.localeCompare(a.date));
  }, [state]);

  const winSuggestions = useMemo(() => {
    const out: { key: string; title: string; kind: IdentityKind; date: string }[] = [];
    const solved = state.problems.filter((p) => p.status === "solved" && p.solvedAt);
    const firstSolved = solved.sort((a, b) => (a.solvedAt ?? "").localeCompare(b.solvedAt ?? ""))[0];
    if (firstSolved && !timeline.some((e) => e.id === `sol_${firstSolved.id}`)) {
      out.push({ key: `sol_${firstSolved.id}`, title: `أول مشكلة محلولة: ${firstSolved.title}`, kind: "milestone", date: firstSolved.solvedAt ?? firstSolved.createdAt });
    }
    const published = state.contentItems.filter((c) => c.status === "published" && c.publishedAt);
    const firstPub = published.sort((a, b) => (a.publishedAt ?? "").localeCompare(b.publishedAt ?? ""))[0];
    if (firstPub && !timeline.some((e) => e.id === `pub_${firstPub.id}`)) {
      out.push({ key: `pub_${firstPub.id}`, title: `أول محتوى منشور: ${firstPub.title}`, kind: "content", date: firstPub.publishedAt ?? firstPub.createdAt });
    }
    const firstRev = [...state.weeklyReviews].sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];
    if (firstRev && !timeline.some((e) => e.title.includes("أول مراجعة"))) {
      out.push({ key: "first-review", title: "أول مراجعة أسبوعية أكملتها", kind: "milestone", date: firstRev.createdAt });
    }
    const firstGoal = [...state.goals].sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];
    if (firstGoal && !timeline.some((e) => e.title.includes(firstGoal.title))) {
      out.push({ key: `goal_${firstGoal.id}`, title: `حدّدت أول هدف: ${firstGoal.title}`, kind: "habit", date: firstGoal.createdAt });
    }
    return out;
  }, [state, timeline]);

  const snapshots = useMemo(
    () => [...state.identitySnapshots].sort((a, b) => a.date.localeCompare(b.date)),
    [state]
  );
  const latestSnap = snapshots[snapshots.length - 1];
  const olderSnap = snapshots[Math.min(compareIdx, snapshots.length - 1)];
  const snapDiff = latestSnap && olderSnap && olderSnap.id !== latestSnap.id ? snapshotDiff(olderSnap, latestSnap) : null;

  const pct = stats.targetCount ? Math.round((stats.finalCount / stats.targetCount) * 100) : 0;
  const ringColor = pct >= 70 ? "#34d399" : pct >= 40 ? "#fbbf24" : "#fb7185";

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        icon={<Sparkles className="size-6" />}
        title="التطور (Persona Evolution)"
        subtitle="مين أنت النهاردة، ومين عاوز تبقى؟ كل تحول بيبدأ بكونك «اللي قدر يحل»، مش مجرد قائمة مهام."
        actions={
          state.user.targetPersona.text.trim() || state.user.targetPersona.traits.length > 0 ? (
            <Button variant="outline" className="gap-1.5" onClick={() => setAddEvent(true)}>
              <Plus className="size-4" />
              حدث في رحلة الهوية
            </Button>
          ) : undefined
        }
      />

      {!started && !state.user.currentPersona.text.trim() &&
        state.user.currentPersona.traits.length === 0 &&
        !state.user.targetPersona.text.trim() &&
        state.user.targetPersona.traits.length === 0 ? (
        <EmptyState
          icon={<UserRound className="size-7" />}
          title="ارسم صورتين: النهاردة والبكرة"
          description="هنا بتحدد مين أنت دلوقتي بصفات واضحة، ومين عاوز يبقى. Brain Zenith هيحسب الفجوة ويحوّلها أهداف قابلة للتنفيذ."
          action={
            <Button variant="outline" className="gap-1.5" onClick={() => setStarted(true)}>
              <Zap className="size-4" />
              تمام، هنبدأ من النهاردة
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <motion.div initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }}>
              <GlassCard className="h-full border-violet-400/20">
                <div className="flex items-center gap-2">
                  <div className="grid size-9 place-items-center rounded-xl bg-violet-500/15 text-violet-300">
                    <UserRound className="size-5" />
                  </div>
                  <div>
                    <div className="text-sm font-black">مين أنت النهاردة؟</div>
                    <div className="text-[0.65rem] text-zinc-500">Current Persona</div>
                  </div>
                </div>
                <div className="mt-4 flex flex-col gap-3">
                  <Textarea
                    rows={3}
                    placeholder="اكتب وصف صادق لنفسك دلوقتي"
                    value={currentText}
                    onChange={(e) => setCurrentText(e.target.value)}
                    onBlur={() => {
                      if (currentText !== state.user.currentPersona.text) {
                        actions.updatePersona("current", { text: currentText });
                      }
                    }}
                  />
                  <TagInput
                    value={state.user.currentPersona.traits}
                    onChange={(traits) => actions.updatePersona("current", { traits })}
                    placeholder="صفاتك الحالية"
                    suggestions={allSuggestions}
                  />
                </div>
              </GlassCard>
            </motion.div>

            <motion.div initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }}>
              <GlassCard className="h-full border-fuchsia-400/20">
                <div className="flex items-center gap-2">
                  <div className="grid size-9 place-items-center rounded-xl bg-fuchsia-500/15 text-fuchsia-300">
                    <Crown className="size-5" />
                  </div>
                  <div>
                    <div className="text-sm font-black">مين عاوز تبقى؟</div>
                    <div className="text-[0.65rem] text-zinc-500">Target Persona</div>
                  </div>
                </div>
                <div className="mt-4 flex flex-col gap-3">
                  <Textarea
                    rows={3}
                    placeholder="اكتب النسخة اللي بتشوفها لنفسك بعد سنة"
                    value={targetText}
                    onChange={(e) => setTargetText(e.target.value)}
                    onBlur={() => {
                      if (targetText !== state.user.targetPersona.text) {
                        actions.updatePersona("target", { text: targetText });
                      }
                    }}
                  />
                  <TagInput
                    value={state.user.targetPersona.traits}
                    onChange={(traits) => actions.updatePersona("target", { traits })}
                    placeholder="صفات مستهدفة"
                    suggestions={allSuggestions}
                  />
                </div>
              </GlassCard>
            </motion.div>
          </div>

          <GlassCard>
            <div className="flex items-center justify-between">
              <SectionLabel className="mb-0">
                <ArrowBigRight className="size-4 text-amber-300" />
                خط التحول (Morph Line)
              </SectionLabel>
              <span className="font-feature-latin text-sm font-black tabular-nums" style={{ color: ringColor }}>
                {pct}%
              </span>
            </div>

            <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row">
              <ProgressRing value={pct} size={96} strokeWidth={8} color={ringColor} label="تحول الهوية" />
              <div className="flex-1 self-stretch">
                <div className="relative h-2.5 w-full rounded-full bg-gradient-to-l from-rose-500 via-amber-400 to-emerald-400" dir="rtl">
                  <div
                    className="absolute -top-1 size-4 rounded-full border-2 border-[#0d0d12] bg-white shadow-lg transition-all duration-700"
                    style={{ right: `${pct}%` }}
                  />
                </div>
                <div className="mt-2 flex justify-between text-[0.6rem] font-bold text-zinc-500">
                  <span className="text-rose-400">البداية</span>
                  <span className="text-amber-400">في التحول</span>
                  <span className="text-emerald-400">النسخة المستهدفة</span>
                </div>
                {gap.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {state.user.targetPersona.traits.map((trait) => (
                      <span
                        key={trait}
                        className={cn(
                          "rounded-full border px-2.5 py-1 text-[0.65rem] font-bold",
                          achieved.has(trait)
                            ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-300"
                            : "border-amber-400/25 bg-amber-500/10 text-amber-200"
                        )}
                      >
                        {trait} {achieved.has(trait) ? "✓" : ""}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {gap.length > 0 && (
              <div className="mt-5 border-t border-white/5 pt-4">
                <div className="mb-2 text-xs font-bold text-zinc-400">
                  فجوة السمة — حوّل اللي ناقص لأهداف
                </div>
                <div className="flex flex-wrap gap-2">
                  {gap.map((trait) => (
                    <span
                      key={trait}
                      className="flex items-center gap-1.5 rounded-full border border-amber-400/25 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-200"
                    >
                      {trait}
                      <button
                        onClick={() => {
                          actions.traitToGoal(trait);
                          celebrate("message");
                        }}
                        className="flex items-center gap-0.5 rounded-full bg-amber-400/20 px-2 py-0.5 text-[0.6rem] font-black text-amber-100 transition hover:bg-amber-400/40"
                      >
                        <Target className="size-3" />
                        هدف
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </GlassCard>

          
          {/* Action Steps & Identity Proofs for Target Persona */}
          <GlassCard className="border-purple-500/20 bg-[#0e0d16]/90">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
              <SectionLabel className="mb-0">
                <Crown className="size-4 text-amber-300" />
                خطوات عملية وأدلة هوية للنسخة الأفضل
              </SectionLabel>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setNewStepTrait(state.user.targetPersona.traits[0] || "");
                  setShowAddStepModal(true);
                }}
                className="gap-1.5 border-purple-500/30 bg-purple-500/10 text-purple-200 hover:bg-purple-500/20 text-xs font-bold self-start sm:self-auto"
              >
                <Plus className="size-3.5" />
                إضافة خطوة عملية لسمة
              </Button>
            </div>

            <p className="text-xs text-zinc-400 leading-relaxed mb-3">
              الهوية لا تتغير بالتنظير، بل بالأفعال المتكررة. اربط كل سمة مستهدفة بخطوة أو عادة عملية، وكل ما تنفذها هتسجل دليلاً ملموساً يرفع نسبة تحولك لنسختك الأفضل!
            </p>

            {(state.personaActionSteps ?? []).length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/10 p-5 text-center">
                <span className="block text-2xl mb-1">🎯</span>
                <span className="text-xs font-bold text-zinc-300 block mb-1">لم تربط خطوات عملية بعد</span>
                <span className="text-[0.68rem] text-zinc-500 block mb-3">اختر سمة من صفاتك المستهدفة وحدد لها عادة أو خطوة أسبوعية ملموسة.</span>
                <Button
                  size="sm"
                  onClick={() => {
                    setNewStepTrait(state.user.targetPersona.traits[0] || "");
                    setShowAddStepModal(true);
                  }}
                  className="bg-brain-gradient text-white text-xs font-bold"
                >
                  <Plus className="size-3 mr-1" />
                  أضف أول خطوة عملية الآن
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {(state.personaActionSteps ?? []).map((step) => (
                  <div
                    key={step.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-white/10 bg-white/[0.02] p-3 transition hover:border-purple-500/30"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-purple-500/15 border border-purple-500/30 text-purple-300 font-bold text-xs">
                        ⚡
                      </span>
                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="rounded-full bg-amber-400/15 border border-amber-400/30 px-2 py-0.2 text-[0.62rem] font-bold text-amber-300">
                            سمة: {step.trait}
                          </span>
                          {step.scheduledDay && (
                            <span className="text-[0.6rem] text-zinc-400 font-mono">
                              يوم: {step.scheduledDay}
                            </span>
                          )}
                        </div>
                        <span className="text-xs font-bold text-zinc-100 mt-1">{step.action}</span>
                        <span className="text-[0.62rem] text-emerald-400 font-mono mt-0.5">
                          🔥 أثبتها {step.completedCount || 0} مرات
                          {step.lastCompletedAt && ` · آخر إثبات ${fmtDate(step.lastCompletedAt)}`}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto">
                      <Button
                        size="sm"
                        onClick={() => {
                          actions.completePersonaActionStep(step.id);
                          celebrate("streak");
                        }}
                        className="gap-1 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-500/40 text-xs h-7.5 font-bold"
                      >
                        <Check className="size-3" />
                        أثبتت اليوم (+25 XP)
                      </Button>
                      <button
                        type="button"
                        onClick={() => actions.deletePersonaActionStep(step.id)}
                        className="text-zinc-500 hover:text-rose-400 p-1.5 rounded transition"
                        title="حذف"
                      >
                        <X className="size-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>

          {winSuggestions.length > 0 && (
            <GlassCard className="border-emerald-400/20">
              <SectionLabel>
                <Sparkles className="size-4 text-emerald-300" />
                لحظات تستاهل تترصد في خريطة هويتك
              </SectionLabel>
              <div className="flex flex-wrap gap-2">
                {winSuggestions.map((w) => (
                  <button
                    key={w.key}
                    onClick={() => {
                      actions.addIdentityEvent({ title: w.title, kind: w.kind, date: w.date });
                      celebrate("solve");
                    }}
                    className="flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/20"
                  >
                    <Plus className="size-3" />
                    {w.title}
                  </button>
                ))}
              </div>
            </GlassCard>
          )}

          <GlassCard>
            <SectionLabel>
              <Sparkles className="size-4 text-violet-300" />
              الجدول الزمني للهوية (Timeline)
            </SectionLabel>
            {timeline.length === 0 ? (
              <EmptyState
                icon={<Sparkles className="size-6" />}
                title="لحظاتك الأولى لم تبدأ بعد"
                description="أول مرة تنجز 30 يوم متتالية، أول منشور، أول مشكلة محلولة — كلها هتترصد هنا."
              />
            ) : (
              <Timeline
                items={timeline}
                onDelete={(id) => {
                  if (id.startsWith("pub_")) {
                    const cid = id.slice(4);
                    const item = state.contentItems.find((c) => c.id === cid);
                    if (item) actions.updateContent(cid, { status: "drafting", publishedAt: undefined });
                  } else if (id.startsWith("sol_")) {
                    actions.reactivateProblem(id.slice(4));
                  } else {
                    actions.deleteIdentityEvent(id);
                  }
                }}
              />
            )}

            <div className="mt-5">
              <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setAddEvent(true)}>
                <Plus className="size-4" />
                سجّل ذكرى في رحلة الهوية
              </Button>
            </div>
          </GlassCard>

          <GlassCard>
            <div className="flex items-center justify-between">
              <SectionLabel className="mb-0">
                <Camera className="size-4 text-cyan-300" />
                نسخ الشخصية (90 يوم)
              </SectionLabel>
              <Button size="sm" variant="outline" className="gap-1.5" onClick={() => actions.captureIdentitySnapshot("manual")}>
                <RefreshCcw className="size-3.5" />
                خد نسخة حالية
              </Button>
            </div>

            {snapshots.length === 0 ? (
              <p className="text-xs leading-relaxed text-zinc-500">
                صوّر نسخة من شخصيتك دلوقتي، ورجّع كمان بعد 90 يوم — وهنعرض الفرق: إيه اللي اتضاف واللي اتغير من صفاتك.
              </p>
            ) : latestSnap ? (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <div className="flex-1">
                  <div className="mb-1 flex items-center justify-between text-[0.65rem] text-zinc-500">
                    <span>
                      أحدث نسخة: <span className="font-feature-latin font-bold text-zinc-300">{fmtDate(latestSnap.date)}</span> — {latestSnap.current.traits.length} صفة
                    </span>
                    <span className="text-cyan-300">{latestSnap.source === "auto" ? "تلقائية" : "يدوية"}</span>
                  </div>
                  {snapDiff ? (
                    <>
                      <label className="mt-3 block text-[0.65rem] font-bold text-zinc-400">
                        قارن مع نسخة أقدم
                      </label>
                      <input
                        type="range"
                        min={0}
                        max={Math.max(0, snapshots.length - 2)}
                        value={Math.min(compareIdx, Math.max(0, snapshots.length - 2))}
                        onChange={(e) => setCompareIdx(Number(e.target.value))}
                        className="mt-1 w-full accent-cyan-400"
                      />
                      <div className="mt-1 text-[0.6rem] text-zinc-600">
                        المقارنة مع: <span className="font-feature-latin">{fmtDate(olderSnap?.date ?? "")}</span>
                      </div>
                    </>
                  ) : (
                    <p className="mt-2 text-xs text-zinc-500">
                      خد نسخة تانية هنبدأ نراقب تغيّر شخصيتك بمرور الوقت.
                    </p>
                  )}
                </div>
                {snapDiff && (
                  <div className="flex min-w-52 flex-col gap-2">
                    <div className="flex items-center gap-1.5 text-xs">
                      <Diff className="size-3.5 text-cyan-300" />
                      <span className="font-bold">الفرق من نسخة لنسخة</span>
                    </div>
                    {snapDiff.gained.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {snapDiff.gained.map((t) => (
                          <span key={t} className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2 py-0.5 text-[0.6rem] font-bold text-emerald-300">
                            + {t}
                          </span>
                        ))}
                      </div>
                    )}
                    {snapDiff.kept.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {snapDiff.kept.map((t) => (
                          <span key={t} className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[0.6rem] font-bold text-zinc-400">
                            = {t}
                          </span>
                        ))}
                      </div>
                    )}
                    {snapDiff.lost.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {snapDiff.lost.map((t) => (
                          <span key={t} className="rounded-full border border-rose-400/30 bg-rose-500/10 px-2 py-0.5 text-[0.6rem] font-bold text-rose-300">
                            − {t}
                          </span>
                        ))}
                      </div>
                    )}
                    {snapDiff.gained.length === 0 && snapDiff.lost.length === 0 && (
                      <span className="text-[0.62rem] text-zinc-600">صعب نفس الصفات — ثابت ومتسق.</span>
                    )}
                  </div>
                )}
              </div>
            ) : null}
          </GlassCard>
        </>
      )}

      <Dialog open={addEvent} onOpenChange={setAddEvent}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">مناسبة في رحلة هويتك</DialogTitle>
            <DialogDescription>
              أول مرة، معلم، نشرت حاجة، عادة جيدة... سجّلها.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <Input
              autoFocus
              placeholder="مثلاً: أول مرة أنجزت 30 يوم متتالية"
              value={evTitle}
              onChange={(e) => setEvTitle(e.target.value)}
            />
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(KIND_LABELS) as IdentityKind[]).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => setEvKind(kind)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs font-bold transition",
                    evKind === kind
                      ? "border-violet-400/50 bg-violet-500/20 text-white"
                      : "border-white/10 text-zinc-400"
                  )}
                >
                  {KIND_LABELS[kind]}
                </button>
              ))}
            </div>
          </div>
          <DialogFooter>
            <Button
              className="gap-1.5 bg-brain-gradient font-bold text-white hover:opacity-90"
              disabled={!evTitle.trim()}
              onClick={() => {
                actions.addIdentityEvent({ title: evTitle.trim(), kind: evKind });
                setEvTitle("");
                setAddEvent(false);
                celebrate("message");
              }}
            >
              <Plus className="size-4" />
              إضافة
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Persona Action Step Dialog */}
      <Dialog open={showAddStepModal} onOpenChange={setShowAddStepModal}>
        <DialogContent className="max-w-md bg-[#0f0e17] border-white/10 text-right" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-white flex items-center gap-2">
              <Crown className="size-4 text-amber-300" />
              <span>إضافة خطوة عملية للنسخة الأفضل</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              اربط سمة من صفاتك المستهدفة بفعل أو عادة متكررة يمكنك إثباتها كل أسبوع.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3.5 py-2">
            <div className="space-y-1">
              <Label className="text-xs text-zinc-300">السمة المستهدفة</Label>
              {state.user.targetPersona.traits.length > 0 ? (
                <div className="flex flex-col gap-1.5">
                  <div className="flex flex-wrap gap-1.5">
                    {state.user.targetPersona.traits.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setNewStepTrait(t)}
                        className={cn(
                          "rounded-lg border px-2.5 py-1 text-xs font-bold transition",
                          newStepTrait === t
                            ? "border-amber-400/60 bg-amber-500/20 text-amber-200"
                            : "border-white/10 bg-white/[0.02] text-zinc-400 hover:text-zinc-200"
                        )}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                  <Input
                    value={newStepTrait}
                    onChange={(e) => setNewStepTrait(e.target.value)}
                    placeholder="أو اكتب سمة مخصصة..."
                    className="h-8 text-xs bg-black/40 border-white/10 mt-1"
                  />
                </div>
              ) : (
                <Input
                  value={newStepTrait}
                  onChange={(e) => setNewStepTrait(e.target.value)}
                  placeholder="مثال: منضبط، رياضي، متحدث بارع، قارئ..."
                  className="h-8 text-xs bg-black/40 border-white/10"
                />
              )}
            </div>

            <div className="space-y-1">
              <Label className="text-xs text-zinc-300">العادة أو الفعل الملموس (الخطوة الإجرائية)</Label>
              <Input
                value={newStepAction}
                onChange={(e) => setNewStepAction(e.target.value)}
                placeholder="مثال: قراءة 20 دقيقة يومياً، حل مسألة كود، تمرين 45 دقيقة..."
                className="h-8 text-xs bg-black/40 border-white/10"
                autoFocus
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs text-zinc-300">التكرار أو اليوم المفضل (اختياري)</Label>
              <div className="flex flex-wrap gap-1">
                {["يومياً", "السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setNewStepDay(newStepDay === d ? "" : d)}
                    className={cn(
                      "rounded-md border px-2 py-0.5 text-[0.68rem] font-bold transition",
                      newStepDay === d
                        ? "border-purple-400/60 bg-purple-500/25 text-purple-200"
                        : "border-white/10 bg-white/[0.02] text-zinc-400 hover:text-zinc-200"
                    )}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <DialogFooter className="flex items-center justify-end gap-2 border-t border-white/10 pt-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowAddStepModal(false)}
              className="text-xs"
            >
              إلغاء
            </Button>
            <Button
              size="sm"
              disabled={!newStepTrait.trim() || !newStepAction.trim()}
              onClick={() => {
                actions.addPersonaActionStep({
                  trait: newStepTrait.trim(),
                  action: newStepAction.trim(),
                  scheduledDay: newStepDay.trim() || undefined,
                });
                toast.success("تم إضافة الخطوة العملية للنسخة الأفضل بنجاح! 🎯");
                setNewStepAction("");
                setNewStepDay("");
                setShowAddStepModal(false);
                celebrate("streak");
              }}
              className="bg-brain-gradient text-white text-xs font-bold"
            >
              حفظ الخطوة (+25 XP عند الإثبات)
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
