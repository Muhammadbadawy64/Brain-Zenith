"use client";

import { useMemo, useState, useEffect } from "react";
import { BookText, PenLine, Sparkles, Brain, ArrowRight, ArrowLeft, Plus, Puzzle, Flower2 } from "lucide-react";
import { useBrain } from "@/components/store";
import { PageHeader, GlassCard, GradientButton, SectionLabel, celebrate, fmtDate } from "@/components/ui-extras";
import { addDays, today } from "@/lib/db";
import { Button } from "@/components/ui/button";

export default function JournalPage() {
  const { state, actions } = useBrain();
  const [currentDate, setCurrentDate] = useState(today());
  
  const entry = useMemo(() => state.journal?.find((j) => j.date === currentDate), [state.journal, currentDate]);
  const [content, setContent] = useState(entry?.content || "");

  // Update local state when date changes
  useEffect(() => {
    setContent(entry?.content || "");
    setAiResult(null);
  }, [currentDate, entry]);

  // Auto-save
  useEffect(() => {
    const t = setTimeout(() => {
      if (content !== (entry?.content || "")) {
        actions.saveJournalEntry(currentDate, content);
      }
    }, 1000);
    return () => clearTimeout(t);
  }, [content, currentDate, entry?.content, actions]);

  const prevDay = () => setCurrentDate(addDays(currentDate, -1));
  const nextDay = () => {
    if (currentDate < today()) setCurrentDate(addDays(currentDate, 1));
  };

  const [isExtracting, setIsExtracting] = useState(false);
  const [aiResult, setAiResult] = useState<{ ideas: string[]; problems: string[]; insights: string[] } | null>(null);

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
      celebrate("message");
    } catch (err: any) {
      alert("حصل مشكلة: " + err.message);
    } finally {
      setIsExtracting(false);
    }
  };

  const handleAddIdea = (idea: string) => {
    actions.parkInterest({
      name: idea,
      description: "مستخرجة من اليوميات",
      whyParked: "focus"
    });
    celebrate("solve");
  };

  const handleAddProblem = (problem: string) => {
    actions.addProblem({
      title: problem,
      area: "الحياة",
      personalStory: "مستخرجة من اليوميات"
    });
    celebrate("solve");
  };

  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto">
      <PageHeader
        icon={<BookText className="size-6" />}
        title="اليوميات (Journal)"
        subtitle="مساحتك الحرة للتفريغ والتفكير. اكتب يومياتك والذكاء الاصطناعي هيساعدك تستخرج منها أفكارك ومشاكلك عشان مفيش حاجة تضيع منك."
      />

      <GlassCard className="flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <button onClick={prevDay} className="p-2 hover:bg-white/10 rounded-full transition">
            <ArrowRight className="size-4" />
          </button>
          <div className="flex flex-col items-center">
            <span className="text-lg font-bold text-emerald-300">{fmtDate(currentDate)}</span>
            {currentDate === today() && <span className="text-xs text-zinc-500">اليوم</span>}
          </div>
          <button 
            onClick={nextDay} 
            disabled={currentDate >= today()} 
            className="p-2 hover:bg-white/10 rounded-full transition disabled:opacity-30"
          >
            <ArrowLeft className="size-4" />
          </button>
        </div>

        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="إيه الأخبار النهاردة؟ إيه اللي شاغل بالك؟"
          className="min-h-[300px] w-full resize-none bg-transparent text-zinc-100 placeholder:text-zinc-700 focus:outline-none leading-loose"
        />

        <div className="flex justify-end pt-2 border-t border-white/5">
           <GradientButton onClick={extractInsights} disabled={!content.trim() || isExtracting} className="gap-2">
             {isExtracting ? (
               <div className="size-4 animate-spin rounded-full border-2 border-white/20 border-t-white" />
             ) : (
               <Brain className="size-4" />
             )}
             استخرج أفكار ومشاكل بالذكاء الاصطناعي
           </GradientButton>
        </div>
      </GlassCard>

      {aiResult && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <GlassCard className="border-rose-400/20 bg-rose-500/5">
            <SectionLabel className="text-rose-300">
              <Puzzle className="size-4" /> مشاكل ممكن نشتغل عليها
            </SectionLabel>
            {aiResult.problems.length === 0 ? (
              <p className="text-xs text-zinc-500">مفيش مشاكل واضحة في اليوميات دي.</p>
            ) : (
              <ul className="flex flex-col gap-2 mt-2">
                {aiResult.problems.map((p, i) => (
                  <li key={i} className="flex flex-col gap-2 p-3 rounded-lg bg-white/5 text-sm">
                    <span>{p}</span>
                    <Button size="sm" variant="outline" onClick={() => handleAddProblem(p)} className="self-end text-xs h-7">
                      <Plus className="size-3 mr-1" /> إضافة لبنك المشاكل
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </GlassCard>

          <GlassCard className="border-violet-400/20 bg-violet-500/5">
            <SectionLabel className="text-violet-300">
              <Flower2 className="size-4" /> أفكار ومشاريع جديدة
            </SectionLabel>
            {aiResult.ideas.length === 0 ? (
              <p className="text-xs text-zinc-500">مفيش أفكار واضحة في اليوميات دي.</p>
            ) : (
              <ul className="flex flex-col gap-2 mt-2">
                {aiResult.ideas.map((p, i) => (
                  <li key={i} className="flex flex-col gap-2 p-3 rounded-lg bg-white/5 text-sm">
                    <span>{p}</span>
                    <Button size="sm" variant="outline" onClick={() => handleAddIdea(p)} className="self-end text-xs h-7">
                      <Plus className="size-3 mr-1" /> إضافة للحضانة (أفكار)
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </GlassCard>
          
          <GlassCard className="md:col-span-2 border-fuchsia-400/20 bg-fuchsia-500/5">
             <SectionLabel className="text-fuchsia-300">
              <Sparkles className="size-4" /> تأملات وتطور شخصي
            </SectionLabel>
            {aiResult.insights.length === 0 ? (
              <p className="text-xs text-zinc-500">مفيش تأملات شخصية واضحة في اليوميات دي.</p>
            ) : (
              <ul className="flex flex-col gap-2 mt-2 list-disc list-inside text-sm text-zinc-300">
                {aiResult.insights.map((p, i) => (
                  <li key={i} className="leading-relaxed">{p}</li>
                ))}
              </ul>
            )}
          </GlassCard>
        </div>
      )}
    </div>
  );
}
