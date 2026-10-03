"use client";

import { useMemo, useState } from "react";
import { Lightbulb, Plus, Trash2, Wand2 } from "lucide-react";
import { useBrain } from "@/components/store";
import { GlassCard, SectionLabel, GradientButton, celebrate, fmtDate } from "@/components/ui-extras";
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

export function IdeaBank() {
  const { state, actions } = useBrain();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const ideas = useMemo(
    () => state.ideas.slice().sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
    [state.ideas]
  );

  const addManual = () => {
    if (!title.trim()) return;
    actions.addStudioIdea({ title: title.trim(), description: description.trim() || undefined, source: "manual" });
    setTitle("");
    setDescription("");
    setOpen(false);
    celebrate("message");
  };

  const toPipeline = (id: string) => {
    const idea = state.ideas.find((i) => i.id === id);
    if (!idea) return;
    actions.addContent({
      title: idea.title,
      format: "post",
      platform: "بنك الأفكار",
      status: "idea",
      body: idea.description || "",
    });
    celebrate("message");
  };

  return (
    <GlassCard className="border-amber-400/20">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SectionLabel className="mb-0">
          <Lightbulb className="size-4 text-amber-300" />
          بنك الأفكار
          <span className="font-feature-latin mr-1 text-[0.62rem] tabular-nums text-zinc-500">
            {state.ideas.length}
          </span>
        </SectionLabel>
        <Button variant="outline" size="sm" onClick={() => setOpen(true)} className="gap-1.5">
          <Plus className="size-3.5" />
          فكرة جديدة
        </Button>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">
        كل فكرة محتوى — يدوية أو من العصف الذهني بالذكاء الاصطناعي — بتتخزن هنا. حوّلها لمحتوى في
        البيبلاين بضغطة واحدة وأنت مطمن إنها مش هتروح.
      </p>

      {ideas.length === 0 ? (
        <div className="mt-3 rounded-xl border border-dashed border-white/10 p-6 text-center text-sm text-zinc-500">
          لسه مفيش أفكار في البنك. ولّد أفكارًا من «مصنع الأفكار» أو ضيف واحدة يدوي.
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
          {ideas.map((idea) => (
            <div
              key={idea.id}
              className="group flex flex-col gap-2 rounded-xl border border-white/8 bg-white/[0.02] p-3 transition hover:border-amber-400/25"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-start gap-2">
                  <span className="mt-0.5 text-base leading-none">
                    {idea.source === "ai" ? "✨" : "💡"}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-bold leading-snug">{idea.title}</span>
                      {idea.source === "ai" && (
                        <Badge variant="outline" className="border-fuchsia-400/30 bg-fuchsia-500/10 text-[0.55rem] text-fuchsia-200">
                          ✨ AI
                        </Badge>
                      )}
                    </div>
                    {idea.description && (
                      <div className="mt-0.5 text-[0.65rem] leading-relaxed text-zinc-500">
                        {idea.description}
                      </div>
                    )}
                    <div className="mt-1 text-[0.58rem] text-zinc-600">{fmtDate(idea.createdAt)}</div>
                  </div>
                </div>
                <button
                  onClick={() => setDeleteId(idea.id)}
                  aria-label="حذف الفكرة"
                  className="shrink-0 rounded-md p-1 text-zinc-600 transition hover:bg-rose-500/10 hover:text-rose-300"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
              <Button
                size="xs"
                variant="outline"
                className="gap-1 self-start text-amber-200 hover:bg-amber-500/10"
                onClick={() => toPipeline(idea.id)}
              >
                <Wand2 className="size-3" />
                حوّلها لمحتوى
              </Button>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">فكرة جديدة</DialogTitle>
            <DialogDescription>
              أضف فكرة محتوى لبنك الأفكار — هتستني هنا لحد ما تحوّلها لمحتوى جاهز.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <div>
              <Label className="text-xs text-zinc-500">الفكرة</Label>
              <Input autoFocus placeholder="مثلاً: ملخص تجربتي أول ٧ أيام في عادة الصبح" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div>
              <Label className="text-xs text-zinc-500">وصف / ملاحظة (اختياري)</Label>
              <Textarea rows={3} placeholder="زاوية المحتوى، الهوك، أو المسودة الخام..." value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <GradientButton onClick={addManual} disabled={!title.trim()} className="gap-1.5">
              <Plus className="size-4" />
              أضف للبنك
            </GradientButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(o) => !o && setDeleteId(null)}
        title="احذف الفكرة؟"
        description="مسح الفكرة هيشيلها نهائيًا من بنك الأفكار."
        confirmLabel="احذف"
        tone="destructive"
        onConfirm={() => deleteId && actions.deleteStudioIdea(deleteId)}
      />
    </GlassCard>
  );
}