"use client";

import { useMemo, useState, useEffect } from "react";
import Link from "next/link";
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
  X,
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

type SkillFilter = "all" | "planned" | "umbrella" | "evergreen" | "technical";
type SkillSort = "planned_first" | "level_desc" | "level_asc" | "newest" | "name";

export default function SkillsPage() {
  const { state, actions } = useBrain();
  const [filter, setFilter] = useState<SkillFilter>("all");
  const [selectedInterestId, setSelectedInterestId] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SkillSort>("planned_first");
  const [query, setQuery] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [editSkill, setEditSkill] = useState<Skill | null>(null);
  const [deleteSkill, setDeleteSkill] = useState<Skill | null>(null);
  const [lockedHint, setLockedHint] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("skills_sort_by");
      if (saved) setSortBy(saved as SkillSort);
    } catch {}
  }, []);

  const handleSortChange = (newSort: SkillSort) => {
    setSortBy(newSort);
    try {
      localStorage.setItem("skills_sort_by", newSort);
    } catch {}
  };

  const [f, setF] = useState<{
    name: string;
    type: SkillType;
    level: number;
    proof: string;
    isUmbrella: boolean;
    subSkills: SubSkill[];
    interestIds: string[];
  }>({
    name: "",
    type: "evergreen",
    level: 3,
    proof: "",
    isUmbrella: false,
    subSkills: [],
    interestIds: [],
  });

  const totalPlannedSkills = useMemo(
    () => state.skills.filter((s) => (s.subSkills || []).some((sub) => sub.status === "planned")).length,
    [state.skills]
  );

  const skills = useMemo(() => {
    let list = state.skills;
    if (filter === "evergreen") list = list.filter((s) => s.type === "evergreen");
    else if (filter === "technical") list = list.filter((s) => s.type === "technical");
    else if (filter === "umbrella") list = list.filter((s) => s.isUmbrella);
    else if (filter === "planned") {
      list = list.filter((s) => (s.subSkills || []).some((sub) => sub.status === "planned"));
    }

    if (selectedInterestId === "unlinked") {
      const allLinkedSkillIds = new Set(state.interests.flatMap((i) => i.relatedSkillIds ?? []));
      list = list.filter((s) => !allLinkedSkillIds.has(s.id));
    } else if (selectedInterestId !== "all") {
      const curInterest = state.interests.find((i) => i.id === selectedInterestId);
      const set = new Set(curInterest?.relatedSkillIds ?? []);
      list = list.filter((s) => set.has(s.id));
    }

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((s) => s.name.toLowerCase().includes(q));
    }

    return [...list].sort((a, b) => {
      if (sortBy === "planned_first") {
        const plannedA = (a.subSkills || []).filter((sub) => sub.status === "planned").length;
        const plannedB = (b.subSkills || []).filter((sub) => sub.status === "planned").length;
        if (plannedA > 0 && plannedB === 0) return -1;
        if (plannedB > 0 && plannedA === 0) return 1;
        if (plannedA !== plannedB) return plannedB - plannedA;
        return b.level - a.level;
      }
      if (sortBy === "level_desc") {
        return b.level - a.level;
      }
      if (sortBy === "level_asc") {
        return a.level - b.level;
      }
      if (sortBy === "newest") {
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      }
      if (sortBy === "name") {
        return a.name.localeCompare(b.name, "ar");
      }
      return b.level - a.level;
    });
  }, [state.skills, state.interests, filter, selectedInterestId, query, sortBy]);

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
    const id = actions.addSkill({
      name: f.name.trim(),
      type: f.type,
      level: f.level,
      proof: f.proof.split("\n").map((x) => x.trim()).filter(Boolean),
      isUmbrella: f.isUmbrella,
      subSkills: f.isUmbrella ? f.subSkills : undefined,
    });
    if (id && f.interestIds && f.interestIds.length > 0) {
      actions.setSkillInterests(id, f.interestIds);
    }
    const initialInterests =
      selectedInterestId !== "all" && selectedInterestId !== "unlinked"
        ? [selectedInterestId]
        : [];
    setF({ name: "", type: "evergreen", level: 3, proof: "", isUmbrella: false, subSkills: [], interestIds: initialInterests });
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
    actions.setSkillInterests(editSkill.id, f.interestIds || []);
    setEditSkill(null);
  };

  const openEdit = (s: Skill) => {
    const linkedInterestIds = state.interests
      .filter((i) => i.relatedSkillIds?.includes(s.id))
      .map((i) => i.id);
    setF({
      name: s.name,
      type: s.type,
      level: s.level,
      proof: s.proof.join("\n"),
      isUmbrella: !!s.isUmbrella,
      subSkills: s.subSkills ? [...s.subSkills] : [],
      interestIds: linkedInterestIds,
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
        subtitle="المهارات المستدامة هي أصولك العابرة لكل اهتماماتك — وربط المهارة بحل مشكلة واقعية يفتح لك ترقية مستواها."
        actions={
          <GradientButton
            onClick={() => {
              const initialInterests =
                selectedInterestId !== "all" && selectedInterestId !== "unlinked"
                  ? [selectedInterestId]
                  : [];
              setF({
                name: "",
                type: "evergreen",
                level: 3,
                proof: "",
                isUmbrella: false,
                subSkills: [],
                interestIds: initialInterests,
              });
              setAddOpen(true);
            }}
            className="gap-1.5"
          >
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

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5 items-center">
          <Button
            size="sm"
            variant={filter === "all" ? "default" : "outline"}
            onClick={() => setFilter("all")}
            className="text-xs h-8"
          >
            الكل
          </Button>
          <Button
            size="sm"
            variant={filter === "planned" ? "default" : "outline"}
            onClick={() => setFilter("planned")}
            className={cn(
              "text-xs h-8 gap-1.5 transition",
              filter === "planned"
                ? "bg-amber-600 hover:bg-amber-500 text-white shadow-sm"
                : "border-amber-400/30 text-amber-300 hover:bg-amber-500/10 hover:text-amber-200"
            )}
          >
            <Clock className="size-3" />
            فيها خطط {totalPlannedSkills > 0 ? `(${totalPlannedSkills})` : ""}
          </Button>
          <Button
            size="sm"
            variant={filter === "umbrella" ? "default" : "outline"}
            onClick={() => setFilter("umbrella")}
            className="text-xs h-8 gap-1.5"
          >
            <FolderTree className="size-3" />
            شاملة
          </Button>
          <Button
            size="sm"
            variant={filter === "evergreen" ? "default" : "outline"}
            onClick={() => setFilter("evergreen")}
            className="text-xs h-8"
          >
            مستدامة
          </Button>
          <Button
            size="sm"
            variant={filter === "technical" ? "default" : "outline"}
            onClick={() => setFilter("technical")}
            className="text-xs h-8"
          >
            تقنية
          </Button>
        </div>

        <div className="flex items-center gap-2">
          {/* Sort Selector */}
          <Select value={sortBy} onValueChange={(v) => handleSortChange(v as SkillSort)}>
            <SelectTrigger className="h-8 text-xs w-[170px] bg-black/30 border-white/10">
              <SelectValue placeholder="ترتيب حسب..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="planned_first">⏳ في الخطة أولاً</SelectItem>
              <SelectItem value="level_desc">🏆 الأعلى مستوى</SelectItem>
              <SelectItem value="level_asc">📈 الأقل مستوى</SelectItem>
              <SelectItem value="newest">🕒 الأحدث إضافة</SelectItem>
              <SelectItem value="name">🔤 أبجدياً</SelectItem>
            </SelectContent>
          </Select>

          {/* Search Input */}
          <Input
            placeholder="دوّر على مهارة..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-8 text-xs max-w-44 bg-black/30"
          />
        </div>
      </div>

      {/* Domains / Interests Filter Bar */}
      {state.interests.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
          <span className="text-[0.68rem] font-bold text-zinc-500 shrink-0 ml-1">تصفية بالمجال:</span>
          <button
            type="button"
            onClick={() => setSelectedInterestId("all")}
            className={cn(
              "shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition border",
              selectedInterestId === "all"
                ? "bg-white/15 text-white border-white/20 shadow-sm"
                : "bg-white/[0.03] text-zinc-400 border-white/5 hover:bg-white/[0.06] hover:text-zinc-200"
            )}
          >
            كل المجالات ({state.skills.length})
          </button>
          {state.interests.map((it) => {
            const count = state.skills.filter((s) => it.relatedSkillIds?.includes(s.id)).length;
            const isSelected = selectedInterestId === it.id;
            return (
              <button
                key={it.id}
                type="button"
                onClick={() => setSelectedInterestId(it.id)}
                className={cn(
                  "shrink-0 flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition border",
                  isSelected
                    ? "text-white border-white/25 shadow-sm"
                    : "bg-white/[0.03] text-zinc-400 border-white/5 hover:bg-white/[0.06] hover:text-zinc-200"
                )}
                style={{
                  backgroundColor: isSelected ? `${it.color || "#8b5cf6"}25` : undefined,
                  borderColor: isSelected ? it.color || "#8b5cf6" : undefined,
                }}
              >
                <span
                  className="size-2 rounded-full shrink-0"
                  style={{ backgroundColor: it.color || "#8b5cf6" }}
                />
                <span>{it.name}</span>
                <span className="text-[0.65rem] opacity-70 tabular-nums">({count})</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setSelectedInterestId("unlinked")}
            className={cn(
              "shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition border",
              selectedInterestId === "unlinked"
                ? "bg-zinc-800 text-zinc-200 border-zinc-600 shadow-sm"
                : "bg-white/[0.03] text-zinc-400 border-white/5 hover:bg-white/[0.06] hover:text-zinc-200"
            )}
          >
            عامة / غير مرتبطة (
            {
              state.skills.filter((s) => {
                const allLinked = new Set(state.interests.flatMap((i) => i.relatedSkillIds ?? []));
                return !allLinked.has(s.id);
              }).length
            }
            )
          </button>
        </div>
      )}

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
        <DialogContent className="sm:max-w-[460px] p-5 gap-3">
          <DialogHeader className="gap-1">
            <DialogTitle className="text-base font-bold">مهارة جديدة</DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              حدد هيكل المهارة (مفردة أو شاملة) وبياناتها ومستواها.
            </DialogDescription>
          </DialogHeader>
          <SkillForm f={f} setF={setF} />
          <DialogFooter className="mt-1 pt-2 border-t border-white/5 sm:justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setAddOpen(false)}
              className="h-8 text-xs text-zinc-400 hover:text-zinc-200"
            >
              إلغاء
            </Button>
            <GradientButton onClick={saveNew} disabled={!f.name.trim()} size="sm" className="h-8 gap-1.5 text-xs px-4">
              <Plus className="size-3.5" />
              إضافة المهارة
            </GradientButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editSkill !== null} onOpenChange={(o) => !o && setEditSkill(null)}>
        <DialogContent className="sm:max-w-[460px] p-5 gap-3">
          <DialogHeader className="gap-1">
            <DialogTitle className="text-base font-bold">تعديل المهارة</DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              تعديل تفاصيل المهارة ومستواها أو فروعها المندرجة.
            </DialogDescription>
          </DialogHeader>
          <SkillForm f={f} setF={setF} />
          <DialogFooter className="mt-1 pt-2 border-t border-white/5 sm:justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setEditSkill(null)}
              className="h-8 text-xs text-zinc-400 hover:text-zinc-200"
            >
              إلغاء
            </Button>
            <GradientButton onClick={saveEdit} disabled={!f.name.trim()} size="sm" className="h-8 text-xs px-4">
              حفظ التعديلات
            </GradientButton>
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

  useEffect(() => {
    try {
      const saved = localStorage.getItem(`skill_subskills_expanded_${skill.id}`);
      if (saved !== null) {
        setExpanded(saved === "true");
      }
    } catch {}
  }, [skill.id]);

  const toggleExpanded = () => {
    setExpanded((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(`skill_subskills_expanded_${skill.id}`, String(next));
      } catch {}
      return next;
    });
  };

  const [newSubName, setNewSubName] = useState("");
  const [newSubStatus, setNewSubStatus] = useState<"active" | "planned">("active");
  const [newSubLevel, setNewSubLevel] = useState(2);
  const [showAddSub, setShowAddSub] = useState(false);

  const problems = state.problems.filter((p) => skill.linkedProblemIds.includes(p.id));
  const linkedInterests = useMemo(
    () => state.interests.filter((i) => i.relatedSkillIds?.includes(skill.id)),
    [state.interests, skill.id]
  );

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
              {plannedSubs.length > 0 && (
                <Badge variant="outline" className="border-amber-400/40 bg-amber-500/10 text-amber-300 text-[0.62rem] gap-1 font-bold">
                  <Clock className="size-3" />
                  {plannedSubs.length} في الخطة
                </Badge>
              )}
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

            {linkedInterests.length > 0 && (
              <div className="mt-1 flex flex-wrap items-center gap-1">
                {linkedInterests.map((it) => (
                  <Link
                    key={it.id}
                    href={`/passion/${it.id}`}
                    title={`مرتبطة بـ ${it.name}`}
                    className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[0.62rem] font-medium transition hover:brightness-125"
                    style={{
                      backgroundColor: `${it.color || "#8b5cf6"}18`,
                      border: `1px solid ${it.color || "#8b5cf6"}40`,
                      color: it.color || "#c4b5fd",
                    }}
                  >
                    <span
                      className="size-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: it.color || "#8b5cf6" }}
                    />
                    <span>{it.name}</span>
                  </Link>
                ))}
              </div>
            )}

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
              <div
                className="flex items-center gap-2 cursor-pointer select-none"
                onClick={toggleExpanded}
                title={expanded ? "إخفاء الفروع" : "عرض الفروع"}
              >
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
                  onClick={toggleExpanded}
                  title={expanded ? "إخفاء الفروع" : "عرض الفروع"}
                >
                  {expanded ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
                </Button>
              </div>
            </div>

            {/* Inline Add Subskill */}
            {showAddSub && (
              <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-lg border border-violet-500/20 bg-black/30">
                <Input
                  placeholder="اسم المهارة الفرعية (مثلاً: HTML أو CSS)..."
                  value={newSubName}
                  onChange={(e) => setNewSubName(e.target.value)}
                  className="h-7 text-xs flex-1 min-w-[130px] bg-black/40"
                  onKeyDown={(e) => e.key === "Enter" && handleAddSub()}
                  autoFocus
                />
                <select
                  value={newSubStatus}
                  onChange={(e) => setNewSubStatus(e.target.value as "active" | "planned")}
                  className="h-7 rounded-md border border-white/10 bg-zinc-900 px-1.5 text-[0.68rem] text-zinc-200 focus:outline-none"
                >
                  <option value="active">🟢 مكتسبة</option>
                  <option value="planned">⏳ بالخطة</option>
                </select>
                {newSubStatus === "active" && (
                  <select
                    value={newSubLevel}
                    onChange={(e) => setNewSubLevel(Number(e.target.value))}
                    className="h-7 rounded-md border border-white/10 bg-zinc-900 px-1 text-[0.68rem] font-bold text-violet-300 focus:outline-none"
                    title="المستوى"
                  >
                    {[1, 2, 3, 4, 5].map((lv) => (
                      <option key={lv} value={lv}>
                        م {lv}
                      </option>
                    ))}
                  </select>
                )}
                <Button size="sm" className="h-7 px-2.5 text-xs bg-violet-600 hover:bg-violet-500" onClick={handleAddSub}>
                  إضافة
                </Button>
                <Button size="sm" variant="ghost" className="h-7 px-2 text-xs text-zinc-400 hover:text-white" onClick={() => setShowAddSub(false)}>
                  إلغاء
                </Button>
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
    interestIds: string[];
  };
  setF: React.Dispatch<
    React.SetStateAction<{
      name: string;
      type: SkillType;
      level: number;
      proof: string;
      isUmbrella: boolean;
      subSkills: SubSkill[];
      interestIds: string[];
    }>
  >;
}) {
  const { state } = useBrain();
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
    <div className="flex flex-col gap-3 max-h-[60vh] overflow-y-auto pr-1">
      {/* Structure Type Segmented Toggle */}
      <div className="grid grid-cols-2 p-1 rounded-xl bg-white/[0.04] border border-white/10 text-xs">
        <button
          type="button"
          onClick={() => setF({ ...f, isUmbrella: false })}
          className={cn(
            "py-1.5 px-2 rounded-lg font-bold text-xs transition flex items-center justify-center gap-1.5",
            !f.isUmbrella
              ? "bg-violet-600 text-white shadow-sm shadow-violet-500/20"
              : "text-zinc-400 hover:text-zinc-200"
          )}
        >
          <span>🔹 مهارة مفردة</span>
        </button>
        <button
          type="button"
          onClick={() => setF({ ...f, isUmbrella: true })}
          className={cn(
            "py-1.5 px-2 rounded-lg font-bold text-xs transition flex items-center justify-center gap-1.5",
            f.isUmbrella
              ? "bg-violet-600 text-white shadow-sm shadow-violet-500/20"
              : "text-zinc-400 hover:text-zinc-200"
          )}
        >
          <span>🌳 مهارة شاملة (فروع)</span>
        </button>
      </div>

      {/* Name and Type */}
      <div className="grid grid-cols-3 gap-2">
        <div className="col-span-2">
          <Label className="text-[0.7rem] text-zinc-400 font-medium mb-1 block">
            {f.isUmbrella ? "اسم المهارة الشاملة" : "اسم المهارة"}
          </Label>
          <Input
            autoFocus
            placeholder={f.isUmbrella ? "مثلاً: تطوير الفرونت إند" : "مثلاً: بناء ثقة العملاء"}
            value={f.name}
            onChange={(e) => setF({ ...f, name: e.target.value })}
            className="h-8.5 text-xs"
          />
        </div>
        <div>
          <Label className="text-[0.7rem] text-zinc-400 font-medium mb-1 block">النوع</Label>
          <Select value={f.type} onValueChange={(v) => setF({ ...f, type: v as SkillType })}>
            <SelectTrigger className="h-8.5 text-xs w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="evergreen">مستدامة (عابرة للمجالات)</SelectItem>
              <SelectItem value="technical">تقنية (أداة أو مجال محدد)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Single Skill Level vs Umbrella Subskills */}
      {!f.isUmbrella ? (
        <div className="rounded-xl border border-white/8 bg-white/[0.02] p-2.5 flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <Label className="text-[0.7rem] text-zinc-400 font-medium">المستوى الحالي</Label>
            <span className="font-feature-latin text-xs font-bold tabular-nums text-fuchsia-300">
              {f.level}/5
            </span>
          </div>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setF({ ...f, level: n })}
                className={cn(
                  "h-7 flex-1 rounded-md text-xs font-bold transition",
                  n <= f.level
                    ? "bg-brain-gradient text-white"
                    : "bg-white/5 text-zinc-500 hover:bg-white/10"
                )}
              >
                {n}
              </button>
            ))}
          </div>
          <div className="text-[0.62rem] text-zinc-500 leading-tight">
            {LEVEL_RUBRICS[f.level - 1] ?? ""}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-violet-500/25 bg-violet-950/20 p-2.5 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <Label className="text-[0.72rem] font-bold text-violet-300 flex items-center gap-1.5">
              <FolderTree className="size-3 text-violet-400" />
              المهارات الفرعية المندرجة
            </Label>
            <span className="text-[0.62rem] text-zinc-400">
              المستوى يُحسب تلقائياً من المكتسبة
            </span>
          </div>

          {/* Compact inline row to add subskill */}
          <div className="flex items-center gap-1.5">
            <Input
              placeholder="اسم الفرع (مثلاً: HTML)..."
              value={subName}
              onChange={(e) => setSubName(e.target.value)}
              className="h-8 text-xs flex-1 bg-black/40 border-white/10"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addSub();
                }
              }}
            />
            <select
              value={subStatus}
              onChange={(e) => setSubStatus(e.target.value as "active" | "planned")}
              className="h-8 rounded-lg border border-white/10 bg-zinc-900 px-2 text-[0.7rem] text-zinc-200 focus:outline-none focus:ring-1 focus:ring-violet-500"
            >
              <option value="active">🟢 مكتسبة</option>
              <option value="planned">⏳ بالخطة</option>
            </select>
            {subStatus === "active" && (
              <select
                value={subLevel}
                onChange={(e) => setSubLevel(Number(e.target.value))}
                className="h-8 rounded-lg border border-white/10 bg-zinc-900 px-1.5 text-[0.7rem] font-bold text-violet-300 focus:outline-none focus:ring-1 focus:ring-violet-500"
                title="المستوى"
              >
                {[1, 2, 3, 4, 5].map((lv) => (
                  <option key={lv} value={lv}>
                    م {lv}
                  </option>
                ))}
              </select>
            )}
            <Button
              size="sm"
              type="button"
              className="h-8 px-2.5 text-xs bg-violet-600 hover:bg-violet-500 text-white font-bold"
              onClick={addSub}
            >
              <Plus className="size-3.5" />
              أضف
            </Button>
          </div>

          {/* Subskills tag list with compact scroll */}
          {activeSubs.length > 0 || plannedSubs.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-0.5 pt-0.5">
              {activeSubs.map((s) => (
                <span
                  key={s.id}
                  className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[0.68rem] text-emerald-200"
                >
                  <span className="size-1.5 rounded-full bg-emerald-400" />
                  <span className="font-semibold">{s.name}</span>
                  <span className="text-[0.62rem] text-emerald-300 font-mono">({s.level}/5)</span>
                  <button
                    type="button"
                    onClick={() => removeSub(s.id)}
                    className="text-zinc-400 hover:text-rose-400 ms-0.5 transition"
                    title="حذف"
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ))}
              {plannedSubs.map((s) => (
                <span
                  key={s.id}
                  className="inline-flex items-center gap-1 rounded-md border border-dashed border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[0.68rem] text-amber-200"
                >
                  <span className="size-1.5 rounded-full bg-amber-400" />
                  <span className="font-semibold">{s.name}</span>
                  <span className="text-[0.6rem] text-amber-300/80">(خطة)</span>
                  <button
                    type="button"
                    onClick={() => removeSub(s.id)}
                    className="text-zinc-400 hover:text-rose-400 ms-0.5 transition"
                    title="حذف"
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ))}
            </div>
          ) : (
            <div className="py-1 text-center text-[0.65rem] text-zinc-500">
              لم تضف فروع بعد — أضف المهارات المكتسبة أو المخططة من الحقل بالأعلى
            </div>
          )}
        </div>
      )}

      {/* Interests Linking */}
      {state.interests.length > 0 && (
        <div className="rounded-xl border border-white/8 bg-white/[0.02] p-2.5 flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <Label className="text-[0.7rem] text-zinc-400 font-medium">
              ربط بمجال شغف / اهتمام (اختياري)
            </Label>
            <span className="text-[0.62rem] text-zinc-500">
              {f.interestIds.length > 0
                ? `${f.interestIds.length} مجالات مرتبطة`
                : "مهارة عامة غير مقيدة"}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-0.5 pt-0.5">
            {state.interests.map((it) => {
              const active = f.interestIds.includes(it.id);
              return (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => {
                    setF((prev) => ({
                      ...prev,
                      interestIds: active
                        ? prev.interestIds.filter((x) => x !== it.id)
                        : [...prev.interestIds, it.id],
                    }));
                  }}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition border",
                    active
                      ? "text-white shadow-sm"
                      : "bg-white/[0.03] text-zinc-400 border-white/5 hover:bg-white/[0.06] hover:text-zinc-200"
                  )}
                  style={{
                    backgroundColor: active ? `${it.color || "#8b5cf6"}25` : undefined,
                    borderColor: active ? it.color || "#8b5cf6" : undefined,
                  }}
                >
                  <span
                    className="size-2 rounded-full shrink-0"
                    style={{ backgroundColor: it.color || "#8b5cf6" }}
                  />
                  <span>{it.name}</span>
                  {active && <Check className="size-3 text-white" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Proof / Notes */}
      <div>
        <Label className="text-[0.7rem] text-zinc-400 font-medium mb-1 block">
          إثبات أو ملاحظة (اختياري)
        </Label>
        <Textarea
          rows={2}
          placeholder="مثلاً: دورة / مشروع / تطبيق عملي"
          value={f.proof}
          onChange={(e) => setF({ ...f, proof: e.target.value })}
          className="min-h-[46px] max-h-[64px] text-xs py-1.5 resize-none"
        />
      </div>
    </div>
  );
}
