"use client";

import { useMemo, useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Target,
  Plus,
  Flame,
  BookOpen,
  Briefcase,
  Repeat,
  Trash2,
  CalendarDays,
  Wand2,
  Check,
  Minus,
  Archive,
  ArchiveRestore,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Eye,
  EyeOff,
  ChevronLeft,
  ChevronRight,
  Trophy,
  PieChart,
} from "lucide-react";
import { useBrain } from "@/components/store";
import { Goal, GoalType, CheckinStatus } from "@/lib/types";
import { today } from "@/lib/db";
import { goalStreak } from "@/lib/derive";
import { HeatGrid, CHECKIN_LABELS } from "@/components/heatmap";
import {
  GlassCard,
  PageHeader,
  EmptyState,
  GradientButton,
  celebrate,
  fmtDay,
} from "@/components/ui-extras";
import { ConfirmDialog } from "@/components/confirm";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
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

const TYPE_META: Record<
  GoalType,
  { label: string; icon: React.ComponentType<{ className?: string }>; color: string; border: string; bg: string }
> = {
  identity: {
    label: "هوية",
    icon: Flame,
    color: "#a78bfa",
    border: "border-violet-400/25",
    bg: "bg-violet-500/10",
  },
  skill: {
    label: "مهارة",
    icon: BookOpen,
    color: "#60a5fa",
    border: "border-blue-400/25",
    bg: "bg-blue-500/10",
  },
  project: {
    label: "مشروع",
    icon: Briefcase,
    color: "#e879f9",
    border: "border-fuchsia-400/25",
    bg: "bg-fuchsia-500/10",
  },
  habit: {
    label: "عادة",
    icon: Repeat,
    color: "#fbbf24",
    border: "border-amber-400/25",
    bg: "bg-amber-500/10",
  },
};

const TYPE_ORDER: GoalType[] = ["identity", "skill", "project", "habit"];

const MISSED_REASON_TAGS = [
  { label: "تسويف ومماطلة", emoji: "⏳", defaultInControl: true },
  { label: "هروب وتشتت", emoji: "📱", defaultInControl: true },
  { label: "إرهاق واستنزاف طاقة", emoji: "🔋", defaultInControl: true },
  { label: "مرض أو عارض صحي", emoji: "🤒", defaultInControl: false },
  { label: "ظرف طارئ أو عائلي", emoji: "🚨", defaultInControl: false },
  { label: "ضغط شغل والتزامات", emoji: "💼", defaultInControl: false },
  { label: "سبب آخر", emoji: "💬", defaultInControl: true },
];


const TEMPLATE_MILESTONES: Record<GoalType, string[]> = {
  identity: ["أتصرف بشكل مختلف في موقف حقيقي", "أقول للشخص القريب إني اتغيرت", "أحس إني فخور بنفسي"],
  skill: ["أتدرب 3 مرات في الأسبوع", "أعمل مثال عملي", "أشرحه لحد عنده نفس المشكلة"],
  project: ["أكمل المسودة", "أعمل معاينة لحد تاني", "أطلقه للناس"],
  habit: ["أعمله يوم واحد", "7 أيام متتالية", "30 يوم متتالية"],
};

const STREAK_COPY = (n: number) =>
  n === 0
    ? ""
    : n === 1
      ? "يوم بداية 🔥"
      : n === 2
        ? "يومين — ماشي صح"
        : n === 3
          ? "٣ أيام — الإيقاع اترسم"
          : `سلسلة ${n} أيام — صعب توقفه`;

