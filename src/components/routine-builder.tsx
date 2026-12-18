"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  Plus,
  Trash2,
  CalendarPlus,
  Clock,
  Check,
  Sparkles,
  ArrowUp,
  ArrowDown,
  Edit3,
} from "lucide-react";
import { useBrain } from "@/components/store";
import { RoutineBlueprint, RoutineBlueprintStep } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { uid } from "@/lib/db";

const DAY_LABELS = ["سبت", "أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة"];
const COLORS = [
  { key: "emerald", bg: "bg-emerald-500", text: "text-emerald-300", border: "border-emerald-500/30" },
  { key: "sky", bg: "bg-sky-500", text: "text-sky-300", border: "border-sky-500/30" },
  { key: "violet", bg: "bg-violet-500", text: "text-violet-300", border: "border-violet-500/30" },
  { key: "amber", bg: "bg-amber-500", text: "text-amber-300", border: "border-amber-500/30" },
  { key: "fuchsia", bg: "bg-fuchsia-500", text: "text-fuchsia-300", border: "border-fuchsia-500/30" },
  { key: "rose", bg: "bg-rose-500", text: "text-rose-300", border: "border-rose-500/30" },
];

const STARTER_ROUTINES: Omit<RoutineBlueprint, "id">[] = [
  {
    name: "روتين الصباح الهادئ",
    description: "بداية صافية بدون موبايل ترفع تركيزي وطاقتي أول اليوم.",
    color: "amber",
    defaultHour: 6,
    days: [0, 1, 2, 3, 4, 5, 6],
    steps: [
      { id: "st_1", title: "استيقاظ + كوب ماء", durationMinutes: 5 },
      { id: "st_2", title: "صلاة الفجر وأذكار الصباح", durationMinutes: 15 },
      { id: "st_3", title: "قراءة أو تخطيط سريع لليوم", durationMinutes: 15 },
    ],
  },
  {
    name: "روتين إغلاق المساء",
    description: "تهدئة العقل ومراجعة اليوم قبل النوم بساعة.",
    color: "violet",
    defaultHour: 22,
    days: [0, 1, 2, 3, 4, 5, 6],
    steps: [
      { id: "st_4", title: "مراجعة إنجازات اليوم", durationMinutes: 5 },
      { id: "st_5", title: "كتابة سطرين يوميات", durationMinutes: 10 },
      { id: "st_6", title: "تجهيز أول مهمة لبكرة", durationMinutes: 5 },
    ],
  },
];

