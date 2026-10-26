"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Puzzle,
  Plus,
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
  Play,
  Trophy,
  AlertTriangle,
  FolderOpen,
  Loader2,
  X,
} from "lucide-react";
import { AiVaultDialog } from "@/components/ai-vault-dialog";
import { useBrain } from "@/components/store";
import { problemPatterns } from "@/lib/derive";
import { Problem, ProblemPriority } from "@/lib/types";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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

export const PRIORITIES = [
  {
    id: "high" as const,
    label: "ضرورة قصوى",
    shortLabel: "قصوى",
    icon: "🔴",
    badgeClass: "border-rose-500/40 bg-rose-500/15 text-rose-300 shadow-[0_0_12px_rgba(244,63,94,0.15)]",
    activeClass: "border-rose-500 bg-rose-500/20 text-rose-200 ring-2 ring-rose-500/40",
    dotClass: "bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.6)]",
    desc: "أولوية قصوى ومحتاجة حل فوري",
    order: 3,
  },
  {
    id: "medium" as const,
    label: "متوسطة",
    shortLabel: "متوسطة",
    icon: "🟡",
    badgeClass: "border-amber-500/40 bg-amber-500/15 text-amber-300",
    activeClass: "border-amber-500 bg-amber-500/20 text-amber-200 ring-2 ring-amber-500/40",
    dotClass: "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.5)]",
    desc: "مهمة لكن مش طارئة",
    order: 2,
  },
  {
    id: "low" as const,
    label: "ضعيفة",
    shortLabel: "ضعيفة",
    icon: "⚪",
    badgeClass: "border-zinc-500/30 bg-zinc-500/10 text-zinc-400",
    activeClass: "border-zinc-400 bg-zinc-500/20 text-zinc-200 ring-2 ring-zinc-400/40",
    dotClass: "bg-zinc-400",
    desc: "تأثيرها محدود أو مؤجلة",
    order: 1,
  },
] as const;

export function getPriorityMeta(priority?: ProblemPriority) {
  return PRIORITIES.find((p) => p.id === (priority || "medium")) ?? PRIORITIES[1];
}

type ProblemForm = {
  title: string;
  area: string;
  story: string;
  approach: string;
  priority: ProblemPriority;
};

