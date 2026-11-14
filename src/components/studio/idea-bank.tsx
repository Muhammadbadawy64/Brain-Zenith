"use client";

import { useMemo, useState } from "react";
import {
  Lightbulb,
  Plus,
  Trash2,
  Wand2,
  Sparkles,
  Quote,
  Gem,
  Network,
} from "lucide-react";
import { useBrain } from "@/components/store";
import { contentIdeasForProblem, findIntersections, topValues, intersectionLabel } from "@/lib/derive";
import { GlassCard, GradientButton, celebrate, fmtDate } from "@/components/ui-extras";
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
import { AiIdeationPanel } from "@/components/studio/ai-ideation";
import type { LucideIcon } from "lucide-react";

type BankFilter = "all" | "manual" | "ai";

const FILTERS: { id: BankFilter; label: string }[] = [
  { id: "all", label: "الكل" },
  { id: "manual", label: "يدوي" },
  { id: "ai", label: "ذكاء اصطناعي" },
];

type EngineTopic = {
  id: string;
  title: string;
  hint: string;
  from: "pillar" | "value" | "cluster";
};

const ENGINE_FROM: Record<
  EngineTopic["from"],
  { icon: LucideIcon; label: string; cls: string }
> = {
  pillar: { icon: Quote, label: "ركيزة رسالتك", cls: "text-fuchsia-300 bg-fuchsia-500/10" },
  value: { icon: Gem, label: "قيمة جذرية", cls: "text-amber-300 bg-amber-500/10" },
  cluster: { icon: Network, label: "تقاطع اهتمامات", cls: "text-emerald-300 bg-emerald-500/10" },
};

