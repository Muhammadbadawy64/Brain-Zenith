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
} from "lucide-react";
import { useBrain } from "@/components/store";
import { Skill, SkillType } from "@/lib/types";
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

  const [f, setF] = useState({ name: "", type: "evergreen" as SkillType, level: 3, proof: "" });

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
    });
    setF({ name: "", type: "evergreen", level: 3, proof: "" });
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
    });
    setEditSkill(null);
  };

  const openEdit = (s: Skill) => {
    setF({ name: s.name, type: s.type, level: s.level, proof: s.proof.join("\n") });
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
          <GradientButton onClick={() => { setF({ name: "", type: "evergreen", level: 3, proof: "" }); setAddOpen(true); }} className="gap-1.5">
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
          {skills.map((skill) => {
            const problems = state.problems.filter((p) => skill.linkedProblemIds.includes(p.id));
            const upEnabled = canLevelUp(skill);
            const rubric = LEVEL_RUBRICS[skill.level - 1];
            return (
              <motion.div key={skill.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                <GlassCard hover className="flex flex-col gap-3 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-bold">{skill.name}</span>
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
                      <div className="mt-1 flex items-center gap-1">
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <span key={n} className={cn("size-1.5 rounded-full", n <= skill.level ? "bg-brain-gradient" : "bg-white/10")} />
                          ))}
                        </div>
                        <span className="font-feature-latin text-[0.6rem] text-zinc-500">
                          مستوى {skill.level}/5 · {rubric}
                        </span>
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label="زيادة"
                        title={upEnabled ? "ترقية المستوى" : "محتاج برهان أو مشكلة محلولة"}
                        disabled={!upEnabled}
                        onClick={() => tryLevelUp(skill, 1)}
                      >
                        {upEnabled ? <Plus className="size-3.5" /> : <Lock className="size-3.5" />}
                      </Button>
                      <Button size="icon-sm" variant="ghost" aria-label="تقليل" disabled={skill.level <= 1} onClick={() => tryLevelUp(skill, -1)}>
                        <Minus className="size-3.5" />
                      </Button>
                      <Button size="icon-sm" variant="ghost" aria-label="تعديل" onClick={() => openEdit(skill)}>
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button size="icon-sm" variant="ghost" aria-label="حذف" onClick={() => setDeleteSkill(skill)} className="text-zinc-500 hover:text-rose-400">
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>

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

                  {problems.length === 0 && (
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
          })}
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

function SkillForm({
  f,
  setF,
}: {
  f: { name: string; type: SkillType; level: number; proof: string };
  setF: React.Dispatch<React.SetStateAction<{ name: string; type: SkillType; level: number; proof: string }>>;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div>
        <Label className="text-xs text-zinc-500">اسم المهارة</Label>
        <Input autoFocus placeholder="مثلاً: بناء ثقة العملاء" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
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
      <div>
        <Label className="text-xs text-zinc-500">إثبات (سطر لكل دليل)</Label>
        <Textarea rows={3} placeholder="مثلاً: دورة / مشروع / اعتراف من حد" value={f.proof} onChange={(e) => setF({ ...f, proof: e.target.value })} />
      </div>
    </div>
  );
}