export default function GoalsPage() {
  const { state, actions } = useBrain();
  const [addOpen, setAddOpen] = useState(false);
  const [deleteGoal, setDeleteGoal] = useState<Goal | null>(null);
  const [wizard, setWizard] = useState(0);
  const [f, setF] = useState({
    title: "",
    type: "habit" as GoalType,
    targetDate: "",
    linkMessage: false,
    roleId: "",
    why: "",
    templates: [] as string[],
  });
  const [roleFilter, setRoleFilter] = useState<string>("");
  const [open, setOpen] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = { "": false, archive: false };
    for (const t of TYPE_ORDER) init[t] = true;
    return init;
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem("goals_sections_open");
      if (saved) {
        setOpen((prev) => ({ ...prev, ...JSON.parse(saved) }));
      }
    } catch {}
  }, []);

  const toggleSection = (key: string) => {
    setOpen((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem("goals_sections_open", JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const [achievedOpen, setAchievedOpen] = useState(false);

  const td = today();

  const activeGoals = useMemo(
    () => state.goals.filter((g) => !g.archived && !g.achieved),
    [state.goals]
  );
  const achievedGoals = useMemo(
    () => state.goals.filter((g) => g.achieved && !g.archived),
    [state.goals]
  );
  const archivedGoals = useMemo(
    () => state.goals.filter((g) => g.archived),
    [state.goals]
  );

  const addGoal = () => {
    if (!f.title.trim()) return;
    actions.addGoal({
      title: f.title.trim(),
      type: f.type,
      targetDate: f.targetDate || undefined,
      linkedMessageId: f.linkMessage ? state.message.id : undefined,
      roleId: f.roleId || undefined,
      why: f.why.trim() || undefined,
      milestones: f.templates.map((t) => ({ title: t })),
    });
    setF({ title: "", type: "habit", targetDate: "", linkMessage: false, roleId: "", why: "", templates: [] });
    setWizard(0);
    setAddOpen(false);
    celebrate("message");
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        icon={<Target className="size-6" />}
        title="الأهداف (Goals)"
        subtitle="كل هدف لازم يجيب على سؤال: إزاي ده بيقربني من رسالتي؟ مش بس بيشغل وقتي."
        actions={
          <GradientButton onClick={() => setAddOpen(true)} className="gap-1.5">
            <Plus className="size-4" />
            هدف جديد
          </GradientButton>
        }
      />

      {state.goals.length === 0 ? (
        <EmptyState
          icon={<Target className="size-7" />}
          title="أول هدف = اتجاه أول"
          description="مثال: «أنشر أول 3 منشورات في الشهر الجاي». حدد النوع، اكتب ليه مهم، وابدأ بمعالم جاهزة."
          action={
            <GradientButton onClick={() => setAddOpen(true)} className="gap-1.5">
              <Plus className="size-4" />
              أضف هدفك الأول
            </GradientButton>
          }
        />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {state.roles.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setRoleFilter("")}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-[0.68rem] font-bold transition",
                    roleFilter === "" ? "border-violet-400/50 bg-violet-500/15 text-white" : "border-white/10 text-zinc-400 hover:text-white"
                  )}
                >
                  كل الأدوار
                </button>
                {state.roles.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRoleFilter(r.id === roleFilter ? "" : r.id)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-[0.68rem] font-bold transition",
                      roleFilter === r.id ? "border-violet-400/50 bg-violet-500/15 text-white" : "border-white/10 text-zinc-400 hover:text-white"
                    )}
                  >
                    {r.emoji} {r.name}
                  </button>
                ))}
              </div>
            )}
            {achievedGoals.length > 0 && (
              <button
                type="button"
                onClick={() => setAchievedOpen(true)}
                className="rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 text-[0.68rem] font-bold text-amber-300 transition hover:bg-amber-500/20 mr-auto"
              >
                الأهداف المحققة 🏆
              </button>
            )}
          </div>
          {TYPE_ORDER.map((type) => {
            const list = activeGoals.filter((g) => g.type === type && (!roleFilter || g.roleId === roleFilter));
            if (!list.length) return null;
            const meta = TYPE_META[type];
            const Icon = meta.icon;
            const isOpen = open[type] !== false;
            return (
              <GlassCard key={type} className={cn("p-0", meta.border)}>
                <button
                  type="button"
                  onClick={() => toggleSection(type)}
                  className="flex w-full items-center gap-3 rounded-2xl px-5 py-4 text-right"
                >
                  <span className={cn("grid size-9 place-items-center rounded-xl", meta.bg)} style={{ color: meta.color }}>
                    <Icon className="size-4" />
                  </span>
                  <span className="flex-1">
                    <span className="block text-sm font-black" style={{ color: meta.color }}>
                      {meta.label}
                    </span>
                    <span className="text-[0.65rem] text-zinc-500">{list.length} هدف</span>
                  </span>
                  {isOpen ? <ChevronUp className="size-4 text-zinc-500" /> : <ChevronDown className="size-4 text-zinc-500" />}
                </button>
                {isOpen && (
                  <div className="grid grid-cols-1 gap-4 border-t border-white/5 p-5 lg:grid-cols-2">
                    {list.map((goal) => (
                      <GoalCard
                        key={goal.id}
                        goal={goal}
                        td={td}
                        onDelete={() => setDeleteGoal(goal)}
                        onArchive={() => actions.updateGoal(goal.id, { archived: true })}
                      />
                    ))}
                  </div>
                )}
              </GlassCard>
            );
          })}

          {archivedGoals.length > 0 && (
            <GlassCard className="p-0 opacity-80">
              <button
                type="button"
                onClick={() => toggleSection("archive")}
                className="flex w-full items-center gap-3 rounded-2xl px-5 py-4 text-right"
              >
                <span className="grid size-9 place-items-center rounded-xl bg-zinc-500/10 text-zinc-400">
                  <Archive className="size-4" />
                </span>
                <span className="flex-1">
                  <span className="block text-sm font-black text-zinc-300">الأرشيف</span>
                  <span className="text-[0.65rem] text-zinc-500">{archivedGoals.length} هدف</span>
                </span>
                {open.archive ? <ChevronUp className="size-4 text-zinc-500" /> : <ChevronDown className="size-4 text-zinc-500" />}
              </button>
              {open.archive && (
                <div className="flex flex-col gap-3 border-t border-white/5 p-5">
                  {archivedGoals.map((goal) => (
                    <div key={goal.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-white/[0.02] px-4 py-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="text-sm font-bold text-zinc-400">{goal.title}</span>
                        <Badge variant="outline" className="text-[0.6rem]">
                          {TYPE_META[goal.type].label}
                        </Badge>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <Button size="icon-sm" variant="ghost" aria-label="استرجاع" onClick={() => actions.updateGoal(goal.id, { archived: false })}>
                          <ArchiveRestore className="size-4" />
                        </Button>
                        <Button size="icon-sm" variant="ghost" aria-label="حذف نهائي" onClick={() => setDeleteGoal(goal)}>
                          <Trash2 className="size-4 text-rose-400" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </GlassCard>
          )}
        </div>
      )}

      <Dialog open={addOpen} onOpenChange={(o) => {
        setAddOpen(o);
        if (!o) setWizard(0);
      }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">
              {wizard === 0 ? "هدف جديد (١/٢)" : "ليه مهم؟ (٢/٢)"}
            </DialogTitle>
            <DialogDescription>
              {wizard === 0
                ? "اسأل نفسك: إزاي الهدف ده بيقربني من رسالتي؟"
                : "السبب بيحوّل الأهداف من مهام لإتجاه — وهيظهر مع مورد الانتقال للرسالة."}
            </DialogDescription>
          </DialogHeader>

          {wizard === 0 ? (
            <div className="flex flex-col gap-3">
              <div>
                <Label className="text-xs text-zinc-500">الهدف</Label>
                <Input autoFocus placeholder="مثلاً: أنشر 8 منشورات الشهر ده" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs text-zinc-500">النوع</Label>
                  <Select value={f.type} onValueChange={(v) => setF({ ...f, type: v as GoalType })}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TYPE_ORDER.map((t) => (
                        <SelectItem key={t} value={t}>
                          {TYPE_META[t].label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs text-zinc-500">تاريخ مستهدف</Label>
                  <Input type="date" value={f.targetDate} onChange={(e) => setF({ ...f, targetDate: e.target.value })} />
                </div>
              </div>
              {state.roles.length > 0 && (
                <div>
                  <Label className="text-xs text-zinc-500">دور في عجلة الحياة (اختياري)</Label>
                  <Select value={f.roleId} onValueChange={(v) => setF({ ...f, roleId: v ?? "" })}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="من غير دور" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none">من غير دور</SelectItem>
                      {state.roles.map((r) => (
                        <SelectItem key={r.id} value={r.id}>
                          {r.emoji} {r.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <label className="flex items-center gap-2 text-xs text-zinc-400">
                <Checkbox checked={f.linkMessage} onCheckedChange={(v) => setF({ ...f, linkMessage: !!v })} />
                اربط الهدف بالرسالة
              </label>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <div>
                <Label className="text-xs text-zinc-500">ليه ده مهم ليك؟</Label>
                <Textarea rows={3} placeholder="مثلاً: لأن المحتوى هو الإثبات الأقوى إني مختلف عن الحشو اللي حواليا" value={f.why} onChange={(e) => setF({ ...f, why: e.target.value })} />
              </div>
              <div>
                <Label className="mb-1.5 flex items-center gap-1 text-xs text-zinc-500">
                  <Sparkles className="size-3 text-fuchsia-300" />
                  معالم جاهزة — اختار اللي يناسبك
                </Label>
                <div className="flex flex-wrap gap-1.5">
                  {TEMPLATE_MILESTONES[f.type].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() =>
                        setF((prev) => ({
                          ...prev,
                          templates: prev.templates.includes(t) ? prev.templates.filter((x) => x !== t) : [...prev.templates, t],
                        }))
                      }
                      className={cn(
                        "flex items-center gap-1 rounded-full border px-2.5 py-1 text-[0.65rem] font-bold transition",
                        f.templates.includes(t)
                          ? "border-fuchsia-400/40 bg-fuchsia-500/15 text-fuchsia-200"
                          : "border-white/10 text-zinc-400 hover:border-fuchsia-400/30"
                      )}
                    >
                      <Check className={cn("size-3", f.templates.includes(t) ? "opacity-100" : "opacity-0")} />
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            {wizard === 1 && (
              <Button size="sm" variant="ghost" onClick={() => setWizard(0)}>
                رجوع
              </Button>
            )}
            {wizard === 0 ? (
              <GradientButton disabled={!f.title.trim()} onClick={() => setWizard(1)} className="gap-1.5">
                كمل للسبب
                <ChevronDown className="size-4 -rotate-90" />
              </GradientButton>
            ) : (
              <GradientButton onClick={addGoal} disabled={!f.title.trim()} className="gap-1.5">
                <Plus className="size-4" />
                أنشئ الهدف
              </GradientButton>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteGoal !== null}
        onOpenChange={(o) => !o && setDeleteGoal(null)}
        title={deleteGoal?.archived ? "احذف الهدف نهائيًا؟" : "احذف الهدف؟"}
        description={deleteGoal ? `«${deleteGoal.title}» هيتمسح بكل تسجيلاته الأسبوعية.` : ""}
        confirmLabel="احذف"
        tone="destructive"
        onConfirm={() => deleteGoal && actions.deleteGoal(deleteGoal.id)}
      />

      <Dialog open={achievedOpen} onOpenChange={setAchievedOpen}>
        <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-amber-400">
              <Trophy className="size-5" />
              الأهداف المحققة
            </DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-3 mt-4">
            {achievedGoals.map(goal => (
              <div key={goal.id} className="flex flex-col gap-1 rounded-xl border border-white/8 bg-white/[0.02] px-4 py-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-zinc-200">{goal.title}</span>
                  <Badge variant="outline" className="text-[0.6rem] border-amber-400/30 text-amber-300">
                    مكتمل
                  </Badge>
                </div>
                {goal.achievedAt && (
                  <span className="text-[0.65rem] text-zinc-500 font-feature-latin">
                    تحقق في: {fmtDay(goal.achievedAt)}
                  </span>
                )}
                <div className="mt-2 flex gap-2">
                  <Button size="sm" variant="ghost" className="h-7 text-xs text-zinc-400 hover:text-white" onClick={() => actions.updateGoal(goal.id, { achieved: false })}>
                    استرجاع كهدف نشط
                  </Button>
                </div>
              </div>
            ))}
            {achievedGoals.length === 0 && (
              <div className="text-center text-zinc-500 text-sm py-4">
                لسه مفيش أهداف محققة، بس قريب إن شاء الله!
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function GoalCard({
  goal,
  td,
  onDelete,
  onArchive,
}: {
  goal: Goal;
  td: string;
  onDelete: () => void;
  onArchive: () => void;
}) {
  const { state: brainState, actions } = useBrain();
  const meta = TYPE_META[goal.type];
  const Icon = meta.icon;
  const doneMilestones = goal.milestones.filter((m) => m.done).length;
  const streak = goalStreak(goal.checkins);
  const overdue = goal.milestones.filter((m) => m.date && m.date < td && !m.done).length;

  const [showHistory, setShowHistory] = useState(true);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [missedStep, setMissedStep] = useState(false);
  const [missedTag, setMissedTag] = useState<string>("");
  const [missedInControl, setMissedInControl] = useState<boolean | null>(null);
  const [missedNote, setMissedNote] = useState<string>("");
  const [showMissedAnalysis, setShowMissedAnalysis] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(`goal_hist_${goal.id}`);
    if (saved !== null) setShowHistory(saved === "true");
  }, [goal.id]);

  const toggleHistory = () => {
    const next = !showHistory;
    setShowHistory(next);
    localStorage.setItem(`goal_hist_${goal.id}`, String(next));
  };
  const [showCalendar, setShowCalendar] = useState(false);
  const currentCheckin = goal.checkins.find((c) => c.date === selectedDay);

  return (
    <motion.div layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <GlassCard hover className="flex h-full flex-col gap-4 p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-3">
            <div className="grid size-9 shrink-0 place-items-center rounded-xl" style={{ background: `${meta.color}22`, color: meta.color }}>
              <Icon className="size-4" />
            </div>
            <div>
              <div className="font-bold leading-snug">{goal.title}</div>
              {goal.why && <div className="mt-0.5 max-w-xs text-[0.65rem] leading-relaxed text-zinc-500">«{goal.why}»</div>}
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                <Badge variant="outline" className={cn("bg-white/[0.02] text-[0.62rem]", `border-transparent`)} style={{ color: meta.color, borderColor: `${meta.color}44` }}>
                  {meta.label}
                </Badge>
                {goal.targetDate && (() => {
                  const days = Math.ceil((new Date(goal.targetDate).getTime() - new Date(td).getTime()) / (1000 * 3600 * 24));
                  const isOverdue = days < 0;
                  return (
                    <span className={cn(
                      "flex items-center gap-1 font-feature-latin text-[0.62rem] px-1.5 py-0.5 rounded-md border",
                      isOverdue ? "border-rose-400/30 bg-rose-500/10 text-rose-400" : "border-zinc-500/30 bg-zinc-500/10 text-zinc-300"
                    )}>
                      <CalendarDays className="size-3" />
                      {fmtDay(goal.targetDate)}
                      <span className="opacity-70 mx-1">|</span>
                      <span className="font-bold">
                        {isOverdue ? `متأخر ${-days} يوم` : `باقي ${days} يوم`}
                      </span>
                    </span>
                  );
                })()}
                {goal.roleId ? (
                  <span className="flex items-center gap-1 text-[0.65rem] text-violet-300">
                    {brainState.roles.find((r) => r.id === goal.roleId)?.emoji}{" "}
                    {brainState.roles.find((r) => r.id === goal.roleId)?.name}
                  </span>
                ) : null}
                {goal.linkedMessageId && (
                  <span className="flex items-center gap-1 text-[0.65rem] text-fuchsia-300">
                    <Wand2 className="size-3" />
                    موصول بـ {brainState.message.title || "الرسالة"}
                  </span>
                )}
              </div>
              {streak > 0 && (
                <div className="mt-1.5 flex items-center gap-1 text-[0.62rem] font-bold text-amber-300">
                  <Flame className="size-3" />
                  {STREAK_COPY(streak)}
                </div>
              )}
            </div>
          </div>
          <div className="flex shrink-0 gap-0.5">
            <Button size="icon-sm" variant="ghost" aria-label="إنجاز الهدف" title="إنجاز الهدف" onClick={() => {
              actions.updateGoal(goal.id, { achieved: true, achievedAt: new Date().toISOString() });
              celebrate("solve");
            }}>
              <Trophy className="size-4 text-amber-400" />
            </Button>
            <Button size="icon-sm" variant="ghost" aria-label="أرشفة" onClick={onArchive}>
              <Archive className="size-4" />
            </Button>
            <button onClick={onDelete} aria-label="حذف الهدف" className="text-zinc-600 transition hover:text-rose-400">
              <Trash2 className="size-4" />
            </button>
          </div>
        </div>

        {goal.milestones.length > 0 && (
          <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3">
            <div className="mb-2 flex items-center justify-between text-[0.65rem] font-bold text-zinc-500">
              <span>
                المعالم ({doneMilestones}/{goal.milestones.length})
              </span>
              {overdue > 0 && (
                <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[0.6rem] font-black text-rose-300">
                  {overdue} متأخر
                </span>
              )}
            </div>
            <div className="space-y-1">
              {goal.milestones.map((m) => {
                const isOverdue = m.date && m.date < td && !m.done;
                return (
                  <div key={m.id} className="flex items-center gap-2">
                    <button
                      role="checkbox"
                      aria-checked={m.done}
                      onClick={() => actions.toggleMilestone(goal.id, m.id)}
                      className={cn(
                        "grid size-5 shrink-0 place-items-center rounded-md border transition",
                        m.done ? "border-transparent bg-brain-gradient text-white" : "border-white/20 text-transparent"
                      )}
                    >
                      <Check className="size-3" />
                    </button>
                    <span className={cn("flex-1 text-sm", m.done && "text-zinc-500 line-through", isOverdue && "text-rose-300")}>
                      {m.title}
                    </span>
                    {m.date && (
                      <span className={cn("font-feature-latin text-[0.62rem]", isOverdue ? "font-bold text-rose-400" : "text-zinc-600")}>
                        {fmtDay(m.date)}
                      </span>
                    )}
                    <button onClick={() => actions.deleteMilestone(goal.id, m.id)} className="text-zinc-700 hover:text-rose-400">
                      <Minus className="size-3" />
                    </button>
                  </div>
                );
              })}
            </div>
            <MilestoneAdd goalId={goal.id} />
          </div>
        )}

        <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3">
          <div className="mb-2 flex items-center justify-between text-[0.65rem] font-bold text-zinc-500">
            <span>سجل إنجازاتك اليومية</span>
            <div className="flex items-center gap-1">
              <Button size="icon-sm" variant="ghost" onClick={toggleHistory} aria-label={showHistory ? 'إخفاء السجل' : 'عرض السجل'} title={showHistory ? 'إخفاء السجل' : 'عرض السجل'}>
                {showHistory ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
              </Button>
              <Button size="icon-sm" variant="ghost" onClick={() => setShowCalendar(true)} aria-label="التقويم الشهري" title="التقويم الشهري">
                <CalendarDays className="size-3.5" />
              </Button>
              <Button size="icon-sm" variant="ghost" onClick={() => setShowMissedAnalysis(true)} aria-label="تحليل الأيام الفائتة والأنماط" title="تحليل الأيام الفائتة والأنماط" className="text-zinc-400 hover:text-rose-300">
                <PieChart className="size-3.5" />
              </Button>
            </div>
          </div>
          {showHistory && (
            <div className="mt-1">
              <HeatGrid 
                checkins={goal.checkins} 
                onSquareClick={(date) => setSelectedDay(date)}
              />
            </div>
          )}
        </div>
      </GlassCard>

      <Dialog open={showCalendar} onOpenChange={setShowCalendar}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CalendarDays className="size-5 text-violet-400" />
              التقويم الشهري: {goal.title}
            </DialogTitle>
          </DialogHeader>
          <MonthlyGoalCalendar goal={goal} td={td} />
        </DialogContent>
      </Dialog>
    
      <Dialog open={!!selectedDay} onOpenChange={(open) => {
        if (!open) {
          setSelectedDay(null);
          setMissedStep(false);
        }
      }}>
        <DialogContent className={cn("transition-all", missedStep ? "max-w-sm" : "max-w-xs")}>
          {!missedStep ? (
            <>
              <DialogHeader>
                <DialogTitle className="text-center font-black">
                  تسجيل حالة يوم {selectedDay && fmtDay(selectedDay)}
                </DialogTitle>
              </DialogHeader>
              <div className="flex flex-col gap-2 mt-4">
                <Button 
                  variant="outline" 
                  className="justify-start gap-3 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border-emerald-500/20"
                  onClick={() => { 
                    actions.checkinGoal(goal.id, { date: selectedDay!, status: "done", reflection: "" }); 
                    celebrate("streak");
                    setSelectedDay(null); 
                  }}
                >
                  <div className="size-3 rounded-full bg-emerald-500" />
                  <span>تمام (أنجزته)</span>
                </Button>
                <Button 
                  variant="outline" 
                  className="justify-start gap-3 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border-amber-500/20"
                  onClick={() => { 
                    actions.checkinGoal(goal.id, { date: selectedDay!, status: "partial", reflection: "" }); 
                    setSelectedDay(null); 
                  }}
                >
                  <div className="size-3 rounded-full bg-amber-500" />
                  <span>جزئي (عملت جزء منه)</span>
                </Button>
                <Button 
                  variant="outline" 
                  className="justify-start gap-3 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border-rose-500/20"
                  onClick={() => { 
                    if (currentCheckin?.status === "missed") {
                      setMissedTag(currentCheckin.reasonTag || "");
                      setMissedInControl(currentCheckin.inControl ?? null);
                      setMissedNote(currentCheckin.reflection || "");
                    } else {
                      setMissedTag("");
                      setMissedInControl(null);
                      setMissedNote("");
                    }
                    setMissedStep(true);
                  }}
                >
                  <div className="size-3 rounded-full bg-rose-500" />
                  <div className="flex-1 flex items-center justify-between">
                    <span>فاتني (معملتوش)</span>
                    <ChevronLeft className="size-3.5 opacity-60" />
                  </div>
                </Button>
                <div className="h-px bg-white/5 my-1" />
                <Button 
                  variant="ghost" 
                  className="text-zinc-500 hover:text-zinc-300"
                  onClick={() => { 
                    actions.checkinGoal(goal.id, { date: selectedDay!, status: null, reflection: "" }); 
                    setSelectedDay(null); 
                  }}
                >
                  مسح الإدخال
                </Button>
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-3">
              <DialogHeader className="text-right">
                <div className="flex items-center justify-between">
                  <DialogTitle className="text-sm font-black text-rose-300">
                    ليه فاتك اليوم ده؟ 🤔
                  </DialogTitle>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs text-zinc-400 gap-1 px-2"
                    onClick={() => setMissedStep(false)}
                  >
                    <span>رجوع</span>
                    <ChevronLeft className="size-3.5 -scale-x-100" />
                  </Button>
                </div>
                <DialogDescription className="text-[0.7rem] text-zinc-400">
                  اختياري — تحديد السبب ودائرة التأثير بيساعدك تكشف الأنماط.
                </DialogDescription>
              </DialogHeader>

              {/* Tags */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[0.68rem] font-bold text-zinc-400">السبب الأقرب:</span>
                <div className="flex flex-wrap gap-1.5">
                  {MISSED_REASON_TAGS.map((t) => (
                    <button
                      key={t.label}
                      type="button"
                      onClick={() => {
                        if (missedTag === t.label) {
                          setMissedTag("");
                        } else {
                          setMissedTag(t.label);
                          if (missedInControl === null && t.defaultInControl !== undefined) {
                            setMissedInControl(t.defaultInControl);
                          }
                        }
                      }}
                      className={cn(
                        "flex items-center gap-1 rounded-lg border px-2 py-1 text-[0.65rem] font-bold transition",
                        missedTag === t.label
                          ? "border-rose-400/60 bg-rose-500/20 text-rose-200"
                          : "border-white/10 bg-white/[0.02] text-zinc-400 hover:text-white"
                      )}
                    >
                      <span>{t.emoji}</span>
                      <span>{t.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Circle of Control */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[0.68rem] font-bold text-zinc-400">دايرة التأثير:</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setMissedInControl(true)}
                    className={cn(
                      "flex flex-col items-center gap-1 rounded-xl border p-2 text-center transition",
                      missedInControl === true
                        ? "border-amber-400/60 bg-amber-500/20 text-amber-200"
                        : "border-white/10 bg-white/[0.02] text-zinc-400 hover:border-white/20"
                    )}
                  >
                    <span className="text-sm">🎯</span>
                    <span className="text-xs font-bold">جوا دايرة تأثيري</span>
                    <span className="text-[0.58rem] text-zinc-500">كان بإمكاني التحكم فيه (تسويف/كسل)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMissedInControl(false)}
                    className={cn(
                      "flex flex-col items-center gap-1 rounded-xl border p-2 text-center transition",
                      missedInControl === false
                        ? "border-sky-400/60 bg-sky-500/20 text-sky-200"
                        : "border-white/10 bg-white/[0.02] text-zinc-400 hover:border-white/20"
                    )}
                  >
                    <span className="text-sm">🌧️</span>
                    <span className="text-xs font-bold">برا دايرة تأثيري</span>
                    <span className="text-[0.58rem] text-zinc-500">ظرف قاهر خارج عن إرادتي (مرض/طوارئ)</span>
                  </button>
                </div>
              </div>

              {/* Reflection Note */}
              <div>
                <Textarea
                  rows={2}
                  placeholder="ملاحظة سريعة أو درس لليوم القادم (اختياري)..."
                  value={missedNote}
                  onChange={(e) => setMissedNote(e.target.value)}
                  className="text-xs resize-none"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 pt-1">
                <Button
                  size="sm"
                  className="flex-1 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs"
                  onClick={() => {
                    actions.checkinGoal(goal.id, {
                      date: selectedDay!,
                      status: "missed",
                      reflection: missedNote.trim(),
                      inControl: missedInControl !== null ? missedInControl : undefined,
                      reasonTag: missedTag || undefined,
                    });
                    setSelectedDay(null);
                    setMissedStep(false);
                  }}
                >
                  حفظ وتسجيل كـ فاتني
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-zinc-500 hover:text-zinc-300 text-xs"
                  onClick={() => {
                    actions.checkinGoal(goal.id, {
                      date: selectedDay!,
                      status: "missed",
                      reflection: "",
                    });
                    setSelectedDay(null);
                    setMissedStep(false);
                  }}
                >
                  تخطي بدون سبب
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <MissedPatternsDialog
        goal={goal}
        open={showMissedAnalysis}
        onOpenChange={setShowMissedAnalysis}
      />
    </motion.div>
  );
}


function MilestoneAdd({ goalId }: { goalId: string }) {
  const { actions } = useBrain();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  return (
    <div className="mt-2 flex gap-1.5">
      <Input
        size={30}
        placeholder="معلم جديد..."
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && title.trim()) {
            actions.addMilestone(goalId, title.trim(), date || undefined);
            setTitle("");
            setDate("");
          }
        }}
      />
      <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-36" />
      <Button
        size="icon-sm"
        variant="outline"
        aria-label="إضافة معلم"
        onClick={() => {
          if (title.trim()) {
            actions.addMilestone(goalId, title.trim(), date || undefined);
            setTitle("");
            setDate("");
          }
        }}
      >
        <Plus className="size-3.5" />
      </Button>
    </div>
  );
}

function MonthlyGoalCalendar({
  goal,
  td,
}: {
  goal: Goal;
  td: string;
}) {
  const { actions } = useBrain();
const [currentMonth, setCurrentMonth] = useState(() => new Date(td));

  const daysInMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1).getDay(); // 0 is Sunday
  const leadingEmpty = (firstDayOfMonth + 1) % 7; // Egyptian week: Saturday = 0

  const prevMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
  const nextMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));

  const monthLabel = currentMonth.toLocaleDateString("ar-EG", { month: "long", year: "numeric" });
  const weekDays = ["سبت", "أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة"];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="icon-sm" onClick={nextMonth}>
          <ChevronRight className="size-4" />
        </Button>
        <span className="font-bold text-zinc-200">{monthLabel}</span>
        <Button variant="ghost" size="icon-sm" onClick={prevMonth}>
          <ChevronLeft className="size-4" />
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold text-zinc-500 mb-1">
        {weekDays.map((d, i) => <div key={i}>{d}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: leadingEmpty }).map((_, i) => (
          <div key={`empty-${i}`} className="h-8" />
        ))}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1;
          const dateStr = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
          const checkin = goal.checkins.find(c => c.date === dateStr);
          const isFuture = dateStr > td;
          
          let bgColor = "bg-white/[0.04] border-white/5 text-zinc-500 hover:bg-white/[0.06]";
          if (checkin?.status === "done") bgColor = "bg-emerald-500 border-emerald-400/60 text-white hover:bg-emerald-400";
          else if (checkin?.status === "partial") bgColor = "bg-amber-500 border-amber-400/40 text-white hover:bg-amber-400";
          else if (checkin?.status === "missed") bgColor = "bg-rose-500 border-rose-400/50 text-white hover:bg-rose-400";

          return (
            <button
              key={day}
              disabled={isFuture}
              onClick={() => {
                let nextStatus: CheckinStatus | null = null;
                if (!checkin?.status) nextStatus = "done";
                else if (checkin.status === "done") nextStatus = "partial";
                else if (checkin.status === "partial") nextStatus = "missed";
                else nextStatus = null;
                
                actions.checkinGoal(goal.id, { date: dateStr, status: nextStatus, reflection: "" });
                if (nextStatus === "done") celebrate("streak");
              }}
              className={cn(
                "flex h-8 items-center justify-center rounded-md border text-xs font-feature-latin font-bold transition-all",
                bgColor,
                isFuture && "cursor-not-allowed opacity-40 hover:bg-white/[0.04]",
                dateStr === td && !checkin && "ring-1 ring-white/30",
                !isFuture && !checkin && "cursor-pointer"
              )}
              title={isFuture ? "الأيام الجاية لسه" : `${dateStr}${checkin ? ` — ${CHECKIN_LABELS[checkin.status]}` : ""}`}
            >
              {day}
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3 text-[0.65rem] text-zinc-400">
        {(Object.keys(CHECKIN_LABELS) as CheckinStatus[]).map((s) => (
          <span key={s} className="flex items-center gap-1">
            <span className={cn(
              "size-2.5 rounded-sm",
              s === "done" && "bg-emerald-500",
              s === "partial" && "bg-amber-500",
              s === "missed" && "bg-rose-500"
            )} />
            {CHECKIN_LABELS[s]}
          </span>
        ))}
      </div>
    </div>
  );
}


function MissedPatternsDialog({
  goal,
  open,
  onOpenChange,
}: {
  goal: Goal;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [currentMonth, setCurrentMonth] = useState(() => new Date());
  const [viewScope, setViewScope] = useState<"month" | "all">("month");

  const missedCheckins = useMemo(() => {
    return (goal.checkins || [])
      .filter((c) => c.status === "missed")
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [goal.checkins]);

  const monthPrefix = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, "0")}`;
  const monthLabel = currentMonth.toLocaleDateString("ar-EG", { month: "long", year: "numeric" });

  const activeCheckins = useMemo(() => {
    if (viewScope === "all") return missedCheckins;
    return missedCheckins.filter((c) => c.date.startsWith(monthPrefix));
  }, [missedCheckins, viewScope, monthPrefix]);

  const recordedMonths = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of missedCheckins) {
      const p = c.date.slice(0, 7);
      map.set(p, (map.get(p) || 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [missedCheckins]);

  const prevMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
  const nextMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));

  const total = activeCheckins.length;
  const inControlCount = activeCheckins.filter((c) => c.inControl === true).length;
  const outOfControlCount = activeCheckins.filter((c) => c.inControl === false).length;
  const unknownControlCount = activeCheckins.filter((c) => c.inControl === undefined).length;

  const inControlPct = total > 0 ? Math.round((inControlCount / total) * 100) : 0;
  const outOfControlPct = total > 0 ? Math.round((outOfControlCount / total) * 100) : 0;

  const tagCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const c of activeCheckins) {
      if (c.reasonTag) {
        counts[c.reasonTag] = (counts[c.reasonTag] || 0) + 1;
      }
    }
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [activeCheckins]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-rose-400 font-black">
            <PieChart className="size-5" />
            تحليل أسباب الأيام الفائتة: {goal.title}
          </DialogTitle>
          <DialogDescription>
            تحليل الأنماط مقسمة شهرياً لمنع التشتت والزحمة، ومعرفة دايرة تأثيرك.
          </DialogDescription>
        </DialogHeader>

        {missedCheckins.length === 0 ? (
          <div className="py-10 text-center flex flex-col items-center gap-2">
            <Sparkles className="size-8 text-amber-400" />
            <div className="text-sm font-bold text-zinc-200">سجل مثالي! مفيش أي يوم فاتك حتى الآن 🌟</div>
            <div className="text-xs text-zinc-500">استمر على هذا الإيقاع المميز.</div>
          </div>
        ) : (
          <div className="flex flex-col gap-4 mt-1">
            {/* Monthly Calendar View Switcher Header */}
            <div className="flex flex-col gap-2 rounded-xl border border-white/8 bg-white/[0.02] p-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center rounded-lg border border-white/10 bg-white/[0.03] p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setViewScope("month")}
                    className={cn(
                      "rounded-md px-2.5 py-1 text-[0.65rem] font-bold transition",
                      viewScope === "month"
                        ? "bg-rose-500/20 text-rose-300 shadow-sm"
                        : "text-zinc-400 hover:text-white"
                    )}
                  >
                    عرض بالتقويم الشهري
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewScope("all")}
                    className={cn(
                      "rounded-md px-2.5 py-1 text-[0.65rem] font-bold transition",
                      viewScope === "all"
                        ? "bg-rose-500/20 text-rose-300 shadow-sm"
                        : "text-zinc-400 hover:text-white"
                    )}
                  >
                    كل الشهور ({missedCheckins.length})
                  </button>
                </div>

                {viewScope === "month" && (
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon-sm" onClick={nextMonth} title="الشهر التالي" className="h-7 w-7 text-zinc-400 hover:text-white">
                      <ChevronRight className="size-3.5" />
                    </Button>
                    <span className="text-xs font-bold text-zinc-200 min-w-24 text-center">
                      {monthLabel}
                    </span>
                    <Button variant="ghost" size="icon-sm" onClick={prevMonth} title="الشهر السابق" className="h-7 w-7 text-zinc-400 hover:text-white">
                      <ChevronLeft className="size-3.5" />
                    </Button>
                  </div>
                )}
              </div>

              {/* Month quick pills if multiple months exist */}
              {recordedMonths.length > 1 && viewScope === "month" && (
                <div className="flex items-center gap-1.5 overflow-x-auto pt-1 border-t border-white/5 scrollbar-none">
                  <span className="text-[0.6rem] text-zinc-500 shrink-0">انتقال سريع:</span>
                  {recordedMonths.map(([mKey, count]) => {
                    const [y, m] = mKey.split("-");
                    const d = new Date(parseInt(y), parseInt(m) - 1, 1);
                    const label = d.toLocaleDateString("ar-EG", { month: "short", year: "numeric" });
                    const isSelected = mKey === monthPrefix;
                    return (
                      <button
                        key={mKey}
                        type="button"
                        onClick={() => setCurrentMonth(d)}
                        className={cn(
                          "rounded-md border px-2 py-0.5 text-[0.62rem] font-bold transition shrink-0 flex items-center gap-1",
                          isSelected
                            ? "border-rose-400/50 bg-rose-500/20 text-rose-200"
                            : "border-white/5 bg-white/[0.02] text-zinc-400 hover:text-white"
                        )}
                      >
                        <span>{label}</span>
                        <span className="opacity-70 text-[0.55rem]">({count})</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {total === 0 && viewScope === "month" ? (
              <div className="rounded-xl border border-white/5 bg-white/[0.02] py-8 text-center flex flex-col items-center gap-2">
                <Sparkles className="size-6 text-emerald-400" />
                <div className="text-xs font-bold text-zinc-200">
                  الحمد لله! مفيش أي يوم فاتك في شهر {monthLabel} 👏
                </div>
                <div className="text-[0.65rem] text-zinc-500">
                  تقدر تتنقل بالأسهم لشهر تاني أو تختار «كل الشهور».
                </div>
              </div>
            ) : (
              <>
                {/* Quick stats grid for selected month */}
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-xl border border-white/8 bg-white/[0.02] p-2.5 text-center">
                    <span className="text-[0.62rem] text-zinc-500 block">فائت {viewScope === "month" ? "الشهر" : "الإجمالي"}</span>
                    <span className="text-base font-black text-rose-300">{total} يوم</span>
                  </div>
                  <div className="rounded-xl border border-amber-400/20 bg-amber-500/10 p-2.5 text-center">
                    <span className="text-[0.62rem] text-amber-300 block">جوا دايرة تأثيرك</span>
                    <span className="text-base font-black text-amber-200">{inControlCount} <span className="text-[0.65rem] font-normal">({inControlPct}%)</span></span>
                  </div>
                  <div className="rounded-xl border border-sky-400/20 bg-sky-500/10 p-2.5 text-center">
                    <span className="text-[0.62rem] text-sky-300 block">برا دايرة تأثيرك</span>
                    <span className="text-base font-black text-sky-200">{outOfControlCount} <span className="text-[0.65rem] font-normal">({outOfControlPct}%)</span></span>
                  </div>
                </div>

                {/* Circle of Control visual bar */}
                <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3 flex flex-col gap-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-amber-300 flex items-center gap-1">
                      <span>🎯</span>
                      <span>داخلي (بيدك): {inControlPct}%</span>
                    </span>
                    <span className="text-sky-300 flex items-center gap-1">
                      <span>خارجي (ظروف): {outOfControlPct}%</span>
                      <span>🌧️</span>
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-white/5 flex overflow-hidden">
                    <div style={{ width: `${inControlPct}%` }} className="bg-amber-500 transition-all" />
                    <div style={{ width: `${outOfControlPct}%` }} className="bg-sky-500 transition-all" />
                    {unknownControlCount > 0 && (
                      <div style={{ width: `${Math.round((unknownControlCount / total) * 100)}%` }} className="bg-zinc-600 transition-all" />
                    )}
                  </div>
                </div>

                {/* Psychological Insight / Coaching Note */}
                <div className="rounded-xl border border-violet-400/25 bg-violet-500/10 p-3 flex items-start gap-2.5">
                  <Sparkles className="size-4 text-violet-400 shrink-0 mt-0.5" />
                  <div className="text-xs leading-relaxed text-violet-200">
                    {inControlCount >= outOfControlCount ? (
                      <span>
                        <strong>تحليل النمط:</strong> معظم الأيام الفائتة تقع <strong>داخل دائرة تأثيرك</strong> (مثل التسويف أو الإرهاق). هذا مؤشر إيجابي؛ لأن الحل بيدك أنت! جرّب تقليل حجم الخطوة اليومية أو ربطها بوقت محدد.
                      </span>
                    ) : (
                      <span>
                        <strong>تحليل النمط:</strong> معظم الأيام الفائتة كانت ناتجة عن <strong>ظروف قاهرة خارج إرادتك</strong> (مثل المرض أو الطوارئ). لا داعي لجلد الذات؛ الأهم هو الاستئناف فور انتهاء الظرف.
                      </span>
                    )}
                  </div>
                </div>

                {/* Tag breakdown */}
                {tagCounts.length > 0 && (
                  <div>
                    <span className="text-xs font-bold text-zinc-400 mb-1.5 block">الأنماط الأكثر تكراراً:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {tagCounts.map(([tag, count]) => (
                        <div key={tag} className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-xs">
                          <span className="font-bold text-zinc-200">{tag}</span>
                          <span className="rounded-full bg-rose-500/20 text-rose-300 px-1.5 py-0.2 text-[0.65rem] font-bold">
                            {count} {count === 1 ? "مرة" : "مرات"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Timeline history for selected scope */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-bold text-zinc-400">
                      {viewScope === "month" ? `سجل أيام شهر ${monthLabel}:` : "سجل كل الأيام الفائتة:"}
                    </span>
                    <span className="text-[0.62rem] text-zinc-500">{activeCheckins.length} يوم</span>
                  </div>
                  <div className="flex flex-col gap-2 max-h-52 overflow-y-auto pr-1">
                    {activeCheckins.map((c) => (
                      <div key={c.date} className="rounded-xl border border-white/5 bg-white/[0.02] p-2.5 flex flex-col gap-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold font-feature-latin text-zinc-300">{fmtDay(c.date)}</span>
                          <div className="flex items-center gap-1.5">
                            {c.reasonTag && (
                              <Badge variant="outline" className="border-rose-400/30 bg-rose-500/10 text-rose-300 text-[0.62rem]">
                                {c.reasonTag}
                              </Badge>
                            )}
                            {c.inControl !== undefined && (
                              <Badge variant="outline" className={cn("text-[0.62rem]", c.inControl ? "border-amber-400/30 bg-amber-500/10 text-amber-300" : "border-sky-400/30 bg-sky-500/10 text-sky-300")}>
                                {c.inControl ? "🎯 جوا تأثيري" : "🌧️ برا تأثيري"}
                              </Badge>
                            )}
                          </div>
                        </div>
                        {c.reflection ? (
                          <p className="text-xs text-zinc-400 italic bg-black/20 rounded p-1.5 border border-white/5">
                            «{c.reflection}»
                          </p>
                        ) : (
                          <span className="text-[0.65rem] text-zinc-600">لم يُسجل سبب مفصل لهذا اليوم</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
