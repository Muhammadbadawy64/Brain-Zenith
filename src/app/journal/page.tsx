"use client";

import Link from "next/link";
import { useMemo, useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BookText,
  PenLine,
  Sparkles,
  Brain,
  ChevronRight,
  ChevronLeft,
  Plus,
  Puzzle,
  Flower2,
  FolderOpen,
  LayoutDashboard,
  Calendar,
  CalendarDays,
  History,
  Copy,
  Check,
  CheckCircle2,
  Trash2,
  Lightbulb,
  Bookmark,
  Loader2,
  RotateCcw,
  Zap,
  ArrowRight,
} from "lucide-react";
import { useBrain } from "@/components/store";
import { PageHeader, GlassCard, GradientButton, SectionLabel, celebrate, fmtDate } from "@/components/ui-extras";
import { addDays, today } from "@/lib/db";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/confirm";
import { AiVaultDialog } from "@/components/ai-vault-dialog";
import { cn } from "@/lib/utils";

const ARABIC_DAYS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

function fmtFullArabicDate(isoDate: string): string {
  if (!isoDate) return "";
  const d = new Date(isoDate.includes("T") ? isoDate : isoDate + "T00:00:00");
  if (isNaN(d.getTime())) return isoDate;
  const dayName = ARABIC_DAYS[d.getDay()];
  return `${dayName}، ${fmtDate(isoDate)}`;
}

const WRITING_PROMPTS = [
  { label: "أفكار وشغف", text: "إيه أكتر فكرة أو شغف شاغل تفكيرك النهاردة؟", icon: "💡" },
  { label: "تحدي واجهته", text: "إيه التحدي أو العطلة اللي واجهتك وحاسس إنك عاوز تحلها؟", icon: "⚡" },
  { label: "درس اتعلمته", text: "إيه الدرس أو الحكمة اللي خرجت بيها النهاردة من تجاربك؟", icon: "💎" },
  { label: "لحظة فخر", text: "إيه الإنجاز أو اللحظة اللي حسيت فيها برضا أو فخر النهاردة؟", icon: "🏆" },
  { label: "خطوة الغد", text: "إيه الخطوة الصغيرة اللي لو عملتها بكرة هتغير مسارك للأحسن؟", icon: "🎯" },
];

