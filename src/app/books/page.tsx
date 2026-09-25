"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  BookOpen,
  Plus,
  Trash2,
  Star,
  BookMarked,
  CheckCircle2,
  Bookmark,
  Pencil,
  Puzzle,
  Flame,
  Sparkles,
} from "lucide-react";
import { useBrain } from "@/components/store";
import { Book, BookStatus } from "@/lib/types";
import {
  GlassCard,
  PageHeader,
  EmptyState,
  GradientButton,
  TagInput,
  celebrate,
  fmtDate,
} from "@/components/ui-extras";
import { ConfirmDialog } from "@/components/confirm";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const STATUS_META: Record<
  BookStatus,
  { label: string; icon: React.ComponentType<{ className?: string }>; color: string }
> = {
  reading: { label: "بقرأ دلوقتي", icon: BookMarked, color: "text-amber-300 bg-amber-500/10 border-amber-400/20" },
  done: { label: "خلصت", icon: CheckCircle2, color: "text-emerald-300 bg-emerald-500/10 border-emerald-400/20" },
  wishlist: { label: "عايز أقرأ", icon: Bookmark, color: "text-sky-300 bg-sky-500/10 border-sky-400/20" },
};

const STATUS_BAR: Record<BookStatus, string> = {
  reading: "bg-gradient-to-l from-amber-400/80 to-amber-300/30",
  done: "bg-gradient-to-l from-emerald-400/80 to-emerald-300/30",
  wishlist: "bg-gradient-to-l from-sky-400/80 to-sky-300/30",
};

const COVER_BG: Record<BookStatus, string> = {
  reading: "from-amber-400/25 via-amber-400/10 to-transparent",
  done: "from-emerald-400/25 via-emerald-400/10 to-transparent",
  wishlist: "from-sky-400/25 via-sky-400/10 to-transparent",
};

const EMOJI_OPTIONS = ["📚", "📖", "💡", "🧠", "🎯", "💼", "🔑", "⚡", "🌱", "🏆", "🧩", "🌊", "🔥", "✨", "🗺️"];

function StarRating({ value, onChange }: { value?: number; onChange: (v: number) => void }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          className={cn("transition", n <= (value ?? 0) ? "text-amber-400" : "text-zinc-700 hover:text-amber-300")}
        >
          <Star className="size-4" fill={n <= (value ?? 0) ? "currentColor" : "none"} />
        </button>
      ))}
    </div>
  );
}

