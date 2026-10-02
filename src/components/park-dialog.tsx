"use client";

import { useState } from "react";
import { Link2, Plus, Trash2, Snowflake } from "lucide-react";
import { useBrain } from "@/components/store";
import { Interest, WhyParked } from "@/lib/types";
import { celebrate } from "@/components/ui-extras";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const WHY_OPTIONS: { value: WhyParked; label: string; desc: string }[] = [
  { value: "time", label: "وقت", desc: "مش وقته دلوقتي — محتاج مساحة تخلص الأول" },
  { value: "focus", label: "تركيز على رسالتي", desc: "مندمج في رسالتي وده بعيد عنها مؤقتًا" },
  { value: "void", label: "مظروف / خانق", desc: "كان بيلفّني وموهمني بدل ما يخدم رحلتي" },
  { value: "done", label: "جربته وكفاية", desc: "استنفدت منه اللي كان فيه ليا" },
];

interface Cond {
  type: "date" | "life-event" | "milestone" | "manual";
  description: string;
  targetDate?: string;
  goalMilestoneId?: string;
}

export function ParkDialog({
  open,
  onOpenChange,
  source,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  source?: Interest;
}) {
  const { state, actions } = useBrain();
  const [savedAck, setSavedAck] = useState(false);
  const [form, setForm] = useState<{
    name: string;
    category: string;
    why: WhyParked;
    description: string;
    pinned: boolean;
    importance: number;
    conds: Cond[];
  }>({
    name: source?.name ?? "",
    category: source?.category ?? "",
    why: "focus",
    description: "",
    pinned: false,
    importance: 5,
    conds: [],
  });

  const activeLinked = (source?.relatedProblemIds ?? [])
    .map((id) => state.problems.find((p) => p.id === id))
    .filter((p) => p && p.status !== "solved");
  const needsAck = activeLinked.length > 0;

  const submit = () => {
    if (!form.name.trim()) return;
    actions.parkInterest({
      name: form.name.trim(),
      originalInterestId: source?.id,
      category: form.category.trim() || undefined,
      description: form.description.trim(),
      whyParked: form.why,
      pinned: form.pinned,
      importance: form.importance,
      reviveConditions: form.conds.filter((c) => c.description.trim()),
    });
    celebrate("message");
    onOpenChange(false);
    setForm({
      name: source?.name ?? "",
      category: source?.category ?? "",
      why: "focus",
      description: "",
      pinned: false,
      importance: 5,
      conds: [],
    });
    setSavedAck(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-bold">
            <span className="grid size-8 place-items-center rounded-lg bg-amber-500/15 text-amber-300">
              <Snowflake className="size-4" />
            </span>
            مش بتسيبه. بتحطه في مكان دافي.
          </DialogTitle>
          <DialogDescription>
            الحضانة موقف مؤقت وواعي — مش إفلاس. كتب شروط صحوته، وهيفضل دافي ليه.
          </DialogDescription>
        </DialogHeader>

        <div className="flex max-h-[52vh] flex-col gap-3 overflow-y-auto px-0.5">
          <div>
            <Label>إيه اللي بتحطه في الحضانة؟</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="مثلاً: التصوير الفوتوغرافي" />
          </div>

          <div>
            <Label>ليه مستني؟</Label>
            <Select dir="rtl" value={form.why} onValueChange={(v) => setForm({ ...form, why: v as WhyParked })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {WHY_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label} — {o.desc}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>كام سطر ليه ده مستني؟ (اختياري)</Label>
            <Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="مثلاً: كنت بلصّق عليه بدل ما أنجز في رسالتي..." />
          </div>

          {needsAck && (
            <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-200">
              فيه {activeLinked.length} مشكلة لسه نشطة مربوطة بده. صحّح إنك موافق تسيبها معلقة شوية.
              <label className="mt-2 flex items-center gap-2 font-bold">
                <Checkbox checked={savedAck} onCheckedChange={(c) => setSavedAck(!!c)} />
                أنا عارف — هكمّلها بعدين.
              </label>
            </div>
          )}

          <div className="flex items-center justify-between gap-4">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-bold">
              <Checkbox checked={form.pinned} onCheckedChange={(c) => setForm({ ...form, pinned: !!c })} />
              ثبّته (بيحافظ على حرارته)
            </label>
            <div className="flex flex-1 items-center gap-2">
              <span className="text-[0.6rem] text-zinc-500">أهميته ليك:</span>
              <Slider
                value={[form.importance]}
                min={1}
                max={10}
                className="flex-1"
                onValueChange={(v) => setForm({ ...form, importance: Array.isArray(v) ? (v[0] ?? 5) : v })}
              />
              <span className="font-feature-latin text-sm font-bold tabular-nums text-amber-300">{form.importance}</span>
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <Label>شروط الصحوة (حتى ٣)</Label>
              {form.conds.length < 3 && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="gap-1 text-[0.65rem] text-violet-300"
                  onClick={() =>
                    setForm({ ...form, conds: [...form.conds, { type: "date", description: "", targetDate: undefined }] })
                  }
                >
                  <Plus className="size-3.5" /> شرط
                </Button>
              )}
            </div>
            {form.conds.length === 0 && (
              <p className="rounded-lg border border-dashed border-white/10 p-2 text-[0.65rem] text-zinc-500">
                «أرجعله لما...» — شرط واحد كفاية يخلي العودة قرار مش نزوة.
              </p>
            )}
            <div className="flex flex-col gap-2">
              {form.conds.map((cond, idx) => (
                <div key={idx} className="rounded-xl border border-white/8 bg-white/[0.02] p-2.5">
                  <div className="mb-1.5 flex items-center gap-1.5">
                    <Select
                      value={cond.type}
                      onValueChange={(v) => {
                        const updated = [...form.conds];
                        updated[idx] = { ...updated[idx], type: v as Cond["type"] };
                        setForm({ ...form, conds: updated });
                      }}
                    >
                      <SelectTrigger className="h-7 w-32 text-[0.65rem]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="date">تاريخ</SelectItem>
                        <SelectItem value="life-event">حدث حياتي</SelectItem>
                        <SelectItem value="milestone">مرحلة في هدف</SelectItem>
                        <SelectItem value="manual">إشعار يدوي</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input
                      className="h-7 flex-1 text-[0.7rem]"
                      value={cond.description}
                      onChange={(e) => {
                        const updated = [...form.conds];
                        updated[idx] = { ...updated[idx], description: e.target.value };
                        setForm({ ...form, conds: updated });
                      }}
                      placeholder={cond.type === "date" ? "لما نوصل أكتوبر ٢٠٢٦" : cond.type === "life-event" ? "لما أسيب الشغل الحالي" : cond.type === "milestone" ? "لما أول بوست أنشر" : "لما أحس إن وقته جه"}
                    />
                    {cond.type === "date" && (
                      <Input
                        type="date"
                        className="h-7 w-32 text-[0.65rem]"
                        value={cond.targetDate ?? ""}
                        onChange={(e) => {
                          const updated = [...form.conds];
                          updated[idx] = { ...updated[idx], targetDate: e.target.value };
                          setForm({ ...form, conds: updated });
                        }}
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, conds: form.conds.filter((_, i) => i !== idx) })}
                      className="text-zinc-600 hover:text-rose-400"
                      aria-label="حذف الشرط"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            size="sm"
            variant="ghost"
            className="gap-1 text-[0.7rem] text-zinc-500"
            onClick={() => {
              onOpenChange(false);
              setForm({
                name: source?.name ?? "",
                category: source?.category ?? "",
                why: "focus",
                description: "",
                pinned: false,
                importance: 5,
                conds: [],
              });
              setSavedAck(false);
            }}
          >
            <Link2 className="size-3.5" />
            إلغاء
          </Button>
          <button
            disabled={!form.name.trim() || (needsAck && !savedAck)}
            onClick={submit}
            className="flex items-center gap-1.5 rounded-lg bg-brain-gradient px-4 py-2 text-sm font-bold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Snowflake className="size-4" />
            حطّه في الحضانة
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
