"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Puzzle,
  Plus,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Lightbulb,
  Wand2,
  Sparkles,
  RotateCcw,
  Trash2,
  GitMerge,
  Target,
  Send,
  FileText,
  AlertTriangle,
} from "lucide-react";
import {
  DndContext,
  PointerSensor,
  closestCorners,
  useDraggable,
  useDroppable,
  DragEndEvent,
  DragOverlay,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { useBrain } from "@/components/store";
import { problemPatterns } from "@/lib/derive";
import { Problem, ProblemStatus } from "@/lib/types";
import {
  GlassCard,
  PageHeader,
  EmptyState,
  GradientButton,
  TagInput,
  SearchIcon,
  celebrate,
  fmtDate,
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

const STATUS_META: Record<ProblemStatus, { label: string; color: string }> = {
  active: { label: "نشيطة", color: "#a8a29e" },
  solving: { label: "بتتحل", color: "#fbbf24" },
  solved: { label: "محلولة", color: "#34d399" },
};

const STATUS_ORDER: ProblemStatus[] = ["active", "solving", "solved"];

type ProblemForm = {
  title: string;
  area: string;
  story: string;
  approach: string;
};

function DraggableCard({
  problem,
  children,
}: {
  problem: Problem;
  children: React.ReactNode;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: problem.id,
    data: { status: problem.status },
  });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), opacity: isDragging ? 0.35 : 1 }}
      {...listeners}
      {...attributes}
      className="touch-none"
    >
      {children}
    </div>
  );
}

function ColumnDrop({
  id,
  children,
}: {
  id: ProblemStatus;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `col-${id}` });
  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex min-h-40 flex-col gap-3 rounded-2xl p-3 ring-1 transition",
        isOver ? "bg-violet-500/10 ring-violet-400/40" : "bg-white/[0.015] ring-white/5"
      )}
    >
      {children}
    </div>
  );
}

