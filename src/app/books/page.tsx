"use client";

import { useMemo, useState, useRef, useEffect } from "react";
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
  ChevronDown,
  Search,
  Check,
  ImageIcon,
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

function BookCoverView({
  coverImageUrl,
  coverEmoji,
  title,
  status,
}: {
  coverImageUrl?: string;
  coverEmoji?: string;
  title: string;
  status: BookStatus;
}) {
  const [imgError, setImgError] = useState(false);
  const hasValidImage = !!coverImageUrl && coverImageUrl.startsWith("http") && !imgError;

  if (hasValidImage) {
    return (
      <div className="relative h-24 w-16 sm:h-28 sm:w-20 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-black/60 shadow-lg transition-transform duration-200 group-hover:-rotate-1 group-hover:scale-[1.02]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={coverImageUrl}
          alt={title}
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
          loading="lazy"
        />
        <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/10 rounded-xl" />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "grid h-24 w-16 sm:h-28 sm:w-20 shrink-0 place-items-center rounded-xl border border-white/10 bg-gradient-to-br text-3xl sm:text-4xl shadow-md transition-transform duration-200 group-hover:-rotate-2 group-hover:scale-[1.03]",
        COVER_BG[status]
      )}
    >
      <span>{coverEmoji || "📚"}</span>
    </div>
  );
}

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
  const [problemDropdownOpen, setProblemDropdownOpen] = useState(false);
  const [problemSearch, setProblemSearch] = useState("");
  const problemDropdownRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Book | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Book | null>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (problemDropdownRef.current && !problemDropdownRef.current.contains(event.target as Node)) {
        setProblemDropdownOpen(false);
      }
    }
    if (problemDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [problemDropdownOpen]);

  const emptyForm = () => ({
    title: "",
    author: "",
    status: "reading" as BookStatus,
    coverEmoji: "📚",
    coverImageUrl: "",
    totalPages: undefined as number | undefined,
    pagesRead: undefined as number | undefined,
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
      coverImageUrl: book.coverImageUrl || "",
      totalPages: book.totalPages,
      pagesRead: book.pagesRead,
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
    const totalP = f.totalPages && f.totalPages > 0 ? f.totalPages : undefined;
    let readP = f.pagesRead !== undefined && f.pagesRead >= 0 ? f.pagesRead : undefined;
    if (totalP && readP && readP > totalP) {
      readP = totalP;
    }
    let status = f.status;
    if (totalP && readP && readP >= totalP && status === "reading") {
      status = "done";
    }

    const patch = {
      title: f.title.trim(),
      author: f.author.trim(),
      status,
      coverEmoji: f.coverEmoji,
      coverImageUrl: f.coverImageUrl.trim() || undefined,
      totalPages: totalP,
      pagesRead: readP,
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

  const filteredProblemsList = useMemo(() => {
    if (!problemSearch.trim()) return linkedProblems;
    const q = problemSearch.toLowerCase().trim();
    return linkedProblems.filter((p) => p.title.toLowerCase().includes(q));
  }, [linkedProblems, problemSearch]);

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

      {/* Filter by problem (Dropdown with scroll to prevent clutter) */}
      {linkedProblems.length > 0 && (
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-bold text-zinc-400 shrink-0">فلترة بالمشكلة:</span>
          <div className="relative" ref={problemDropdownRef}>
            <button
              type="button"
              onClick={() => setProblemDropdownOpen((prev) => !prev)}
              className={cn(
                "flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold transition shadow-xs",
                filterProblemId
                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
                  : "border-white/10 bg-white/[0.03] text-zinc-300 hover:bg-white/[0.06] hover:text-white"
              )}
            >
              <Puzzle className="size-3.5 text-emerald-400 shrink-0" />
              <span className="truncate max-w-[180px] sm:max-w-[260px]">
                {filterProblemId
                  ? linkedProblems.find((p) => p.id === filterProblemId)?.title || "مشكلة محددة"
                  : "جميع المشاكل (بدون فلتر)"}
              </span>
              {filterProblemId && (
                <span className="rounded-full bg-emerald-400/20 px-1.5 py-0.2 font-mono text-[0.65rem] text-emerald-300">
                  {problemCounts.get(filterProblemId) ?? 0}
                </span>
              )}
              <ChevronDown className={cn("size-3.5 text-zinc-400 transition-transform duration-200", problemDropdownOpen && "rotate-180")} />
            </button>

            {/* Clear filter button if active */}
            {filterProblemId && (
              <button
                type="button"
                onClick={() => setFilterProblemId(null)}
                title="إلغاء الفلتر"
                className="absolute -top-1.5 -left-1.5 size-5 rounded-full bg-rose-500/80 text-white grid place-items-center text-[0.65rem] hover:bg-rose-500 transition shadow-sm"
              >
                ✕
              </button>
            )}

            {/* Dropdown Menu */}
            {problemDropdownOpen && (
              <div className="absolute top-full start-0 z-50 mt-1.5 w-72 sm:w-80 rounded-2xl border border-white/10 bg-[#12111d] p-2 shadow-2xl backdrop-blur-xl animate-in fade-in-0 zoom-in-95">
                {/* Search input if multiple problems */}
                {linkedProblems.length > 4 && (
                  <div className="relative mb-2">
                    <Search className="absolute right-2.5 top-2.5 size-3.5 text-zinc-500" />
                    <Input
                      value={problemSearch}
                      onChange={(e) => setProblemSearch(e.target.value)}
                      placeholder="ابحث عن مشكلة..."
                      className="h-8 pr-8 pl-2 text-xs bg-black/40 border-white/10 text-white"
                      autoFocus
                    />
                  </div>
                )}

                {/* Scrollable problems list */}
                <div className="max-h-60 overflow-y-auto thin-scrollbar flex flex-col gap-1">
                  {/* Option: All problems */}
                  <button
                    type="button"
                    onClick={() => {
                      setFilterProblemId(null);
                      setProblemDropdownOpen(false);
                      setProblemSearch("");
                    }}
                    className={cn(
                      "flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-bold text-right transition",
                      !filterProblemId
                        ? "bg-emerald-500/20 text-emerald-200"
                        : "text-zinc-400 hover:bg-white/5 hover:text-white"
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <BookOpen className="size-3.5 text-zinc-400" />
                      <span>جميع المشاكل (عرض كل الكتب)</span>
                    </span>
                    {!filterProblemId && <Check className="size-3.5 text-emerald-400" />}
                  </button>

                  {/* Filtered list of problems */}
                  {filteredProblemsList.length === 0 ? (
                    <div className="p-3 text-center text-xs text-zinc-500">
                      لا توجد مشاكل مطابقة للبحث
                    </div>
                  ) : (
                    filteredProblemsList.map((p) => {
                      const isSelected = filterProblemId === p.id;
                      const count = problemCounts.get(p.id) || 0;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setFilterProblemId(isSelected ? null : p.id);
                            setProblemDropdownOpen(false);
                            setProblemSearch("");
                          }}
                          className={cn(
                            "flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-right transition",
                            isSelected
                              ? "bg-emerald-500/20 text-emerald-200 font-bold"
                              : "text-zinc-300 hover:bg-white/5 hover:text-white"
                          )}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <Puzzle className="size-3.5 text-emerald-400 shrink-0" />
                            <span className="truncate text-right">{p.title}</span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0 font-mono text-[0.65rem]">
                            <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-zinc-400">
                              {count} {count === 1 ? "كتاب" : "كتب"}
                            </span>
                            {isSelected && <Check className="size-3.5 text-emerald-400" />}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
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

                  <div className="relative flex items-start gap-3.5 sm:gap-4">
                    {/* Book Cover Image with Fallback Icon */}
                    <BookCoverView
                      coverImageUrl={book.coverImageUrl}
                      coverEmoji={book.coverEmoji}
                      title={book.title}
                      status={book.status}
                    />

                    <div className="min-w-0 flex-1 pt-0.5">
                      <div className="line-clamp-2 text-base font-black leading-tight text-zinc-100 transition-colors group-hover:text-white" title={book.title}>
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
                        title="تعديل الكتاب"
                      >
                        <Pencil className="size-3.5" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(book)}
                        className="grid size-7 place-items-center rounded-md bg-white/5 text-zinc-400 transition-colors hover:bg-rose-500/20 hover:text-rose-400"
                        title="حذف الكتاب"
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

                  {/* Reading Pages Progress */}
                  {book.totalPages && book.totalPages > 0 ? (
                    (() => {
                      const read = book.pagesRead || 0;
                      const total = book.totalPages;
                      const progress = Math.min(100, Math.round((read / total) * 100));
                      const isComplete = progress >= 100;
                      return (
                        <div className="relative flex flex-col gap-1.5 rounded-xl border border-white/5 bg-black/40 p-2.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="flex items-center gap-1.5 font-bold text-zinc-300">
                              <span>📖</span>
                              <span>
                                صفحة {read} من {total}
                              </span>
                            </span>
                            <span className={cn(
                              "font-mono text-xs font-black",
                              isComplete ? "text-emerald-400" : "text-amber-300"
                            )}>
                              {progress}%
                            </span>
                          </div>

                          {/* Progress Bar */}
                          <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                            <div
                              className={cn(
                                "h-full rounded-full transition-all duration-500",
                                isComplete
                                  ? "bg-emerald-400 shadow-sm shadow-emerald-500/50"
                                  : book.status === "reading"
                                  ? "bg-gradient-to-r from-amber-500 to-amber-300"
                                  : "bg-sky-400"
                              )}
                              style={{ width: `${progress}%` }}
                            />
                          </div>

                          {/* Quick Reading Actions if Reading */}
                          {book.status === "reading" && !isComplete && (
                            <div className="flex items-center justify-between pt-1 border-t border-white/5 text-[0.68rem]">
                              <span className="text-[0.62rem] text-zinc-500 font-medium">سجّل قراءتك:</span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  title="قراءة 5 صفحات إضافية"
                                  onClick={() => {
                                    const nextRead = Math.min(total, read + 5);
                                    const completedNow = nextRead >= total;
                                    actions.updateBook(book.id, {
                                      pagesRead: nextRead,
                                      status: completedNow ? "done" : "reading",
                                      finishedAt: completedNow ? new Date().toISOString() : undefined,
                                    });
                                    if (completedNow) celebrate("streak");
                                  }}
                                  className="rounded-md bg-white/5 border border-white/10 px-1.5 py-0.5 text-[0.62rem] font-bold text-zinc-300 hover:text-amber-300 hover:bg-amber-500/10 hover:border-amber-500/30 transition active:scale-95"
                                >
                                  +5 ص
                                </button>
                                <button
                                  type="button"
                                  title="قراءة 10 صفحات إضافية"
                                  onClick={() => {
                                    const nextRead = Math.min(total, read + 10);
                                    const completedNow = nextRead >= total;
                                    actions.updateBook(book.id, {
                                      pagesRead: nextRead,
                                      status: completedNow ? "done" : "reading",
                                      finishedAt: completedNow ? new Date().toISOString() : undefined,
                                    });
                                    if (completedNow) celebrate("streak");
                                  }}
                                  className="rounded-md bg-white/5 border border-white/10 px-1.5 py-0.5 text-[0.62rem] font-bold text-zinc-300 hover:text-amber-300 hover:bg-amber-500/10 hover:border-amber-500/30 transition active:scale-95"
                                >
                                  +10 ص
                                </button>
                                <button
                                  type="button"
                                  title="قراءة 25 صفحة (جلسة بومودورو)"
                                  onClick={() => {
                                    const nextRead = Math.min(total, read + 25);
                                    const completedNow = nextRead >= total;
                                    actions.updateBook(book.id, {
                                      pagesRead: nextRead,
                                      status: completedNow ? "done" : "reading",
                                      finishedAt: completedNow ? new Date().toISOString() : undefined,
                                    });
                                    if (completedNow) celebrate("streak");
                                  }}
                                  className="rounded-md bg-white/5 border border-white/10 px-1.5 py-0.5 text-[0.62rem] font-bold text-amber-300 bg-amber-500/10 border-amber-500/20 hover:bg-amber-500/20 transition active:scale-95"
                                >
                                  +25 ص ⚡
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })()
                  ) : (
                    /* Prompt to add pages if book is in reading status */
                    book.status === "reading" && (
                      <button
                        type="button"
                        onClick={() => openEdit(book)}
                        className="text-[0.68rem] text-zinc-400 hover:text-amber-300 transition flex items-center gap-1.5 p-2 rounded-xl border border-dashed border-white/10 hover:border-amber-400/30 bg-white/[0.01]"
                      >
                        <span>📖</span>
                        <span>أضف عدد الصفحات لتتبع تقدم القراءة بالأرقام والنسبة</span>
                      </button>
                    )
                  )}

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
        <DialogContent className="w-full sm:max-w-lg max-h-[calc(100dvh-2.5rem)] overflow-hidden">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">
              {editTarget ? "تعديل الكتاب" : "كتاب جديد"}
            </DialogTitle>
            <DialogDescription>
              اربط الكتاب بمشكلة أو اهتمام، وحدد صفحاته وغلافه لمتابعة إنجازك.
            </DialogDescription>
          </DialogHeader>

          <div className="flex min-h-0 max-h-[60vh] flex-col gap-3.5 overflow-y-auto thin-scrollbar pe-1.5">
            {/* Book Title & Author */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label className="text-xs text-zinc-300">اسم الكتاب *</Label>
                <Input
                  autoFocus
                  value={f.title}
                  onChange={(e) => setF({ ...f, title: e.target.value })}
                  placeholder="مثلاً: Atomic Habits"
                  className="mt-1 text-xs"
                />
              </div>

              <div>
                <Label className="text-xs text-zinc-300">المؤلف</Label>
                <Input
                  value={f.author}
                  onChange={(e) => setF({ ...f, author: e.target.value })}
                  placeholder="مثلاً: James Clear"
                  className="mt-1 text-xs"
                />
              </div>
            </div>

            {/* Book Cover URL with Live Preview & Emoji Fallback */}
            <div className="flex flex-col gap-2.5 rounded-xl border border-white/10 bg-white/[0.02] p-3">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                  <ImageIcon className="size-3.5 text-purple-400" />
                  <span>غلاف الكتاب (رابط صورة أو إيموجي)</span>
                </Label>
                <span className="text-[0.62rem] text-zinc-500">رابط مباشر من جوجل أو جودريدز</span>
              </div>

              <div className="flex items-center gap-3">
                {/* Preview box */}
                <div className="h-16 w-12 shrink-0 rounded-lg border border-white/15 overflow-hidden bg-black/50 grid place-items-center shadow-md">
                  {f.coverImageUrl && f.coverImageUrl.startsWith("http") ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={f.coverImageUrl}
                      alt="معاينة الغلاف"
                      className="h-full w-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = "none";
                      }}
                    />
                  ) : (
                    <span className="text-2xl">{f.coverEmoji || "📚"}</span>
                  )}
                </div>

                <div className="flex-1 space-y-1">
                  <Input
                    value={f.coverImageUrl}
                    onChange={(e) => setF({ ...f, coverImageUrl: e.target.value })}
                    placeholder="https://... رابط صورة الغلاف من جوجل أو موقع"
                    className="text-xs h-8.5 bg-black/40 border-white/10 text-white"
                  />
                  <span className="block text-[0.6rem] text-zinc-500 leading-tight">
                    إذا تركت الرابط فارغاً أو كان غير متاح، يظهر الإيموجي المختار كغلاف افتراضي.
                  </span>
                </div>
              </div>

              {/* Emoji Fallback Picker */}
              <div>
                <span className="block text-[0.62rem] text-zinc-400 mb-1">الإيموجي البديل في حال عدم وجود صورة:</span>
                <div className="flex items-center gap-1 overflow-x-auto thin-scrollbar pb-1">
                  {EMOJI_OPTIONS.map((e) => (
                    <button
                      key={e}
                      type="button"
                      onClick={() => setF({ ...f, coverEmoji: e })}
                      className={cn(
                        "grid size-7 shrink-0 place-items-center rounded-lg border text-base transition",
                        f.coverEmoji === e ? "border-violet-400/50 bg-violet-500/20 shadow-sm" : "border-white/10 hover:border-white/20"
                      )}
                    >
                      {e}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Pages & Reading Progress Tracking */}
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-3">
              <div>
                <Label className="text-xs text-zinc-300">إجمالي صفحات الكتاب</Label>
                <Input
                  type="number"
                  min={1}
                  value={f.totalPages !== undefined ? f.totalPages : ""}
                  onChange={(e) => {
                    const v = e.target.value ? parseInt(e.target.value, 10) : undefined;
                    setF({ ...f, totalPages: v });
                  }}
                  placeholder="مثلاً: 320"
                  className="mt-1 h-8.5 text-xs bg-black/40 border-white/10 text-white font-mono"
                />
              </div>

              <div>
                <Label className="text-xs text-zinc-300">الصفحات المقروءة</Label>
                <Input
                  type="number"
                  min={0}
                  max={f.totalPages || undefined}
                  value={f.pagesRead !== undefined ? f.pagesRead : ""}
                  onChange={(e) => {
                    const v = e.target.value ? parseInt(e.target.value, 10) : undefined;
                    setF({ ...f, pagesRead: v });
                  }}
                  placeholder="مثلاً: 120"
                  className="mt-1 h-8.5 text-xs bg-black/40 border-white/10 text-white font-mono"
                />
              </div>

              {f.totalPages && f.totalPages > 0 && (
                <div className="col-span-2 flex items-center justify-between bg-black/40 px-2.5 py-1.5 rounded-lg border border-white/5 text-xs">
                  <span className="text-[0.68rem] text-zinc-400">
                    نسبة إنجاز الكتاب الحالية:
                  </span>
                  <span className="font-mono text-xs font-bold text-amber-300">
                    {Math.min(100, Math.round(((f.pagesRead || 0) / f.totalPages) * 100))}%
                    {f.pagesRead !== undefined && ` (${f.pagesRead} من ${f.totalPages} صفحة)`}
                  </span>
                </div>
              )}
            </div>

            {/* Status */}
            <div>
              <Label className="text-xs text-zinc-300">الحالة</Label>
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
              <Label className="text-xs text-zinc-300">التقييم</Label>
              <div className="mt-1">
                <StarRating value={f.rating} onChange={(v) => setF({ ...f, rating: v })} />
              </div>
            </div>

            {/* Key takeaways */}
            <div>
              <Label className="text-xs text-zinc-300">أهم ما استفدته (درس لكل سطر)</Label>
              <TagInput
                value={f.keyTakeaways}
                onChange={(keyTakeaways) => setF({ ...f, keyTakeaways })}
                placeholder="اكتب درساً ثم Enter"
                suggestions={[]}
              />
            </div>

            {/* Notes */}
            <div>
              <Label className="text-xs text-zinc-300">ملاحظاتك</Label>
              <Textarea
                rows={2}
                value={f.notes}
                onChange={(e) => setF({ ...f, notes: e.target.value })}
                placeholder="أي تفاصيل إضافية..."
                className="mt-1 text-xs"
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

          <DialogFooter className="pt-2 border-t border-white/10">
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