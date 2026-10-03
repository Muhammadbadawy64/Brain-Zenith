"use client";

import { useMemo, useState } from "react";
import {
  Clapperboard,
  Plus,
  Sparkles,
  ArrowLeft,
  ArrowRight,
  Trash2,
  CalendarDays,
  Lightbulb,
  CalendarClock,
  Gauge,
  Gem,
  Network,
  Quote, Loader2, BrainCircuit,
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
import { contentIdeasForProblem, findIntersections, topValues, intersectionLabel } from "@/lib/derive";
import { ContentItem, ContentStatus, ContentFormat } from "@/lib/types";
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
import { AiIdeationPanel } from "@/components/studio/ai-ideation";
import { IdeaBank } from "@/components/studio/idea-bank";
import { PillarsMatrix } from "@/components/studio/pillars-matrix";
import { Inspirations } from "@/components/studio/inspirations";

const PIPELINE: { status: ContentStatus; label: string; color: string }[] = [
  { status: "idea", label: "فكرة", color: "#a8a29e" },
  { status: "drafting", label: "بيتكتب", color: "#8b5cf6" },
  { status: "scheduled", label: "مجداول", color: "#fbbf24" },
  { status: "published", label: "منشور", color: "#34d399" },
];

const FORMAT_LABELS: Record<ContentFormat, string> = {
  post: "بوست",
  video: "فيديو",
  article: "مقال",
  thread: "خيط",
};

const NEXT: Record<ContentStatus, ContentStatus | null> = {
  idea: "drafting",
  drafting: "scheduled",
  scheduled: "published",
  published: null,
};
const PREV: Record<ContentStatus, ContentStatus | null> = {
  idea: null,
  drafting: "idea",
  scheduled: "drafting",
  published: "scheduled",
};

function StageDrop({
  id,
  children,
}: {
  id: ContentStatus;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `stage-${id}` });
  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex min-h-36 flex-col gap-3 rounded-2xl p-3 ring-1 transition",
        isOver ? "bg-violet-500/10 ring-violet-400/40" : "bg-white/[0.015] ring-white/5"
      )}
    >
      {children}
    </div>
  );
}

