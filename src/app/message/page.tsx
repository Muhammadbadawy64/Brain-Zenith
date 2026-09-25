"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Megaphone,
  Wand2,
  Plus,
  Trash2,
  Target,
  CheckCircle2,
  Sparkles,
  BookOpen,
  Copy,
  History,
  Pencil,
  ChevronUp,
  ChevronDown,
  Undo2,
  ClipboardCheck,
  Gauge,
  Loader2,
} from "lucide-react";
import { useBrain } from "@/components/store";
import { clarityScore, clarityLevel, clarityBreakdown, findIntersections, topValues } from "@/lib/derive";
import {
  GlassCard,
  PageHeader,
  GradientButton,
  ProgressRing,
  celebrate,
  fmtDay,
} from "@/components/ui-extras";
import { ConfirmDialog } from "@/components/confirm";
import { Badge } from "@/components/ui/badge";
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

export default function MessagePage() {
  const { state, actions } = useBrain();
  const [draft, setDraft] = useState(state.message.draft);
  const [title, setTitle] = useState(state.message.title || "");
  const [pillarOpen, setPillarOpen] = useState(false);
  const [pillarForm, setPillarForm] = useState({ title: "", description: "" });
  const [editingPillar, setEditingPillar] = useState<string | null>(null);
  const [deletePillarId, setDeletePillarId] = useState<string | null>(null);
  const [refineOpen, setRefineOpen] = useState(false);
  const [refineForm, setRefineForm] = useState({ audience: "", differ: "", tone: "" });
  const [selVersionId, setSelVersionId] = useState<string | null>(null);
  const [checkOpen, setCheckOpen] = useState(false);
  const [checkForm, setCheckForm] = useState({ decided: true, served: true, distinct: true });

  // Sync title
  useEffect(() => {
    const t = setTimeout(() => actions.updateMessageTitle(title), 700);
    return () => clearTimeout(t);
  }, [title, actions]);

  // Auto-save the draft as you type (debounced) so scores, message core and
  // evidence stay live — no manual "save" needed.
  useEffect(() => {
    if (!draft.trim()) return;
    const t = setTimeout(() => actions.saveDraft(draft), 700);
    return () => clearTimeout(t);
  }, [draft, actions]);

  const clarity = clarityScore(state);
  const breakdown = clarityBreakdown(state);
  const level = clarityLevel(clarity);
  const clusters = useMemo(() => findIntersections(state).slice(0, 3), [state]);
  const weakPart = useMemo(
    () =>
      breakdown.reduce((min, p) => {
        const ratio = p.max === 0 ? 1 : p.earned / p.max;
        return ratio < (min.max === 0 ? 1 : min.earned / min.max) ? p : min;
      }),
    [breakdown]
  );
  const topSuggestion = state.user.messageDraft
    ? ""
    : clusters[0]
      ? `رسالتي: ${state.message.draft || "بعلّم اللي زيّي إن تعدد الاهتمامات ميزة، مش عيب."}`
      : "";

  const shownText = useMemo(() => (state.message.draft), [state.message]);

  const problemEvidence = state.message.evidenceProblemIds
    .map((id) => state.problems.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => !!p);
  const contentEvidence = state.message.evidenceContentIds
    .map((id) => state.contentItems.find((c) => c.id === id))
    .filter((c): c is NonNullable<typeof c> => !!c);
  const skillEvidence = state.message.evidenceSkillIds
    .map((id) => state.skills.find((s) => s.id === id))
    .filter((s): s is NonNullable<typeof s> => !!s);

  const solvedProblems = state.problems.filter((p) => p.status === "solved");
  const published = state.contentItems.filter((c) => c.status === "published");

  const availableProof = [
    ...solvedProblems.filter((p) => !state.message.evidenceProblemIds.includes(p.id)).map((p) => ({ kind: "problem" as const, id: p.id, title: p.title })),
    ...published.filter((c) => !state.message.evidenceContentIds.includes(c.id)).map((c) => ({ kind: "content" as const, id: c.id, title: c.title })),
  ];

  const [isRefining, setIsRefining] = useState(false);

  const refine = async () => {
    const base = (draft.trim() || state.message.draft).trim();
    if (!base) return;
    setIsRefining(true);
    try {
      const interestsStr = state.interests.slice(0, 3).map((i) => i.name).join(" + ");
      const res = await fetch("/api/ai/refine", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          draft: base,
          audience: refineForm.audience,
          differ: refineForm.differ,
          tone: refineForm.tone,
          name: state.user.name,
          interests: interestsStr,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "خطأ في الصياغة");
      actions.refineDraft(data.refinedText);
      celebrate("message");
      setRefineOpen(false);
    } catch (err: any) {
      alert("حصل مشكلة: " + err.message);
    } finally {
      setIsRefining(false);
    }
  };

  const openRefineWizard = () => {
    setRefineForm({
      audience: state.user.targetPersona.text ? "اللي زيّي" : "",
      differ: state.user.targetPersona.traits[0] || "",
      tone: "",
    });
    setRefineOpen(true);
  };

  const selVersion = useMemo(
    () => state.message.history.find((h) => h.id === selVersionId) ?? null,
    [state.message.history, selVersionId]
  );

  // Live, on-the-fly estimate of the draft (before saving) so the page reacts as you type.
  const draftEstimate = useMemo(() => {
    const text = draft.trim();
    if (!text) return null;
    const words = text.split(/\s+/).filter(Boolean).length;
    const hasName = state.user.name.trim() !== "" && text.includes(state.user.name.trim());
    const checks = [
      { label: "رسالة جوهرية", ok: text.length >= 30 },
      { label: "بتقول «أنا»", ok: /\bأنا\b/.test(text) || hasName },
      { label: "بتحدد جمهورك", ok: /اللي زيّي|زيّي|بعلّم|مين/.test(text) },
      {
        label: "فيها تمييزك",
        ok:
          state.user.targetPersona.traits.some((t) => t.trim() !== "" && text.includes(t)) ||
          state.interests.some((i) => text.includes(i.name)),
      },
      {
        label: "مربوطة بواقعك",
        ok: text.includes("\n") || state.problems.some((p) => text.includes(p.title)),
      },
    ];
    return { words, chars: text.length, checks, score: checks.filter((c) => c.ok).length };
  }, [draft, state.user.name, state.user.targetPersona.traits, state.interests, state.problems]);

  const [daysIn, setDaysIn] = useState(1);
  useEffect(() => {
    const timer = setTimeout(() => {
      const t = new Date(state.user.createdAt).getTime();
      setDaysIn(t ? Math.max(1, Math.floor((Date.now() - t) / 86400000)) : 1);
    }, 0);
    return () => clearTimeout(timer);
  }, [state.user.createdAt]);

  const checkScore = [checkForm.decided, checkForm.served, checkForm.distinct].filter(Boolean).length;

  const copyRefined = async () => {
    try {
      await navigator.clipboard.writeText(shownText);
      celebrate("message");
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        icon={<Megaphone className="size-6" />}
        title="الرسالة (Message)"
        subtitle="جاهدت كتير عشان أبقى كده — دي الرسالة اللي بعلّم بيها اللي زيّي. وضّحتها، حطيت عليها أدلة، وهي بقت جدار محتواي."
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <GlassCard className="flex items-center gap-4">
          <ProgressRing value={clarity} size={92} strokeWidth={6} label="وضوح" />
          <div>
            <div className="mb-1 text-sm font-black">{level.label}</div>
            <p className="text-xs leading-relaxed text-zinc-400">
              {breakdown.length > 0 && weakPart
                ? weakPart.tip
                : "ابدأ بوضع مسودتك — الرسالة بتتضح مع كل أدلة بتضيفها."}
            </p>
          </div>
        </GlassCard>

        <GlassCard className="flex flex-col gap-3 lg:col-span-2">
          <div className="flex items-start justify-between">
            <div className="mb-1 flex items-center gap-2 text-sm font-black">
              <Target className="size-4 text-violet-300" />
              عنوان الرسالة (جوهر الرسالة)
            </div>
            <Badge variant="outline" className="shrink-0 bg-white/[0.02] font-feature-latin text-[0.6rem]">
              يوم {daysIn} في الرحلة
            </Badge>
          </div>
          
          <Input 
            value={title} 
            onChange={(e) => setTitle(e.target.value)} 
            placeholder={topSuggestion || shownText || "مثال: رسالة الشغف والتعدد..."}
            className="text-sm font-bold bg-white/[0.02] border-white/10 focus-visible:border-violet-500/50 h-10"
          />
          <p className="text-xs leading-relaxed text-zinc-500">
            ده عنوان رسالتك الأساسية اللي بتوصف مهمتك الكبيرة. هيظهر في كل مكان في المنصة بيمثلك.
          </p>
        </GlassCard>
      </div>

      <GlassCard className="border-amber-400/20">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-500/15 text-amber-300">
              <Gauge className="size-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-black">نكشات وضوح</div>
              <p className="text-xs leading-relaxed text-zinc-400">
                {weakPart
                  ? weakPart.tip
                  : problemEvidence.length + contentEvidence.length + skillEvidence.length === 0
                    ? "ابدأ بوضع مسودتك وأضف أول دليل — الرسالة بتتضح مع كل مشكلة محلولة ومحتوى منشور."
                    : "رسالتك مستقرة — ارجع ليت كل ما تفرع منها محتوى جديد."}
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setCheckOpen(true)}
            className="gap-1.5 text-amber-200 hover:border-amber-400/40"
          >
            <ClipboardCheck className="size-4" />
            فحص ذاتي: وضّحت إيه؟ · خدمت مين؟ · ميزني بإيه؟
          </Button>
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 gap-4">
        <GlassCard className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="size-4 text-amber-300" />
              <span className="text-sm font-black">نص الرسالة</span>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="ghost" onClick={copyRefined} className="gap-1">
                <Copy className="size-3.5" />
                نسخ
              </Button>
            </div>
          </div>
          <Textarea
            rows={7}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="اكتب رسالتك هنا بأي صيغة. ممكن تكون قصة، أو بيان، المهم إنها بتعبر عنك بصدق."
            className="text-sm leading-relaxed"
          />
          {draftEstimate && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[0.62rem] font-bold text-zinc-500">
                  فحص تلقائي لمحتوى الرسالة (بيتحفظ تلقائياً)
                </span>
                <span className="font-feature-latin text-[0.6rem] tabular-nums text-zinc-500">
                  {draftEstimate.words} كلمة · {draftEstimate.chars} حرف
                </span>
              </div>
              <div className="flex gap-1">
                {draftEstimate.checks.map((c, i) => (
                  <div
                    key={i}
                    title={c.label}
                    className={cn(
                      "h-1.5 flex-1 rounded-full transition-colors duration-300",
                      c.ok ? "bg-gradient-to-l from-violet-500 to-fuchsia-500" : "bg-white/10"
                    )}
                  />
                ))}
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1">
                {draftEstimate.checks.map((c, i) => (
                  <span
                    key={i}
                    className={cn("text-[0.6rem] font-bold transition-colors", c.ok ? "text-violet-300" : "text-zinc-600")}
                  >
                    {c.ok ? "✓" : "○"} {c.label}
                  </span>
                ))}
              </div>
            </div>
          )}
          <GradientButton onClick={openRefineWizard} disabled={!draft.trim() && !state.message.draft} className="gap-1.5">
            <Wand2 className="size-4" />
            صقلها بمعالج 3 خطوات
          </GradientButton>

          {state.message.history.length > 0 && (
            <div className="border-t border-white/5 pt-3 mt-2">
              <div className="mb-2 flex items-center gap-1.5 text-[0.62rem] font-bold text-zinc-500">
                <History className="size-3" />
                نسخ سابقة (من الذاكرة) — اضغط لاسترجاع نسخة
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-1 thin-scrollbar">
                {[...state.message.history].reverse().map((h) => (
                  <button
                    key={h.id}
                    className={cn(
                      "shrink-0 rounded-lg border px-2 py-1 text-[0.6rem] transition",
                      selVersionId === h.id
                        ? "border-fuchsia-400/50 bg-fuchsia-400/10 text-fuchsia-200"
                        : h.draft === state.message.draft
                          ? "border-violet-400/40 bg-violet-400/10 text-violet-200"
                          : "border-white/10 text-zinc-500 hover:text-zinc-300"
                    )}
                    title={h.draft}
                    onClick={() => setSelVersionId(selVersionId === h.id ? null : h.id)}
                  >
                    <span className="font-feature-latin tabular-nums">{h.clarity}%</span> · {fmtDay(h.savedAt)}
                  </button>
                ))}
              </div>
              {selVersion && (
                <div className="mt-2 rounded-xl border border-white/8 bg-white/[0.02] p-3">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-[0.62rem] font-bold text-zinc-500">نسخة {fmtDay(selVersion.savedAt)} — {selVersion.clarity}%</span>
                    <button
                      onClick={() => { setDraft(selVersion.draft); setSelVersionId(null); }}
                      className="flex items-center gap-1 rounded-md border border-white/10 px-2 py-1 text-[0.62rem] text-zinc-300 transition hover:border-violet-400/40 hover:text-violet-300"
                    >
                      <Undo2 className="size-3" />
                      استخدم هذه النسخة
                    </button>
                  </div>
                  <pre className="whitespace-pre-wrap text-[0.7rem] leading-relaxed text-zinc-400">{selVersion.draft}</pre>
                </div>
              )}
            </div>
          )}
        </GlassCard>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <GlassCard className="lg:col-span-3">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="size-4 text-emerald-300" />
              <span className="text-sm font-black">ركائز الرسالة (Pillars)</span>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="gap-1"
              onClick={() => {
                setPillarForm({ title: "", description: "" });
                setPillarOpen(true);
              }}
            >
              <Plus className="size-3.5" />
              ركيزة
            </Button>
          </div>
          {state.message.pillars.length === 0 ? (
            <p className="text-sm text-zinc-500">
              الركائز هي الفصول اللي بتتفرع من رسالتك — كل محتوى بيتحط تحت ركيزة. يفضل ٣ بعد ما تظبط الرسالة.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {state.message.pillars.map((p) => (
                <div key={p.id} className="group rounded-xl border border-white/8 bg-white/[0.02] p-3">
                  {editingPillar === p.id ? (
                    <div className="flex flex-col gap-2">
                      <Input value={pillarForm.title} onChange={(e) => setPillarForm({ ...pillarForm, title: e.target.value })} placeholder="عنوان الركيزة" />
                      <Textarea rows={2} value={pillarForm.description} onChange={(e) => setPillarForm({ ...pillarForm, description: e.target.value })} placeholder="وصف الركيزة" />
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          className="bg-brain-gradient font-bold text-white hover:opacity-90"
                          onClick={() => {
                            if (pillarForm.title.trim()) {
                              actions.updatePillar(p.id, { title: pillarForm.title.trim(), description: pillarForm.description.trim() });
                              setEditingPillar(null);
                            }
                          }}
                        >
                          حفظ
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setEditingPillar(null)}>
                          إلغاء
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-bold">{p.title}</div>
                        <div className="flex items-center gap-0.5 opacity-0 transition group-hover:opacity-100">
                          <button
                            onClick={() => actions.reorderPillar(p.id, -1)}
                            aria-label="تحريك لأعلى"
                            className="text-zinc-500 hover:text-violet-300"
                          >
                            <ChevronUp className="size-3.5" />
                          </button>
                          <button
                            onClick={() => actions.reorderPillar(p.id, 1)}
                            aria-label="تحريك لأسفل"
                            className="text-zinc-500 hover:text-violet-300"
                          >
                            <ChevronDown className="size-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              setPillarForm({ title: p.title, description: p.description });
                              setEditingPillar(p.id);
                            }}
                            aria-label="تعديل"
                            className="text-zinc-500 hover:text-violet-300"
                          >
                            <Pencil className="size-3.5" />
                          </button>
                          <button onClick={() => setDeletePillarId(p.id)} aria-label="حذف" className="text-zinc-600 hover:text-rose-400">
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </div>
                      {p.description && <p className="mt-1 text-xs leading-relaxed text-zinc-400">{p.description}</p>}
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </GlassCard>

        <GlassCard className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="size-4 text-emerald-300" />
              <span className="text-sm font-black">جدار الأدلة</span>
            </div>
            <Badge variant="outline" className="bg-white/[0.02] text-[0.6rem]">
              {problemEvidence.length + contentEvidence.length + skillEvidence.length} دليل
            </Badge>
          </div>

          {topValues(state, 4).length >= 4 && (
            <div className="mb-2 flex flex-wrap items-center gap-1.5 rounded-xl border border-violet-400/15 bg-violet-500/[0.05] p-2.5">
              <span className="text-[0.65rem] font-bold text-zinc-400">القيم الجذرية (من لوحة القيم):</span>
              {topValues(state, 4).map((v, i) => (
                <Badge key={v.id} variant="outline" className={cn("bg-violet-500/10 text-violet-200", i === 0 && "bg-fuchsia-500/15 text-fuchsia-200")}>
                  {v.name}
                </Badge>
              ))}
              <a href="/values" className="text-[0.62rem] font-bold text-violet-300 hover:underline">
                لوحة القيم ←
              </a>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <EvidenceSection label="مشاكل محلولة" total={solvedProblems.length} picks={problemEvidence}>
              {solvedProblems.map((p) => {
                const picked = state.message.evidenceProblemIds.includes(p.id);
                return (
                  <EvidenceRow key={p.id} title={p.title} picked={picked} onToggle={() => actions.toggleEvidence("problem", p.id)} />
                );
              })}
            </EvidenceSection>
            <EvidenceSection label="محتوى منشور" total={published.length} picks={contentEvidence}>
              {published.map((c) => {
                const picked = state.message.evidenceContentIds.includes(c.id);
                return (
                  <EvidenceRow key={c.id} title={c.title} picked={picked} onToggle={() => actions.toggleEvidence("content", c.id)} />
                );
              })}
            </EvidenceSection>
            <EvidenceSection label="مهارات موثقة" total={state.skills.length} picks={skillEvidence}>
              {state.skills.map((s) => {
                const picked = state.message.evidenceSkillIds.includes(s.id);
                return (
                  <EvidenceRow key={s.id} title={s.name} picked={picked} onToggle={() => actions.toggleEvidence("skill", s.id)} />
                );
              })}
            </EvidenceSection>
          </div>

          {availableProof.length === 0 && problemEvidence.length + contentEvidence.length === 0 && (
            <p className="mt-2 text-xs leading-relaxed text-zinc-500">
              حُلّ مشكلة أو انشر محتوى، وشغّل «جدار الأدلة» على اللي مش خايف على رأيه فيه.
            </p>
          )}
        </GlassCard>
      </div>

      <Dialog open={pillarOpen} onOpenChange={setPillarOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">ركيزة جديدة</DialogTitle>
            <DialogDescription>
              فصل من رسالتك — اكتب عنوانه ووصفه. محتواك كله مش هيتنشر في الفراغ، هيتنشر تحت ركيزة.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <div>
              <Label className="text-xs text-zinc-500">عنوان الركيزة</Label>
              <Input autoFocus value={pillarForm.title} onChange={(e) => setPillarForm({ ...pillarForm, title: e.target.value })} placeholder="مثلاً: تصحيح مفاهيم عن الموهبة المتعددة" />
            </div>
            <div>
              <Label className="text-xs text-zinc-500">الوصف</Label>
              <Textarea rows={3} value={pillarForm.description} onChange={(e) => setPillarForm({ ...pillarForm, description: e.target.value })} placeholder="شو معنى الركيزة دي وليّه مهمة؟" />
            </div>
          </div>
          <DialogFooter>
            <GradientButton
              onClick={() => {
                if (pillarForm.title.trim()) {
                  actions.addPillar({ title: pillarForm.title.trim(), description: pillarForm.description.trim() });
                  setPillarOpen(false);
                  celebrate("message");
                }
              }}
              disabled={!pillarForm.title.trim()}
              className="gap-1.5"
            >
              <Plus className="size-4" />
              إضافة
            </GradientButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Refine wizard */}
      <Dialog open={refineOpen} onOpenChange={setRefineOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">صقل الرسالة — 3 أسئلة</DialogTitle>
            <DialogDescription>
              كل إجابة بتضيف سطر واضح في الصياغة: مين بتخدم؟ إيه اللي ميزك؟ إيه طريقك؟
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <div>
              <Label className="text-xs text-zinc-500">١- مين اللي بتخدمه؟ (الجمهور)</Label>
              <Input
                autoFocus
                value={refineForm.audience}
                onChange={(e) => setRefineForm({ ...refineForm, audience: e.target.value })}
                placeholder="مثلاً: اللي زيّي — متعدد الاهتمامات وبيشك في نفسه"
              />
            </div>
            <div>
              <Label className="text-xs text-zinc-500">٢- إيه اللي بيميزك عنهم؟ (التميز)</Label>
              <Input
                value={refineForm.differ}
                onChange={(e) => setRefineForm({ ...refineForm, differ: e.target.value })}
                placeholder="مثلاً: ممارستي للطب + الكتابة مع بعض"
              />
            </div>
            <div>
              <Label className="text-xs text-zinc-500">٣- طريقك في التوصيل؟ (الأسلوب/النبرة)</Label>
              <Input
                value={refineForm.tone}
                onChange={(e) => setRefineForm({ ...refineForm, tone: e.target.value })}
                placeholder="مثلاً: بساطة، صراحة، وضحك على نفسي كتير"
              />
            </div>
          </div>
          <DialogFooter>
            <GradientButton onClick={refine} disabled={isRefining} className="gap-1.5">
              {isRefining ? <Loader2 className="size-4 animate-spin" /> : <Wand2 className="size-4" />}
              {isRefining ? "بيكتب..." : "ولّد الصياغة"}
            </GradientButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Clarity self-check */}
      <Dialog open={checkOpen} onOpenChange={setCheckOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">فحص ذاتي للوضوح</DialogTitle>
            <DialogDescription>
              اسأل نفسك الأسئلة الثلاثة على مسودتك الحالية: وضّحت إيه؟ خدمت مين؟ وميزني بإيه؟
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/8 bg-white/[0.02] p-3">
              <input type="checkbox" className="size-4 accent-amber-400" checked={checkForm.decided} onChange={(e) => setCheckForm({ ...checkForm, decided: e.target.checked })} />
              <span className="text-sm">
                <span className="font-black text-amber-300">وضّحت قرارًا؟</span>{" "}
                <span className="text-xs text-zinc-400">— الرسالة بترد على سؤال واضح (مثلاً: التعدد مش شرط للفشل).</span>
              </span>
            </label>
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/8 bg-white/[0.02] p-3">
              <input type="checkbox" className="size-4 accent-amber-400" checked={checkForm.served} onChange={(e) => setCheckForm({ ...checkForm, served: e.target.checked })} />
              <span className="text-sm">
                <span className="font-black text-amber-300">خدمت حد محدد؟</span>{" "}
                <span className="text-xs text-zinc-400">— في ناس هتقول «ده أنا» لما تقرأها.</span>
              </span>
            </label>
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/8 bg-white/[0.02] p-3">
              <input type="checkbox" className="size-4 accent-amber-400" checked={checkForm.distinct} onChange={(e) => setCheckForm({ ...checkForm, distinct: e.target.checked })} />
              <span className="text-sm">
                <span className="font-black text-amber-300">ميزني بإيه؟</span>{" "}
                <span className="text-xs text-zinc-400">— فيه زاوية أو تجربة مافيهاش غيري.</span>
              </span>
            </label>
          </div>
          <div className="flex items-center justify-between gap-2 rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2">
            <span className="text-[0.62rem] font-bold text-zinc-500">نتيجتك دلوقتي</span>
            <div className="flex items-center gap-2">
              <div className="flex gap-1">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className={cn(
                      "size-2 rounded-full transition-colors",
                      i < checkScore ? "bg-amber-400" : "bg-white/10"
                    )}
                  />
                ))}
              </div>
              <span className="font-feature-latin text-[0.6rem] font-bold tabular-nums text-amber-300">
                {checkScore}/3
              </span>
            </div>
          </div>
          <div className="rounded-xl border border-amber-400/20 bg-amber-500/10 p-3 text-sm">
            {checkScore === 3 ? (
              <span className="font-bold text-amber-200">
                نمرة وضّحت قرارك، حدّدت جمهورك، وميّزت نفسك — دي رسالة جاهزة تتكرر.
              </span>
            ) : checkScore === 2 ? (
              <span className="text-amber-200">قربت — فكّر في الحاجة الناقصة وجرّب زر الصقل بـ 3 خطوات.</span>
            ) : (
              <span className="text-amber-200">
                لسه بضبضب — ابدأ بكتابة إجابة واحدة صريحة: إيه اللي مش محتاج أعيشه لوحدي؟
              </span>
            )}
          </div>
          <DialogFooter>
            <GradientButton onClick={() => setCheckOpen(false)} className="gap-1.5">
              <ClipboardCheck className="size-4" />
              تمام
            </GradientButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deletePillarId !== null}
        onOpenChange={(o) => !o && setDeletePillarId(null)}
        title="احذف الركيزة؟"
        description="الركيزة هتتمسح من الرسالة، بس المحتوى تحتها هيفضل."
        confirmLabel="احذف"
        tone="destructive"
        onConfirm={() => deletePillarId && actions.removePillar(deletePillarId)}
      />
    </div>
  );
}

function EvidenceSection({
  label,
  total,
  picks,
  children,
}: {
  label: string;
  total: number;
  picks: { id: string }[];
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-[0.65rem] font-bold text-zinc-500">{label}</span>
        <span className="font-feature-latin text-[0.6rem] tabular-nums text-zinc-600">
          {picks.length}/{total}
        </span>
      </div>
      <div className="space-y-1">{children}</div>
    </div>
  );
}

function EvidenceRow({
  title,
  picked,
  onToggle,
}: {
  title: string;
  picked: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      onClick={onToggle}
      className={cn(
        "flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs text-right transition",
        picked
          ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-100"
          : "border-white/6 bg-white/[0.02] text-zinc-400 hover:border-white/15"
      )}
    >
      <span className="truncate">{title}</span>
      <span className={cn("grid size-4 shrink-0 place-items-center rounded border", picked ? "border-emerald-400 bg-emerald-400/20" : "border-white/15")}>
        {picked && <CheckCircle2 className="size-3 text-emerald-300" />}
      </span>
    </button>
  );
}