export function IdeaBankModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { state, actions } = useBrain();
  const [tab, setTab] = useState<"bank" | "generate">("bank");
  const [filter, setFilter] = useState<BankFilter>("all");
  const [addOpen, setAddOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const ideas = useMemo(
    () =>
      state.ideas
        .filter((i) => (filter === "all" ? true : i.source === filter))
        .slice()
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
    [state.ideas, filter]
  );

  const solved = state.problems.filter((p) => p.status === "solved");
  const solvedIdeas = useMemo(
    () =>
      solved.flatMap((p) =>
        contentIdeasForProblem(p).map((idea) => ({ ...idea, problem: p }))
      ),
    [solved]
  );

  const engineTopics = useMemo<EngineTopic[]>(() => {
    const topics: EngineTopic[] = [];
    for (const p of state.message.pillars.slice(0, 3)) {
      topics.push({
        id: `e-p-${p.id}-1`,
        title: `افتتاحية ركيزة «${p.title}»`,
        hint: "سطر افتتاحي يقدّم وجهة نظر الحتة دي من رسالتك",
        from: "pillar",
      });
      topics.push({
        id: `e-p-${p.id}-2`,
        title: `ليه «${p.title}» بيحرّكك — ودليل عشته بنفسك`,
        hint: "بين ركيزة رسالة وحدث حقيقي من حياتك",
        from: "pillar",
      });
    }
    for (const v of topValues(state, 3)) {
      topics.push({
        id: `e-v-${v.id}`,
        title: `قيمتي الجذرية «${v.name}» — بتتَّخذ قراراتي إزاي`,
        hint: "قيمة من لوحة القيم بتتحول لقصة أو خيط",
        from: "value",
      });
    }
    for (const cl of findIntersections(state).slice(0, 2)) {
      topics.push({
        id: `e-c-${cl.id}-1`,
        title: `لما ${intersectionLabel(cl, state)} ييجوا في مساحة واحدة`,
        hint: "تقاطع اهتمامات = محتوى محدش غطّاه",
        from: "cluster",
      });
      topics.push({
        id: `e-c-${cl.id}-2`,
        title: `العقبة اللي بتقف بين ${intersectionLabel(cl, state)}`,
        hint: "بتهدد مهمة واحدة، وعشان كده تستاهل حكي",
        from: "cluster",
      });
    }
    return topics;
  }, [state]);

  const addManual = () => {
    if (!title.trim()) return;
    actions.addStudioIdea({
      title: title.trim(),
      description: description.trim() || undefined,
      source: "manual",
    });
    setTitle("");
    setDescription("");
    setAddOpen(false);
    celebrate("message");
  };

  const toPipeline = (id: string) => {
    const idea = state.ideas.find((i) => i.id === id);
    if (!idea) return;
    actions.addContent({
      title: idea.title,
      format: "post",
      platform: "بنك الأفكار",
      status: "idea",
      body: idea.description || "",
    });
    celebrate("message");
  };

  const addEngineIdea = (t: EngineTopic) => {
    actions.addContent({
      title: t.title,
      format: "post",
      platform: "محرك الموضوعات",
      status: "idea",
      body: `${ENGINE_FROM[t.from].label}: ${t.hint}`,
    });
    celebrate("message");
  };

  const addSolvedIdea = (idea: (typeof solvedIdeas)[number]) => {
    const kindLabel =
      idea.kind === "story" ? "صيغة قصة" : idea.kind === "lesson" ? "صيغة درس" : "تصحيح مفهوم";
    actions.addStudioIdea({
      title: idea.title,
      description: `${kindLabel} — من ${idea.problem.title}`,
      source: "ai",
    });
    actions.addContent({
      title: idea.title,
      format: "post",
      platform: "مسودة",
      status: "idea",
      sourceProblemId: idea.problem.id,
    });
    celebrate("message");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] h-[90vh] max-w-2xl flex flex-col gap-3 overflow-hidden p-4 sm:p-6 bg-[#0e0d15] border-white/10">
        <DialogHeader className="shrink-0">
          <DialogTitle className="flex items-center gap-2 text-lg font-bold">
            <Lightbulb className="size-5 text-amber-300" />
            بنك الأفكار
            <span className="font-feature-latin text-xs tabular-nums text-zinc-500">
              {state.ideas.length}
            </span>
          </DialogTitle>
          <DialogDescription>
            كل فكرة محتوى — يدوية أو من العصف الذهني بالذكاء الاصطناعي — بتتخزن هنا. حوّلها لمحتوى
            في البيبلاين بضغطة واحدة وأنت مطمن إنها مش هتروح.
          </DialogDescription>
        </DialogHeader>

        <div className="shrink-0 flex gap-1 rounded-xl bg-white/[0.03] p-1">
          {(
            [
              ["bank", "البنك"],
              ["generate", "توليد أفكار"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={cn(
                "flex-1 rounded-lg px-3 py-2 text-xs font-bold transition",
                tab === id ? "bg-brain-gradient text-white" : "text-zinc-400 hover:bg-white/[0.05]"
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="thin-scrollbar flex-1 min-h-0 space-y-4 overflow-y-auto px-1 pb-32 pt-1">
          {tab === "bank" ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-1 rounded-lg bg-white/[0.03] p-1">
                  {FILTERS.map((x) => (
                    <button
                      key={x.id}
                      onClick={() => setFilter(x.id)}
                      className={cn(
                        "rounded-md px-2.5 py-1 text-[0.65rem] font-bold transition",
                        filter === x.id
                          ? "bg-amber-500/20 text-amber-200"
                          : "text-zinc-500 hover:text-zinc-300"
                      )}
                    >
                      {x.label}
                    </button>
                  ))}
                </div>
                <Button variant="outline" size="sm" onClick={() => setAddOpen(true)} className="gap-1.5">
                  <Plus className="size-3.5" />
                  فكرة جديدة
                </Button>
              </div>

              {ideas.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/10 p-6 text-center text-sm text-zinc-500">
                  مفيش أفكار تحت الفلتر ده. ولّد أفكارًا من تبويب «توليد أفكار» أو ضيف واحدة يدوي.
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                    {ideas.map((idea) => (
                      <div
                        key={idea.id}
                        className="group flex flex-col gap-2 rounded-xl border border-white/8 bg-white/[0.02] p-3 transition hover:border-amber-400/25"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 items-start gap-2">
                            <span className="mt-0.5 text-base leading-none">
                              {idea.source === "ai" ? "✨" : "💡"}
                            </span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-sm font-bold leading-snug">{idea.title}</span>
                                {idea.source === "ai" && (
                                  <Badge variant="outline" className="border-fuchsia-400/30 bg-fuchsia-500/10 text-[0.55rem] text-fuchsia-200">
                                    ✨ AI
                                  </Badge>
                                )}
                              </div>
                              {idea.description && (
                                <div className="mt-0.5 text-[0.65rem] leading-relaxed text-zinc-500">
                                  {idea.description}
                                </div>
                              )}
                              <div className="mt-1 text-[0.58rem] text-zinc-600">{fmtDate(idea.createdAt)}</div>
                            </div>
                          </div>
                          <button
                            onClick={() => setDeleteId(idea.id)}
                            aria-label="حذف الفكرة"
                            className="shrink-0 rounded-md p-1 text-zinc-600 transition hover:bg-rose-500/10 hover:text-rose-300"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                        <Button
                          size="xs"
                          variant="outline"
                          className="gap-1 self-start text-amber-200 hover:bg-amber-500/10"
                          onClick={() => toPipeline(idea.id)}
                        >
                          <Wand2 className="size-3" />
                          حوّلها لمحتوى
                        </Button>
                      </div>
                    ))}
                  </div>
                  <div className="h-12 shrink-0" aria-hidden="true" />
                </>
              )}
            </>
          ) : (
            <>
              <AiIdeationPanel />

              <GlassCard className="border-violet-400/20 p-4">
                <div className="mb-2 flex items-center gap-2">
                  <Lightbulb className="size-4 text-violet-300" />
                  <span className="text-sm font-black">محرك الموضوعات — من ركايزك وأدلتك</span>
                </div>
                <p className="mb-3 text-xs leading-relaxed text-zinc-500">
                  دماغك عنده خامة متظبطة: ركايز رسالتك + قيمك الجذرية + تقاطعات اهتماماتك. كل واحد
                  هنا بيتحط في بنك الأفكار كفكرة جاهزة للتنفيذ.
                </p>
                {engineTopics.length === 0 ? (
                  <p className="text-sm text-zinc-500">
                    أضف ركائز في صفحة الرسالة أو اهتمامات في محرك الشغف وهنا تظهر مقترحاتك.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                    {engineTopics.map((t) => {
                      const meta = ENGINE_FROM[t.from];
                      const Icon = meta.icon;
                      return (
                        <div
                          key={t.id}
                          className="group flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-white/[0.02] p-3 transition hover:border-violet-400/30 hover:bg-white/[0.05]"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className={cn("grid size-5 place-items-center rounded-md", meta.cls)}>
                                <Icon className="size-3" />
                              </span>
                              <span className="truncate text-sm font-bold">{t.title}</span>
                            </div>
                            <div className="mt-0.5 truncate text-[0.62rem] text-zinc-500">{t.hint}</div>
                          </div>
                          <Button size="sm" variant="outline" className="shrink-0" onClick={() => addEngineIdea(t)}>
                            <Plus className="size-3.5" />
                            أضف للبنك
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </GlassCard>

              <GlassCard className="border-amber-400/20 p-4">
                <div className="mb-3 flex items-center gap-2">
                  <Sparkles className="size-4 text-amber-300" />
                  <span className="text-sm font-black">مولّد الأفكار (من مشاكلك المحلولة)</span>
                </div>
                {solvedIdeas.length === 0 ? (
                  <p className="text-sm text-zinc-500">
                    كل مشكلة محلولة بتحوّل لـ 3 زوايا محتوى: قصة، درس، وتصحيح مفهوم خاطئ.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {solvedIdeas.map((idea) => (
                      <div key={idea.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-white/[0.02] p-3">
                        <div className="min-w-0">
                          <div className="truncate text-sm font-bold">{idea.title}</div>
                          <div className="text-[0.62rem] text-zinc-500">
                            {idea.kind === "story" ? "صيغة قصة" : idea.kind === "lesson" ? "صيغة درس" : "تصحيح مفهوم"} · من {idea.problem.title}
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          className="shrink-0"
                          onClick={() => addSolvedIdea(idea)}
                        >
                          <Plus className="size-3.5" />
                          أضف للبنك
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </GlassCard>
            </>
          )}
        </div>

        <DialogFooter showCloseButton>
          {tab === "bank" && ideas.length > 0 && (
            <span className="self-center px-2 text-[0.65rem] text-zinc-500">
              افكارك محفوظة — حوّل اللي يهمك للبيبلاين
            </span>
          )}
        </DialogFooter>
      </DialogContent>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">فكرة جديدة</DialogTitle>
            <DialogDescription>
              أضف فكرة محتوى لبنك الأفكار — هتستني هنا لحد ما تحوّلها لمحتوى جاهز.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <div>
              <Label className="text-xs text-zinc-500">الفكرة</Label>
              <Input autoFocus placeholder="مثلاً: ملخص تجربتي أول ٧ أيام في عادة الصبح" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div>
              <Label className="text-xs text-zinc-500">وصف / ملاحظة (اختياري)</Label>
              <Textarea rows={3} placeholder="زاوية المحتوى، الهوك، أو المسودة الخام..." value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <GradientButton onClick={addManual} disabled={!title.trim()} className="gap-1.5">
              <Plus className="size-4" />
              أضف للبنك
            </GradientButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(o) => !o && setDeleteId(null)}
        title="احذف الفكرة؟"
        description="مسح الفكرة هيشيلها نهائيًا من بنك الأفكار."
        confirmLabel="احذف"
        tone="destructive"
        onConfirm={() => deleteId && actions.deleteStudioIdea(deleteId)}
      />
    </Dialog>
  );
}