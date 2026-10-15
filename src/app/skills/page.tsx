"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  TrendingUp,
  Plus,
  Trash2,
  Pencil,
  Minus,
  Link2,
  Sparkles,
  Combine,
  Lock,
  ChevronDown,
  ChevronUp,
  FolderTree,
  Check,
  Clock,
} from "lucide-react";
import { useBrain } from "@/components/store";
import { Skill, SkillType, SubSkill } from "@/lib/types";
import {
  GlassCard,
  PageHeader,
  EmptyState,
  GradientButton,
  Sparkline,
  celebrate,
} from "@/components/ui-extras";
import { ConfirmDialog } from "@/components/confirm";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const LEVEL_RUBRICS = [
  "مبتدئ",
  "متمرن",
  "قادر يشتغل لوحده",
  "بيعلّم غيرك",
  "مرجع في الخانة",
];

function normalizeSkillName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه");
}

export default function SkillsPage() {
  const { state, actions } = useBrain();
  const [filter, setFilter] = useState<SkillType | "all">("all");
  const [query, setQuery] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [editSkill, setEditSkill] = useState<Skill | null>(null);
  const [deleteSkill, setDeleteSkill] = useState<Skill | null>(null);
  const [lockedHint, setLockedHint] = useState<string | null>(null);

  const [f, setF] = useState<{
    name: string;
    type: SkillType;
    level: number;
    proof: string;
    isUmbrella: boolean;
    subSkills: SubSkill[];
  }>({
    name: "",
    type: "evergreen",
    level: 3,
    proof: "",
    isUmbrella: false,
    subSkills: [],
  });

  const skills = useMemo(() => {
    let list = state.skills;
    if (filter !== "all") list = list.filter((s) => s.type === filter);
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((s) => s.name.toLowerCase().includes(q));
    }
    return [...list].sort((a, b) => b.level - a.level);
  }, [state.skills, filter, query]);

  const skillLinkedProblems = useMemo(
    () => new Set(state.skills.flatMap((s) => s.linkedProblemIds)),
    [state.skills]
  );
  const extractable = useMemo(
    () => state.problems.filter((p) => p.status === "solved" && !skillLinkedProblems.has(p.id)),
    [state.problems, skillLinkedProblems]
  );

  const mergePairs = useMemo(() => {
    const groups = new Map<string, Skill[]>();
    for (const s of state.skills) {
      const key = normalizeSkillName(s.name);
      const list = groups.get(key) ?? [];
      list.push(s);
      groups.set(key, list);
    }
    return [...groups.values()].filter((g) => g.length > 1);
  }, [state.skills]);

  const saveNew = () => {
    if (!f.name.trim()) return;
    actions.addSkill({
      name: f.name.trim(),
      type: f.type,
      level: f.level,
      proof: f.proof.split("\n").map((x) => x.trim()).filter(Boolean),
      isUmbrella: f.isUmbrella,
      subSkills: f.isUmbrella ? f.subSkills : undefined,
    });
    setF({ name: "", type: "evergreen", level: 3, proof: "", isUmbrella: false, subSkills: [] });
    setAddOpen(false);
    celebrate("message");
  };

  const saveEdit = () => {
    if (!editSkill || !f.name.trim()) return;
    actions.updateSkill(editSkill.id, {
      name: f.name.trim(),
      type: f.type,
      level: f.level,
      proof: f.proof.split("\n").map((x) => x.trim()).filter(Boolean),
      isUmbrella: f.isUmbrella,
      subSkills: f.isUmbrella ? f.subSkills : undefined,
    });
    setEditSkill(null);
  };

  const openEdit = (s: Skill) => {
    setF({
      name: s.name,
      type: s.type,
      level: s.level,
      proof: s.proof.join("\n"),
      isUmbrella: !!s.isUmbrella,
      subSkills: s.subSkills ? [...s.subSkills] : [],
    });
    setEditSkill(s);
  };

  const extractFromProblem = (problemId: string, title: string, area: string) => {
    const id = actions.addSkill({
      name: `مهارة من تجربة: ${area || title}`,
      type: "evergreen",
      level: 2,
      proof: [`مستخرجة من حل مشكلة: ${title}`],
    });
    if (id) actions.linkSkillProblem(id, problemId);
    celebrate("solve");
  };

  const canLevelUp = (skill: Skill) =>
    skill.level < 5 &&
    (skill.proof.length > 0 || state.problems.some((p) => skill.linkedProblemIds.includes(p.id) && p.status === "solved"));

  const tryLevelUp = (skill: Skill, delta: 1 | -1) => {
    if (delta === -1) {
      actions.updateSkill(skill.id, { level: Math.max(1, skill.level - 1) });
      return;
    }
    if (canLevelUp(skill)) {
      actions.updateSkill(skill.id, { level: Math.min(5, skill.level + 1) });
      if (skill.level + 1 === 4) celebrate("streak");
    } else {
      setLockedHint(`«${skill.name}»: اربط مشكلة محلولة أو دليل إثبات عشان ترقي للمستوى ${Math.min(5, skill.level + 1)}.`);
      window.setTimeout(() => setLockedHint(null), 3200);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        icon={<TrendingUp className="size-6" />}
        title="المهارات المستدامة (Evergreen Skills)"
        subtitle="المهارات القابلة للتحويل هي أصولك الحقيقية — وبتحل مشكلة = بتقدر ترقي مستواها."
        actions={
          <GradientButton onClick={() => { setF({ name: "", type: "evergreen", level: 3, proof: "", isUmbrella: false, subSkills: [] }); setAddOpen(true); }} className="gap-1.5">
            <Plus className="size-4" />
            مهارة جديدة
          </GradientButton>
        }
      />

      {mergePairs.length > 0 && (
        <GlassCard className="border-amber-400/25">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <Combine className="size-4 text-amber-300" />
              <span className="text-sm font-black text-amber-300">في مهارات شبه بعض — لوحدّها في واحدة فهي أقوى</span>
            </div>
            {mergePairs.map((group) => {
              const keep = [...group].sort((a, b) => b.level - a.level)[0];
              return (
                <div key={keep.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-white/[0.02] px-3 py-2">
                  <span className="text-xs text-zinc-300">«{group[0].name}»</span>
                  <span className="text-[0.62rem] text-zinc-600">× {group.length} نسخ</span>
                  <div className="ms-auto flex gap-1.5">
                    {group.filter((s) => s.id !== keep.id).map((dup) => (
                      <Button
                        key={dup.id}
                        size="sm"
                        variant="outline"
                        className="gap-1 text-[0.65rem]"
                        onClick={() => {
                          actions.mergeSkills(keep.id, dup.id);
                          celebrate("message");
                        }}
                      >
                        <Combine className="size-3" />
                        ادمج «{dup.name}» في «{keep.name}»
                      </Button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </GlassCard>
      )}

      {extractable.length > 0 && (
        <GlassCard className="border-emerald-400/25">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="size-4 text-emerald-300" />
              <span className="text-sm font-black text-emerald-300">
                استخرج مهارة من مشاكل محلولة ({extractable.length})
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {extractable.slice(0, 5).map((p) => (
                <button
                  key={p.id}
                  onClick={() => extractFromProblem(p.id, p.title, p.area)}
                  className="flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/20"
                >
                  <Plus className="size-3" />
                  {p.title}
                </button>
              ))}
              {extractable.length > 5 && (
                <span className="flex items-center text-[0.65rem] text-zinc-500">+{extractable.length - 5} كمان</span>
              )}
            </div>
          </div>
        </GlassCard>
      )}

      {lockedHint && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-2.5 text-xs font-bold text-amber-200">
          <Lock className="size-3.5" />
          {lockedHint}
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1.5">
          {(["all", "evergreen", "technical"] as const).map((t) => (
            <Button key={t} size="sm" variant={filter === t ? "default" : "outline"} onClick={() => setFilter(t)}>
              {t === "all" ? "الكل" : t === "evergreen" ? "مستدامة" : "تقنية"}
            </Button>
          ))}
        </div>
        <Input placeholder="دوّر على مهارة..." value={query} onChange={(e) => setQuery(e.target.value)} className="max-w-56" />
      </div>

      {state.skills.length === 0 ? (
        <EmptyState
          icon={<TrendingUp className="size-7" />}
          title="ابدأ من مشكلة محلولة"
          description="مثال: حليت مشكلة «إدارة وقت المعايدة في المستشفى» → اتعلمت «تنظيم الوقت تحت ضغط». هي دي مهارتك المستدامة الأولى."
          example={{
            label: "مثال: أضف «تنظيم الوقت»",
            text: "دي أول مهارة عامة بتخدم كل اهتماماتك",
          }}
          onLoadExample={() => {
            actions.addSkill({ name: "تنظيم الوقت", type: "evergreen", level: 2, proof: ["خطوة أولى من التطبيق"] });
          }}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {skills.map((skill) => (
            <SkillCard
              key={skill.id}
              skill={skill}
              upEnabled={canLevelUp(skill)}
              rubric={LEVEL_RUBRICS[skill.level - 1] ?? ""}
              onLevelUp={() => tryLevelUp(skill, 1)}
              onLevelDown={() => tryLevelUp(skill, -1)}
              onEdit={() => openEdit(skill)}
              onDelete={() => setDeleteSkill(skill)}
            />
          ))}
        </div>
      )}

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">مهارة جديدة</DialogTitle>
            <DialogDescription>
              مستدامة (بتتراكم وتنفع في كل مكان) أو تقنية (محددة الدومين).
            </DialogDescription>
          </DialogHeader>
          <SkillForm f={f} setF={setF} />
          <DialogFooter>
            <GradientButton onClick={saveNew} disabled={!f.name.trim()} className="gap-1.5">
              <Plus className="size-4" />
              إضافة
            </GradientButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editSkill !== null} onOpenChange={(o) => !o && setEditSkill(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">تعديل المهارة</DialogTitle>
          </DialogHeader>
          <SkillForm f={f} setF={setF} />
          <DialogFooter>
            <GradientButton onClick={saveEdit} disabled={!f.name.trim()}>حفظ</GradientButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteSkill !== null}
        onOpenChange={(o) => !o && setDeleteSkill(null)}
        title="احذف المهارة؟"
        description={deleteSkill ? `«${deleteSkill.name}» هتتمسح من اهتماماتك ومشاكلك الموصولة.` : ""}
        confirmLabel="احذف"
        tone="destructive"
        onConfirm={() => deleteSkill && actions.deleteSkill(deleteSkill.id)}
      />
    </div>
  );
}


function SkillCard({
  skill,
  upEnabled,
  rubric,
  onLevelUp,
  onLevelDown,
  onEdit,
  onDelete,
}: {
  skill: Skill;
  upEnabled: boolean;
  rubric: string;
  onLevelUp: () => void;
  onLevelDown: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { state, actions } = useBrain();
  const [expanded, setExpanded] = useState(true);
  const [newSubName, setNewSubName] = useState("");
  const [newSubStatus, setNewSubStatus] = useState<"active" | "planned">("active");
  const [newSubLevel, setNewSubLevel] = useState(2);
  const [showAddSub, setShowAddSub] = useState(false);

  const problems = state.problems.filter((p) => skill.linkedProblemIds.includes(p.id));

  const activeSubs = useMemo(
    () => (skill.subSkills || []).filter((s) => s.status === "active"),
    [skill.subSkills]
  );
  const plannedSubs = useMemo(
    () => (skill.subSkills || []).filter((s) => s.status === "planned"),
    [skill.subSkills]
  );

  const avgLevel = activeSubs.length > 0
    ? (activeSubs.reduce((acc, c) => acc + c.level, 0) / activeSubs.length).toFixed(1)
    : skill.level;

  const handleAddSub = () => {
    if (!newSubName.trim()) return;
    actions.addSubSkill(skill.id, {
      name: newSubName.trim(),
      status: newSubStatus,
      level: newSubStatus === "active" ? newSubLevel : 1,
    });
    setNewSubName("");
    setShowAddSub(false);
  };

  return (
    <motion.div layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <GlassCard hover className="flex flex-col gap-3 p-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="truncate font-bold text-base text-zinc-100">{skill.name}</span>
              {skill.isUmbrella && (
                <Badge variant="outline" className="border-violet-400/30 bg-violet-500/10 text-violet-300 text-[0.62rem] gap-1">
                  <FolderTree className="size-3" />
                  مهارة شاملة
                </Badge>
              )}
              <button
                type="button"
                title="بدّل نوع المهارة"
                onClick={() =>
                  actions.updateSkill(skill.id, { type: skill.type === "evergreen" ? "technical" : "evergreen" })
                }
                className={cn(
                  "cursor-pointer rounded-full border px-2 py-0.5 text-[0.6rem] font-bold transition",
                  skill.type === "technical"
                    ? "border-cyan-400/30 bg-cyan-500/10 text-cyan-300"
                    : "border-emerald-400/30 bg-emerald-500/10 text-emerald-300"
                )}
              >
                {skill.type === "evergreen" ? "مستدامة" : "تقنية"}
              </button>
            </div>

            <div className="mt-1 flex items-center gap-1.5">
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <span
                    key={n}
                    className={cn(
                      "size-1.5 rounded-full",
                      n <= skill.level ? "bg-brain-gradient" : "bg-white/10"
                    )}
                  />
                ))}
              </div>
              <span className="font-feature-latin text-[0.62rem] text-zinc-400">
                مستوى {skill.isUmbrella && activeSubs.length > 0 ? avgLevel : skill.level}/5 · {rubric}
                {skill.isUmbrella && ` (متوسط ${activeSubs.length} مكتسبة)`}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 gap-1">
            {!skill.isUmbrella && (
              <>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label="زيادة"
                  title={upEnabled ? "ترقية المستوى" : "محتاج برهان أو مشكلة محلولة"}
                  disabled={!upEnabled}
                  onClick={onLevelUp}
                >
                  {upEnabled ? <Plus className="size-3.5" /> : <Lock className="size-3.5" />}
                </Button>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label="تقليل"
                  disabled={skill.level <= 1}
                  onClick={onLevelDown}
                >
                  <Minus className="size-3.5" />
                </Button>
              </>
            )}
            <Button size="icon-sm" variant="ghost" aria-label="تعديل" onClick={onEdit}>
              <Pencil className="size-3.5" />
            </Button>
            <Button size="icon-sm" variant="ghost" aria-label="حذف" onClick={onDelete} className="text-zinc-500 hover:text-rose-400">
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        </div>

        {/* Umbrella Sub-skills section */}
        {skill.isUmbrella && (
          <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-zinc-300">المهارات المتفرعة</span>
                <span className="text-[0.65rem] text-zinc-500 font-feature-latin">
                  ({activeSubs.length} مكتسبة · {plannedSubs.length} في الخطة)
                </span>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  size="icon-sm"
                  variant="ghost"
                  className="h-6 w-6 text-zinc-400 hover:text-white"
                  onClick={() => setShowAddSub(!showAddSub)}
                  title="إضافة مهارة فرعية"
                >
                  <Plus className="size-3.5" />
                </Button>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  className="h-6 w-6 text-zinc-400 hover:text-white"
                  onClick={() => setExpanded(!expanded)}
                  title={expanded ? "طي" : "عرض"}
                >
                  {expanded ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
                </Button>
              </div>
            </div>

            {/* Inline Add Subskill */}
            {showAddSub && (
              <div className="flex flex-col gap-2 p-2.5 rounded-lg border border-white/10 bg-black/20">
                <div className="flex items-center gap-1.5">
                  <Input
                    placeholder="اسم المهارة الفرعية (مثلاً: HTML أو CSS)..."
                    value={newSubName}
                    onChange={(e) => setNewSubName(e.target.value)}
                    className="h-8 text-xs"
                    onKeyDown={(e) => e.key === "Enter" && handleAddSub()}
                    autoFocus
                  />
                  <Button size="sm" className="h-8 text-xs bg-violet-600 hover:bg-violet-500" onClick={handleAddSub}>
                    إضافة
                  </Button>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setNewSubStatus("active")}
                      className={cn(
                        "rounded px-2 py-0.5 text-[0.65rem] font-bold transition",
                        newSubStatus === "active" ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40" : "text-zinc-500"
                      )}
                    >
                      🟢 مكتسبة
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewSubStatus("planned")}
                      className={cn(
                        "rounded px-2 py-0.5 text-[0.65rem] font-bold transition",
                        newSubStatus === "planned" ? "bg-amber-500/20 text-amber-300 border border-amber-400/40" : "text-zinc-500"
                      )}
                    >
                      ⏳ في الخطة
                    </button>
                  </div>
                  {newSubStatus === "active" && (
                    <div className="flex items-center gap-1">
                      <span className="text-[0.65rem] text-zinc-500">المستوى:</span>
                      {[1, 2, 3, 4, 5].map((lv) => (
                        <button
                          key={lv}
                          type="button"
                          onClick={() => setNewSubLevel(lv)}
                          className={cn(
                            "size-5 rounded text-[0.65rem] font-bold",
                            newSubLevel === lv ? "bg-brain-gradient text-white" : "bg-white/5 text-zinc-400"
                          )}
                        >
                          {lv}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {expanded && (
              <div className="flex flex-col gap-2.5">
                {/* Active Subskills */}
                {activeSubs.length > 0 && (
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[0.62rem] font-bold text-emerald-400">المهارات المكتسبة:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {activeSubs.map((sub) => (
                        <div
                          key={sub.id}
                          className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-xs"
                        >
                          <span className="font-bold text-zinc-200">{sub.name}</span>
                          <span className="rounded-full bg-emerald-500/20 text-emerald-300 px-1.5 py-0.2 text-[0.65rem] font-bold">
                            مستوى {sub.level}
                          </span>
                          <div className="flex items-center gap-0.5 ms-1">
                            <button
                              type="button"
                              onClick={() => actions.updateSubSkill(skill.id, sub.id, { level: Math.min(5, sub.level + 1) })}
                              className="size-4 rounded grid place-items-center text-zinc-400 hover:text-white hover:bg-white/10"
                              title="ترقية المستوى"
                            >
                              +
                            </button>
                            <button
                              type="button"
                              onClick={() => actions.updateSubSkill(skill.id, sub.id, { level: Math.max(1, sub.level - 1) })}
                              className="size-4 rounded grid place-items-center text-zinc-400 hover:text-white hover:bg-white/10"
                              title="تقليل المستوى"
                            >
                              -
                            </button>
                            <button
                              type="button"
                              onClick={() => actions.deleteSubSkill(skill.id, sub.id)}
                              className="size-4 rounded grid place-items-center text-zinc-500 hover:text-rose-400 ms-1"
                              title="حذف المهارة الفرعية"
                            >
                              <Trash2 className="size-2.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Planned Subskills */}
                {plannedSubs.length > 0 && (
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[0.62rem] font-bold text-amber-400">في الخطة ولسه هتعلمها 🎯:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {plannedSubs.map((sub) => (
                        <div
                          key={sub.id}
                          className="flex items-center gap-1.5 rounded-lg border border-dashed border-amber-400/40 bg-amber-500/5 px-2.5 py-1 text-xs"
                        >
                          <Clock className="size-3 text-amber-400 shrink-0" />
                          <span className="font-bold text-amber-200">{sub.name}</span>
                          <button
                            type="button"
                            onClick={() => {
                              actions.promoteSubSkill(skill.id, sub.id, 2);
                              celebrate("streak");
                            }}
                            className="ms-1 flex items-center gap-0.5 rounded bg-amber-400/20 px-1.5 py-0.5 text-[0.62rem] font-bold text-amber-200 hover:bg-amber-400/30 transition"
                            title="أتقنتها! انقلها للمهارات المكتسبة"
                          >
                            <Check className="size-3" />
                            <span>أتقنتها</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => actions.deleteSubSkill(skill.id, sub.id)}
                            className="size-4 rounded grid place-items-center text-zinc-500 hover:text-rose-400 ms-0.5"
                            title="حذف"
                          >
                            <Trash2 className="size-2.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeSubs.length === 0 && plannedSubs.length === 0 && (
                  <div className="text-center py-2 text-[0.68rem] text-zinc-500">
                    مفيش مهارات فرعية مضافة حتى الآن. اضغط (+) لإضافة مهارة.
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* History sparkline */}
        {skill.history.length > 0 && (
          <div className="flex items-center gap-3 rounded-xl bg-white/[0.02] p-2">
            <div className="flex-1 -mb-1.5">
              <Sparkline data={skill.history.map((h) => h.level)} height={34} stroke="#8b5cf6" />
            </div>
            <div className="text-center">
              <div className="font-feature-latin text-[0.6rem] text-zinc-500">بداية</div>
              <div className="font-feature-latin text-sm font-black tabular-nums">{skill.history[0].level}</div>
            </div>
            <div className="text-center">
              <div className="font-feature-latin text-[0.6rem] text-zinc-500">دلوقتي</div>
              <div className="font-feature-latin text-sm font-black tabular-nums text-fuchsia-300">{skill.level}</div>
            </div>
          </div>
        )}

        {/* Linked problems */}
        {problems.length > 0 && (
          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-[0.65rem] font-bold text-zinc-500">
              <Link2 className="size-3 text-emerald-300" />
              ساعدت في حل مشاكل
            </div>
            <div className="flex flex-wrap gap-1.5">
              {problems.map((p) => (
                <Badge key={p.id} variant="outline" className="bg-emerald-500/10 text-emerald-200">
                  {p.title}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Proof list */}
        {skill.proof.length > 0 && (
          <div className="text-xs">
            <span className="text-zinc-500">إثبات: </span>
            {skill.proof.map((pr, i) => (
              <span key={i} className="mr-1 text-zinc-400">
                {pr}
                {i < skill.proof.length - 1 ? " · " : ""}
              </span>
            ))}
          </div>
        )}

        {problems.length === 0 && !skill.isUmbrella && (
          <div className="mt-1 flex items-center gap-2 border-t border-white/5 pt-2 text-xs">
            <span className="flex items-center gap-1 text-zinc-500">
              <Sparkles className="size-3 text-amber-300" />
              اربطها بمشكلة محلولة — عشان تقدر تفتح الترقية
            </span>
          </div>
        )}
      </GlassCard>
    </motion.div>
  );
}

function SkillForm({
  f,
  setF,
}: {
  f: {
    name: string;
    type: SkillType;
    level: number;
    proof: string;
    isUmbrella: boolean;
    subSkills: SubSkill[];
  };
  setF: React.Dispatch<
    React.SetStateAction<{
      name: string;
      type: SkillType;
      level: number;
      proof: string;
      isUmbrella: boolean;
      subSkills: SubSkill[];
    }>
  >;
}) {
  const [subName, setSubName] = useState("");
  const [subStatus, setSubStatus] = useState<"active" | "planned">("active");
  const [subLevel, setSubLevel] = useState(3);

  const addSub = () => {
    if (!subName.trim()) return;
    const newSub: SubSkill = {
      id: "sub_" + Math.random().toString(36).slice(2, 8),
      name: subName.trim(),
      status: subStatus,
      level: subStatus === "active" ? subLevel : 1,
    };
    setF((prev) => ({
      ...prev,
      subSkills: [...prev.subSkills, newSub],
    }));
    setSubName("");
  };

  const removeSub = (id: string) => {
    setF((prev) => ({
      ...prev,
      subSkills: prev.subSkills.filter((s) => s.id !== id),
    }));
  };

  const activeSubs = f.subSkills.filter((s) => s.status === "active");
  const plannedSubs = f.subSkills.filter((s) => s.status === "planned");

  return (
    <div className="flex flex-col gap-3.5 max-h-[75vh] overflow-y-auto pr-1">
      {/* Structure Type Picker */}
      <div className="flex flex-col gap-1.5">
        <Label className="text-xs text-zinc-400">هيكل المهارة</Label>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setF({ ...f, isUmbrella: false })}
            className={cn(
              "rounded-xl border p-2.5 text-center transition flex flex-col items-center gap-1",
              !f.isUmbrella
                ? "border-violet-400/60 bg-violet-500/20 text-violet-200"
                : "border-white/10 bg-white/[0.02] text-zinc-400 hover:border-white/20"
            )}
          >
            <span className="text-sm">🔹</span>
            <span className="text-xs font-bold">مهارة مفردة</span>
            <span className="text-[0.6rem] text-zinc-500">قائمة بذاتها بمستوى فردي</span>
          </button>
          <button
            type="button"
            onClick={() => setF({ ...f, isUmbrella: true })}
            className={cn(
              "rounded-xl border p-2.5 text-center transition flex flex-col items-center gap-1",
              f.isUmbrella
                ? "border-violet-400/60 bg-violet-500/20 text-violet-200"
                : "border-white/10 bg-white/[0.02] text-zinc-400 hover:border-white/20"
            )}
          >
            <span className="text-sm">🌳</span>
            <span className="text-xs font-bold">مهارة شاملة (مظلية)</span>
            <span className="text-[0.6rem] text-zinc-500">تجمع فروعاً ومستواها يُحسب تلقائياً</span>
          </button>
        </div>
      </div>

      <div>
        <Label className="text-xs text-zinc-500">
          {f.isUmbrella ? "اسم المهارة الشاملة" : "اسم المهارة"}
        </Label>
        <Input
          autoFocus
          placeholder={f.isUmbrella ? "مثلاً: تطوير الفرونت إند" : "مثلاً: بناء ثقة العملاء"}
          value={f.name}
          onChange={(e) => setF({ ...f, name: e.target.value })}
        />
      </div>

      <div>
        <Label className="text-xs text-zinc-500">النوع</Label>
        <Select value={f.type} onValueChange={(v) => setF({ ...f, type: v as SkillType })}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="evergreen">مستدامة</SelectItem>
            <SelectItem value="technical">تقنية</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {!f.isUmbrella ? (
        <div>
          <div className="mb-2 flex items-center justify-between">
            <Label className="text-xs text-zinc-500">المستوى الحالي</Label>
            <span className="font-feature-latin text-sm font-bold tabular-nums text-fuchsia-300">{f.level}/5</span>
          </div>
          <div className="flex gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setF({ ...f, level: n })}
                className={cn("flex-1 rounded-md py-1.5 text-xs font-bold transition", n <= f.level ? "bg-brain-gradient text-white" : "bg-white/5 text-zinc-500")}
              >
                {n}
              </button>
            ))}
          </div>
          <div className="mt-1 text-[0.6rem] text-zinc-600">{LEVEL_RUBRICS[f.level - 1] ?? ""}</div>
        </div>
      ) : (
        <div className="rounded-xl border border-violet-400/20 bg-violet-500/5 p-3 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-bold text-violet-300 flex items-center gap-1.5">
              <FolderTree className="size-3.5" />
              المهارات الفرعية المندرجة
            </Label>
            <span className="text-[0.62rem] text-zinc-500">
              المستوى يُحسب كمتوسط للمكتسبة
            </span>
          </div>

          {/* Add Subskill input in modal */}
          <div className="flex flex-col gap-2 p-2 rounded-lg border border-white/8 bg-black/20">
            <div className="flex items-center gap-1.5">
              <Input
                placeholder="اسم المهارة الفرعية (مثلاً: HTML)..."
                value={subName}
                onChange={(e) => setSubName(e.target.value)}
                className="h-8 text-xs"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addSub();
                  }
                }}
              />
              <Button size="sm" type="button" className="h-8 text-xs bg-violet-600 hover:bg-violet-500" onClick={addSub}>
                + أضف
              </Button>
            </div>
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setSubStatus("active")}
                  className={cn(
                    "rounded px-2 py-0.5 text-[0.65rem] font-bold transition",
                    subStatus === "active" ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40" : "text-zinc-500"
                  )}
                >
                  🟢 مكتسبة
                </button>
                <button
                  type="button"
                  onClick={() => setSubStatus("planned")}
                  className={cn(
                    "rounded px-2 py-0.5 text-[0.65rem] font-bold transition",
                    subStatus === "planned" ? "bg-amber-500/20 text-amber-300 border border-amber-400/40" : "text-zinc-500"
                  )}
                >
                  ⏳ في الخطة
                </button>
              </div>
              {subStatus === "active" && (
                <div className="flex items-center gap-1">
                  <span className="text-[0.65rem] text-zinc-500">المستوى:</span>
                  {[1, 2, 3, 4, 5].map((lv) => (
                    <button
                      key={lv}
                      type="button"
                      onClick={() => setSubLevel(lv)}
                      className={cn(
                        "size-5 rounded text-[0.65rem] font-bold",
                        subLevel === lv ? "bg-brain-gradient text-white" : "bg-white/5 text-zinc-400"
                      )}
                    >
                      {lv}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Subskills list in modal */}
          {activeSubs.length > 0 && (
            <div className="flex flex-col gap-1">
              <span className="text-[0.65rem] font-bold text-emerald-400">المكتسبة ({activeSubs.length}):</span>
              <div className="flex flex-wrap gap-1.5">
                {activeSubs.map((s) => (
                  <div key={s.id} className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2 py-0.5 text-xs">
                    <span className="font-bold text-zinc-200">{s.name}</span>
                    <span className="text-[0.65rem] text-emerald-400 font-bold">مستوى {s.level}</span>
                    <button type="button" onClick={() => removeSub(s.id)} className="text-zinc-500 hover:text-rose-400 ms-1">
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {plannedSubs.length > 0 && (
            <div className="flex flex-col gap-1">
              <span className="text-[0.65rem] font-bold text-amber-400">في الخطة ({plannedSubs.length}):</span>
              <div className="flex flex-wrap gap-1.5">
                {plannedSubs.map((s) => (
                  <div key={s.id} className="flex items-center gap-1.5 rounded-lg border border-dashed border-amber-400/40 bg-amber-500/5 px-2 py-0.5 text-xs">
                    <span className="text-amber-200">{s.name}</span>
                    <button type="button" onClick={() => removeSub(s.id)} className="text-zinc-500 hover:text-rose-400 ms-1">
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div>
        <Label className="text-xs text-zinc-500">إثبات (سطر لكل دليل)</Label>
        <Textarea rows={2} placeholder="مثلاً: دورة / مشروع / تطبيق عملي" value={f.proof} onChange={(e) => setF({ ...f, proof: e.target.value })} />
      </div>
    </div>
  );
}