function hourText(h: number): string {
  const period = h >= 12 ? "م" : "ص";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:00 ${period}`;
}

export function RoutineBuilder({ weekKey }: { weekKey: string }) {
  const { state, actions } = useBrain();
  const blueprints = state.routineBlueprints || [];

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState("emerald");
  const [defaultHour, setDefaultHour] = useState(6);
  const [days, setDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [steps, setSteps] = useState<RoutineBlueprintStep[]>([]);
  const [newStepTitle, setNewStepTitle] = useState("");
  const [newStepMin, setNewStepMin] = useState(10);
  const [formOpen, setFormOpen] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setDescription("");
    setColor("emerald");
    setDefaultHour(6);
    setDays([0, 1, 2, 3, 4, 5, 6]);
    setSteps([]);
    setNewStepTitle("");
    setNewStepMin(10);
    setFormOpen(false);
  };

  const openEdit = (bp: RoutineBlueprint) => {
    setEditingId(bp.id);
    setName(bp.name);
    setDescription(bp.description || "");
    setColor(bp.color || "emerald");
    setDefaultHour(bp.defaultHour);
    setDays(bp.days || [0, 1, 2, 3, 4, 5, 6]);
    setSteps(bp.steps || []);
    setFormOpen(true);
  };

  const addStep = () => {
    if (!newStepTitle.trim()) return;
    setSteps((prev) => [
      ...prev,
      { id: uid("rbps"), title: newStepTitle.trim(), durationMinutes: Math.max(1, newStepMin) },
    ]);
    setNewStepTitle("");
  };

  const moveStep = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= steps.length) return;
    const copy = [...steps];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setSteps(copy);
  };

  const saveBlueprint = () => {
    if (!name.trim()) {
      toast.error("اكتب اسم الروتين الأول.");
      return;
    }
    if (steps.length === 0) {
      toast.error("ضيف خطوة واحدة على الأقل للروتين.");
      return;
    }
    const payload = {
      name: name.trim(),
      description: description.trim() || undefined,
      color,
      defaultHour,
      days: days.length > 0 ? days : [0, 1, 2, 3, 4, 5, 6],
      steps,
    };
    if (editingId) {
      actions.updateRoutineBlueprint(editingId, payload);
      toast.success("تم تحديث الروتين بنجاح.");
    } else {
      actions.addRoutineBlueprint(payload);
      toast.success("تم حفظ الروتين الجديد!");
    }
    resetForm();
  };

  const totalFormMin = steps.reduce((acc, s) => acc + (s.durationMinutes || 0), 0);

  return (
    <div className="flex flex-col gap-3 text-right" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[0.72rem] text-zinc-400 leading-relaxed">
          ارسم الصورة المثالية لروتينك بالخطوات والمدد، ونزّله في جدولك الأسبوعي بضغطة واحدة.
        </p>
        {!formOpen && (
          <Button
            type="button"
            size="sm"
            onClick={() => setFormOpen(true)}
            className="h-8 gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
          >
            <Plus className="size-3.5" />
            <span>روتين جديد</span>
          </Button>
        )}
      </div>

      {/* Form */}
      {formOpen && (
        <div className="flex flex-col gap-3 rounded-xl border border-emerald-500/30 bg-emerald-950/10 p-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="اسم الروتين (مثلاً: روتين الصباح)"
              className="h-8 bg-black/40 border-white/10 text-xs"
            />
            <div className="flex items-center gap-1.5">
              <span className="text-[0.68rem] text-zinc-400 shrink-0">يبدأ الساعة:</span>
              <div className="flex items-center gap-1 overflow-x-auto thin-scrollbar">
                {[5, 6, 7, 8, 9, 14, 17, 20, 21, 22].map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => setDefaultHour(h)}
                    className={cn(
                      "px-2 py-1 rounded text-[0.62rem] font-mono border shrink-0 cursor-pointer",
                      defaultHour === h
                        ? "bg-emerald-500/25 border-emerald-400 text-emerald-200 font-bold"
                        : "bg-black/40 border-white/10 text-zinc-400"
                    )}
                  >
                    {h}:00
                  </button>
                ))}
              </div>
            </div>
          </div>

          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="الصورة المثالية للروتين (ليه بتعمله؟ وإحساسك بعد ما يخلص؟)"
            rows={2}
            className="bg-black/40 border-white/10 text-xs resize-none"
          />

          {/* Days & Colors */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              {DAY_LABELS.map((lbl, idx) => {
                const active = days.includes(idx);
                return (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() =>
                      setDays((prev) =>
                        prev.includes(idx) ? prev.filter((d) => d !== idx) : [...prev, idx].sort()
                      )
                    }
                    className={cn(
                      "px-2 py-0.5 rounded-md text-[0.64rem] font-bold border transition cursor-pointer",
                      active
                        ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-200"
                        : "border-white/10 bg-black/30 text-zinc-500"
                    )}
                  >
                    {lbl}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-1">
              {COLORS.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setColor(c.key)}
                  className={cn(
                    "size-5 rounded-full transition cursor-pointer",
                    c.bg,
                    color === c.key ? "ring-2 ring-white scale-110" : "opacity-50 hover:opacity-80"
                  )}
                />
              ))}
            </div>
          </div>

          {/* Steps Builder */}
          <div className="flex flex-col gap-1.5 rounded-lg border border-white/10 bg-black/30 p-2.5">
            <div className="flex items-center justify-between text-[0.68rem]">
              <span className="font-bold text-zinc-200">خطوات الروتين بالترتيب</span>
              <span className="font-mono text-emerald-300">الإجمالي: {totalFormMin} دقيقة</span>
            </div>

            {steps.map((st, idx) => (
              <div
                key={st.id}
                className="flex items-center justify-between gap-2 rounded-md border border-white/5 bg-white/[0.03] px-2 py-1.5 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[0.65rem] font-mono text-zinc-500">{idx + 1}.</span>
                  <span className="truncate text-zinc-200">{st.title}</span>
                  <span className="shrink-0 font-mono text-[0.62rem] text-emerald-300">
                    {st.durationMinutes} د
                  </span>
                </div>
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => moveStep(idx, -1)}
                    className="p-1 text-zinc-500 hover:text-white cursor-pointer"
                  >
                    <ArrowUp className="size-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveStep(idx, 1)}
                    className="p-1 text-zinc-500 hover:text-white cursor-pointer"
                  >
                    <ArrowDown className="size-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSteps((prev) => prev.filter((x) => x.id !== st.id))}
                    className="p-1 text-zinc-500 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="size-3" />
                  </button>
                </div>
              </div>
            ))}

            <div className="flex items-center gap-1.5 pt-1">
              <Input
                value={newStepTitle}
                onChange={(e) => setNewStepTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addStep();
                  }
                }}
                placeholder="اكتب الخطوة (مثلاً: أذكار الصباح)"
                className="h-7 flex-1 bg-black/50 border-white/10 text-xs"
              />
              <Input
                type="number"
                min={1}
                max={180}
                value={newStepMin}
                onChange={(e) => setNewStepMin(Number(e.target.value) || 5)}
                className="h-7 w-16 bg-black/50 border-white/10 text-xs font-mono text-center"
              />
              <span className="text-[0.65rem] text-zinc-500 shrink-0">د</span>
              <Button type="button" size="sm" onClick={addStep} className="h-7 px-2.5 text-xs">
                <Plus className="size-3.5" />
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={resetForm} className="text-xs h-7">
              إلغاء
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={saveBlueprint}
              className="gap-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold h-7"
            >
              <Check className="size-3.5" />
              <span>{editingId ? "حفظ التعديلات" : "حفظ الروتين"}</span>
            </Button>
          </div>
        </div>
      )}

      {/* Existing Blueprints */}
      {blueprints.length === 0 && !formOpen ? (
        <div className="flex flex-col items-center gap-2.5 rounded-xl border border-dashed border-white/15 bg-white/[0.015] p-5 text-center">
          <Sparkles className="size-6 text-emerald-400" />
          <p className="text-xs font-bold text-zinc-200">لسه مفيش روتين مصمم</p>
          <p className="text-[0.68rem] text-zinc-500 max-w-sm">
            ابدأ من الصفر أو ضيف قوالب جاهزة لروتين الصباح والمساء وعدّل عليها براحتك.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            {STARTER_ROUTINES.map((tpl) => (
              <Button
                key={tpl.name}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  actions.addRoutineBlueprint({
                    ...tpl,
                    steps: tpl.steps.map((s) => ({ ...s, id: uid("rbps") })),
                  });
                  toast.success(`تم إضافة «${tpl.name}»!`);
                }}
                className="h-7 text-xs border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
              >
                + {tpl.name}
              </Button>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2.5">
          {blueprints.map((bp) => {
            const c = COLORS.find((x) => x.key === bp.color) || COLORS[0];
            const totalMin = bp.steps.reduce((acc, s) => acc + (s.durationMinutes || 0), 0);
            return (
              <div
                key={bp.id}
                className={cn("rounded-xl border bg-white/[0.02] p-3 flex flex-col gap-2", c.border)}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={cn("size-2.5 rounded-full shrink-0", c.bg)} />
                      <span className="font-black text-sm text-white truncate">{bp.name}</span>
                      <Badge variant="outline" className="text-[0.6rem] font-mono border-white/10 text-zinc-300 gap-1">
                        <Clock className="size-2.5" />
                        {totalMin} د · {hourText(bp.defaultHour)}
                      </Badge>
                    </div>
                    {bp.description && (
                      <p className="text-[0.68rem] text-zinc-400 mt-1">{bp.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        actions.applyRoutineBlueprintToWeek(weekKey, bp.id);
                        toast.success(`تم تنزيل «${bp.name}» في الجدول الأسبوعي!`);
                      }}
                      className="h-7 gap-1 px-2 text-[0.68rem] border-emerald-500/30 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20"
                    >
                      <CalendarPlus className="size-3" />
                      <span>إضافة للجدول</span>
                    </Button>
                    <button
                      type="button"
                      onClick={() => openEdit(bp)}
                      className="p-1.5 text-zinc-400 hover:text-white cursor-pointer"
                      title="تعديل"
                    >
                      <Edit3 className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        actions.deleteRoutineBlueprint(bp.id);
                        toast.success("تم حذف الروتين");
                      }}
                      className="p-1.5 text-zinc-400 hover:text-rose-400 cursor-pointer"
                      title="حذف"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1 border-t border-white/5">
                  {bp.steps.map((st, idx) => (
                    <span
                      key={st.id}
                      className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-black/40 px-2 py-0.5 text-[0.64rem] text-zinc-300"
                    >
                      <span className="font-mono text-zinc-500">{idx + 1}.</span>
                      <span>{st.title}</span>
                      <span className={cn("font-mono font-bold", c.text)}>{st.durationMinutes}د</span>
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