function ContentCard({
  item,
  src,
  onDelete,
  onMove,
  onPerf,
  onScheduleClick,
}: {
  item: ContentItem;
  src: { title: string } | null;
  onDelete: () => void;
  onMove: (item: ContentItem, next: ContentStatus | null) => void;
  onPerf: () => void;
  onScheduleClick: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: item.id,
    data: { status: item.status },
  });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), opacity: isDragging ? 0.4 : 1 }}
      {...listeners}
      {...attributes}
      className="touch-none"
    >
      <div className="rounded-xl border border-white/8 bg-white/[0.03] p-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-sm font-bold leading-snug">{item.title}</div>
            <div className="mt-1 flex flex-wrap gap-1">
              <Badge variant="outline" className="bg-white/[0.02] text-[0.6rem]">
                {FORMAT_LABELS[item.format]}
              </Badge>
              <Badge variant="outline" className="bg-white/[0.02] text-[0.6rem]">
                {item.platform}
              </Badge>
              {item.status === "scheduled" && item.scheduledDate && (
                <button
                  type="button"
                  onClick={onScheduleClick}
                  className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-1.5 text-[0.6rem] font-bold text-amber-200 transition hover:bg-amber-500/20"
                >
                  <CalendarClock className="size-2.5" />
                  <span className="font-feature-latin">{fmtDay(item.scheduledDate)}</span>
                </button>
              )}
            </div>
            {src && (
              <div className="mt-1.5 flex items-center gap-1 text-[0.62rem] text-emerald-300">
                <Lightbulb className="size-3" />
                من مشكلة: {src.title}
              </div>
            )}
            {item.publishedAt && (
              <div className="font-feature-latin mt-1 text-[0.62rem] text-zinc-500">
                {fmtDay(item.publishedAt)}
              </div>
            )}
          </div>
          <button onClick={onDelete} aria-label="حذف" className="text-zinc-600 hover:text-rose-400">
            <Trash2 className="size-4" />
          </button>
        </div>

        {item.performanceNote && (
          <div className="mt-2 rounded-lg border border-emerald-400/15 bg-emerald-500/[0.04] px-2 py-1.5 text-[0.65rem] leading-relaxed text-emerald-200/90">
            <span className="font-black text-emerald-300">الأداء: </span>
            {item.performanceNote}
          </div>
        )}

        <div className="mt-3 flex items-center gap-1.5">
          <Button size="xs" variant="ghost" onClick={() => onMove(item, PREV[item.status])} disabled={!PREV[item.status]}>
            <ArrowRight className="size-3 rtl:-scale-x-100" />
          </Button>
          {item.status !== "published" ? (
            <Button
              size="xs"
              className="flex-1 gap-1 bg-brain-gradient font-bold text-white hover:opacity-90"
              onClick={() => onMove(item, NEXT[item.status])}
            >
              {item.status === "scheduled" ? "انشر الآن" : "تقديم"}
              <ArrowLeft className="size-3 rtl:-scale-x-100" />
            </Button>
          ) : (
            <Button
              size="xs"
              variant="outline"
              className="flex-1 gap-1 text-emerald-300 hover:bg-emerald-500/10"
              onClick={onPerf}
            >
              <Gauge className="size-3" />
              سجّل الأداء
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function ContentCardPreview({ item }: { item: ContentItem }) {
  return (
    <GlassCard className="border-violet-400/40 p-4 opacity-90">
      <div className="text-sm font-black">{item.title}</div>
      <div className="text-xs text-zinc-500">
        {FORMAT_LABELS[item.format]} · {item.platform}
      </div>
    </GlassCard>
  );
}

export default function StudioPage() {
  const { state, actions } = useBrain();
  const [addOpen, setAddOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ContentItem | null>(null);
  const [scheduleTarget, setScheduleTarget] = useState<ContentItem | null>(null);
  const [scheduleDate, setScheduleDate] = useState("");
  const [forcePublishTarget, setForcePublishTarget] = useState<ContentItem | null>(null);
  const [perfTarget, setPerfTarget] = useState<ContentItem | null>(null);
  const [perfNote, setPerfNote] = useState("");
  const [activeDrag, setActiveDrag] = useState<ContentItem | null>(null);
  const [f, setF] = useState({
    title: "",
    format: "post" as ContentFormat,
    platform: "Instagram",
    status: "idea" as ContentStatus,
    sourceProblemId: "",
    body: "",
  });

  const solved = state.problems.filter((p) => p.status === "solved");
  const ideas = useMemo(
    () =>
      solved.flatMap((p) =>
        contentIdeasForProblem(p).map((idea) => ({ ...idea, problem: p }))
      ),
    [solved]
  );

  const byStatus = (status: ContentStatus) =>
    state.contentItems.filter((c) => c.status === status);

  type EngineTopic = {
    id: string;
    title: string;
    hint: string;
    from: "pillar" | "value" | "cluster";
  };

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

  const ENGINE_FROM = {
    pillar: { icon: Quote, Loader2, BrainCircuit, label: "ركيزة رسالتك", cls: "text-fuchsia-300 bg-fuchsia-500/10" },
    value: { icon: Gem, label: "قيمة جذرية", cls: "text-amber-300 bg-amber-500/10" },
    cluster: { icon: Network, label: "تقاطع اهتمامات", cls: "text-emerald-300 bg-emerald-500/10" },
  } as const;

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

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  const calendar = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    const first = new Date(y, m, 1);
    const startPad = first.getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const byDay: Record<string, { item?: ContentItem; scheduled?: ContentItem }> = {};
    for (const c of state.contentItems) {
      if (c.status === "published") {
        const key = (c.publishedAt ?? "").slice(0, 10);
        if (key && !byDay[key]) byDay[key] = { item: c };
      } else if (c.status === "scheduled" && c.scheduledDate) {
        const key = c.scheduledDate.slice(0, 10);
        if (!key) continue;
        byDay[key] = { ...(byDay[key] ?? {}), scheduled: c };
      }
    }
    const cells: ({ day: number; item?: ContentItem; scheduled?: ContentItem })[] = [];
    for (let i = 0; i < startPad; i++) cells.push({ day: -1 });
    for (let d = 1; d <= daysInMonth; d++) {
      const dayKey = `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push({ day: d, ...(byDay[dayKey] ?? {}) });
    }
    return cells;
  }, [state.contentItems]);

  const addContent = () => {
    if (!f.title.trim()) return;
    actions.addContent({
      title: f.title.trim(),
      format: f.format,
      platform: f.platform || "عمومي",
      status: f.status,
      sourceProblemId: f.sourceProblemId || undefined,
      body: f.body,
    });
    setF({ title: "", format: "post", platform: "Instagram", status: "idea", sourceProblemId: "", body: "" });
    setAddOpen(false);
    if (f.status === "published") celebrate("message");
  };

  const openSchedule = (item: ContentItem) => {
    setScheduleTarget(item);
    const base = item.scheduledDate ?? new Date().toISOString().slice(0, 10);
    setScheduleDate(base.slice(0, 10));
  };

  const confirmSchedule = () => {
    if (!scheduleTarget || !scheduleDate) return;
    actions.updateContent(scheduleTarget.id, {
      status: "scheduled",
      scheduledDate: `${scheduleDate}T09:00:00.000Z`,
    });
    setScheduleTarget(null);
    celebrate("message");
  };

  const move = (item: ContentItem, next: ContentStatus | null) => {
    if (!next) return;
    if (next === "scheduled") {
      openSchedule(item);
      return;
    }
    if (next === "published") {
      if (item.status === "scheduled" && item.scheduledDate) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const target = new Date(item.scheduledDate);
        if (target > today) {
          setForcePublishTarget(item);
          return;
        }
      }
      actions.updateContent(item.id, { status: next });
      celebrate("solve");
      return;
    }
    actions.updateContent(item.id, { status: next });
  };

  const confirmPublish = () => {
    if (!forcePublishTarget) return;
    actions.updateContent(forcePublishTarget.id, { status: "published" });
    setForcePublishTarget(null);
    celebrate("solve");
  };

  const savePerf = () => {
    if (!perfTarget) return;
    actions.updateContent(perfTarget.id, { performanceNote: perfNote.trim() || undefined });
    setPerfTarget(null);
    celebrate("message");
  };

  const onDragStart = (e: DragEndEvent) => {
    const item = state.contentItems.find((x) => x.id === String(e.active.id));
    setActiveDrag(item ?? null);
  };

  const onDragEnd = (e: DragEndEvent) => {
    setActiveDrag(null);
    if (!e.over) return;
    const from = state.contentItems.find((x) => x.id === String(e.active.id));
    if (!from) return;
    const overId = String(e.over.id).replace("stage-", "");
    const overItem = state.contentItems.find((p) => p.id === overId);
    const isStage = String(e.over.id).startsWith("stage-");
    const to = isStage ? (overId as ContentStatus) : overItem?.status;
    if (!to || to === from.status || !PIPELINE.some((s) => s.status === to)) return;
    move(from, to);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        icon={<Clapperboard className="size-6" />}
        title="الاستوديو (Brand Studio)"
        subtitle="البيبايلاين بتاعك: من مشكلة محلولة → فكرة → محتوى منشور بينوّت رسالتك. كل دليل هنا بيتحط على جدار الرسالة."
        actions={
          <GradientButton onClick={() => setAddOpen(true)} className="gap-1.5">
            <Plus className="size-4" />
            محتوى جديد
          </GradientButton>
        }
      />

      {state.contentItems.length === 0 && solved.length === 0 ? (
        <EmptyState
          icon={<Clapperboard className="size-7" />}
          title="ابدأ من مشكلة محلولة"
          description="حل أول مشكلة في «بنك المشاكل» وهنا هيطلّع لك 3 زوايا محتوى جاهزة تبدأ بيها. خربشة، ثم بنشر، ثم دليل."
          action={
            <Button variant="outline" onClick={() => setAddOpen(true)} className="gap-1.5">
              <Plus className="size-4" />
              أضف محتوى يدوي
            </Button>
          }
        />
      ) : (
        <>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
          >
            <div className="flex gap-4 overflow-x-auto pb-2 thin-scrollbar">
              {PIPELINE.map((stage) => {
                const items = byStatus(stage.status);
                return (
                  <div key={stage.status} className="flex min-w-64 flex-1 flex-col gap-3">
                    <div className="mb-1 flex items-center gap-2 px-1">
                      <span className="size-2.5 rounded-full" style={{ background: stage.color }} />
                      <span className="text-sm font-black">{stage.label}</span>
                      <span className="font-feature-latin text-xs tabular-nums text-zinc-500">{items.length}</span>
                    </div>
                    <StageDrop id={stage.status}>
                      {items.length === 0 && (
                        <div className="px-2 py-8 text-center text-xs text-zinc-600">
                          فاضي — اسحب محتوى هنا
                        </div>
                      )}
                      {items.map((item) => {
                        const src = item.sourceProblemId
                          ? state.problems.find((p) => p.id === item.sourceProblemId)
                          : null;
                        return (
                          <ContentCard
                            key={item.id}
                            item={item}
                            src={src ?? null}
                            onDelete={() => setDeleteTarget(item)}
                            onMove={move}
                            onPerf={() => {
                              setPerfTarget(item);
                              setPerfNote(item.performanceNote ?? "");
                            }}
                            onScheduleClick={() => openSchedule(item)}
                          />
                        );
                      })}
                    </StageDrop>
                  </div>
                );
              })}
            </div>
<DragOverlay dropAnimation={null}>
            {activeDrag && <ContentCardPreview item={activeDrag} />}
          </DragOverlay>
        </DndContext>

        <GlassCard className="border-violet-400/20">
          <div className="mb-2 flex items-center gap-2">
            <Lightbulb className="size-4 text-violet-300" />
            <span className="text-sm font-black">محرك الموضوعات — من ركايزك وأدلتك</span>
          </div>
          <p className="mb-3 text-xs leading-relaxed text-zinc-500">
            دماغك عنده خامة متظبطة: ركايز رسالتك + قيمك الجذرية + تقاطعات اهتماماتك. كل واحد هنا
            بضغطة واحدة بيتحط في أول خانة البيبلاين كفكرة.
          </p>
          {engineTopics.length === 0 ? (
            <p className="text-sm text-zinc-500">
              أضف ركائز في صفحة الرسالة أو اهتمامات في محرك الشغف وهنا تظهر مقترحاتك.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              {engineTopics.map((t) => {
                const meta = ENGINE_FROM[t.from];
                return (
                  <div
                    key={t.id}
                    className="group flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-white/[0.02] p-3 transition hover:border-violet-400/30 hover:bg-white/[0.05]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className={cn("grid size-5 place-items-center rounded-md", meta.cls)}>
                          <meta.icon className="size-3" />
                        </span>
                        <span className="truncate text-sm font-bold">{t.title}</span>
                      </div>
                      <div className="mt-0.5 truncate text-[0.62rem] text-zinc-500">{t.hint}</div>
                    </div>
                    <Button size="sm" variant="outline" className="shrink-0" onClick={() => addEngineIdea(t)}>
                      <Plus className="size-3.5" />
                      فكرة
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </GlassCard>



          <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
            <div className="lg:col-span-5">
              <AiIdeationPanel />
            </div>
            <GlassCard className="lg:col-span-3">
              <div className="mb-3 flex items-center gap-2">
                <Sparkles className="size-4 text-amber-300" />
                <span className="text-sm font-black">مولّد الأفكار (من مشاكلك المحلولة)</span>
              </div>
              {ideas.length === 0 ? (
                <p className="text-sm text-zinc-500">
                  كل مشكلة محلولة بتحوّل لـ 3 زوايا محتوى: قصة، درس، وتصحيح مفهوم خاطئ.
                </p>
              ) : (
                <div className="space-y-2">
                  {ideas.map((idea) => (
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
                        onClick={() => {
                          actions.addStudioIdea({
                            title: idea.title,
                            description: `${idea.kind === "story" ? "صيغة قصة" : idea.kind === "lesson" ? "صيغة درس" : "تصحيح مفهوم"} — من ${idea.problem.title}`,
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
                        }}
                      >
                        <Plus className="size-3.5" />
                        فكرة
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </GlassCard>

            <GlassCard className="lg:col-span-2">
              <div className="mb-3 flex items-center gap-2">
                <CalendarDays className="size-4 text-violet-300" />
                <span className="text-sm font-black">تقويم النشر الشهري — بصمة إطلاق</span>
              </div>
              <div className="grid grid-cols-7 gap-1" dir="rtl">
                {["أحد", "إث", "ثل", "أر", "خم", "جم", "سب"].map((d) => (
                  <div key={d} className="pb-1 text-center text-[0.6rem] font-bold text-zinc-600">
                    {d}
                  </div>
                ))}
                {calendar.map((cell, i) => {
                  const hasContent = !!cell.item;
                  const hasScheduled = !!cell.scheduled;
                  return (
                    <div
                      key={i}
                      className={cn(
                        "grid aspect-square place-items-center rounded-lg text-[0.65rem]",
                        hasContent
                          ? "bg-brain-gradient/20 font-bold text-fuchsia-100 ring-1 ring-fuchsia-400/30"
                          : hasScheduled
                            ? "bg-amber-500/5 font-bold text-amber-200 ring-1 ring-amber-400/40 ring-dashed"
                            : cell.day < 0
                              ? "opacity-0"
                              : "bg-white/[0.02] text-zinc-700"
                      )}
                      title={cell.item?.title ?? cell.scheduled?.title}
                    >
                      <div className="text-center leading-none">
                        <div className="font-feature-latin tabular-nums">{cell.day < 0 ? "" : cell.day}</div>
                        {hasContent && <div className="mt-0.5 h-1 w-1 rounded-full bg-fuchsia-400" />}
                        {hasScheduled && <div className="mt-0.5 h-1 w-1 rounded-full bg-amber-400" />}
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 flex flex-wrap gap-3 text-[0.6rem] text-zinc-500">
                <span className="flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-fuchsia-400" /> منشور
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-400" /> مجداول (شبح)
                </span>
              </div>
            </GlassCard>
          </div>
        </>
      )}

      <IdeaBank />
      <PillarsMatrix />
      <Inspirations />

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">محتوى جديد</DialogTitle>
            <DialogDescription>
              لو مصدره مشكلة محلولة — هيتحسب تلقائيًا دليل على رسالتك.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <div>
              <Label className="text-xs text-zinc-500">العنوان / الفكرة</Label>
              <Input autoFocus placeholder="مثلاً: 5 حاجات اتعلمتها من أول مشروع ليا" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs text-zinc-500">الصيغة</Label>
                <Select value={f.format} onValueChange={(v) => setF({ ...f, format: v as ContentFormat })}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(FORMAT_LABELS) as ContentFormat[]).map((k) => (
                      <SelectItem key={k} value={k}>{FORMAT_LABELS[k]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs text-zinc-500">المنصة</Label>
                <Input value={f.platform} onChange={(e) => setF({ ...f, platform: e.target.value })} />
              </div>
            </div>
            <div>
              <Label className="text-xs text-zinc-500">المرحلة</Label>
              <Select value={f.status} onValueChange={(v) => setF({ ...f, status: v as ContentStatus })}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PIPELINE.map((p) => (
                    <SelectItem key={p.status} value={p.status}>{p.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {solved.length > 0 && (
              <div>
                <Label className="text-xs text-zinc-500">مصدره مشكلة محلولة؟</Label>
                <Select value={f.sourceProblemId} onValueChange={(v) => setF({ ...f, sourceProblemId: v ?? "" })}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="اختر مشكلة (اختياري)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">بدون مصدر</SelectItem>
                    {solved.map((p) => (
                      <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div>
              <Label className="text-xs text-zinc-500">مسودة (اختياري)</Label>
              <Textarea rows={3} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <GradientButton onClick={addContent} disabled={!f.title.trim()} className="gap-1.5">
              <Plus className="size-4" />
              إضافة
            </GradientButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={scheduleTarget !== null} onOpenChange={(o) => !o && setScheduleTarget(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">حدد معاد النشر</DialogTitle>
            <DialogDescription>
              خليك منتظم — ثبّت اليوم اللي المحتوى ده هينزل فيه. هيهبقى «شبح» في التقويم لحد ما تنشره.
            </DialogDescription>
          </DialogHeader>
          {scheduleTarget && (
            <div className="flex flex-col gap-3">
              <div className="rounded-xl border border-amber-400/20 bg-amber-500/10 p-3 text-sm font-bold text-amber-200">
                {scheduleTarget.title}
              </div>
              <div>
                <Label className="text-xs text-zinc-500">تاريخ النشر المحدد</Label>
                <Input type="date" value={scheduleDate} onChange={(e) => setScheduleDate(e.target.value)} />
              </div>
            </div>
          )}
          <DialogFooter>
            <GradientButton onClick={confirmSchedule} disabled={!scheduleDate} className="gap-1.5">
              <CalendarClock className="size-4" />
              جدوّلها
            </GradientButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={forcePublishTarget !== null}
        onOpenChange={(o) => !o && setForcePublishTarget(null)}
        title="معاد النشر لسه جاي"
        description={
          forcePublishTarget?.scheduledDate
            ? `مجدولة ليوم ${fmtDay(forcePublishTarget.scheduledDate)} — إنت لسه سبق المعاد. تفضل تنشرها دلوقتي؟`
            : ""
        }
        confirmLabel="انشر الآن رغم كده"
        onConfirm={confirmPublish}
      />

      <Dialog open={perfTarget !== null} onOpenChange={(o) => !o && setPerfTarget(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">سجّل أداء المنشور</DialogTitle>
            <DialogDescription>
              مشاهدات؟ تفاعلات؟ ملاحظة؟ سجّلها هنا لتعرف إيه اللي اشتغل — ده مقياس تطور اللهجة.
            </DialogDescription>
          </DialogHeader>
          {perfTarget && (
            <div className="flex flex-col gap-3">
              <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/10 p-3 text-sm font-bold text-emerald-200">
                {perfTarget.title}
              </div>
              <div>
                <Label className="text-xs text-zinc-500">ملاحظة الأداء</Label>
                <Textarea
                  rows={3}
                  value={perfNote}
                  onChange={(e) => setPerfNote(e.target.value)}
                  placeholder="مثلاً: 214 مشاهد، 12 تفاعل، رد فعل الأقوى على سؤالي في الآخر"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <GradientButton onClick={savePerf} className="gap-1.5">
              <Gauge className="size-4" />
              احفظ
            </GradientButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="احذف المحتوى؟"
        description={deleteTarget ? `«${deleteTarget.title}» هتتمسح من البيبلاين وجدار الرسالة.` : ""}
        confirmLabel="احذف"
        tone="destructive"
        onConfirm={() => deleteTarget && actions.deleteContent(deleteTarget.id)}
      />
    </div>
  );
}