function LinkPicker({
  label,
  items,
  picked,
  color,
  onToggle,
}: {
  label: string;
  items: { id: string; label: string }[];
  picked: string[];
  color: "violet" | "emerald";
  onToggle: (id: string) => void;
}) {
  const colorCls = {
    violet: "bg-violet-500/10 text-violet-200 border-violet-400/30",
    emerald: "bg-emerald-500/10 text-emerald-200 border-emerald-400/30",
  }[color];
  return (
    <div>
      <Label className="text-xs text-zinc-500">{label}</Label>
      {items.length === 0 ? (
        <p className="text-[0.65rem] text-zinc-600">لسه مفيش عناصر تربطها.</p>
      ) : (
        <div className="mt-1 flex flex-wrap gap-1.5">
          {items.map((it) => {
            const on = picked.includes(it.id);
            return (
              <button
                key={it.id}
                type="button"
                onClick={() => onToggle(it.id)}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[0.65rem] font-bold transition",
                  on ? cn("border-transparent", colorCls) : "border-white/10 text-zinc-500 hover:text-zinc-300"
                )}
              >
                {it.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function BooksPage() {
  const { state, actions } = useBrain();
  const [filterStatus, setFilterStatus] = useState<BookStatus | "all">("all");
  const [filterProblemId, setFilterProblemId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Book | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Book | null>(null);

  const emptyForm = () => ({
    title: "",
    author: "",
    status: "wishlist" as BookStatus,
    coverEmoji: "📚",
    problemIds: [] as string[],
    interestIds: [] as string[],
    keyTakeaways: [] as string[],
    rating: undefined as number | undefined,
    notes: "",
  });

  const [f, setF] = useState(emptyForm());

  const books = useMemo(() => {
    let list = [...(state.books || [])];
    if (filterStatus !== "all") list = list.filter((b) => b.status === filterStatus);
    if (filterProblemId) list = list.filter((b) => b.problemIds.includes(filterProblemId));
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [state.books, filterStatus, filterProblemId]);

  const openNew = () => {
    setF(emptyForm());
    setEditTarget(null);
    setOpen(true);
  };

  const openEdit = (book: Book) => {
    setF({
      title: book.title,
      author: book.author,
      status: book.status,
      coverEmoji: book.coverEmoji || "📚",
      problemIds: [...book.problemIds],
      interestIds: [...book.interestIds],
      keyTakeaways: [...book.keyTakeaways],
      rating: book.rating,
      notes: book.notes || "",
    });
    setEditTarget(book);
    setOpen(true);
  };

  const save = () => {
    if (!f.title.trim()) return;
    const patch = {
      title: f.title.trim(),
      author: f.author.trim(),
      status: f.status,
      coverEmoji: f.coverEmoji,
      problemIds: f.problemIds,
      interestIds: f.interestIds,
      keyTakeaways: f.keyTakeaways,
      rating: f.rating,
      notes: f.notes,
    };
    if (editTarget) {
      actions.updateBook(editTarget.id, patch);
    } else {
      actions.addBook(patch);
      celebrate("message");
    }
    setOpen(false);
    setEditTarget(null);
  };

  const toggle = (list: string[], id: string) =>
    list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

  // Problems that are linked to at least one book
  const linkedProblems = useMemo(() => {
    const ids = new Set<string>();
    (state.books || []).forEach((b) => b.problemIds.forEach((id) => ids.add(id)));
    return state.problems.filter((p) => ids.has(p.id));
  }, [state.books, state.problems]);

  const problemCounts = useMemo(() => {
    const map = new Map<string, number>();
    (state.books || []).forEach((b) =>
      b.problemIds.forEach((id) => map.set(id, (map.get(id) || 0) + 1))
    );
    return map;
  }, [state.books]);

  const counts: Record<BookStatus, number> = useMemo(() => ({
    reading: (state.books || []).filter((b) => b.status === "reading").length,
    done: (state.books || []).filter((b) => b.status === "done").length,
    wishlist: (state.books || []).filter((b) => b.status === "wishlist").length,
  }), [state.books]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        icon={<BookOpen className="size-6" />}
        title="الكتب (Reading List)"
        subtitle="مكتبتك الشخصية مربوطة بالمشاكل اللي بتواجهها والاهتمامات اللي بتشعلك — كل كتاب قرأته أو بتقرأه له سبب حقيقي."
        actions={
          <GradientButton onClick={openNew} className="gap-1.5">
            <Plus className="size-4" />
            أضف كتاب
          </GradientButton>
        }
      />

      {/* Status filters */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {(Object.entries(STATUS_META) as [BookStatus, (typeof STATUS_META)[BookStatus]][]).map(([key, meta]) => {
          const active = filterStatus === key;
          return (
            <button
              key={key}
              onClick={() => setFilterStatus(active ? "all" : key)}
              className={cn(
                "flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-center transition-all sm:flex-row sm:justify-center sm:gap-3 sm:p-4",
                active
                  ? "border-transparent bg-brain-gradient text-white shadow-[0_8px_24px_-8px_rgba(217,70,239,0.55)]"
                  : "glass text-zinc-300 hover:border-white/20"
              )}
            >
              <span className="font-feature-latin text-lg font-black leading-none">{counts[key]}</span>
              <span className="flex items-center gap-1.5 text-[0.65rem] font-bold">
                <meta.icon className="size-3.5" />
                {meta.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filter by problem */}
      {linkedProblems.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-zinc-600">فلتر بالمشكلة:</span>
          {linkedProblems.map((p) => {
            const active = filterProblemId === p.id;
            return (
              <button
                key={p.id}
                onClick={() => setFilterProblemId(active ? null : p.id)}
                className={cn(
                  "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.65rem] font-bold transition",
                  active
                    ? "border-transparent bg-emerald-500/10 text-emerald-200"
                    : "border-white/10 text-zinc-500 hover:text-zinc-300"
                )}
              >
                <Puzzle className="size-3" />
                {p.title}
                <span className="rounded-full bg-white/10 px-1 font-feature-latin text-[0.6rem] leading-4">
                  {problemCounts.get(p.id) ?? 0}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Books list */}
      {(state.books || []).length === 0 ? (
        <EmptyState
          icon={<BookOpen className="size-7" />}
          title="ابدأ مكتبتك الذكية"
          description="أضف كتاب وربطه بمشكلة أو اهتمام — هتعرف ليه بتقرأ وهتلاقي الكتاب الصح في اللحظة الصح."
          action={
            <GradientButton onClick={openNew} className="gap-1.5">
              <Plus className="size-4" />
              أول كتاب
            </GradientButton>
          }
        />
      ) : books.length === 0 ? (
        <EmptyState icon={<BookOpen className="size-6" />} title="مفيش كتب في هذا الفلتر" description="جرب فلتر تاني." />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {books.map((book) => {
            const StatusIcon = STATUS_META[book.status].icon;
            const problemHits = state.problems.filter((p) => book.problemIds.includes(p.id));
            const interestHits = state.interests.filter((i) => book.interestIds.includes(i.id));
            return (
              <motion.div key={book.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                <GlassCard hover className="group relative flex h-full flex-col gap-3.5 overflow-hidden p-5">
                  {/* Status bar */}
                  <div
                    className={cn(
                      "absolute inset-x-0 top-0 h-1 opacity-70 transition-opacity group-hover:opacity-100",
                      STATUS_BAR[book.status]
                    )}
                  />
                  {/* Hover wash */}
                  <div
                    className={cn(
                      "pointer-events-none absolute inset-0 bg-gradient-to-br opacity-0 transition-opacity duration-300 group-hover:opacity-100",
                      COVER_BG[book.status]
                    )}
                  />

                  <div className="relative flex items-start gap-4">
                    <div
                      className={cn(
                        "grid h-20 w-14 shrink-0 place-items-center rounded-xl border border-white/10 bg-gradient-to-br text-3xl shadow-md transition-transform duration-200 group-hover:-rotate-2 group-hover:scale-[1.03]",
                        COVER_BG[book.status]
                      )}
                    >
                      {book.coverEmoji || "📚"}
                    </div>

                    <div className="min-w-0 flex-1 pt-0.5">
                      <div className="line-clamp-2 text-base font-black leading-tight text-zinc-100 transition-colors group-hover:text-white">
                        {book.title}
                      </div>
                      <div className="mt-1 truncate text-xs font-medium text-zinc-400">
                        {book.author || "مؤلف غير معروف"}
                      </div>
                      <div className="mt-0.5 font-feature-latin text-[0.65rem] text-zinc-600">
                        أُضيف {fmtDate(book.createdAt)}
                      </div>
                    </div>

                    <div className="absolute top-0 end-0 flex flex-col gap-1 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
                      <button
                        onClick={() => openEdit(book)}
                        className="grid size-7 place-items-center rounded-md bg-white/5 text-zinc-400 transition-colors hover:bg-violet-500/20 hover:text-violet-300"
                      >
                        <Pencil className="size-3.5" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(book)}
                        className="grid size-7 place-items-center rounded-md bg-white/5 text-zinc-400 transition-colors hover:bg-rose-500/20 hover:text-rose-400"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="relative flex items-center gap-2">
                    <Badge variant="outline" className={cn("border px-2 py-0.5 text-[0.65rem] font-bold", STATUS_META[book.status].color)}>
                      <StatusIcon className="size-3.5 me-1" />
                      {STATUS_META[book.status].label}
                    </Badge>
                    {book.rating && (
                      <div className="ms-auto flex items-center gap-1.5">
                        <div className="flex items-center gap-0.5">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={cn("size-3.5", i < book.rating! ? "fill-amber-400 text-amber-400" : "text-white/10")}
                            />
                          ))}
                        </div>
                        <span className="font-feature-latin text-[0.6rem] font-bold text-zinc-400">
                          {book.rating}/5
                        </span>
                      </div>
                    )}
                  </div>

                  {book.keyTakeaways.length > 0 && (
                    <div className="relative mt-0.5 flex flex-col gap-2 rounded-lg border-s-2 border-fuchsia-400/40 bg-black/30 p-3">
                      <span className="flex items-center gap-1.5 text-[0.65rem] font-bold text-fuchsia-300/80">
                        <Sparkles className="size-3" />
                        أهم الدروس
                      </span>
                      {book.keyTakeaways.slice(0, 2).map((t, i) => (
                        <p key={i} className="flex gap-1.5 text-xs leading-relaxed text-zinc-300 line-clamp-2">
                          <span className="mt-0.5 text-fuchsia-400">✦</span>
                          <span className="flex-1">{t}</span>
                        </p>
                      ))}
                      {book.keyTakeaways.length > 2 && (
                        <span className="text-[0.65rem] font-medium text-fuchsia-300/70">
                          و {book.keyTakeaways.length - 2} درس إضافي...
                        </span>
                      )}
                    </div>
                  )}

                  <div className="relative mt-auto flex flex-wrap items-center gap-1.5 border-t border-white/5 pt-3 text-[0.65rem]">
                    {problemHits.map((p) => (
                      <span key={p.id} className="flex items-center rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2 py-1 text-emerald-300">
                        <Puzzle className="size-3 me-1" />
                        <span className="truncate max-w-[120px]">{p.title}</span>
                      </span>
                    ))}
                    {interestHits.map((i) => (
                      <span key={i.id} className="flex items-center rounded-full bg-violet-500/10 border border-violet-500/20 px-2 py-1 text-violet-300">
                        <Flame className="size-3 me-1" />
                        <span className="truncate max-w-[120px]">{i.name}</span>
                      </span>
                    ))}
                    {problemHits.length === 0 && interestHits.length === 0 && (
                      <span className="text-[0.65rem] italic text-zinc-600">
                        لسه مفيش روابط — اربط الكتاب بمشكلة أو اهتمام.
                      </span>
                    )}
                  </div>
                </GlassCard>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={open} onOpenChange={(o) => !o && setOpen(false)}>
        <DialogContent className="max-w-md max-h-[calc(100dvh-3rem)] overflow-hidden">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">
              {editTarget ? "تعديل الكتاب" : "كتاب جديد"}
            </DialogTitle>
            <DialogDescription>
              اربط الكتاب بمشكلة أو اهتمام — عشان لما ترجعله تعرف ليه قرأته.
            </DialogDescription>
          </DialogHeader>

          <div className="flex min-h-0 max-h-[45vh] flex-col gap-3 overflow-y-auto thin-scrollbar pe-1.5">
            {/* Emoji picker */}
            <div>
              <Label className="text-xs text-zinc-500">غلاف (إيموجي)</Label>
              <div className="mt-1.5 grid grid-cols-6 gap-1.5">
                {EMOJI_OPTIONS.map((e) => (
                  <button
                    key={e}
                    type="button"
                    onClick={() => setF({ ...f, coverEmoji: e })}
                    className={cn(
                      "grid size-7 place-items-center rounded-lg border text-lg transition sm:size-8",
                      f.coverEmoji === e ? "border-violet-400/50 bg-violet-500/10" : "border-white/10 hover:border-white/20"
                    )}
                  >
                    {e}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label className="text-xs text-zinc-500">اسم الكتاب</Label>
                <Input
                  autoFocus
                  value={f.title}
                  onChange={(e) => setF({ ...f, title: e.target.value })}
                  placeholder="مثلاً: Atomic Habits"
                />
              </div>

              <div>
                <Label className="text-xs text-zinc-500">المؤلف</Label>
                <Input
                  value={f.author}
                  onChange={(e) => setF({ ...f, author: e.target.value })}
                  placeholder="مثلاً: James Clear"
                />
              </div>
            </div>

            {/* Status */}
            <div>
              <Label className="text-xs text-zinc-500">الحالة</Label>
              <div className="mt-1 flex gap-1.5">
                {(Object.entries(STATUS_META) as [BookStatus, (typeof STATUS_META)[BookStatus]][]).map(([key, meta]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setF({ ...f, status: key })}
                    className={cn(
                      "flex flex-1 items-center justify-center gap-1 rounded-lg border py-1.5 text-[0.65rem] font-bold transition",
                      f.status === key ? cn("border-transparent", meta.color) : "border-white/10 text-zinc-500 hover:text-zinc-300"
                    )}
                  >
                    <meta.icon className="size-3" />
                    {meta.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Rating */}
            <div>
              <Label className="text-xs text-zinc-500">التقييم</Label>
              <div className="mt-1">
                <StarRating value={f.rating} onChange={(v) => setF({ ...f, rating: v })} />
              </div>
            </div>

            {/* Key takeaways */}
            <div>
              <Label className="text-xs text-zinc-500">أهم ما استفدته (درس لكل سطر)</Label>
              <TagInput
                value={f.keyTakeaways}
                onChange={(keyTakeaways) => setF({ ...f, keyTakeaways })}
                placeholder="اكتب درساً ثم Enter"
                suggestions={[]}
              />
            </div>

            {/* Notes */}
            <div>
              <Label className="text-xs text-zinc-500">ملاحظاتك</Label>
              <Textarea
                rows={2}
                value={f.notes}
                onChange={(e) => setF({ ...f, notes: e.target.value })}
                placeholder="أي تفاصيل إضافية..."
              />
            </div>

            {/* Link to problems */}
            <LinkPicker
              label="المشاكل اللي الكتاب بيحلها"
              items={state.problems.map((p) => ({ id: p.id, label: p.title }))}
              picked={f.problemIds}
              color="emerald"
              onToggle={(id) => setF({ ...f, problemIds: toggle(f.problemIds, id) })}
            />

            {/* Link to interests */}
            <LinkPicker
              label="الاهتمامات المرتبطة"
              items={state.interests.map((i) => ({ id: i.id, label: i.name }))}
              picked={f.interestIds}
              color="violet"
              onToggle={(id) => setF({ ...f, interestIds: toggle(f.interestIds, id) })}
            />
          </div>

          <DialogFooter>
            <GradientButton onClick={save} disabled={!f.title.trim()} className="gap-1.5">
              <Plus className="size-4" />
              حفظ
            </GradientButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="احذف الكتاب؟"
        description={deleteTarget ? `«${deleteTarget.title}» هيتمسح من المكتبة نهائياً.` : ""}
        confirmLabel="احذف"
        tone="destructive"
        onConfirm={() => deleteTarget && actions.deleteBook(deleteTarget.id)}
      />
    </div>
  );
}