export default function JournalPage() {
  const { state, actions } = useBrain();
  const [currentDate, setCurrentDate] = useState(today());
  const [isSaving, setIsSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [vaultOpen, setVaultOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleteTargetDate, setDeleteTargetDate] = useState<string | null>(null);

  const vaultCount = (state.aiVault || []).length;

  const entry = useMemo(
    () => state.journal?.find((j) => j.date === currentDate),
    [state.journal, currentDate]
  );
  const [content, setContent] = useState(entry?.content || "");

  // Update local state when date changes or external state syncs
  useEffect(() => {
    setContent(entry?.content || "");
    setAiResult(null);
  }, [currentDate, entry]);

  // Cloud Auto-save with debounce and status indicator
  useEffect(() => {
    if (content === (entry?.content || "")) {
      setIsSaving(false);
      return;
    }
    setIsSaving(true);
    const t = setTimeout(() => {
      actions.saveJournalEntry(currentDate, content);
      setIsSaving(false);
    }, 800);
    return () => clearTimeout(t);
  }, [content, currentDate, entry?.content, actions]);

  const prevDay = () => setCurrentDate(addDays(currentDate, -1));
  const nextDay = () => {
    if (currentDate < today()) setCurrentDate(addDays(currentDate, 1));
  };
  const jumpToToday = () => setCurrentDate(today());

  // Statistics
  const totalEntries = state.journal?.length || 0;
  const currentMonthPrefix = today().slice(0, 7);
  const thisMonthEntries = useMemo(
    () => (state.journal || []).filter((j) => (j.date || "").startsWith(currentMonthPrefix)).length,
    [state.journal, currentMonthPrefix]
  );

  const wordsCount = useMemo(() => {
    const trimmed = content.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).filter(Boolean).length;
  }, [content]);

  const readTimeMin = Math.max(1, Math.ceil(wordsCount / 180));

  // AI Extraction
  const [isExtracting, setIsExtracting] = useState(false);
  const [aiResult, setAiResult] = useState<{
    ideas: string[];
    problems: string[];
    insights: string[];
  } | null>(null);

  const extractInsights = async () => {
    if (!content.trim()) return;
    setIsExtracting(true);
    setAiResult(null);
    try {
      const res = await fetch("/api/ai/journal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, date: currentDate }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setAiResult(data);

      // Automatically store extracted ideas and problems in AI Vault
      const vaultItems: any[] = [];
      if (Array.isArray(data.ideas)) {
        for (const id of data.ideas) {
          vaultItems.push({
            title: id,
            kind: "idea",
            source: `يوميات ${fmtDate(currentDate)}`,
          });
        }
      }
      if (Array.isArray(data.problems)) {
        for (const pb of data.problems) {
          vaultItems.push({
            title: pb,
            kind: "problem",
            source: `يوميات ${fmtDate(currentDate)}`,
          });
        }
      }
      if (vaultItems.length > 0) {
        actions.addAiVaultItems(vaultItems);
      }

      celebrate("message");
    } catch (err: any) {
      alert("حصلت مشكلة في التحليل: " + err.message);
    } finally {
      setIsExtracting(false);
    }
  };

  const handleAddIdea = (idea: string) => {
    actions.parkInterest({
      name: idea,
      description: `فكرة مستخرجة من تدوينة يوم ${fmtDate(currentDate)}`,
      whyParked: "focus",
    });
    celebrate("solve");
  };

  const handleAddProblem = (problem: string) => {
    actions.addProblem({
      title: problem,
      area: "اليوميات",
      personalStory: `مشكلة تم استخراجها من يوميات يوم ${fmtDate(currentDate)}`,
      priority: "high",
    });
    celebrate("solve");
  };

  const handleAddNote = (insight: string) => {
    actions.addNote({
      title: `تأمل من يوميات ${fmtDate(currentDate)}`,
      content: insight,
      tags: ["يوميات", "تأملات"],
      interestIds: [],
      problemIds: [],
      skillIds: [],
    });
    celebrate("solve");
  };

  const handleCopy = () => {
    if (!content.trim()) return;
    navigator.clipboard.writeText(content);
    setCopied(true);
    celebrate("message");
    setTimeout(() => setCopied(false), 2000);
  };

  const insertPrompt = (promptText: string) => {
    const heading = `### ${promptText}\n`;
    if (!content.trim()) {
      setContent(heading);
    } else {
      setContent((prev) => `${prev.trim()}\n\n${heading}`);
    }
    celebrate("message");
  };

  const confirmDelete = () => {
    const target = deleteTargetDate || currentDate;
    actions.deleteJournalEntry(target);
    if (target === currentDate) {
      setContent("");
      setAiResult(null);
    }
    setDeleteConfirmOpen(false);
    setDeleteTargetDate(null);
    celebrate("solve");
  };

  // Sorted past entries list
  const pastEntries = useMemo(() => {
    return [...(state.journal || [])].sort((a, b) => b.date.localeCompare(a.date));
  }, [state.journal]);

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      {/* Top Status Bar */}
      <div className="flex items-center justify-end text-xs text-zinc-400">
        {/* Sync status */}
        <div className="flex items-center gap-2">
          {isSaving ? (
            <span className="flex items-center gap-1 text-[0.72rem] text-amber-300 font-medium">
              <Loader2 className="size-3 animate-spin text-amber-300" />
              جاري الحفظ السحابي...
            </span>
          ) : content.trim() ? (
            <span className="flex items-center gap-1 text-[0.72rem] text-emerald-400 font-medium">
              <CheckCircle2 className="size-3 text-emerald-400" />
              تم الحفظ السحابي
            </span>
          ) : null}
        </div>
      </div>

      {/* Main Page Header with action buttons */}
      <PageHeader
        icon={<BookText className="size-6 text-emerald-300" />}
        title="اليوميات (Journal)"
        subtitle="مساحتك الحرة للتفريغ والتفكير اليومي. دوّن ما يجول في خاطرك وسيقوم الذكاء الاصطناعي باستخراج الأفكار والمشاكل لتغذية مسارك."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/app">
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 border-emerald-500/30 bg-emerald-500/10 font-bold text-emerald-300 hover:bg-emerald-500/20"
              >
                <LayoutDashboard className="size-4" />
                <span>المركز</span>
              </Button>
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setVaultOpen(true)}
              className="gap-1.5 border-fuchsia-500/30 bg-fuchsia-500/10 font-bold text-fuchsia-300 hover:bg-fuchsia-500/20"
            >
              <FolderOpen className="size-4" />
              <span>سجل توليدات الذكاء</span>
              {vaultCount > 0 && (
                <span className="rounded-full bg-fuchsia-500/20 px-1.5 py-0.2 text-[0.68rem] font-mono tabular-nums text-fuchsia-300">
                  {vaultCount}
                </span>
              )}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setArchiveOpen(true)}
              className="gap-1.5 border-white/10 bg-white/[0.03] font-bold text-zinc-200 hover:bg-white/[0.08]"
            >
              <History className="size-4 text-violet-300" />
              <span>أرشيف التدوينات</span>
              {totalEntries > 0 && (
                <span className="rounded-full bg-violet-500/20 px-1.5 py-0.2 text-[0.68rem] font-mono tabular-nums text-violet-300">
                  {totalEntries}
                </span>
              )}
            </Button>
          </div>
        }
      />

      {/* Stats Ribbon */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <GlassCard className="flex flex-col gap-1 p-3.5">
          <span className="text-[0.7rem] font-medium text-zinc-400">إجمالي التدوينات</span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-black text-emerald-300 tabular-nums">{totalEntries}</span>
            <span className="text-[0.65rem] text-zinc-500">تدوينة</span>
          </div>
        </GlassCard>

        <GlassCard className="flex flex-col gap-1 p-3.5">
          <span className="text-[0.7rem] font-medium text-zinc-400">تدوينات هذا الشهر</span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-black text-violet-300 tabular-nums">{thisMonthEntries}</span>
            <span className="text-[0.65rem] text-zinc-500">هذا الشهر</span>
          </div>
        </GlassCard>

        <GlassCard className="flex flex-col gap-1 p-3.5">
          <span className="text-[0.7rem] font-medium text-zinc-400">كلمات اليوم</span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-black text-cyan-300 tabular-nums">{wordsCount}</span>
            <span className="text-[0.65rem] text-zinc-500">كلمة</span>
          </div>
        </GlassCard>

        <GlassCard className="flex flex-col gap-1 p-3.5">
          <span className="text-[0.7rem] font-medium text-zinc-400">وقت القراءة المقدر</span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-black text-amber-300 tabular-nums">{readTimeMin}</span>
            <span className="text-[0.65rem] text-zinc-500">دقيقة</span>
          </div>
        </GlassCard>
      </div>

      {/* Date Navigation Strip */}
      <GlassCard className="flex flex-wrap items-center justify-between gap-3 p-3 sm:p-4">
        {/* Previous Day Button */}
        <Button
          variant="outline"
          size="sm"
          onClick={prevDay}
          className="gap-1 border-white/10 bg-white/[0.02] text-xs font-bold text-zinc-300 hover:bg-white/[0.08]"
        >
          <ChevronRight className="size-4" />
          <span>اليوم السابق</span>
        </Button>

        {/* Current Date Display */}
        <div className="flex flex-col items-center gap-1">
          <div className="flex items-center gap-2">
            <span className="text-base font-black text-emerald-300 sm:text-lg">
              {fmtFullArabicDate(currentDate)}
            </span>
            {currentDate === today() && (
              <Badge variant="outline" className="border-emerald-500/40 bg-emerald-500/15 text-[0.65rem] text-emerald-300">
                اليوم
              </Badge>
            )}
          </div>
          {currentDate !== today() && (
            <button
              onClick={jumpToToday}
              className="inline-flex items-center gap-1 text-[0.7rem] font-bold text-violet-400 transition hover:text-violet-300 hover:underline"
            >
              <CalendarDays className="size-3" />
              <span>العودة لليوم الحالي</span>
            </button>
          )}
        </div>

        {/* Next Day Button */}
        <Button
          variant="outline"
          size="sm"
          onClick={nextDay}
          disabled={currentDate >= today()}
          className="gap-1 border-white/10 bg-white/[0.02] text-xs font-bold text-zinc-300 hover:bg-white/[0.08] disabled:opacity-30"
        >
          <span>اليوم التالي</span>
          <ChevronLeft className="size-4" />
        </Button>
      </GlassCard>

      {/* Writing Prompts Ribbon */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between px-1">
          <span className="flex items-center gap-1.5 text-xs font-bold text-zinc-400">
            <Sparkles className="size-3.5 text-amber-400" />
            <span>محفزات للكتابة والتفريغ (اضغط للإضافة):</span>
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {WRITING_PROMPTS.map((prompt, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => insertPrompt(prompt.text)}
              className="group inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.02] px-3 py-1 text-xs text-zinc-300 transition hover:border-violet-500/40 hover:bg-violet-500/10 hover:text-violet-200"
            >
              <span>{prompt.icon}</span>
              <span className="font-medium">{prompt.label}</span>
              <span className="text-[0.65rem] text-zinc-500 group-hover:text-violet-400">+</span>
            </button>
          ))}
        </div>
      </div>

      {/* The Journal Editor Canvas */}
      <GlassCard className="relative flex flex-col gap-3 p-4 sm:p-6 shadow-[0_8px_32px_rgba(0,0,0,0.4)] border-white/10">
        <div className="flex items-center justify-between border-b border-white/5 pb-3">
          <div className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]" />
            <span className="text-xs font-bold text-zinc-300">صفحة اليومية</span>
            <span className="font-feature-latin text-[0.7rem] text-zinc-500 font-mono">
              ({currentDate})
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            {content.trim() && (
              <Button
                variant="ghost"
                size="xs"
                onClick={handleCopy}
                className="gap-1 text-zinc-400 hover:text-white"
                title="نسخ محتوى التدوينة"
              >
                {copied ? <Check className="size-3 text-emerald-400" /> : <Copy className="size-3" />}
                <span>{copied ? "تم النسخ" : "نسخ"}</span>
              </Button>
            )}
            {content.trim() && (
              <Button
                variant="ghost"
                size="xs"
                onClick={() => {
                  setDeleteTargetDate(currentDate);
                  setDeleteConfirmOpen(true);
                }}
                className="gap-1 text-zinc-500 hover:text-rose-400"
                title="مسح هذه التدوينة"
              >
                <Trash2 className="size-3" />
                <span>مسح</span>
              </Button>
            )}
          </div>
        </div>

        {/* Textarea Canvas */}
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="مساحتك الخاصة للتفريغ الحر بدون قيود... اكتب أفكارك، مشاعرك، تجاربك اليومية، أو أي شغف جديد لفت انتباهك اليوم."
          className="min-h-[360px] w-full resize-y bg-transparent text-sm leading-relaxed text-zinc-100 placeholder:text-zinc-600 focus:outline-none sm:text-base sm:leading-loose selection:bg-emerald-500/30 font-sans"
        />

        {/* Footer Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/5 pt-3">
          <div className="flex items-center gap-3 text-xs text-zinc-500">
            <span>
              <strong className="font-mono text-zinc-300 tabular-nums">{wordsCount}</strong> كلمة
            </span>
            <span>•</span>
            <span>
              <strong className="font-mono text-zinc-300 tabular-nums">{content.length}</strong> حرف
            </span>
          </div>

          <GradientButton
            onClick={extractInsights}
            disabled={!content.trim() || isExtracting}
            className="gap-2 shadow-lg"
          >
            {isExtracting ? (
              <div className="size-4 animate-spin rounded-full border-2 border-white/20 border-t-white" />
            ) : (
              <Brain className="size-4 text-white" />
            )}
            <span>استخرج أفكار ومشاكل بالذكاء الاصطناعي</span>
          </GradientButton>
        </div>
      </GlassCard>

      {/* AI Extraction Results */}
      <AnimatePresence>
        {aiResult && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="flex flex-col gap-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2">
                <span className="grid size-7 place-items-center rounded-lg bg-brain-gradient text-white shadow-sm">
                  <Sparkles className="size-4" />
                </span>
                <span className="text-base font-extrabold text-white">
                  المستخرجات الذكية من تدوينتك
                </span>
                <span className="text-[0.7rem] text-emerald-400 font-medium hidden sm:inline">
                  (تم حفظها تلقائياً في السجل 🗄️)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => setVaultOpen(true)}
                  className="gap-1 border-fuchsia-500/30 bg-fuchsia-500/10 text-xs font-bold text-fuchsia-300 hover:bg-fuchsia-500/20"
                >
                  <FolderOpen className="size-3" />
                  <span>فتح سجل التوليدات</span>
                </Button>
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => setAiResult(null)}
                  className="text-xs text-zinc-500 hover:text-zinc-300"
                >
                  إخفاء
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {/* Problems Card */}
              <GlassCard className="border-rose-400/25 bg-rose-500/[0.03]">
                <SectionLabel className="text-rose-300">
                  <Puzzle className="size-4" />
                  <span>تحديات ومشاكل تستحق الحل (بنك المشاكل)</span>
                </SectionLabel>
                {aiResult.problems.length === 0 ? (
                  <p className="text-xs leading-relaxed text-zinc-500">
                    لم نلاحظ مشاكل أو عوائق بارزة في تدوينة هذا اليوم.
                  </p>
                ) : (
                  <ul className="mt-2 flex flex-col gap-2.5">
                    {aiResult.problems.map((p, i) => (
                      <li
                        key={i}
                        className="flex flex-col gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-sm text-zinc-200"
                      >
                        <span className="leading-relaxed">{p}</span>
                        <div className="flex justify-end pt-1">
                          <Button
                            size="xs"
                            onClick={() => handleAddProblem(p)}
                            className="gap-1.5 border border-rose-500/40 bg-rose-600 text-white font-bold hover:bg-rose-500 text-xs"
                          >
                            <Plus className="size-3" />
                            <span>إضافة لبنك المشاكل (قصوى 🔴)</span>
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </GlassCard>

              {/* Ideas Card */}
              <GlassCard className="border-violet-400/25 bg-violet-500/[0.03]">
                <SectionLabel className="text-violet-300">
                  <Flower2 className="size-4" />
                  <span>أفكار ومشاريع وشغف قادم (الحضانة)</span>
                </SectionLabel>
                {aiResult.ideas.length === 0 ? (
                  <p className="text-xs leading-relaxed text-zinc-500">
                    لم يتم استخلاص أفكار مشاريع جديدة من نص اليومية.
                  </p>
                ) : (
                  <ul className="mt-2 flex flex-col gap-2.5">
                    {aiResult.ideas.map((idea, i) => (
                      <li
                        key={i}
                        className="flex flex-col gap-2 rounded-xl border border-violet-500/20 bg-violet-500/10 p-3 text-sm text-zinc-200"
                      >
                        <span className="leading-relaxed">{idea}</span>
                        <div className="flex justify-end pt-1">
                          <Button
                            size="xs"
                            onClick={() => handleAddIdea(idea)}
                            className="gap-1.5 border border-violet-500/40 bg-violet-600 text-white font-bold hover:bg-violet-500 text-xs"
                          >
                            <Plus className="size-3" />
                            <span>إضافة للحضانة 🌱</span>
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </GlassCard>

              {/* Insights Card */}
              <GlassCard className="border-cyan-400/25 bg-cyan-500/[0.03] md:col-span-2">
                <SectionLabel className="text-cyan-300">
                  <Sparkles className="size-4" />
                  <span>تأملات ودروس شخصية (المكتبة)</span>
                </SectionLabel>
                {aiResult.insights.length === 0 ? (
                  <p className="text-xs leading-relaxed text-zinc-500">
                    مفيش دروس أو تأملات استثنائية مسجلة في هذا اليوم.
                  </p>
                ) : (
                  <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {aiResult.insights.map((insight, i) => (
                      <div
                        key={i}
                        className="flex flex-col justify-between gap-2 rounded-xl border border-cyan-500/20 bg-cyan-500/10 p-3 text-sm text-zinc-200"
                      >
                        <span className="leading-relaxed">💎 {insight}</span>
                        <div className="flex justify-end pt-1">
                          <Button
                            size="xs"
                            variant="outline"
                            onClick={() => handleAddNote(insight)}
                            className="gap-1 border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/20 text-xs"
                          >
                            <Bookmark className="size-3" />
                            <span>حفظ كملاحظة في المكتبة 📚</span>
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </GlassCard>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Past Entries Archive Dialog */}
      <Dialog open={archiveOpen} onOpenChange={setArchiveOpen}>
        <DialogContent className="max-h-[calc(100dvh-3rem)] max-w-xl overflow-hidden border border-white/10 bg-[#0d0d12] shadow-[0_0_60px_rgba(0,0,0,0.6)]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-bold">
              <span className="grid size-8 place-items-center rounded-lg bg-emerald-500/15 text-emerald-300">
                <History className="size-4" />
              </span>
              <span>أرشيف التدوينات السابقة</span>
              <span className="font-mono text-xs tabular-nums text-zinc-400">
                ({pastEntries.length})
              </span>
            </DialogTitle>
            <DialogDescription>
              جميع الأيام التي قمت بالتدوين فيها. اضغط على أي تدوينة لفتحها مباشرة.
            </DialogDescription>
          </DialogHeader>

          <div className="thin-scrollbar flex max-h-[55vh] min-h-0 flex-col gap-2.5 overflow-y-auto pe-1.5">
            {pastEntries.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/10 p-8 text-center text-sm text-zinc-500">
                لا توجد تدوينات محفوظة حتى الآن. ابدأ بتسجيل أول تدوينة لك اليوم!
              </div>
            ) : (
              pastEntries.map((j) => {
                const words = j.content.trim().split(/\s+/).filter(Boolean).length;
                const isCurrent = j.date === currentDate;
                return (
                  <div
                    key={j.id}
                    onClick={() => {
                      setCurrentDate(j.date);
                      setArchiveOpen(false);
                    }}
                    className={cn(
                      "group flex cursor-pointer flex-col gap-1.5 rounded-xl border p-3.5 transition",
                      isCurrent
                        ? "border-emerald-500/50 bg-emerald-500/10"
                        : "border-white/10 bg-white/[0.02] hover:border-emerald-500/30 hover:bg-white/[0.04]"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-zinc-200 group-hover:text-emerald-300">
                          {fmtFullArabicDate(j.date)}
                        </span>
                        {isCurrent && (
                          <Badge variant="outline" className="border-emerald-500/40 bg-emerald-500/20 text-[0.62rem] text-emerald-300">
                            المعروضة الآن
                          </Badge>
                        )}
                      </div>
                      <span className="font-mono text-xs text-zinc-500 tabular-nums">
                        {words} كلمة
                      </span>
                    </div>
                    <p className="line-clamp-2 text-xs leading-relaxed text-zinc-400">
                      {j.content || "لا يوجد نص..."}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        title="مسح التدوينة؟"
        description="هل أنت متأكد من مسح محتوى هذه التدوينة؟ لن تتمكن من استرجاع النص بعد مسحه."
        confirmLabel="نعم، احذف التدوينة"
        tone="destructive"
        onConfirm={confirmDelete}
      />

      {/* AI Generations Vault Dialog */}
      <AiVaultDialog
        open={vaultOpen}
        onOpenChange={setVaultOpen}
        defaultKind="all"
      />
    </div>
  );
}
