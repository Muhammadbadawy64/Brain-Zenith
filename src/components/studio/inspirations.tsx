"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2, Play, Mic, Newspaper, Link2, FolderOpen } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { InspirationSource } from "@/lib/types";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

const TYPE_META: Record<InspirationSource["type"], { label: string; icon: LucideIcon; tone: string }> = {
  youtube: { label: "يوتيوب", icon: Play, tone: "text-rose-300 bg-rose-500/10" },
  podcast: { label: "بودكاست", icon: Mic, tone: "text-fuchsia-300 bg-fuchsia-500/10" },
  article: { label: "مقال", icon: Newspaper, tone: "text-sky-300 bg-sky-500/10" },
  other: { label: "مصدر آخر", icon: Link2, tone: "text-emerald-300 bg-emerald-500/10" },
};

export function Inspirations() {
  const { state, actions } = useBrain();
  const [open, setOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    type: "youtube" as InspirationSource["type"],
    url: "",
    note: "",
  });

  const items = useMemo(
    () => state.inspirations.slice().sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
    [state.inspirations]
  );

  const add = () => {
    if (!form.name.trim()) return;
    actions.addInspiration({
      name: form.name.trim(),
      type: form.type,
      url: form.url.trim() || undefined,
      note: form.note.trim() || undefined,
    });
    setForm({ name: "", type: "youtube", url: "", note: "" });
    setOpen(false);
    celebrate("message");
  };

  return (
    <GlassCard className="border-sky-400/20">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SectionLabel className="mb-0">
          <FolderOpen className="size-4 text-sky-300" />
          الإلهام
          <span className="font-feature-latin mr-1 text-[0.62rem] tabular-nums text-zinc-500">
            {state.inspirations.length}
          </span>
        </SectionLabel>
        <Button variant="outline" size="sm" onClick={() => setOpen(true)} className="gap-1.5">
          <Plus className="size-3.5" />
          مصدر جديد
        </Button>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">
        قنوات يوتيوب، بودكاستات، مقالات ومصادر بتهمّسك بأفكار. زوّد المصدر وارجع له وقت العصف الذهني.
      </p>

      {items.length === 0 ? (
        <div className="mt-3 rounded-xl border border-dashed border-white/10 p-6 text-center text-sm text-zinc-500">
          لسه مفيش مصادر إلهام. ضيف أول يوتيوب أو بودكاست بيعلّي فكرتك.
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
          {items.map((item) => {
            const meta = TYPE_META[item.type];
            const Icon = meta.icon;
            return (
              <div
                key={item.id}
                className="group flex items-start justify-between gap-2 rounded-xl border border-white/8 bg-white/[0.02] p-3 transition hover:border-sky-400/25"
              >
                <div className="flex min-w-0 items-start gap-2.5">
                  <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", meta.tone)}>
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-bold leading-snug">{item.name}</span>
                      <Badge variant="outline" className="border-white/10 text-[0.55rem] text-zinc-400">
                        {meta.label}
                      </Badge>
                    </div>
                    {item.note && (
                      <div className="mt-0.5 text-[0.65rem] leading-relaxed text-zinc-500">{item.note}</div>
                    )}
                    {item.url && (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-[0.62rem] text-sky-300 underline-offset-2 hover:underline"
                      >
                        <Link2 className="size-3" />
                        <span className="truncate">{item.url.replace(/^https?:\/\//, "")}</span>
                      </a>
                    )}
                    <div className="mt-1 text-[0.58rem] text-zinc-600">{fmtDate(item.createdAt)}</div>
                  </div>
                </div>
                <button
                  onClick={() => setDeleteId(item.id)}
                  aria-label="حذف المصدر"
                  className="shrink-0 rounded-md p-1 text-zinc-600 transition hover:bg-rose-500/10 hover:text-rose-300"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">مصدر إلهام جديد</DialogTitle>
            <DialogDescription>
              هات كل اللي بيعلّي فكرتك في مكان واحد — مش مهم يبقى محتوى ليك، المهم إنه بيولّد فيك.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <div>
              <Label className="text-xs text-zinc-500">الاسم</Label>
              <Input autoFocus placeholder="مثلاً: قناة Ali Abdaal" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <Label className="text-xs text-zinc-500">النوع</Label>
              <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v as InspirationSource["type"] })}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent dir="rtl">
                  {(Object.keys(TYPE_META) as InspirationSource["type"][]).map((t) => (
                    <SelectItem key={t} value={t}>
                      {TYPE_META[t].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-zinc-500">الرابط (اختياري)</Label>
              <Input dir="ltr" placeholder="https://..." value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} className="text-left" />
            </div>
            <div>
              <Label className="text-xs text-zinc-500">ملاحظة (اختياري)</Label>
              <Textarea rows={3} placeholder="ليه المصدر ده مهم؟ إيه اللي بتاخده منه؟" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <GradientButton onClick={add} disabled={!form.name.trim()} className="gap-1.5">
              <Plus className="size-4" />
              أضف المصدر
            </GradientButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(o) => !o && setDeleteId(null)}
        title="احذف المصدر؟"
        description="مسح مصدر الإلهام هيشيله من مكتبتك للمصادر."
        confirmLabel="احذف"
        tone="destructive"
        onConfirm={() => deleteId && actions.deleteInspiration(deleteId)}
      />
    </GlassCard>
  );
}