export default function ProblemsPage() {
  const { state, actions } = useBrain();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [areaFilter, setAreaFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState<"all" | ProblemPriority>("all");
  const [mode, setMode] = useState<{ kind: "new" } | { kind: "edit"; id: string } | null>(null);
  const [form, setForm] = useState<ProblemForm>({
    title: "",
    area: "",
    story: "",
    approach: "",
    priority: "high",
  });
  const [solveTarget, setSolveTarget] = useState<Problem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Problem | null>(null);
  const [extractTarget, setExtractTarget] = useState<Problem | null>(null);
  const [reviveTarget, setReviveTarget] = useState<Problem | null>(null);
  const [attemptFor, setAttemptFor] = useState<string | null>(null);
  const [attemptText, setAttemptText] = useState("");
  const [pickOpen, setPickOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);

  const [aiGenerateOpen, setAiGenerateOpen] = useState(false);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiFocusArea, setAiFocusArea] = useState("");
  const [vaultOpen, setVaultOpen] = useState(false);
  const [generatedAiProblems, setGeneratedAiProblems] = useState<any[]>([]);

  const vaultProblemsCount = (state.aiVault || []).filter((i) => i.kind === "problem").length;

  const handleGenerateAiProblems = async () => {
    setAiGenerating(true);
    try {
      const res = await fetch("/api/ai/problems-ideate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ state, focusArea: aiFocusArea }),
      });
      const data = await res.json();
      const list = data.problems || [];
      setGeneratedAiProblems(list);
      if (list.length > 0) {
        actions.addAiVaultItems(
          list.map((p: any) => ({
            title: p.title,
            description: p.story,
            kind: "problem",
            source: "مستخرج مشاكل الذكاء",
            tags: [p.area, p.priority],
          }))
        );
      }
    } catch (e) {
      /* ignore */
    } finally {
      setAiGenerating(false);
    }
  };

  const handleAddAiProblemToBank = (p: any) => {
    actions.addProblem({
      title: p.title,
      personalStory: p.story || "",
      area: p.area || "عام",
      priority: p.priority || "high",
    });
    setGeneratedAiProblems((prev) => prev.filter((item) => item.title !== p.title));
    celebrate("solve");
  };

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
  const areaCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of state.problems) {
      if (p.area) {
        counts[p.area] = (counts[p.area] || 0) + 1;
      }
    }
    return counts;
  }, [state.problems]);

  const hasActiveFilter = query.trim().length > 0 || areaFilter !== "all" || priorityFilter !== "all";
  const clearFilters = () => {
    setQuery("");
    setAreaFilter("all");
    setPriorityFilter("all");
  };


  const priorityOrder: Record<ProblemPriority, number> = {
    high: 3,
    medium: 2,
    low: 1,
  };
  const getPriorityVal = (p: Problem) => priorityOrder[p.priority || "medium"];

  const priorityCounts = useMemo(() => {
    const counts: Record<ProblemPriority, number> = { high: 0, medium: 0, low: 0 };
    for (const p of state.problems) {
      const pr = p.priority || "medium";
      counts[pr] = (counts[pr] || 0) + 1;
    }
    return counts;
  }, [state.problems]);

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
    if (priorityFilter !== "all") list = list.filter((p) => (p.priority || "medium") === priorityFilter);
    return [...list].sort((a, b) => getPriorityVal(b) - getPriorityVal(a));
  }, [state.problems, query, areaFilter, priorityFilter]);

  const solving = useMemo(
    () => filtered.filter((p) => p.status === "solving"),
    [filtered]
  );
  const backlog = useMemo(
    () =>
      state.problems
        .filter((p) => p.status === "active")
        .sort((a, b) => getPriorityVal(b) - getPriorityVal(a)),
    [state.problems]
  );
  const archive = useMemo(
    () =>
      state.problems
        .filter((p) => p.status === "solved")
        .sort((a, b) => (b.solvedAt ?? "").localeCompare(a.solvedAt ?? "")),
    [state.problems]
  );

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

  const openNew = () => {
    setForm({ title: "", area: "", story: "", approach: "", priority: "high" });
    setMode({ kind: "new" });
  };

  const openEdit = (p: Problem) => {
    setForm({
      title: p.title,
      area: p.area,
      story: p.personalStory,
      approach: state.solutions.find((s) => s.id === p.solutionId)?.approach ?? "",
      priority: p.priority || "medium",
    });
    setMode({ kind: "edit", id: p.id });
  };

  const cyclePriority = (p: Problem, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const order: ProblemPriority[] = ["high", "medium", "low"];
    const current = p.priority || "medium";
    const nextIdx = (order.indexOf(current) + 1) % order.length;
    const nextPriority = order[nextIdx];
    actions.updateProblem(p.id, { priority: nextPriority });
    celebrate("message");
  };

  const saveForm = () => {
    if (!mode) return;
    if (mode.kind === "edit") {
      actions.updateProblem(mode.id, {
        title: form.title.trim(),
        area: form.area.trim() || "عام",
        personalStory: form.story,
        priority: form.priority,
      });
    } else {
      const newId = actions.addProblem({
        title: form.title.trim(),
        area: form.area.trim() || "عام",
        personalStory: form.story,
        priority: form.priority,
      });
      if (newId && form.approach.trim()) {
        actions.addProblemAttempt(newId, `محاولتي الأولى: ${form.approach.trim()}`);
      }
    }
    setMode(null);
    celebrate("message");
  };

  const mergeDuplicateInto = () => {
    if (!mode || !duplicate) return;
    const newId = actions.addProblem({
      title: form.title.trim(),
      area: form.area.trim() || "عام",
      personalStory: form.story,
      priority: form.priority,
    });
    if (newId) actions.mergeProblems(duplicate.id, newId);
    setMode(null);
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

  const startFocusing = (p: Problem) => {
    actions.updateProblem(p.id, { status: "solving" });
    setPickOpen(false);
  };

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

      <div className="flex flex-wrap items-center gap-2">
        <GradientButton onClick={() => setPickOpen(true)} className="gap-1.5">
          <Plus className="size-4" />
          اختر مشكلة للتركيز
          {backlog.length > 0 && (
            <span className="font-feature-latin rounded-full bg-white/25 px-1.5 text-xs tabular-nums">
              {backlog.length}
            </span>
          )}
        </GradientButton>

        <Button
          variant="outline"
          className="gap-1.5 border-emerald-500/30 bg-emerald-500/10 font-bold text-emerald-300 hover:bg-emerald-500/20"
          onClick={() => {
            setAiGenerateOpen(true);
            if (generatedAiProblems.length === 0) handleGenerateAiProblems();
          }}
        >
          <Sparkles className="size-4 text-emerald-400" />
          استخراج مشاكل بالذكاء
        </Button>

        <Button
          variant="outline"
          className="gap-1.5 border-white/10 bg-white/[0.03] font-bold text-zinc-300 hover:bg-white/[0.08]"
          onClick={() => setVaultOpen(true)}
        >
          <FolderOpen className="size-4 text-fuchsia-400" />
          سجل التوليدات السابقة
          {vaultProblemsCount > 0 && (
            <span className="font-feature-latin rounded-full bg-white/10 px-1.5 text-xs tabular-nums text-zinc-300">
              {vaultProblemsCount}
            </span>
          )}
        </Button>

        <Button
          variant="outline"
          className="gap-1.5 border-white/10 bg-white/[0.03] font-bold"
          onClick={() => setArchiveOpen(true)}
        >
          <Trophy className="size-4 text-amber-300" />
          سجل المشاكل المحلولة
          {archive.length > 0 && (
            <span className="font-feature-latin rounded-full bg-white/10 px-1.5 text-xs tabular-nums text-zinc-300">
              {archive.length}
            </span>
          )}
        </Button>
      </div>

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

      {(state.problems.length > 0 || query || areaFilter !== "all" || priorityFilter !== "all") && (
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          {/* Search Input */}
          <div className="relative flex-1">
            <span className="absolute inset-y-0 right-3 grid place-items-center text-zinc-500 pointer-events-none">
              <SearchIcon />
            </span>
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="دوّر في المشاكل أو المجالات..."
              className="pr-10 bg-black/20 border-white/10 placeholder:text-zinc-500"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            {/* Area Filter Dropdown */}
            <Select value={areaFilter} onValueChange={(v) => setAreaFilter(v ?? "all")}>
              <SelectTrigger className="h-9 min-w-[150px] sm:w-[185px] bg-black/30 border-white/10 text-xs text-zinc-200">
                <SelectValue placeholder="المجال" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  📁 كل المجالات ({state.problems.length})
                </SelectItem>
                {areas.map((a) => (
                  <SelectItem key={a} value={a}>
                    {a} ({areaCounts[a] || 0})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Priority Filter Dropdown */}
            <Select value={priorityFilter} onValueChange={(v) => setPriorityFilter((v as any) ?? "all")}>
              <SelectTrigger className="h-9 min-w-[130px] sm:w-[160px] bg-black/30 border-white/10 text-xs text-zinc-200">
                <SelectValue placeholder="الأولوية" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  🎯 كل الأولويات ({state.problems.length})
                </SelectItem>
                {PRIORITIES.map((pr) => (
                  <SelectItem key={pr.id} value={pr.id}>
                    <span className="flex items-center gap-1.5">
                      <span>{pr.icon}</span>
                      <span>{pr.label}</span>
                      <span className="text-zinc-500 font-mono text-[0.7rem]">({priorityCounts[pr.id] || 0})</span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Clear Filters Button */}
            {hasActiveFilter && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="h-9 px-2.5 text-xs text-zinc-400 hover:text-white hover:bg-white/5 gap-1 shrink-0"
                title="إعادة تعيين الفلاتر"
              >
                <X className="size-3.5" />
                <span className="hidden sm:inline">مسح الفلتر</span>
              </Button>
            )}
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
      ) : solving.length === 0 && (query.trim() || areaFilter !== "all" || priorityFilter !== "all") ? (
        <div className="rounded-2xl border border-dashed border-white/10 p-8 text-center text-sm text-zinc-500">
          مفيش نتيجة مطابقة للفلتر ده وسط المشاكل اللي تحت التركيز.
        </div>
      ) : solving.length === 0 ? (
        <EmptyState
          icon={<Target className="size-7" />}
          title="مفيش حاجة تحت التركيز دلوقتي"
          description="التركيز على مشكلة واحدة في كل مرة هو اللي بيخلّيك تخلّصها. اختار واحدة من قايمتك وابدأ."
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              {backlog.length > 0 && (
                <GradientButton onClick={() => setPickOpen(true)} className="gap-1.5">
                  <Plus className="size-4" />
                  اختر مشكلة للتركيز
                </GradientButton>
              )}
              <Button variant="outline" onClick={openNew} className="gap-1.5">
                <Plus className="size-4" />
                مشكلة جديدة
              </Button>
            </div>
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2 px-1">
            <span className="size-2.5 rounded-full bg-amber-400" />
            <span className="text-sm font-black">تحت التركيز</span>
            <span className="font-feature-latin text-xs tabular-nums text-zinc-500">
              {solving.length}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            <AnimatePresence>
              {solving.map((p) => (
                <motion.div
                  key={p.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                >
                  <GlassCard hover className="flex h-full flex-col gap-2.5 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <button onClick={() => openEdit(p)} className="text-right w-full block">
                          <div className="text-sm font-bold leading-snug hover:text-violet-200">
                            {p.title}
                          </div>
                        </button>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <Badge variant="outline" className="bg-white/[0.02] text-[0.65rem]">
                            {p.area}
                          </Badge>
                          <button
                            type="button"
                            onClick={(e) => cyclePriority(p, e)}
                            title="اضغط لتغيير الأولوية (قصوى / متوسطة / ضعيفة)"
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[0.65rem] font-bold transition hover:scale-105 active:scale-95 cursor-pointer",
                              getPriorityMeta(p.priority).badgeClass
                            )}
                          >
                            <span className={cn("size-1.5 rounded-full", getPriorityMeta(p.priority).dotClass)} />
                            <span>{getPriorityMeta(p.priority).label}</span>
                          </button>
                        </div>
                      </div>
                      <button
                        onClick={() => setDeleteTarget(p)}
                        aria-label="حذف"
                        className="text-zinc-600 transition hover:text-rose-400 shrink-0"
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
                    <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
                      <Button
                        size="xs"
                        className="gap-1 font-bold text-white bg-emerald-500/90 hover:bg-emerald-500"
                        onClick={() => openSolve(p)}
                      >
                        <CheckCircle2 className="size-3" />
                        حليتها
                      </Button>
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
                      <Button
                        size="xs"
                        variant="ghost"
                        title="رجّعها للقايمة"
                        onClick={() => actions.updateProblem(p.id, { status: "active" })}
                      >
                        <RotateCcw className="size-3" />
                      </Button>
                    </div>
                  </GlassCard>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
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

      {/* Focus picker — backlog lives here, out of the main view */}
      <Dialog open={pickOpen} onOpenChange={setPickOpen}>
        <DialogContent className="max-h-[calc(100dvh-3rem)] max-w-lg overflow-hidden border border-white/10 bg-[#0d0d12] shadow-[0_0_60px_rgba(0,0,0,0.6)]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-bold">
              <span className="grid size-8 place-items-center rounded-lg bg-violet-500/15 text-violet-300">
                <Target className="size-4" />
              </span>
              اختر مشكلة للتركيز
            </DialogTitle>
            <DialogDescription>
              دوس على أي مشكلة هنا وهتنتقل فورًا لحالة «بتتحل» — ركّز في واحدة في كل مرة.
            </DialogDescription>
          </DialogHeader>
          <div className="thin-scrollbar flex max-h-[55vh] min-h-0 flex-col gap-2 overflow-y-auto pe-1.5">
            {backlog.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/10 p-6 text-center text-sm text-zinc-500">
                مفيش مشاكل في القائمة — كلهم يا محلولة يا تحت التركيز. سجّل واحدة جديدة لما تواجهها.
              </div>
            ) : (
              backlog.map((p) => (
                <button
                  key={p.id}
                  onClick={() => startFocusing(p)}
                  className="group flex w-full items-start gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-3 text-right transition hover:border-violet-400/40 hover:bg-violet-500/10"
                >
                  <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-white/[0.04] text-zinc-400 transition group-hover:bg-violet-500/20 group-hover:text-violet-200">
                    <Play className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold leading-snug">
                      {p.title}
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline" className="bg-white/[0.02] text-[0.65rem]">
                        {p.area}
                      </Badge>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[0.62rem] font-bold",
                          getPriorityMeta(p.priority).badgeClass
                        )}
                      >
                        <span className={cn("size-1.5 rounded-full", getPriorityMeta(p.priority).dotClass)} />
                        <span>{getPriorityMeta(p.priority).label}</span>
                      </span>
                      {(p.attempts?.length ?? 0) > 0 && (
                        <span className="text-[0.65rem] text-amber-300">
                          🧪 {p.attempts?.length}
                        </span>
                      )}
                    </span>
                    {p.personalStory && (
                      <span className="mt-1 line-clamp-1 block text-xs text-zinc-500">
                        {p.personalStory}
                      </span>
                    )}
                  </span>
                  <span className="mt-1 shrink-0 rounded-lg border border-violet-400/30 bg-violet-500/15 px-2 py-1 text-[0.65rem] font-bold text-violet-200 opacity-0 transition group-hover:opacity-100">
                    ابدأ التركيز
                  </span>
                </button>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Solved archive — history lives here, out of the main view */}
      <Dialog open={archiveOpen} onOpenChange={setArchiveOpen}>
        <DialogContent className="max-h-[calc(100dvh-3rem)] max-w-lg overflow-hidden border border-white/10 bg-[#0d0d12] shadow-[0_0_60px_rgba(0,0,0,0.6)]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-bold">
              <span className="grid size-8 place-items-center rounded-lg bg-amber-500/15 text-amber-300">
                <Trophy className="size-4" />
              </span>
              سجل المشاكل المحلولة
              <span className="font-feature-latin text-xs tabular-nums text-zinc-500">
                {archive.length}
              </span>
            </DialogTitle>
            <DialogDescription>
              دليل حقيقي على إنك بتقدر تحل — كل درس هنا ممكن يبقى محتوى أو مهارة.
            </DialogDescription>
          </DialogHeader>
          <div className="thin-scrollbar flex max-h-[55vh] min-h-0 flex-col gap-2 overflow-y-auto pe-1.5">
            {archive.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/10 p-6 text-center text-sm text-zinc-500">
                لسه مفيش مشاكل محلولة — حِل أول واحدة وهتلاقيها هنا بتاريخها ودروسها.
              </div>
            ) : (
              archive.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-white/10 bg-white/[0.02] p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold leading-snug">{p.title}</div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <Badge variant="outline" className="bg-white/[0.02] text-[0.65rem]">
                          {p.area}
                        </Badge>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[0.62rem] font-bold",
                            getPriorityMeta(p.priority).badgeClass
                          )}
                        >
                          <span className={cn("size-1.5 rounded-full", getPriorityMeta(p.priority).dotClass)} />
                          <span>{getPriorityMeta(p.priority).label}</span>
                        </span>
                        {p.solvedAt && (
                          <span className="font-feature-latin text-[0.65rem] text-zinc-500">
                            اتحلت {fmtDate(p.solvedAt)}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        size="xs"
                        variant="outline"
                        className="gap-1 text-violet-300"
                        onClick={() => setExtractTarget(p)}
                        title="استخرج مهارة"
                      >
                        <Sparkles className="size-3" />
                        مهارة
                      </Button>
                      <Button
                        size="xs"
                        variant="outline"
                        className="gap-1 text-cyan-300"
                        onClick={() => convertToContent(p)}
                        title="حوّلها لمحتوى"
                      >
                        <FileText className="size-3" />
                        محتوى
                      </Button>
                    </div>
                  </div>
                  {p.lessons.length > 0 && (
                    <ul className="mt-2 flex flex-col gap-1">
                      {p.lessons.map((lesson, i) => (
                        <li
                          key={i}
                          className="flex gap-1.5 text-xs leading-relaxed text-zinc-400"
                        >
                          <span className="shrink-0">💎</span>
                          <span>{lesson}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="mt-2 flex items-center justify-end gap-1.5">
                    <Button
                      size="xs"
                      variant="ghost"
                      className="gap-1 text-zinc-400"
                      onClick={() => setReviveTarget(p)}
                      title="رجّعها للتركيز"
                    >
                      <RotateCcw className="size-3" />
                      رجّعها للعمل
                    </Button>
                    <Button
                      size="xs"
                      variant="ghost"
                      className="text-zinc-600 hover:text-rose-400"
                      onClick={() => setDeleteTarget(p)}
                      title="حذف"
                    >
                      <Trash2 className="size-3" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Add / edit dialog — full view, everything in one scrollable window */}
      <Dialog open={mode !== null} onOpenChange={(o) => !o && setMode(null)}>
        <DialogContent className="max-w-md max-h-[calc(100dvh-3rem)] overflow-hidden">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">
              {mode?.kind === "new" ? "سجّل مشكلة — شغّل الرسالة" : "عدّل المشكلة"}
            </DialogTitle>
            <DialogDescription>
              كل التفاصيل في نافذة واحدة — لو المحتوى أطول من الشاشة اسحب العجلة.
            </DialogDescription>
          </DialogHeader>

          <div className="flex min-h-0 max-h-[45vh] flex-col gap-3 overflow-y-auto thin-scrollbar pe-1.5">
            <div>
              <Label className="text-xs text-zinc-500">إيه المشكلة بإيجاز؟</Label>
              <Input
                autoFocus
                placeholder="مثلاً: بتشتت بين كذا شغف وبلاقيش نفسي"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <Label className="text-xs font-bold text-zinc-300">أولوية المشكلة</Label>
                <span className="text-[0.68rem] text-zinc-500">
                  {getPriorityMeta(form.priority).desc}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {PRIORITIES.map((pr) => {
                  const isSelected = form.priority === pr.id;
                  return (
                    <button
                      key={pr.id}
                      type="button"
                      onClick={() => setForm({ ...form, priority: pr.id })}
                      className={cn(
                        "flex items-center justify-center gap-1.5 rounded-xl border p-2.5 transition text-xs font-bold cursor-pointer",
                        isSelected
                          ? pr.activeClass
                          : "border-white/10 bg-white/[0.02] text-zinc-400 hover:border-white/20 hover:bg-white/[0.05]"
                      )}
                    >
                      <span>{pr.icon}</span>
                      <span>{pr.label}</span>
                    </button>
                  );
                })}
              </div>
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
                    ددت موجودة: <span className="font-bold text-amber-200">{duplicate.title}</span>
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

            <div>
              <Label className="text-xs text-zinc-500">ليه بتوجعك؟ (القصة الشخصية)</Label>
              <Textarea
                rows={4}
                placeholder="إيه اللي بيخليها مهمة عندك؟ متقلقش من الصراحة — دي خامة رسالتك."
                value={form.story}
                onChange={(e) => setForm({ ...form, story: e.target.value })}
              />
            </div>

            <div>
              <Label className="text-xs text-zinc-500">
                إيه اللي جربته قبل كده؟ (دي «محاولة أولى»)
              </Label>
              <Textarea
                rows={3}
                placeholder="أفكارك أو محاولاتك اللي فشلت أو نجحت"
                value={form.approach}
                onChange={(e) => setForm({ ...form, approach: e.target.value })}
              />
            </div>

            <div className="flex flex-col gap-2 text-sm">
              <Label className="text-xs text-zinc-500">المراجعة النهائية</Label>
              <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3">
                <div className="text-base font-black">{form.title || "بدون عنوان"}</div>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <Badge variant="outline" className="text-[0.65rem]">
                    {form.area || "عام"}
                  </Badge>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[0.62rem] font-bold",
                      getPriorityMeta(form.priority).badgeClass
                    )}
                  >
                    <span className={cn("size-1.5 rounded-full", getPriorityMeta(form.priority).dotClass)} />
                    <span>{getPriorityMeta(form.priority).label}</span>
                  </span>
                </div>
                {form.story && (
                  <p className="mt-2 text-xs leading-relaxed text-zinc-400">{form.story}</p>
                )}
                {form.approach && (
                  <p className="mt-2 text-xs leading-relaxed text-zinc-500">
                    <span className="font-bold text-amber-300">محاولة أولى: </span>
                    {form.approach}
                  </p>
                )}
              </div>
            </div>
          </div>

          <DialogFooter className="flex-row-reverse sm:justify-between">
            <Button variant="outline" size="sm" onClick={() => setMode(null)}>
              إلغاء
            </Button>
            <GradientButton size="sm" onClick={saveForm} disabled={!form.title.trim()}>
              {mode?.kind === "edit" ? "حفظ" : "إضافة المشكلة"}
            </GradientButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Solve dialog */}
      <Dialog open={solveTarget !== null} onOpenChange={(o) => !o && setSolveTarget(null)}>
        <DialogContent className="max-w-md max-h-[calc(100dvh-3rem)] overflow-hidden">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">احتفل 🎉 — إيه اللي اتعلمته؟</DialogTitle>
            <DialogDescription>
              أهم خانة: الدرس. ده هيبقى محتوى ونواة لمصلحة حد تاني.
            </DialogDescription>
          </DialogHeader>
          {solveTarget && (
            <div className="flex min-h-0 max-h-[45vh] flex-col gap-3 overflow-y-auto thin-scrollbar pe-1.5">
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

      {/* AI Problem Generator Dialog */}
      <Dialog open={aiGenerateOpen} onOpenChange={setAiGenerateOpen}>
        <DialogContent className="max-w-xl max-h-[85vh] overflow-hidden flex flex-col p-0 border border-white/10 bg-[#0d0d12] shadow-2xl">
          <DialogHeader className="p-5 border-b border-white/5 pb-4">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl bg-emerald-500/15 text-emerald-400">
                <Sparkles className="size-5" />
              </span>
              <div>
                <DialogTitle className="text-base font-black text-white">
                  استخراج واقتراح مشاكل بالذكاء الاصطناعي 🤖
                </DialogTitle>
                <DialogDescription className="text-xs text-zinc-400">
                  تحليل اهتماماتك ورسالتك لاستخراج مشاكل جوهرية تستحق الحل وصناعة الأثر.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="p-5 space-y-4 border-b border-white/5 bg-white/[0.01]">
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs text-zinc-400">مجال تركيز محدد (اختياري)</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="مثال: البرمجة، الكتابة، التسويف، إدارة الطاقة..."
                  value={aiFocusArea}
                  onChange={(e) => setAiFocusArea(e.target.value)}
                  className="h-9 text-xs border-white/10 bg-white/[0.02]"
                />
                <Button
                  onClick={handleGenerateAiProblems}
                  disabled={aiGenerating}
                  className="gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs"
                >
                  {aiGenerating ? <Loader2 className="size-3.5 animate-spin" /> : <Sparkles className="size-3.5" />}
                  <span>{aiGenerating ? "جاري الاستخراج..." : "توليد مشاكل جديدة"}</span>
                </Button>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-3 thin-scrollbar">
            {aiGenerating ? (
              <div className="py-12 flex flex-col items-center justify-center gap-3 text-xs text-zinc-400">
                <Loader2 className="size-7 text-emerald-400 animate-spin" />
                <span>الذكاء الاصطناعي يحلل شغفك ومساراتك لاستخراج المشاكل...</span>
              </div>
            ) : generatedAiProblems.length === 0 ? (
              <div className="py-8 text-center text-xs text-zinc-500">
                اضغط على زر التوليد بالأعلى لاستخراج 4 مشاكل ذكية مستلهمة من اهتماماتك.
              </div>
            ) : (
              generatedAiProblems.map((p, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-white/5 bg-white/[0.02] p-4 transition hover:border-emerald-500/20 hover:bg-emerald-500/[0.02] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[0.65rem] font-bold text-emerald-300">
                        {p.area || "عام"}
                      </span>
                      <h4 className="text-xs font-bold text-white">{p.title}</h4>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => handleAddAiProblemToBank(p)}
                      className="h-7 text-xs font-bold gap-1 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30"
                    >
                      <Plus className="size-3" />
                      إضافة للبنك
                    </Button>
                  </div>
                  {p.story && (
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      {p.story}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* AI Vault Dialog */}
      <AiVaultDialog
        open={vaultOpen}
        onOpenChange={setVaultOpen}
        defaultKind="problem"
      />
    </div>
  );
}