export default function ProblemsPage() {
  const { state, actions } = useBrain();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [areaFilter, setAreaFilter] = useState("all");
  const [mode, setMode] = useState<{ kind: "new" } | { kind: "edit"; id: string } | null>(null);
  const [form, setForm] = useState<ProblemForm>({ title: "", area: "", story: "", approach: "" });
  const [step, setStep] = useState(0);
  const [solveTarget, setSolveTarget] = useState<Problem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Problem | null>(null);
  const [extractTarget, setExtractTarget] = useState<Problem | null>(null);
  const [reviveTarget, setReviveTarget] = useState<Problem | null>(null);
  const [attemptFor, setAttemptFor] = useState<string | null>(null);
  const [attemptText, setAttemptText] = useState("");
  const [activeDrag, setActiveDrag] = useState<Problem | null>(null);

  const [sLessons, setSLessons] = useState<string[]>([]);
  const [sApproach, setSApproach] = useState("");
  const [sNewSkill, setSNewSkill] = useState("");
  const [sResources, setSResources] = useState("");
  const [sSelectedSkills, setSSelectedSkills] = useState<string[]>([]);

  const patterns = useMemo(() => problemPatterns(state), [state]);
  const areas = useMemo(
    () => [...new Set(state.problems.map((p) => p.area).filter(Boolean))],
    [state.problems]
  );

  const filtered = useMemo(() => {
    let list = state.problems;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.area.toLowerCase().includes(q) ||
          p.personalStory.toLowerCase().includes(q)
      );
    }
    if (areaFilter !== "all") list = list.filter((p) => p.area === areaFilter);
    return list;
  }, [state.problems, query, areaFilter]);

  const byStatus = (status: ProblemStatus) => filtered.filter((p) => p.status === status);

  const [nudgeIds, setNudgeIds] = useState<string[]>([]);
  useEffect(() => {
    const update = () => {
      const ids = state.problems
        .filter((p) => {
          if (p.status !== "solved" || p.lessons.length > 0 || !p.solvedAt) return false;
          return Date.now() - new Date(p.solvedAt).getTime() < 24 * 3600 * 1000;
        })
        .map((p) => p.id);
      setNudgeIds(ids);
    };
    const timer = window.setTimeout(update, 0);
    const interval = window.setInterval(update, 60000);
    return () => {
      window.clearTimeout(timer);
      window.clearInterval(interval);
    };
  }, [state.problems]);

  const recentSolvedNoLesson = useMemo(
    () => state.problems.filter((p) => nudgeIds.includes(p.id)),
    [state.problems, nudgeIds]
  );

  const duplicate = useMemo(() => {
    const t = form.title.trim().toLowerCase();
    if (!t || mode?.kind !== "new") return undefined;
    return state.problems.find(
      (p) =>
        p.status !== "active" ||
        p.title.toLowerCase() === t ||
        p.title.toLowerCase().includes(t) ||
        t.includes(p.title.toLowerCase())
    );
  }, [form.title, state.problems, mode]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  const openNew = () => {
    setForm({ title: "", area: "", story: "", approach: "" });
    setStep(0);
    setMode({ kind: "new" });
  };

  const openEdit = (p: Problem) => {
    setForm({
      title: p.title,
      area: p.area,
      story: p.personalStory,
      approach: state.solutions.find((s) => s.id === p.solutionId)?.approach ?? "",
    });
    setStep(0);
    setMode({ kind: "edit", id: p.id });
  };

  const saveForm = () => {
    if (!mode) return;
    if (mode.kind === "edit") {
      actions.updateProblem(mode.id, {
        title: form.title.trim(),
        area: form.area.trim() || "عام",
        personalStory: form.story,
      });
    } else {
      const newId = actions.addProblem({
        title: form.title.trim(),
        area: form.area.trim() || "عام",
        personalStory: form.story,
      });
      if (newId && form.approach.trim()) {
        actions.addProblemAttempt(newId, `محاولتي الأولى: ${form.approach.trim()}`);
      }
    }
    setMode(null);
    setStep(0);
    celebrate("message");
  };

  const mergeDuplicateInto = () => {
    if (!mode || !duplicate) return;
    const newId = actions.addProblem({
      title: form.title.trim(),
      area: form.area.trim() || "عام",
      personalStory: form.story,
    });
    if (newId) actions.mergeProblems(duplicate.id, newId);
    setMode(null);
    setStep(0);
    celebrate("message");
  };

  const openSolve = (p: Problem) => {
    setSolveTarget(p);
    setSLessons(p.lessons);
    setSApproach(state.solutions.find((s) => s.id === p.solutionId)?.approach ?? "");
    setSNewSkill("");
    setSResources("");
    setSSelectedSkills(
      state.skills
        .filter((s) => s.linkedProblemIds.includes(p.id))
        .map((s) => s.id)
    );
  };

  const confirmSolve = () => {
    if (!solveTarget) return;
    const resources = sResources.split("\n").map((r) => r.trim()).filter(Boolean);
    let skills = [...sSelectedSkills];
    if (sNewSkill.trim()) {
      const sk = actions.addSkill({
        name: sNewSkill.trim(),
        type: "evergreen",
        level: 3,
        proof: [`حل مشكلة: ${solveTarget.title}`],
      });
      if (sk) skills = [...skills, sk];
    }
    actions.solveProblem(solveTarget.id, {
      lessons: sLessons,
      approach: sApproach.trim(),
      resources,
      learnedSkillIds: skills,
    });
    setSolveTarget(null);
    celebrate("solve");
  };

  const confirmExtractSkill = () => {
    if (!extractTarget) return;
    const p = extractTarget;
    setExtractTarget(null);
    const name = p.lessons[0] ?? "درس من مشكلة محلولة";
    const sk = actions.addSkill({
      name: name.slice(0, 48),
      type: "evergreen",
      level: 3,
      proof: [`من حل مشكلة: ${p.title}`],
    });
    if (sk) actions.linkSkillProblem(sk, p.id);
    celebrate("message");
  };

  const convertToContent = (p: Problem) => {
    const lesson = p.lessons[0] ?? "";
    const sol = state.solutions.find((s) => s.id === p.solutionId);
    const body = [
      lesson && `## الدرس\n${lesson}`,
      sol?.approach && `## المنهج اللي اشتغل\n${sol.approach}`,
    ]
      .filter(Boolean)
      .join("\n\n");
    actions.addContent({
      title: `مشكلة: ${p.title}`,
      format: "post",
      platform: "منشور",
      status: "idea",
      sourceProblemId: p.id,
      body,
    });
    router.push("/studio");
    celebrate("message");
  };

  const recordAttempt = (p: Problem) => {
    if (!attemptText.trim()) return;
    actions.addProblemAttempt(p.id, attemptText.trim());
    setAttemptText("");
    setAttemptFor(null);
    celebrate("message");
  };

  const onDragStart = (e: DragEndEvent) => {
    const p = state.problems.find((x) => x.id === String(e.active.id));
    setActiveDrag(p ?? null);
  };

  const onDragEnd = (e: DragEndEvent) => {
    setActiveDrag(null);
    if (!e.over) return;
    const from = state.problems.find((x) => x.id === String(e.active.id));
    if (!from) return;
    const overId = String(e.over.id);
    const target = state.problems.find((p) => p.id === overId);
    const to = overId.startsWith("col-")
      ? (overId.slice(4) as ProblemStatus)
      : target?.status;
    if (!to || to === from.status) return;
    if (to === "solved") {
      openSolve(from);
    } else if (from.status === "solved") {
      actions.reactivateProblem(from.id);
    } else {
      actions.updateProblem(from.id, { status: to });
    }
  };

  const stepsNew = [
    "إيه المشكلة؟",
    "ليه بتوجعك؟",
    "جربت إيه؟",
    "مراجعة",
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        icon={<Puzzle className="size-6" />}
        title="بنك المشاكل (Problem Bank)"
        subtitle="مشاكلك مش عبء — هي خامة رسالتك ومنتجك القادم. اللي بتحله بنفسك بيبقى دليل حقيقي على أنك بتحل مشاكل ناس زيّك."
        actions={
          <GradientButton onClick={openNew} className="gap-1.5">
            <Plus className="size-4" />
            مشكلة جديدة
          </GradientButton>
        }
      />

      {recentSolvedNoLesson.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <GlassCard className="border-amber-400/30">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-500/15 text-amber-300">
                  <AlertTriangle className="size-5" />
                </div>
                <div>
                  <div className="text-sm font-black text-amber-300">الدرس لسه مش متسجّل!</div>
                  <p className="text-sm text-zinc-400">
                    حليت {recentSolvedNoLesson.length === 1 ? "مشكلة" : "مشاكل"}{" "}
                    <span className="font-feature-latin tabular-nums">{recentSolvedNoLesson.length}</span>{" "}
                    من أقل من 24 ساعة من غير ما تسجّل الدرس — الدرس ده هو محتواك.
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                className="gap-1.5 bg-brain-gradient font-bold text-white hover:opacity-90"
                onClick={() => openSolve(recentSolvedNoLesson[0])}
              >
                <Sparkles className="size-4" />
                سجّل الدرس دلوقتي
              </Button>
            </div>
          </GlassCard>
        </motion.div>
      )}

      {patterns.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <GlassCard className="border-amber-400/25">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-500/15 text-amber-300">
                  <Lightbulb className="size-5" />
                </div>
                <div>
                  <div className="text-sm font-black text-amber-300">براند بيتولد من هنا</div>
                  <p className="mt-0.5 text-sm leading-relaxed text-zinc-300">
                    لاحظنا نمط: معظم مشاكلك المحلولة في{" "}
                    <Badge variant="outline" className="mx-0.5 bg-amber-500/10 text-amber-200">
                      {patterns[0].area}
                    </Badge>{" "}
                    — ده ممكن يكون جزء من رسالتك.
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                className="gap-1.5 bg-brain-gradient font-bold text-white hover:opacity-90"
                onClick={() => {
                  for (const pid of patterns[0].problemIds) {
                    if (!state.message.evidenceProblemIds.includes(pid)) {
                      actions.toggleEvidence("problem", pid);
                    }
                  }
                  celebrate("message");
                }}
              >
                <Wand2 className="size-4" />
                اربطها بالرسالة
              </Button>
            </div>
          </GlassCard>
        </motion.div>
      )}

      {(state.problems.length > 0 || query || areaFilter !== "all") && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <span className="absolute inset-y-0 right-3 grid place-items-center text-zinc-500">
              <SearchIcon />
            </span>
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="دوّر في المشاكل..."
              className="pr-10"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Button
              variant={areaFilter === "all" ? "default" : "outline"}
              size="sm"
              onClick={() => setAreaFilter("all")}
            >
              الكل
            </Button>
            {areas.slice(0, 6).map((a) => (
              <Button
                key={a}
                variant={areaFilter === a ? "default" : "outline"}
                size="sm"
                onClick={() => setAreaFilter(a)}
              >
                {a}
              </Button>
            ))}
          </div>
        </div>
      )}

      {state.problems.length === 0 ? (
        <EmptyState
          icon={<Puzzle className="size-7" />}
          title="أول مشكلة = أول قالب رسالة"
          description="اكتب مشكلة حقيقية بتواجهها. لما تحلها — هتسجّل الدرس، والدرس ده هيبقى نواة محتوى ليستفيد حد تاني."
          action={
            <GradientButton onClick={openNew} className="gap-1.5">
              <Plus className="size-4" />
              سجّل أول مشكلة
            </GradientButton>
          }
        />
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={onDragStart}
          onDragEnd={onDragEnd}
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {STATUS_ORDER.map((status) => {
              const items = byStatus(status);
              const meta = STATUS_META[status];
              return (
                <div key={status} className="flex flex-col gap-3">
                  <div className="flex items-center gap-2 px-1">
                    <span className="size-2.5 rounded-full" style={{ background: meta.color }} />
                    <span className="text-sm font-black">{meta.label}</span>
                    <span className="font-feature-latin text-xs tabular-nums text-zinc-500">
                      {items.length}
                    </span>
                  </div>
                  <ColumnDrop id={status}>
                    {items.length === 0 && (
                      <div className="px-2 py-6 text-center text-xs text-zinc-600">
                        فاضي — اسحب مشكلة هنا أو حط واحدة جديدة
                      </div>
                    )}
                    <AnimatePresence>
                      {items.map((p) => (
                        <motion.div
                          key={p.id}
                          layout
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.97 }}
                        >
                          <DraggableCard problem={p}>
                            <GlassCard hover className="flex flex-col gap-2.5 p-4">
                              <div className="flex items-start justify-between gap-2">
                                <button onClick={() => openEdit(p)} className="text-left">
                                  <div className="text-sm font-bold leading-snug hover:text-violet-200">
                                    {p.title}
                                  </div>
                                  <Badge variant="outline" className="mt-1 bg-white/[0.02] text-[0.65rem]">
                                    {p.area}
                                  </Badge>
                                </button>
                                <button
                                  onClick={() => setDeleteTarget(p)}
                                  aria-label="حذف"
                                  className="text-zinc-600 transition hover:text-rose-400"
                                >
                                  <Trash2 className="size-4" />
                                </button>
                              </div>
                              {p.personalStory && (
                                <p className="line-clamp-2 text-xs leading-relaxed text-zinc-500">
                                  {p.personalStory}
                                </p>
                              )}
                              {(p.attempts?.length ?? 0) > 0 && (
                                <div className="text-xs text-amber-300">
                                  🧪 {(p.attempts?.length ?? 0) === 1 ? "محاولة واحدة" : `${p.attempts?.length} محاولات`}
                                </div>
                              )}
                              {p.lessons.length > 0 && (
                                <div className="text-xs text-emerald-300">
                                  💎 {p.lessons.length} درس
                                </div>
                              )}
                              {p.solvedAt && (
                                <div className="font-feature-latin text-[0.65rem] text-zinc-500">
                                  اتحلت {fmtDate(p.solvedAt)}
                                </div>
                              )}
                              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                {status === "active" && (
                                  <>
                                    {attemptFor === p.id ? (
                                      <div className="flex w-full flex-col gap-1.5">
                                        <Input
                                          autoFocus
                                          placeholder="أول خطوة جربتها..."
                                          value={attemptText}
                                          onChange={(e) => setAttemptText(e.target.value)}
                                          onKeyDown={(e) => e.key === "Enter" && recordAttempt(p)}
                                        />
                                        <div className="flex gap-1.5">
                                          <Button size="xs" onClick={() => recordAttempt(p)}>
                                            <Send className="size-3" />
                                            سجّل
                                          </Button>
                                          <Button
                                            size="xs"
                                            variant="ghost"
                                            onClick={() => {
                                              setAttemptFor(null);
                                              setAttemptText("");
                                            }}
                                          >
                                            إلغاء
                                          </Button>
                                        </div>
                                      </div>
                                    ) : (
                                      <Button
                                        size="xs"
                                        variant="outline"
                                        className="gap-1"
                                        onClick={() => setAttemptFor(p.id)}
                                      >
                                        <Target className="size-3" />
                                        سجّل محاولة
                                      </Button>
                                    )}
                                  </>
                                )}
                                {status === "active" && (
                                  <Button
                                    size="xs"
                                    variant="outline"
                                    onClick={() => actions.updateProblem(p.id, { status: "solving" })}
                                  >
                                    <ArrowLeft className="size-3 rtl:-scale-x-100" />
                                    بدأت أعالجها
                                  </Button>
                                )}
                                {status === "solving" && (
                                  <>
                                    <Button
                                      size="xs"
                                      className="gap-1 font-bold text-white bg-emerald-500/90 hover:bg-emerald-500"
                                      onClick={() => openSolve(p)}
                                    >
                                      <CheckCircle2 className="size-3" />
                                      حليتها
                                    </Button>
                                    <Button
                                      size="xs"
                                      variant="ghost"
                                      onClick={() => actions.updateProblem(p.id, { status: "active" })}
                                    >
                                      <RotateCcw className="size-3" />
                                    </Button>
                                  </>
                                )}
                                {status === "solved" && (
                                  <>
                                    <Button
                                      size="xs"
                                      variant="outline"
                                      className="gap-1 text-violet-300"
                                      onClick={() => setExtractTarget(p)}
                                    >
                                      <Sparkles className="size-3" />
                                      استخرج مهارة
                                    </Button>
                                    <Button
                                      size="xs"
                                      variant="outline"
                                      className="gap-1 text-cyan-300"
                                      onClick={() => convertToContent(p)}
                                    >
                                      <FileText className="size-3" />
                                      حوّلها لمحتوى
                                    </Button>
                                    <Button
                                      size="xs"
                                      variant="ghost"
                                      onClick={() => setReviveTarget(p)}
                                    >
                                      <RotateCcw className="size-3" />
                                    </Button>
                                  </>
                                )}
                              </div>
                            </GlassCard>
                          </DraggableCard>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </ColumnDrop>
                </div>
              );
            })}
          </div>
          <DragOverlay dropAnimation={null}>
            {activeDrag && (
              <GlassCard className="border-violet-400/40 p-4 opacity-90">
                <div className="text-sm font-black">{activeDrag.title}</div>
                <div className="text-xs text-zinc-500">{activeDrag.area}</div>
              </GlassCard>
            )}
          </DragOverlay>
        </DndContext>
      )}

      {patterns.length > 0 && (
        <GlassCard>
          <div className="text-sm font-black mb-3">أنماط لازم تتأملها</div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {patterns.map((pattern) => (
              <div key={pattern.area} className="rounded-xl border border-white/8 bg-white/[0.02] p-4">
                <div className="text-sm font-black">{pattern.area}</div>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                  {pattern.solvedCount} مشاكل محلولة في المجال ده — ده ممكن يبقى محور رسالتك.
                </p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {pattern.problemIds
                    .map((pid) => state.problems.find((p) => p.id === pid)?.title)
                    .filter(Boolean)
                    .slice(0, 3)
                    .map((t) => (
                      <Badge key={t} variant="outline" className="bg-white/[0.02] text-[0.62rem]">
                        {t}
                      </Badge>
                    ))}
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* Add / edit dialog — step-by-step wizard */}
      <Dialog open={mode !== null} onOpenChange={(o) => !o && setMode(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">
              {mode?.kind === "new" ? "سجّل مشكلة — شغّل الرسالة" : "عدّل المشكلة"}
            </DialogTitle>
            <DialogDescription>
              {mode?.kind === "new" && (
                <div className="mt-2 flex gap-1.5">
                  {stepsNew.map((s, i) => (
                    <span
                      key={s}
                      className={cn(
                        "h-1 flex-1 rounded-full transition",
                        i <= step ? "bg-brain-gradient" : "bg-white/10"
                      )}
                    />
                  ))}
                </div>
              )}
            </DialogDescription>
          </DialogHeader>

          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              className="flex flex-col gap-3"
            >
              {step === 0 && (
                <>
                  <div>
                    <Label className="text-xs text-zinc-500">
                      الخطوة {step + 1}/{stepsNew.length} — إيه المشكلة بإيجاز؟
                    </Label>
                    <Input
                      autoFocus
                      placeholder="مثلاً: بتشتت بين كذا شغف وبلاقيش نفسي"
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label className="text-xs text-zinc-500">التصنيف/المجال</Label>
                    <Input
                      placeholder="مثلاً: الهوية المهنية"
                      value={form.area}
                      onChange={(e) => setForm({ ...form, area: e.target.value })}
                    />
                  </div>
                  {duplicate && (
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2.5">
                      <div className="flex items-center gap-2 text-xs">
                        <GitMerge className="size-4 shrink-0 text-amber-300" />
                        <span>
                          ددت موجودة:{" "}
                          <span className="font-bold text-amber-200">{duplicate.title}</span>
                        </span>
                      </div>
                      <Button
                        size="xs"
                        onClick={mergeDuplicateInto}
                        className="gap-1 bg-brain-gradient font-bold text-white hover:opacity-90"
                      >
                        <GitMerge className="size-3" />
                        دمج معاها
                      </Button>
                    </div>
                  )}
                </>
              )}
              {step === 1 && (
                <div>
                  <Label className="text-xs text-zinc-500">
                    الخطوة {step + 1}/{stepsNew.length} — ليه بتوجعك؟ (القصة الشخصية)
                  </Label>
                  <Textarea
                    autoFocus
                    rows={4}
                    placeholder="إيه اللي بيخليها مهمة عندك؟ متقلقش من الصراحة — دي خامة رسالتك."
                    value={form.story}
                    onChange={(e) => setForm({ ...form, story: e.target.value })}
                  />
                </div>
              )}
              {step === 2 && (
                <div>
                  <Label className="text-xs text-zinc-500">
                    الخطوة {step + 1}/{stepsNew.length} — إيه اللي جربته قبل كده؟ (دي «محاولة أولى»)
                  </Label>
                  <Textarea
                    autoFocus
                    rows={3}
                    placeholder="أفكارك أو محاولاتك اللي فشلت أو نجحت"
                    value={form.approach}
                    onChange={(e) => setForm({ ...form, approach: e.target.value })}
                  />
                </div>
              )}
              {step === 3 && (
                <div className="flex flex-col gap-2 text-sm">
                  <Label className="text-xs text-zinc-500">المراجعة النهائية</Label>
                  <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3">
                    <div className="text-base font-black">{form.title || "بدون عنوان"}</div>
                    <Badge variant="outline" className="mt-1 text-[0.65rem]">
                      {form.area || "عام"}
                    </Badge>
                    {form.story && <p className="mt-2 text-xs leading-relaxed text-zinc-400">{form.story}</p>}
                    {form.approach && (
                      <p className="mt-2 text-xs leading-relaxed text-zinc-500">
                        <span className="font-bold text-amber-300">محاولة أولى: </span>
                        {form.approach}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          <DialogFooter className="flex-row-reverse sm:justify-between">
            <div className="flex gap-2">
              {step > 0 && (
                <Button variant="outline" size="sm" onClick={() => setStep((s) => s - 1)}>
                  <ArrowRight className="size-3.5 rtl:-scale-x-100" />
                  رجوع
                </Button>
              )}
              {step < stepsNew.length - 1 ? (
                <Button
                  size="sm"
                  className="gap-1 bg-brain-gradient font-bold text-white hover:opacity-90"
                  disabled={step === 0 && !form.title.trim()}
                  onClick={() => setStep((s) => s + 1)}
                >
                  التالي
                  <ArrowLeft className="size-3.5 rtl:-scale-x-100" />
                </Button>
              ) : (
                <GradientButton size="sm" onClick={saveForm} disabled={!form.title.trim()}>
                  {mode?.kind === "edit" ? "حفظ" : "إضافة المشكلة"}
                </GradientButton>
              )}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Solve dialog */}
      <Dialog open={solveTarget !== null} onOpenChange={(o) => !o && setSolveTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">احتفل 🎉 — إيه اللي اتعلمته؟</DialogTitle>
            <DialogDescription>
              أهم خانة: الدرس. ده هيبقى محتوى ونواة لمصلحة حد تاني.
            </DialogDescription>
          </DialogHeader>
          {solveTarget && (
            <div className="flex flex-col gap-3">
              <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/10 p-3 text-sm font-bold text-emerald-200">
                {solveTarget.title}
              </div>
              <div>
                <Label className="text-xs text-zinc-500">الدرس (اللي اتعلمته من التجربة)</Label>
                <div className="rounded-lg border border-white/10 bg-white/[0.02] p-2">
                  <TagInput value={sLessons} onChange={setSLessons} placeholder="اكتب درس واضغط Enter" />
                </div>
              </div>
              <div>
                <Label className="text-xs text-zinc-500">إيه اللي اشتغل؟ (المنهج)</Label>
                <Textarea
                  rows={2}
                  value={sApproach}
                  onChange={(e) => setSApproach(e.target.value)}
                  placeholder="الخطوات اللي نفّذتها"
                />
              </div>
              <div>
                <Label className="text-xs text-zinc-500">موارد/أدوات ساعدتك (سطر لكل واحد)</Label>
                <Textarea
                  rows={2}
                  value={sResources}
                  onChange={(e) => setSResources(e.target.value)}
                  placeholder="كتاب / دورة / أداة"
                />
              </div>
              <div>
                <Label className="text-xs text-zinc-500">مهارات اتعلمتها من المشكلة دي</Label>
                {state.skills.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {state.skills.map((skill) => (
                      <label
                        key={skill.id}
                        className={cn(
                          "flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition",
                          sSelectedSkills.includes(skill.id)
                            ? "border-violet-400/50 bg-violet-500/15 text-white"
                            : "border-white/10 text-zinc-400"
                        )}
                      >
                        <input
                          type="checkbox"
                          className="size-3.5 accent-violet-500"
                          checked={sSelectedSkills.includes(skill.id)}
                          onChange={() =>
                            setSSelectedSkills((prev) =>
                              prev.includes(skill.id)
                                ? prev.filter((x) => x !== skill.id)
                                : [...prev, skill.id]
                            )
                          }
                        />
                        {skill.name}
                      </label>
                    ))}
                  </div>
                )}
                <Input
                  className="mt-2"
                  placeholder="أو أضف مهارة جديدة هنا"
                  value={sNewSkill}
                  onChange={(e) => setSNewSkill(e.target.value)}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <GradientButton onClick={confirmSolve}>سجّل الحل والدرس 💎</GradientButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Extract skill */}
      <ConfirmDialog
        open={extractTarget !== null}
        onOpenChange={(o) => !o && setExtractTarget(null)}
        title={extractTarget ? `استخرج مهارة من «${extractTarget.title}»` : ""}
        description="هنحول أول درس في المشكلة دي لمهارة في «المهارات المستدامة»، ونربطها بالمشكلة مباشرة."
        confirmLabel="استخرج المهارة"
        onConfirm={confirmExtractSkill}
      />

      {/* Revive a solved problem (detach warning) */}
      <ConfirmDialog
        open={reviveTarget !== null}
        onOpenChange={(o) => !o && setReviveTarget(null)}
        title="تبعده عن «محلولة»؟"
        description={
          reviveTarget
            ? `«${reviveTarget.title}» هتترجع بتتحل، وهتتجرد من حالة المحلولة والحل المرتبط بيها. لو حليتها فعلاً، الأفضل تسيبها محلولة وتسجّل الدرس.`
            : ""
        }
        confirmLabel="ارجّعها للعمل"
        tone="destructive"
        onConfirm={() => {
          if (reviveTarget) actions.reactivateProblem(reviveTarget.id);
        }}
      />

      {/* Delete */}
      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="احذف المشكلة دي؟"
        description={
          deleteTarget
            ? `«${deleteTarget.title}» هتتمسح مع حلولها وارتباطاتها. لو حليتها، الدرس محفوظ في تاريخك مهارات.`
            : ""
        }
        confirmLabel="احذف نهائيًا"
        tone="destructive"
        onConfirm={() => {
          if (deleteTarget) actions.deleteProblem(deleteTarget.id);
        }}
      />
    </div>
  );
}
