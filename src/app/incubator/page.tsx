"use client";

import { useMemo, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Flower2,
  Sprout,
  GraduationCap,
  Bird,
  Thermometer,
  Plus,
  Pin,
  Sun,
  Archive,
  Trash2,
  Check,
  PartyPopper,
  Eye,
} from "lucide-react";
import { useBrain } from "@/components/store";
import { ParkedItem, WhyParked } from "@/lib/types";
import { monthKey } from "@/lib/db";
import {
  warmth,
  reviveConditionsDue,
  incubatorRitualDue,
  coolingParked,
  incubatorPulse,
} from "@/lib/derive";
import {
  GlassCard,
  PageHeader,
  SectionLabel,
  GradientButton,
  celebrate,
  fmtDate,
} from "@/components/ui-extras";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ParkDialog } from "@/components/park-dialog";

const WHY_LABEL: Record<WhyParked, string> = {
  time: "وقت",
  focus: "تركيز على رسالتي",
  void: "مظروف",
  done: "جربته وكفاية",
};

export default function IncubatorPage() {
  const { state, actions } = useBrain();
  const [parkOpen, setParkOpen] = useState(false);
  const [visitOpen, setVisitOpen] = useState(false);
  const [reviveId, setReviveId] = useState<string | null>(null);
  const [gradId, setGradId] = useState<string | null>(null);
  const [relId, setRelId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [resolved, setResolved] = useState<Set<string>>(new Set());

  const incubating = useMemo(
    () =>
      state.parkedItems
        .filter((p) => p.status === "incubating")
        .sort((a, b) => warmth(b).value - warmth(a).value),
    [state.parkedItems]
  );
  const graduated = state.parkedItems.filter((p) => p.status === "graduated");
  const released = state.parkedItems.filter((p) => p.status === "released");
  const due = useMemo(() => incubatorRitualDue(state), [state]);
  const cooling = useMemo(() => coolingParked(state, 3), [state]);
  const pulse = useMemo(() => incubatorPulse(state), [state]);

  const markResolved = (id: string) => {
    setResolved((prev) => new Set(prev).add(id));
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        icon={<Flower2 className="size-6" />}
        title="حضانة الشغف (Passion Incubator)"
        subtitle="مش بتسيبه. بتحطه في مكان دافي — وبتحدد ظروف صحوته بنفسك، مش بالمزاج."
        actions={
          <GradientButton onClick={() => setParkOpen(true)} className="gap-1.5">
            <Plus className="size-4" />
            حطّ حاجة في الحضانة
          </GradientButton>
        }
      />

      {due && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <GlassCard className="border-amber-400/25">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="grid size-10 place-items-center rounded-xl bg-amber-500/15 text-amber-300">
                  <PartyPopper className="size-5" />
                </div>
                <div>
                  <div className="text-sm font-black">الحضانة محتاجة شوية دفا</div>
                  <p className="text-xs text-zinc-400">
                    أول سبت في الشهر — زور الحضانة ١٠ دقايق. دي لقاء مش واجب.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setVisitOpen(true)}
                className="flex items-center gap-1.5 rounded-lg bg-brain-gradient px-4 py-2 text-sm font-bold text-white transition hover:opacity-90"
              >
                <Eye className="size-4" />
                ابدأ الزيارة
              </button>
            </div>
          </GlassCard>
        </motion.div>
      )}

      {pulse.count > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
          <Thermometer className="size-3.5 text-amber-300" />
          <span>
            {pulse.count} عنصر دافي في الحضانة
            {pulse.warmest && (
              <>
                {" "}· الأدفى الآن:{" "}
                <span className="font-bold text-amber-300">{pulse.warmest.name}</span> (
                <span className="font-feature-latin tabular-nums">{pulse.warmest.value}%</span>)
              </>
            )}
            {pulse.lastVisitDays !== null && (
              <span> · آخر زيارة: <span className="font-feature-latin tabular-nums">{pulse.lastVisitDays === 0 ? "النهاردة" : `${pulse.lastVisitDays} يوم`}</span></span>
            )}
          </span>
        </div>
      )}

      <div>
        <SectionLabel>
          <Thermometer className="size-4 text-amber-300" />
          الرف الدافي — من الأحر للأبرد
        </SectionLabel>
        {incubating.length === 0 ? (
          <GlassCard>
            <div className="flex flex-col items-center gap-3 py-4 text-center">
              <Flower2 className="size-7 text-zinc-600" />
              <p className="text-sm text-zinc-500">
                الحضانة فاضية — كل شغفك شغال ودمه عالي. وفي نفس الوقت: وقف شيء بوعي = قرار، مش فشل.
              </p>
            </div>
          </GlassCard>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {incubating.map((item) => {
                const w = warmth(item);
                const dueCount = reviveConditionsDue(item);
                return (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.92 }}
                  >
                    <ParkedCard
                      item={item}
                      w={w}
                      dueCount={dueCount}
                      editing={editId === item.id}
                      onToggleEdit={() => setEditId(editId === item.id ? null : item.id)}
                      onRevive={() => setReviveId(item.id)}
                      onGraduate={() => setGradId(item.id)}
                      onRelease={() => setRelId(item.id)}
                      onAddCondition={(c) => actions.addReviveCondition(item.id, c)}
                      onToggleCond={(condId) => actions.toggleReviveConditionMet(item.id, condId)}
                      onTogglePin={() => actions.updateParkedItem(item.id, { pinned: !item.pinned })}
                      onImportance={(v) => actions.updateParkedItem(item.id, { importance: v })}
                    />
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>

      {(graduated.length > 0 || released.length > 0) && (
        <div className="flex flex-col gap-6">
          {graduated.length > 0 && (
            <div>
              <SectionLabel>
                <Archive className="size-4 text-emerald-300" />
                قاعة الشكر — حاجات سابت أثر فيك
              </SectionLabel>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {graduated.map((item) => (
                  <GlassCard key={item.id} className="border-emerald-400/15">
                    <div className="flex items-center gap-2">
                      <span className="grid size-8 place-items-center rounded-lg bg-emerald-500/15 text-emerald-300">
                        <Check className="size-4" />
                      </span>
                      <div>
                        <div className="text-sm font-black">{item.name}</div>
                        <div className="text-[0.6rem] text-zinc-500">
                          {fmtDate(item.parkDate)} ← اتعلمته وخلاص
                        </div>
                      </div>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-zinc-400">{item.farewellNote ?? "كل شيء هنا ساب أثر فيك."}</p>
                    {item.graduatedNoteId && (
                      <a href="/library" className="mt-2 inline-block text-[0.65rem] font-bold text-emerald-300 hover:underline">
                        المذكرة في المكتبة ←
                      </a>
                    )}
                  </GlassCard>
                ))}
              </div>
            </div>
          )}

          {released.length > 0 && (
            <div>
              <SectionLabel>
                <Bird className="size-4 text-rose-300" />
                سلة الوداع (قابل للاسترجاع ٣٠ يوم)
              </SectionLabel>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {released.map((item) => (
                  <GlassCard key={item.id} className="border-rose-400/15">
                    <div className="text-sm font-black line-through decoration-rose-400/40">
                      {item.name}
                    </div>
                    {item.farewellNote && (
                      <p className="mt-1 text-xs leading-relaxed text-zinc-400">«{item.farewellNote}»</p>
                    )}
                    <div className="mt-2 flex gap-2">
                      <Button size="sm" variant="outline" className="gap-1 text-[0.65rem]" onClick={() => actions.recoverParked(item.id)}>
                        <Sun className="size-3.5" />
                        رجّعه
                      </Button>
                      <Button size="sm" variant="ghost" className="gap-1 text-[0.65rem] text-rose-300" onClick={() => actions.deleteParked(item.id)}>
                        <Trash2 className="size-3.5" />
                        احذف نهائيًا
                      </Button>
                    </div>
                  </GlassCard>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <ParkDialog open={parkOpen} onOpenChange={setParkOpen} />

      {/* Visit flow */}
      <Dialog open={visitOpen} onOpenChange={setVisitOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">زيارة الحضانة — ١٠ دقايق دفا</DialogTitle>
            <DialogDescription>
              أصعب ٣ عناصر بيبرّدوا. خد قرار واحد لكل واحد منهم — قرار مش نزوة.
            </DialogDescription>
          </DialogHeader>
          <div className="flex max-h-[50vh] flex-col gap-3 overflow-y-auto px-0.5">
            {cooling.length === 0 && (
              <p className="rounded-xl border border-white/8 bg-white/[0.02] p-4 text-center text-sm text-zinc-500">
                مفيش حاجة بتبرّد — الحضانة كلها دافية. اتفضل سُكّر الشاي.
              </p>
            )}
            {cooling.map((item) => {
              const w = warmth(item);
              const isResolved = resolved.has(item.id);
              return (
                <div key={item.id} className={cn("rounded-xl border p-3", isResolved ? "border-emerald-400/30 bg-emerald-500/[0.06]" : "border-amber-400/25 bg-amber-500/[0.05]")}>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-sm font-bold">{item.name}</span>
                    <span className={cn("flex items-center gap-1 text-[0.62rem] font-bold", isResolved ? "text-emerald-300" : "text-amber-300")}>
                      {isResolved ? <Check className="size-3" /> : <Thermometer className="size-3" />}
                      {isResolved ? "اتحل" : `${w.level} · ${w.value}%`}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={() => { actions.updateParkedItem(item.id, { pinned: !item.pinned }); markResolved(item.id); }}
                      className={cn("flex items-center gap-1 rounded-full border px-2.5 py-1 text-[0.65rem] font-bold transition", item.pinned ? "border-amber-400/40 bg-amber-500/15 text-amber-200" : "border-white/10 text-zinc-400 hover:text-amber-200")}
                    >
                      <Pin className="size-3" />
                      {item.pinned ? "مثبّت" : "ودّيه"}
                    </button>
                    <button onClick={() => { setReviveId(item.id); markResolved(item.id); }} className="flex items-center gap-1 rounded-full border border-violet-400/30 bg-violet-500/10 px-2.5 py-1 text-[0.65rem] font-bold text-violet-200 transition hover:bg-violet-500/20">
                      <Sprout className="size-3" />
                      صحيّه
                    </button>
                    <button onClick={() => { setGradId(item.id); markResolved(item.id); }} className="flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-1 text-[0.65rem] font-bold text-emerald-200 transition hover:bg-emerald-500/20">
                      <GraduationCap className="size-3" />
                      اتعلمته
                    </button>
                    <button onClick={() => { setRelId(item.id); markResolved(item.id); }} className="flex items-center gap-1 rounded-full border border-rose-400/30 bg-rose-500/10 px-2.5 py-1 text-[0.65rem] font-bold text-rose-200 transition hover:bg-rose-500/20">
                      <Bird className="size-3" />
                      سايبه
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          <DialogFooter>
            <Button
              size="sm"
              variant="outline"
              disabled={cooling.length > 0 && resolved.size < cooling.length}
              onClick={() => {
                actions.confirmIncubatorRitual(monthKey(new Date().toISOString()));
                celebrate("streak");
                setVisitOpen(false);
                setResolved(new Set());
              }}
              className="gap-1.5"
            >
              <Check className="size-4" />
              أنهي الزيارة واختم الدوشة
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ReviveDialog
        item={state.parkedItems.find((p) => p.id === reviveId) ?? null}
        onOpenChange={(o) => !o && setReviveId(null)}
        onDone={() => { markResolved(reviveId ?? ""); setReviveId(null); }}
      />
      <GraduateDialog
        item={state.parkedItems.find((p) => p.id === gradId) ?? null}
        onOpenChange={(o) => !o && setGradId(null)}
        onDone={() => { markResolved(gradId ?? ""); setGradId(null); }}
      />
      <ReleaseDialog
        item={state.parkedItems.find((p) => p.id === relId) ?? null}
        onOpenChange={(o) => !o && setRelId(null)}
        onDone={() => { markResolved(relId ?? ""); setRelId(null); }}
      />
    </div>
  );
}

function ParkedCard({
  item,
  w,
  dueCount,
  editing,
  onToggleEdit,
  onRevive,
  onGraduate,
  onRelease,
  onAddCondition,
  onToggleCond,
  onTogglePin,
  onImportance,
}: {
  item: ParkedItem;
  w: { value: number; level: string; color: string };
  dueCount: number;
  editing: boolean;
  onToggleEdit: () => void;
  onRevive: () => void;
  onGraduate: () => void;
  onRelease: () => void;
  onAddCondition: (c: { type: "date" | "life-event" | "milestone" | "manual"; description: string; targetDate?: string }) => void;
  onToggleCond: (condId: string) => void;
  onTogglePin: () => void;
  onImportance: (v: number) => void;
}) {
  const [daysAgo, setDaysAgo] = useState(0);
  useEffect(() => {
    const update = () =>
      setDaysAgo(Math.max(0, Math.round((Date.now() - new Date(item.parkDate).getTime()) / 86400000)));
    update();
    const t = setInterval(update, 60000);
    return () => clearInterval(t);
  }, [item.parkDate]);
  return (
    <GlassCard hover className={cn("flex h-full flex-col gap-3", dueCount > 0 && "border-amber-400/40")}>
      {dueCount > 0 && (
        <div className="flex items-center gap-1.5 rounded-lg bg-amber-500/15 px-2 py-1 text-[0.6rem] font-bold text-amber-200">
          <span className="size-1.5 animate-pulse rounded-full bg-amber-300" />
          ظرف صحوة حان وقته — راجعه
        </div>
      )}
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-base font-black">{item.name}</div>
          <div className="mt-0.5 flex items-center gap-1.5 text-[0.62rem] text-zinc-500">
            {item.category && <Badge variant="outline" className="bg-white/[0.02]">{item.category}</Badge>}
            <span>{WHY_LABEL[item.whyParked]}</span>
            <span>· من <span className="font-feature-latin tabular-nums">{daysAgo}</span> يوم</span>
          </div>
        </div>
        <div className="text-end">
          <div className="text-[0.6rem] text-zinc-500">{w.level}</div>
          <div className="font-feature-latin text-lg font-black tabular-nums" style={{ color: w.color }}>
            {w.value}%
          </div>
        </div>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/5">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${w.value}%` }}
          transition={{ duration: 0.6 }}
          className="h-full rounded-full"
          style={{
            background:
              w.value >= 60
                ? "linear-gradient(to right, #f59e0b, #fbbf24)"
                : w.value >= 35
                  ? "linear-gradient(to right, #f97316, #fb923c)"
                  : "linear-gradient(to right, #3b82f6, #60a5fa)",
          }}
        />
      </div>
      {item.description && <p className="text-xs leading-relaxed text-zinc-400">{item.description}</p>}

      {item.reviveConditions.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {item.reviveConditions.map((c) => {
            const due = !c.met && c.type === "date" && !!c.targetDate && c.targetDate <= new Date().toISOString().slice(0, 10);
            return (
              <button
                key={c.id}
                onClick={() => onToggleCond(c.id)}
                title="اضغط لتحديد إنه تحقق"
                className={cn(
                  "flex items-center gap-1 rounded-full border px-2 py-0.5 text-[0.6rem] font-bold transition",
                  c.met
                    ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                    : due
                      ? "border-amber-400/50 bg-amber-500/15 text-amber-200 animate-pulse"
                      : "border-white/10 text-zinc-400"
                )}
              >
                {c.met && <Check className="size-2.5" />}
                {c.type === "date" ? "التاريخ: " : c.type === "life-event" ? "حدث: " : c.type === "milestone" ? "صبح: " : "يدوي: "}
                {c.description || c.targetDate}
              </button>
            );
          })}
        </div>
      )}

      {editing && (
        <div className="flex flex-col gap-2 rounded-xl border border-white/8 bg-white/[0.02] p-2.5">
          <div className="flex items-center gap-2">
            <span className="text-[0.6rem] text-zinc-500">أهميته ليك:</span>
            <Slider value={[item.importance]} min={1} max={10} className="flex-1" onValueChange={(v) => onImportance(Array.isArray(v) ? (v[0] ?? 5) : v)} />
            <span className="font-feature-latin text-xs font-bold tabular-nums text-amber-300">{item.importance}</span>
          </div>
          {item.reviveConditions.length < 3 && (
            <div className="flex items-center gap-1.5">
              <Input
                className="h-8 flex-1 text-[0.7rem]"
                placeholder="شرط صحوة جديد (لما...)"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.target as HTMLInputElement).value.trim()) {
                    onAddCondition({ type: "manual", description: (e.target as HTMLInputElement).value.trim() });
                    (e.target as HTMLInputElement).value = "";
                  }
                }}
              />
            </div>
          )}
        </div>
      )}

      <div className="mt-auto flex flex-wrap items-center gap-1.5">
        <button
          onClick={onTogglePin}
          className={cn(
            "flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[0.65rem] font-bold transition",
            item.pinned ? "border-amber-400/40 bg-amber-500/15 text-amber-200" : "border-white/10 text-zinc-500 hover:text-amber-200"
          )}
          title={item.pinned ? "هدّي دفاه" : "ثبّت الدفا"}
        >
          <Pin className="size-3.5" />
          {item.pinned ? "مثبّت" : "ثبّت"}
        </button>
        <button onClick={onToggleEdit} className={cn("flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[0.65rem] font-bold transition", editing ? "border-white/25 text-zinc-200" : "border-white/10 text-zinc-500 hover:text-zinc-300")}>
          <Thermometer className="size-3.5" />
          عدّل
        </button>
        <div className="ms-auto flex gap-1.5">
          <button onClick={onRevive} className="flex items-center gap-1 rounded-lg bg-violet-500/15 px-2 py-1.5 text-[0.65rem] font-bold text-violet-200 transition hover:bg-violet-500/25">
            <Sprout className="size-3.5" />
            صحيّه
          </button>
          <button onClick={onGraduate} className="flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2 py-1.5 text-[0.65rem] font-bold text-emerald-200 transition hover:bg-emerald-500/25">
            <GraduationCap className="size-3.5" />
            اتعلمته
          </button>
          <button onClick={onRelease} className="flex items-center gap-1 rounded-lg bg-rose-500/15 px-2 py-1.5 text-[0.65rem] font-bold text-rose-300 transition hover:bg-rose-500/25">
            <Bird className="size-3.5" />
            سايبه
          </button>
        </div>
      </div>
    </GlassCard>
  );
}

function ReviveDialog({ item, onOpenChange, onDone }: { item: ParkedItem | null; onOpenChange: (o: boolean) => void; onDone: () => void }) {
  const { actions } = useBrain();
  if (!item) return null;
  return (
    <Dialog open={!!item} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-bold">
            <Sprout className="size-5 text-violet-300" />
            صحيح «{item.name}»؟
          </DialogTitle>
          <DialogDescription>
            «رجع من الحضانة» — هيرجع لمحرك الشغف كاهتمام، وبحماس معزّز.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2">
          {item.reviveConditions.length === 0 ? (
            <p className="rounded-lg border border-dashed border-white/10 p-2 text-xs text-zinc-500">
              مفيش شروط صحوة — صحّح إنك عايز ترجعه بجد.
            </p>
          ) : (
            item.reviveConditions.map((c) => {
              const due = !c.met && c.type === "date" && !!c.targetDate;
              return (
                <label key={c.id} className="flex items-center gap-2 rounded-lg border border-white/8 bg-white/[0.02] p-2 text-xs">
                  <Checkbox checked={!!c.met} onCheckedChange={() => actions.toggleReviveConditionMet(item.id, c.id)} />
                  <span className={cn(c.met && "line-through opacity-60")}>{c.description || c.targetDate}{due && " (وقت الحان)"}</span>
                </label>
              );
            })
          )}
        </div>
        <DialogFooter>
          <button
            onClick={() => { actions.reviveParked(item.id); celebrate("solve"); onDone(); }}
            className="flex items-center gap-1.5 rounded-lg bg-brain-gradient px-4 py-2 text-sm font-bold text-white transition hover:opacity-90"
          >
            <Sprout className="size-4" />
            رجّعه للمحرك
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function GraduateDialog({ item, onOpenChange, onDone }: { item: ParkedItem | null; onOpenChange: (o: boolean) => void; onDone: () => void }) {
  const { actions } = useBrain();
  const [note, setNote] = useState("");
  const [skill, setSkill] = useState("");
  if (!item) return null;
  return (
    <Dialog open={!!item} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-bold">
            <GraduationCap className="size-5 text-emerald-300" />
            «{item.name}» اتعلمته وخلاص؟
          </DialogTitle>
          <DialogDescription>
            هايتحوّل لمذكرة في المكتبة — وبيتمسح اسمه من الرف ويروح قاعة الشكر. كل حاجة هنا سابت أثر فيك.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3">
          <div>
            <Label className="text-xs text-zinc-500">فصول اتعلمتها منه (هدية للمكتبة)</Label>
            <Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder={`مثلاً:\n- عرّفني على عالم التكوين\n- علمني الدقة قبل السرعة`} />
          </div>
          <div>
            <Label className="text-xs text-zinc-500">مهارة مشتركة تستحق تسجيل؟ (اختياري)</Label>
            <Input value={skill} onChange={(e) => setSkill(e.target.value)} placeholder="مثلاً: معايرة الألوان" />
          </div>
        </div>
        <DialogFooter>
          <button
            onClick={() => { actions.graduateParked(item.id, { noteText: note, skillName: skill }); celebrate("solve"); onDone(); }}
            className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-bold text-white transition hover:opacity-90"
          >
            <Archive className="size-4" />
            اتعلّمته — خليه في القاعة
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ReleaseDialog({ item, onOpenChange, onDone }: { item: ParkedItem | null; onOpenChange: (o: boolean) => void; onDone: () => void }) {
  const { actions } = useBrain();
  const [farewell, setFarewell] = useState("");
  if (!item) return null;
  return (
    <Dialog open={!!item} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-bold">
            <Bird className="size-5 text-rose-300" />
            سايبه بسلام
          </DialogTitle>
          <DialogDescription>
            سطر وداع واحد — مش فشل، دي مساحة فاضت لمشوارك الحالي. وقابل للاسترجاع ٣٠ يوم.
          </DialogDescription>
        </DialogHeader>
        <div>
          <Label className="text-xs text-zinc-500">سطر الوداع</Label>
          <Textarea rows={2} value={farewell} onChange={(e) => setFarewell(e.target.value)} placeholder="مثلاً: كان ليا وقت حلو، بس مش مكانه دلوقتي." />
        </div>
        <DialogFooter>
          <button
            disabled={!farewell.trim()}
            onClick={() => { actions.releaseParked(item.id, farewell); onDone(); }}
            className="flex items-center gap-1.5 rounded-lg bg-rose-500/80 px-4 py-2 text-sm font-bold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Bird className="size-4" />
            سايبه بسلام
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
