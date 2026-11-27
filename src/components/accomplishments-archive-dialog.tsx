"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calendar,
  Layers,
  Sparkles,
  Trophy,
  CheckCircle2,
  Search,
  ChevronDown,
  ChevronUp,
  FolderOpen,
  Filter,
  X,
  Flame,
  Clock,
  ExternalLink,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useBrain } from "@/components/store";
import {
  getAllAccomplishmentsArchive,
  ArchiveAccomplishmentItem,
  MonthlyArchiveItem,
} from "@/lib/streak";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const CATEGORY_META: Record<
  string,
  { label: string; bg: string; text: string; border: string; icon: string }
> = {
  planner: {
    label: "مخطط الدراسة",
    bg: "bg-sky-500/15",
    text: "text-sky-300",
    border: "border-sky-500/30",
    icon: "🎓",
  },
  schedule: {
    label: "الجدول الأسبوعي",
    bg: "bg-cyan-500/15",
    text: "text-cyan-300",
    border: "border-cyan-500/30",
    icon: "📅",
  },
  problem: {
    label: "بنك المشاكل",
    bg: "bg-emerald-500/15",
    text: "text-emerald-300",
    border: "border-emerald-500/30",
    icon: "🧩",
  },
  goal: {
    label: "الأهداف",
    bg: "bg-purple-500/15",
    text: "text-purple-300",
    border: "border-purple-500/30",
    icon: "🎯",
  },
  studio: {
    label: "الاستوديو",
    bg: "bg-rose-500/15",
    text: "text-rose-300",
    border: "border-rose-500/30",
    icon: "🎬",
  },
  journal: {
    label: "اليوميات",
    bg: "bg-amber-500/15",
    text: "text-amber-300",
    border: "border-amber-500/30",
    icon: "📝",
  },
  review: {
    label: "المراجعة الأسبوعية",
    bg: "bg-indigo-500/15",
    text: "text-indigo-300",
    border: "border-indigo-500/30",
    icon: "🧭",
  },
  manual: {
    label: "إنجاز يومي",
    bg: "bg-orange-500/15",
    text: "text-orange-300",
    border: "border-orange-500/30",
    icon: "⚡",
  },
};

export function AccomplishmentsArchiveDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { state, actions } = useBrain();
  const [viewMode, setViewMode] = useState<"monthly" | "stream">("monthly");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [expandedMonths, setExpandedMonths] = useState<Record<string, boolean>>({});
  const [expandedYears, setExpandedYears] = useState<Record<number, boolean>>({});
  const [monthVisibleLimits, setMonthVisibleLimits] = useState<Record<string, number>>({});
  const [streamVisibleLimit, setStreamVisibleLimit] = useState<number>(30);

  const archive = useMemo(() => getAllAccomplishmentsArchive(state), [state]);

  // Filter items by search & category
  const matchesFilter = (item: ArchiveAccomplishmentItem) => {
    if (categoryFilter !== "all" && item.category !== categoryFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const titleMatch = item.title.toLowerCase().includes(q);
      const catMatch = item.categoryLabel.toLowerCase().includes(q);
      const srcMatch = item.source.toLowerCase().includes(q);
      const dateMatch = item.date.includes(q);
      return titleMatch || catMatch || srcMatch || dateMatch;
    }
    return true;
  };

  // Grouped filtered months
  const filteredMonths = useMemo(() => {
    return archive.months
      .map((m) => {
        const matchingItems = m.items.filter(matchesFilter);
        return {
          ...m,
          items: matchingItems,
          count: matchingItems.length,
        };
      })
      .filter((m) => m.count > 0);
  }, [archive.months, categoryFilter, searchQuery]);

  // Group filtered months by year (newest year first) for multi-year scalability
  const monthsByYear = useMemo(() => {
    const groups: { year: number; totalCount: number; months: typeof filteredMonths }[] = [];
    const byYear = new Map<number, typeof filteredMonths>();
    for (const m of filteredMonths) {
      const arr = byYear.get(m.year) || [];
      arr.push(m);
      byYear.set(m.year, arr);
    }
    const yearsSorted = Array.from(byYear.keys()).sort((a, b) => b - a);
    for (const year of yearsSorted) {
      const months = byYear.get(year)!;
      const totalCount = months.reduce((acc, m) => acc + m.count, 0);
      groups.push({ year, totalCount, months });
    }
    return groups;
  }, [filteredMonths]);

  // All filtered stream items
  const filteredStream = useMemo(() => {
    return archive.allAccomplishments.filter(matchesFilter);
  }, [archive.allAccomplishments, categoryFilter, searchQuery]);

  const toggleMonth = (key: string, currentExpanded: boolean) => {
    setExpandedMonths((prev) => ({
      ...prev,
      [key]: !currentExpanded,
    }));
  };

  const toggleYear = (year: number, currentExpanded: boolean) => {
    setExpandedYears((prev) => ({
      ...prev,
      [year]: !currentExpanded,
    }));
  };

  const isFilteringActive = Boolean(searchQuery.trim() || categoryFilter !== "all");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-w-[94vw] max-h-[85vh] flex flex-col p-0 overflow-hidden rounded-2xl border border-white/10 bg-[#0d0d12]/98 backdrop-blur-2xl shadow-[0_0_80px_rgba(0,0,0,0.9)] text-start">
        {/* Header */}
        <div className="relative shrink-0 border-b border-white/8 px-5 pt-5 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="grid size-10 place-items-center rounded-2xl bg-gradient-to-tr from-amber-500/20 via-orange-500/20 to-rose-500/20 border border-amber-500/30 text-amber-300 shadow-lg shadow-amber-500/10">
                <Trophy className="size-5" />
              </div>
              <div>
                <DialogTitle className="text-lg font-black text-white flex items-center gap-2">
                  <span>سجل وإحصائيات الإنجازات الشامل</span>
                  <Badge variant="outline" className="border-amber-500/30 bg-amber-500/10 text-amber-300 text-xs font-mono">
                    {archive.totalCount} إنجاز
                  </Badge>
                </DialogTitle>
                <DialogDescription className="text-xs text-zinc-400 mt-0.5">
                  أرشيف كامل يجمع كل ما أنجزته عبر المنصة، مصنفاً ومقسماً شهراً بشهر.
                </DialogDescription>
              </div>
            </div>

            {/* View Mode Toggle */}
            <div className="flex items-center rounded-xl border border-white/10 bg-white/[0.03] p-1 text-xs">
              <button
                type="button"
                onClick={() => setViewMode("monthly")}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-bold transition",
                  viewMode === "monthly"
                    ? "bg-amber-500/20 text-amber-300 shadow-sm"
                    : "text-zinc-400 hover:text-white"
                )}
              >
                <Calendar className="size-3.5" />
                <span>أرشيف الشهور</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("stream")}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-bold transition",
                  viewMode === "stream"
                    ? "bg-amber-500/20 text-amber-300 shadow-sm"
                    : "text-zinc-400 hover:text-white"
                )}
              >
                <Layers className="size-3.5" />
                <span>الجدول المتصل</span>
              </button>
            </div>
          </div>

          {/* Quick Metrics Strip */}
          <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3 text-center">
            <div className="rounded-xl border border-white/5 bg-white/[0.02] p-2 sm:p-2.5">
              <div className="text-[0.65rem] font-medium text-zinc-400">إجمالي الإنجازات</div>
              <div className="text-base sm:text-lg font-black text-amber-300 font-mono">
                {archive.totalCount}
              </div>
            </div>
            <div className="rounded-xl border border-white/5 bg-white/[0.02] p-2 sm:p-2.5">
              <div className="text-[0.65rem] font-medium text-zinc-400">الأيام النشطة</div>
              <div className="text-base sm:text-lg font-black text-emerald-300 font-mono">
                {archive.totalActiveDays} <span className="text-xs font-normal text-zinc-400">يوماً</span>
              </div>
            </div>
            <div className="rounded-xl border border-white/5 bg-white/[0.02] p-2 sm:p-2.5">
              <div className="text-[0.65rem] font-medium text-zinc-400">الشهور الموثقة</div>
              <div className="text-base sm:text-lg font-black text-sky-300 font-mono">
                {archive.months.length} <span className="text-xs font-normal text-zinc-400">شهور</span>
              </div>
            </div>
          </div>

          {/* Filter Bar: Search + Clean Category Dropdown */}
          <div className="mt-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute right-3 top-2.5 size-3.5 text-zinc-500" />
              <Input
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setStreamVisibleLimit(30);
                  setMonthVisibleLimits({});
                }}
                placeholder="ابحث في عناوين الإنجازات أو التواريخ..."
                className="h-8.5 pr-9 pl-7 text-xs bg-black/40 border-white/10"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setStreamVisibleLimit(30);
                    setMonthVisibleLimits({});
                  }}
                  className="absolute left-2.5 top-2.5 size-4 text-zinc-500 hover:text-white"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            {/* Category Dropdown (Option A: Zero horizontal overflow, all categories cleanly accessible) */}
            <Select
              value={categoryFilter}
              onValueChange={(val) => {
                if (val) {
                  setCategoryFilter(val);
                  setStreamVisibleLimit(30);
                  setMonthVisibleLimits({});
                }
              }}
            >
              <SelectTrigger className="h-8.5 w-full sm:w-56 bg-black/40 border-white/10 text-xs font-bold text-zinc-200 shrink-0">
                <SelectValue>
                  {(val: string | null) => {
                    if (!val || val === "all") return `🏆 كل الفئات (${archive.totalCount})`;
                    const meta = CATEGORY_META[val];
                    const count = archive.categoryTotals[val] || 0;
                    return meta ? `${meta.icon} ${meta.label} (${count})` : val;
                  }}
                </SelectValue>
              </SelectTrigger>
              <SelectContent className="bg-[#12111d] border-white/15 text-right max-h-72">
                <SelectItem value="all" className="text-xs font-bold">
                  🏆 كل الفئات ({archive.totalCount})
                </SelectItem>
                {Object.entries(CATEGORY_META).map(([key, meta]) => {
                  const count = archive.categoryTotals[key] || 0;
                  if (count === 0) return null;
                  return (
                    <SelectItem key={key} value={key} className="text-xs font-medium">
                      {meta.icon} {meta.label} ({count})
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto thin-scrollbar p-4 sm:p-6 space-y-4">
          {viewMode === "monthly" ? (
            /* Monthly Breakdown View (with Multi-Year Grouping & Per-Month Pagination) */
            filteredMonths.length === 0 ? (
              <div className="py-12 text-center">
                <FolderOpen className="mx-auto size-10 text-zinc-600 mb-2" />
                <p className="text-sm font-bold text-zinc-300">لا توجد إنجازات تطابق الفلتر</p>
                <p className="text-xs text-zinc-500 mt-1">جرّب تغيير كلمات البحث أو اختيار فئة أخرى.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {monthsByYear.map((yearGroup, yearIdx) => {
                  const showYearWrapper = monthsByYear.length > 1;
                  const isYearExpanded = isFilteringActive
                    ? true
                    : (expandedYears[yearGroup.year] ?? (yearIdx === 0));

                  const monthCards = (
                    <div className="space-y-3">
                      {yearGroup.months.map((m, monthIdx) => {
                        const defaultExpanded = isFilteringActive || (yearIdx === 0 && monthIdx === 0);
                        const isExpanded = expandedMonths[m.monthKey] ?? defaultExpanded;
                        const visibleLimit = monthVisibleLimits[m.monthKey] || 25;
                        const visibleItems = m.items.slice(0, visibleLimit);

                        return (
                          <div
                            key={m.monthKey}
                            className="overflow-hidden rounded-2xl border border-white/8 bg-white/[0.02] transition hover:border-white/15"
                          >
                            {/* Month Card Header */}
                            <button
                              type="button"
                              onClick={() => toggleMonth(m.monthKey, isExpanded)}
                              className="flex w-full items-center justify-between p-4 text-start transition hover:bg-white/[0.02]"
                            >
                              <div className="flex items-center gap-3">
                                <div className="grid size-9 place-items-center rounded-xl border border-white/10 bg-white/5 text-amber-400 font-bold text-xs">
                                  <Calendar className="size-4" />
                                </div>
                                <div>
                                  <div className="text-sm font-black text-white flex items-center gap-2">
                                    <span>{m.monthName}</span>
                                    <Badge variant="outline" className="text-[0.65rem] border-white/10 bg-white/5 font-mono text-zinc-300">
                                      {m.count} إنجاز
                                    </Badge>
                                  </div>
                                  <div className="text-[0.7rem] text-zinc-400 mt-0.5">
                                    {m.activeDaysCount} يوماً نشطاً خلال هذا الشهر
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-2">
                                <span className="text-xs text-zinc-400 font-mono">
                                  {isExpanded ? "طي" : "عرض التفاصيل"}
                                </span>
                                {isExpanded ? (
                                  <ChevronUp className="size-4 text-zinc-400" />
                                ) : (
                                  <ChevronDown className="size-4 text-zinc-400" />
                                )}
                              </div>
                            </button>

                            {/* Expanded Accomplishments for this month */}
                            <AnimatePresence>
                              {isExpanded && (
                                <motion.div
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: "auto", opacity: 1 }}
                                  exit={{ height: 0, opacity: 0 }}
                                  transition={{ duration: 0.2 }}
                                  className="border-t border-white/5 bg-black/30 p-3 sm:p-4 space-y-2"
                                >
                                  {visibleItems.map((item) => {
                                    const meta = CATEGORY_META[item.category] || CATEGORY_META.manual;
                                    return (
                                      <div
                                        key={item.id}
                                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-white/5 bg-white/[0.02] p-3 text-start transition hover:bg-white/[0.04] hover:border-white/10"
                                      >
                                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                                          <div
                                            className={cn(
                                              "mt-0.5 grid size-6 shrink-0 place-items-center rounded-lg border text-xs",
                                              meta.bg,
                                              meta.text,
                                              meta.border
                                            )}
                                          >
                                            <span>{meta.icon}</span>
                                          </div>
                                          <div className="min-w-0 flex-1">
                                            <p className="break-words whitespace-normal text-xs font-bold leading-relaxed text-zinc-100">
                                              {item.title}
                                            </p>
                                            <div className="mt-1 flex flex-wrap items-center gap-2 text-[0.65rem] text-zinc-400">
                                              <span className="font-mono text-zinc-400">{item.date}</span>
                                              {item.time && (
                                                <span className="flex items-center gap-1 font-mono text-zinc-400">
                                                  <Clock className="size-2.5" />
                                                  {item.time.slice(11, 16)}
                                                </span>
                                              )}
                                              <span className="text-zinc-600">•</span>
                                              <span>{item.source}</span>
                                            </div>
                                          </div>
                                        </div>

                                        <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                                          <span
                                            className={cn(
                                              "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[0.62rem] font-bold",
                                              meta.bg,
                                              meta.text,
                                              meta.border
                                            )}
                                          >
                                            {item.categoryLabel}
                                          </span>
                                          <button
                                            type="button"
                                            title="حذف والتراجع عن الإنجاز"
                                            onClick={() => {
                                              actions.deleteAccomplishment(item.id);
                                              toast.success("تم الحذف والتراجع عن الإنجاز");
                                            }}
                                            className="rounded-lg p-1 text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition opacity-80"
                                          >
                                            <Trash2 className="size-3.5" />
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })}

                                  {m.items.length > visibleLimit && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setMonthVisibleLimits((prev) => ({
                                          ...prev,
                                          [m.monthKey]: visibleLimit + 25,
                                        }))
                                      }
                                      className="w-full py-2 rounded-xl border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 text-xs font-bold transition cursor-pointer"
                                    >
                                      عرض {Math.min(25, m.items.length - visibleLimit)} إنجاز إضافي (متبقي {m.items.length - visibleLimit})
                                    </button>
                                  )}
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        );
                      })}
                    </div>
                  );

                  if (!showYearWrapper) return <div key={yearGroup.year}>{monthCards}</div>;

                  return (
                    <div key={yearGroup.year} className="space-y-2.5">
                      <button
                        type="button"
                        onClick={() => toggleYear(yearGroup.year, isYearExpanded)}
                        className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs font-black text-zinc-200 hover:bg-white/[0.06] transition"
                      >
                        <span className="flex items-center gap-2">
                          <FolderOpen className="size-4 text-amber-400" />
                          <span>أرشيف سنة {yearGroup.year}</span>
                          <Badge variant="outline" className="border-amber-500/30 bg-amber-500/10 text-amber-300 text-[0.62rem] font-mono">
                            {yearGroup.months.length} شهر • {yearGroup.totalCount} إنجاز
                          </Badge>
                        </span>
                        {isYearExpanded ? (
                          <ChevronUp className="size-4 text-zinc-400" />
                        ) : (
                          <ChevronDown className="size-4 text-zinc-400" />
                        )}
                      </button>
                      {isYearExpanded && monthCards}
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            /* All-Time Stream View (Paginated cleanly) */
            filteredStream.length === 0 ? (
              <div className="py-12 text-center">
                <FolderOpen className="mx-auto size-10 text-zinc-600 mb-2" />
                <p className="text-sm font-bold text-zinc-300">لا توجد إنجازات تطابق الفلتر</p>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredStream.slice(0, streamVisibleLimit).map((item) => {
                  const meta = CATEGORY_META[item.category] || CATEGORY_META.manual;
                  return (
                    <div
                      key={item.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-white/5 bg-white/[0.02] p-3 text-start transition hover:bg-white/[0.04] hover:border-white/10"
                    >
                      <div className="flex items-start gap-2.5 min-w-0 flex-1">
                        <div
                          className={cn(
                            "mt-0.5 grid size-6 shrink-0 place-items-center rounded-lg border text-xs",
                            meta.bg,
                            meta.text,
                            meta.border
                          )}
                        >
                          <span>{meta.icon}</span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="break-words whitespace-normal text-xs font-bold leading-relaxed text-zinc-100">
                            {item.title}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[0.65rem] text-zinc-400">
                            <span className="font-mono text-zinc-400">{item.date}</span>
                            {item.time && (
                              <span className="flex items-center gap-1 font-mono text-zinc-400">
                                <Clock className="size-2.5" />
                                {item.time.slice(11, 16)}
                              </span>
                            )}
                            <span className="text-zinc-600">•</span>
                            <span>{item.source}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[0.62rem] font-bold",
                            meta.bg,
                            meta.text,
                            meta.border
                          )}
                        >
                          {item.categoryLabel}
                        </span>
                        <button
                          type="button"
                          title="حذف والتراجع عن الإنجاز"
                          onClick={() => {
                            actions.deleteAccomplishment(item.id);
                            toast.success("تم الحذف والتراجع عن الإنجاز");
                          }}
                          className="rounded-lg p-1 text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition opacity-80"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}

                {filteredStream.length > streamVisibleLimit && (
                  <button
                    type="button"
                    onClick={() => setStreamVisibleLimit((prev) => prev + 30)}
                    className="w-full py-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 text-xs font-bold transition cursor-pointer"
                  >
                    عرض {Math.min(30, filteredStream.length - streamVisibleLimit)} إنجاز أقدم (متبقي {filteredStream.length - streamVisibleLimit})
                  </button>
                )}
              </div>
            )
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-white/8 bg-black/40 p-4 flex items-center justify-between text-xs text-zinc-400">
          <span>يتم تحديث وتجميع الإنجازات تلقائياً مع كل حركة تقوم بها في المنصة.</span>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="text-xs text-zinc-300 hover:text-white"
          >
            إغلاق
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
